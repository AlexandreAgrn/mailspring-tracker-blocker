const test = require('node:test');
const assert = require('node:assert');
const Module = require('module');
const { JSDOM } = require('jsdom');

// Just enough of Mailspring for the plugin to load and work outside the app.
const registered = { components: [], message: [], composer: [], tabs: [] };
const registry = (key) => ({
  register: (e) => registered[key].push(e),
  unregister: (e) => (registered[key] = registered[key].filter((x) => x !== e)),
});
let resets = 0;
const mocks = {
  'mailspring-exports': {
    React: require('react'),
    ComponentRegistry: registry('components'),
    ExtensionRegistry: { MessageView: registry('message'), Composer: registry('composer') },
    MessageViewExtension: class {},
    ComposerExtension: class {},
    MessageBodyProcessor: { resetCache: () => (resets += 1) },
    PreferencesUIStore: {
      TabItem: class { constructor(o) { Object.assign(this, o); } },
      registerPreferencesTab: (t) => registered.tabs.push(t),
      unregisterPreferencesTab: (id) => (registered.tabs = registered.tabs.filter((t) => t.tabId !== id)),
    },
    getCurrentLocale: () => 'en',
  },
  'mailspring-component-kit': {},
};
const load = Module._load;
Module._load = (name, ...rest) => mocks[name] || load(name, ...rest);

const config = {};
let onChange = null;
global.DOMParser = new JSDOM('').window.DOMParser;
global.AppEnv = {
  config: {
    get: (key) => config[key],
    set: (key, value) => { config[key] = value; if (onChange) onChange(); },
    onDidChange: (_, cb) => { onChange = cb; return { dispose: () => (onChange = null) }; },
  },
};

const main = require('../lib/main');
const blocker = require('../lib/blocker');

const PIXEL = '<img src="https://substack.com/o/a.gif" width="1" height="1">';
const message = (id = 'm1') => ({ id, body: `<p>Hi</p>${PIXEL}`, from: [{ email: 'News@Letter.example' }] });
const filtered = (m) => { registered.message[0].formatMessageBody({ message: m }); return m.body; };

test.beforeEach(() => { for (const k of Object.keys(config)) delete config[k]; main.activate(); });
test.afterEach(() => main.deactivate());

test('activates and deactivates cleanly', () => {
  assert.strictEqual(registered.tabs[0].tabId, 'TrackerBlocker');
  main.deactivate();
  assert.deepStrictEqual(registered, { components: [], message: [], composer: [], tabs: [] });
  assert.strictEqual(onChange, null);
  main.activate();
});

test('filters a message and reports it', () => {
  assert.strictEqual(filtered(message()), '<p>Hi</p>');
  assert.deepStrictEqual(blocker.reportFor('m1'), {
    blocked: [{ vendor: 'Substack', host: 'substack.com' }],
    allowed: null,
  });
});

test('allowing one message, then blocking again', () => {
  const m = message();
  blocker.allowMessage('m1');
  assert.ok(filtered(message()).includes('substack'));
  assert.strictEqual(blocker.reportFor('m1').allowed, 'message');
  assert.strictEqual(filtered(message('m2')), '<p>Hi</p>');
  blocker.blockAgain(m);
  assert.strictEqual(filtered(message()), '<p>Hi</p>');
});

test('allowing a sender is saved, and can be undone', () => {
  const before = resets;
  blocker.allowSender(blocker.senderOf(message()));
  assert.deepStrictEqual(config['tracker-blocker.allowedSenders'], ['news@letter.example']);
  assert.ok(resets > before, 'open messages are processed again');
  assert.ok(filtered(message('m2')).includes('substack'));
  blocker.blockAgain(message('m2'));
  assert.deepStrictEqual(config['tracker-blocker.allowedSenders'], []);
  assert.strictEqual(filtered(message('m2')), '<p>Hi</p>');
});

test('turned off, nothing is touched', () => {
  config['tracker-blocker.enabled'] = false;
  assert.ok(filtered(message()).includes('substack'));
  assert.strictEqual(blocker.reportFor('m1'), null);
});

test('trackers quoted in a reply are removed', () => {
  const draft = { body: `<br><blockquote>Hi${PIXEL}</blockquote>` };
  registered.composer[0].prepareNewDraft({ draft });
  assert.strictEqual(draft.body, '<br><blockquote>Hi</blockquote>');
});

test('links are cleaned by default, but not in quoted messages', () => {
  const link = '<a href="https://a.example/x?id=3&amp;utm_source=n">x</a>';
  const clean = '<a href="https://a.example/x?id=3">x</a>';
  assert.strictEqual(filtered({ ...message(), body: link }), clean);
  const draft = { body: `<blockquote>${link}${PIXEL}</blockquote>` };
  registered.composer[0].prepareNewDraft({ draft });
  assert.strictEqual(draft.body, `<blockquote>${link}</blockquote>`);
  config['tracker-blocker.cleanLinks'] = false;
  assert.strictEqual(filtered({ ...message('m2'), body: link }), link);
});

test('odd values in config.json are ignored', () => {
  config['tracker-blocker.allowedSenders'] = 'everyone';
  config['tracker-blocker.heuristics'] = 'yes';
  assert.strictEqual(filtered(message()), '<p>Hi</p>');
});
