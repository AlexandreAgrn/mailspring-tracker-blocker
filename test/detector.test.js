const test = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const { analyze, appearance, groupByHost, summarize } = require('../lib/detector');
const { RuleSet, compileRule } = require('../lib/rules');
const { cleanLink } = require('../lib/links');

const list = require('../data/trackers.json');
const rules = new RuleSet(list);
const parse = (html) => new JSDOM(html).window.document;
const run = (html, options = {}) =>
  analyze(html, {
    rules,
    parse,
    heuristics: true,
    blockMailspringReceipts: false,
    cleanLinks: false,
    ...options,
  });
const vendors = (html, options) => run(html, options).blocked.map((b) => b.vendor);

test('the list compiles and has the expected size', () => {
  assert.ok(rules.size > 400, `only ${rules.size} rules`);
  assert.ok(!list.vendors.Mailspring);
});

test('messages without trackers are returned as they are', () => {
  const samples = [
    '',
    'plain words',
    '<p>Hi <b>there</b></p>',
    "<p>Logo <img src='https://example.com/logo.png' width='32' height='32'></p>",
    '<img src="cid:abc" width="1" height="1">',
    '<img src="data:image/gif;base64,R0lGOD" width="1" height="1">',
    '<p>https://example.com/open.gif is only text</p>',
  ];
  for (const html of samples) {
    const result = run(html);
    assert.strictEqual(result.html, html);
    assert.deepStrictEqual(result.blocked, []);
  }
});

test('known trackers are blocked and named', () => {
  const cases = [
    ['https://acme.us1.list-manage.com/track/open.php?u=1&id=2&e=3', 'Mailchimp'],
    ['https://u123.ct.sendgrid.net/wf/open?upn=abc', 'SendGrid'],
    ['https://substack.com/o/abcdef.gif', 'Substack'],
    ['https://mailtrack.io/trace/mail/abc.png', 'MailTrack'],
    ['https://t.yesware.com/t/abc/def/spacer.gif', 'Yesware'],
    ['https://mailfoogae.appspot.com/t?sender=abc', 'Streak'],
  ];
  for (const [url, name] of cases) {
    const { blocked, html } = run(`<p>Hello</p><img src="${url.replace(/&/g, '&amp;')}">`);
    assert.strictEqual(blocked.length, 1, url);
    assert.strictEqual(blocked[0].vendor.toLowerCase(), name.toLowerCase(), url);
    assert.strictEqual(html, '<p>Hello</p>');
  }
});

test('a service is named only when the address proves it', () => {
  const tiny = (url) => vendors(`<img src="${url}" width="1" height="1">`)[0];
  // Seen in a Substack newsletter, first reported as Epsilon.
  assert.strictEqual(tiny('https://eotrx.substackcdn.com/o/abc123/def456'), 'Substack');
  assert.strictEqual(tiny('https://eotrx.substackcdn.com/open?token=abc'), 'Substack');
  assert.strictEqual(tiny('https://mail.shop.example/o/abc123/def456'), null);
  assert.strictEqual(tiny('https://mail.shop.example/t/abc/def'), null);
  // Distinctive path, on the sender's own domain.
  assert.strictEqual(tiny('https://links.shop.example/wf/open?upn=abc'), 'SendGrid');
});

test('every shared path is still in the list', () => {
  const all = new Set(Object.values(list.vendors).flat());
  const source = require('fs').readFileSync(require.resolve('../lib/rules'), 'utf8');
  const shared = eval(/SHARED_PATHS = new Set\((\[[\s\S]*?\])\)/.exec(source)[1]);
  assert.ok(shared.length > 20);
  for (const rule of shared) assert.ok(all.has(rule), rule);
});

test('trackers of the same domain share a line', () => {
  const b = (vendor, host) => ({ vendor, host });
  assert.deepStrictEqual(groupByHost([b('A', 'x'), b('A', 'x'), b(null, 'x')]), [
    { vendor: 'A', host: 'x', count: 2 },
    { vendor: null, host: 'x', count: 1 },
  ]);
});

test('a proxied tracker is still recognized', () => {
  const url = 'https://proxy.example/?u=https%3A%2F%2Fsubstack.com%2Fo%2Fabc.gif';
  assert.deepStrictEqual(vendors(`<img src="${url}" width="600">`), ['Substack']);
});

test('domains are matched from their start', () => {
  assert.ok(!compileRule('t.signaux').regex.test('https://cat.signaux.example/'));
  assert.ok(compileRule('t.signaux').regex.test('https://t.signauxtrois.com/e1t/o/'));
  assert.ok(!compileRule('bl-1.com').regex.test('https://bl-1xcom.example/a'));
  assert.ok(!compileRule('bl-1.com').regex.test('https://notbl-1.com/a'));
  assert.ok(compileRule('.user.com/emails/open/').regex.test('https://a.user.com/emails/open/1'));
});

test('tiny and hidden images are blocked as unknown', () => {
  const samples = [
    '<img src="https://a.example/p?i=1" width="1" height="1">',
    '<img src="https://a.example/p?i=1" width=0 height=0>',
    '<img src="https://a.example/p?i=1" style="width:1px;height:1px">',
    '<img src="https://a.example/p?i=1" style="WIDTH: 1px !important; max-height:0px">',
    '<img src="https://a.example/p?i=1" width="1">',
    '<img src="https://a.example/p?i=1" style="display:none">',
    '<img src="https://a.example/p?i=1" style="visibility: hidden">',
    '<img src="https://a.example/p?i=1" style="opacity:0">',
    '<img src="//a.example/p?i=1" width="1" height="1">',
    '<input type="image" src="https://a.example/p?i=1" width="1" height="1">',
    '<img srcset="https://a.example/p?i=1 1x, https://a.example/p?i=2 2x" width="1" height="1">',
    '<div style="width:1px;height:1px;background:url(https://a.example/p?i=1)"></div>',
  ];
  for (const html of samples) {
    const { blocked, html: out } = run(html);
    assert.deepStrictEqual(blocked, [{ vendor: null, host: 'a.example' }], html);
    assert.ok(!out.includes('a.example'), out);
  }
});

test('the heuristics can be turned off, known trackers stay blocked', () => {
  const off = { heuristics: false };
  assert.deepStrictEqual(vendors('<img src="https://a.example/p" width="1" height="1">', off), []);
  assert.deepStrictEqual(vendors('<img src="https://substack.com/o/a" width="1">', off), [
    'Substack',
  ]);
  assert.deepStrictEqual(
    vendors('<img src="https://mail.shop.example/open.gif" width="1" height="1">', off),
    [null]
  );
});

test('content images are kept', () => {
  const samples = [
    // Same path shape as a Sendy tracker, but a Shopify theme's logo.
    '<img src="https://cdn.shop.example/s/files/1/0001/t/12/assets/logo.png">',
    '<img src="https://cdn.shop.example/s/files/1/0001/t/12/assets/hero" alt="Winter sale">',
    '<img src="https://cdn.shop.example/t/12/assets/hero" width="600">',
    // Separators and decorations.
    '<img src="https://a.example/line.png" width="600" height="1">',
    '<img src="https://a.example/line.png" width="2" height="40">',
    '<img src="https://a.example/line.png" width="100%" height="2">',
    // Mobile version, shown by a media query.
    '<style>@media (max-width:600px){.m{display:block !important}}</style><img class="m" src="https://a.example/m.png" style="display:none">',
    '<img src="https://a.example/m.png" width="320" height="200" style="display:none">',
    '<img src="https://a.example/m.png" style="max-width:100%;border:0;line-height:0">',
    '<td background="https://a.example/bg.png">x</td>',
    '<div style="background-image:url(https://a.example/bg.png)">x</div>',
    // A picture hosted on a domain that also tracks.
    '<img src="https://images.selligent.com/hero.png" width="600" height="200">',
  ];
  for (const html of samples) {
    const { blocked, html: out } = run(html);
    assert.deepStrictEqual(blocked, [], html);
    assert.strictEqual(out, html);
  }
});

test('layout spacers are removed without being counted', () => {
  const { blocked, html } = run('<img src="https://a.example/img/spacer.gif" width="1" height="1">');
  assert.deepStrictEqual(blocked, []);
  assert.strictEqual(html, '');
  assert.strictEqual(
    run('<img src="https://a.example/img/spacer.gif?u=42" width="1" height="1">').blocked.length,
    1
  );
});

test('backgrounds, style sheets and other tags', () => {
  const url = 'https://substack.com/o/a.gif';
  const samples = [
    `<table background="${url}"><tbody><tr><td>x</td></tr></tbody></table>`,
    `<div style="color:red;background:url('${url}')">x</div>`,
    `<div style='background:url("${url}")'>x</div>`,
    `<style>@media print { p { background: url(${url}) } }</style><p>x</p>`,
    `<style>@font-face { font-family: a; src: url("${url}") }</style><p>x</p>`,
    `<video poster="${url}"></video><p>x</p>`,
    `<picture><source srcset="${url} 2x"><img src="https://a.example/x.png"></picture><p>x</p>`,
  ];
  for (const html of samples) {
    const { blocked, html: out } = run(html);
    assert.deepStrictEqual(blocked, [{ vendor: 'Substack', host: 'substack.com' }], html);
    assert.ok(!out.includes('substack'), out);
    assert.ok(out.includes('x</'), 'the text is kept');
  }
  assert.ok(run(samples[1]).html.includes('color:red'));
});

test('style sheets stay in place when a message is rewritten', () => {
  const { html } = run('<style>p{color:red}</style><p>x</p><img src="https://substack.com/o/a">');
  assert.strictEqual(html, '<style>p{color:red}</style><p>x</p>');
});

test('Mailspring read receipts are left alone unless asked otherwise', () => {
  for (const url of [
    'https://link.getmailspring.com/open/ABC/def?me=1',
    'https://link.getmailspring.com/o/eyJhIjoxfQ.png',
  ]) {
    const html = `<img class="mailspring-open" width="0" height="0" style="border:0;width:0;height:0" src="${url}">`;
    assert.strictEqual(run(html).html, html);
    assert.deepStrictEqual(vendors(html, { blockMailspringReceipts: true }), ['Mailspring']);
  }
  const lookalike = '<img width="1" height="1" src="https://getmailspring.com.evil.example/open/1">';
  assert.deepStrictEqual(vendors(lookalike), [null]);
});

test('the same address is counted once', () => {
  const img = '<img src="https://substack.com/o/a" width="1" height="1">';
  assert.strictEqual(run(img + img).blocked.length, 1);
});

test('summary', () => {
  const b = (vendor) => ({ vendor, host: 'h' });
  assert.deepStrictEqual(summarize([b('A'), b(null), b('B'), b('A'), b(null)]), {
    vendors: ['A', 'B'],
    unknown: 2,
  });
});

test('appearance reads attributes and styles', () => {
  const of = (html) => appearance(parse(html).body.firstElementChild);
  assert.ok(of('<img width="1" height="1" style="width:200px;height:90px">').visible);
  assert.ok(of('<img width="200" height="90" style="width:1px;height:1px">').tiny);
  assert.ok(!of('<img width="50%">').sized);
  assert.ok(of('<img hidden>').hidden);
});

test('links lose their tracking parameters only', () => {
  const same = [
    'https://a.example/x',
    'https://a.example/x?id=3#utm_source=y',
    'mailto:a@b.example?subject=utm_source=1',
    'https://a.example/unsubscribe?u=1&utm_source=x',
    'https://a.example/f?utm_source=x&signature=abc',
    'https://a.example/f?utm_source=x&X-Amz-Date=1',
    '#top',
  ];
  for (const href of same) assert.strictEqual(cleanLink(href), href);
  assert.strictEqual(
    cleanLink('https://a.example/x?utm_source=n&id=3&UTM_Medium=e&q=a%20b+c&mc_eid=9#part'),
    'https://a.example/x?id=3&q=a%20b+c#part'
  );
  assert.strictEqual(cleanLink('https://a.example/x?utm_source=n'), 'https://a.example/x');
  const { html, cleanedLinks } = run('<a href="https://a.example/?utm_id=1&amp;b=2">x</a>', {
    cleanLinks: true,
  });
  assert.strictEqual(html, '<a href="https://a.example/?b=2">x</a>');
  assert.strictEqual(cleanedLinks, 1);
});

test('broken markup does not throw', () => {
  for (const html of [
    '<img src="https://substack.com/o/a" width="1"',
    '<img src="https://%E0%A4%A/%2f" width="1" height="1">',
    '<style>a{background:url(https://substack.com/o/a',
    '</body></html><img src="https://substack.com/o/a">',
    '<html><head><style>p{}</style></head><body bgcolor="#fff"><img src="https://substack.com/o/a"></body></html>',
  ]) {
    assert.doesNotThrow(() => run(html), html);
  }
});

test('a large message is processed quickly', () => {
  const row = '<tr><td style="padding:4px"><img src="https://img.example/p/1.jpg" width="80" height="80"><a href="https://a.example/?utm_source=x">x</a></td></tr>';
  const html = `<table>${row.repeat(1500)}</table>`;
  const doc = parse(`<body>${html}`);
  const start = process.hrtime.bigint();
  analyze(html, { rules, parse: () => doc, heuristics: true, blockMailspringReceipts: false, cleanLinks: true });
  const ms = Number(process.hrtime.bigint() - start) / 1e6;
  assert.ok(ms < 6000, `${Math.round(ms)} ms`);
});
