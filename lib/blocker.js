"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listInfo = listInfo;
exports.senderOf = senderOf;
exports.filterMessage = filterMessage;
exports.filterDraft = filterDraft;
exports.reportFor = reportFor;
exports.onReportsChanged = onReportsChanged;
exports.refreshMessages = refreshMessages;
exports.allowMessage = allowMessage;
exports.allowSender = allowSender;
exports.disallowSender = disallowSender;
exports.blockAgain = blockAgain;
exports.start = start;
exports.stop = stop;
const mailspring_exports_1 = require("mailspring-exports");
const detector_1 = require("./detector");
const rules_1 = require("./rules");
const settings_1 = require("./settings");
// eslint-disable-next-line @typescript-eslint/no-var-requires
const LIST = require('../data/trackers.json');
const MAX_REPORTS = 500;
let rules = null;
let parser = null;
const reports = new Map();
const allowedMessages = new Set();
const listeners = new Set();
function listInfo() {
    const vendors = Object.keys(LIST.vendors);
    return {
        vendors: vendors.length,
        rules: vendors.reduce((n, v) => n + LIST.vendors[v].length, 0),
        date: LIST.date,
    };
}
function run(html, { cleanLinks }) {
    rules = rules || new rules_1.RuleSet(LIST);
    parser = parser || new DOMParser();
    return (0, detector_1.analyze)(html, {
        rules,
        parse: (source) => parser.parseFromString(source, 'text/html'),
        heuristics: (0, settings_1.setting)('heuristics'),
        blockMailspringReceipts: (0, settings_1.setting)('blockMailspringReceipts'),
        cleanLinks,
    });
}
function senderOf(message) {
    const from = message && message.from && message.from[0];
    return ((from && from.email) || '').trim().toLowerCase();
}
function allowance(message) {
    if (allowedMessages.has(message.id))
        return 'message';
    if ((0, settings_1.setting)('allowedSenders').includes(senderOf(message)))
        return 'sender';
    return null;
}
function remember(id, report) {
    if (!id)
        return;
    reports.delete(id);
    reports.set(id, report);
    if (reports.size > MAX_REPORTS)
        reports.delete(reports.keys().next().value);
    // Bodies are processed while messages render: tell the header afterwards.
    setTimeout(() => listeners.forEach((l) => l()), 0);
}
/** Removes the trackers from the body of a message about to be displayed. */
function filterMessage(message) {
    if (!(0, settings_1.setting)('enabled') || typeof message.body !== 'string') {
        if (reports.has(message.id))
            remember(message.id, { blocked: [], allowed: null });
        return;
    }
    const result = run(message.body, { cleanLinks: (0, settings_1.setting)('cleanLinks') });
    const allowed = allowance(message);
    if (!allowed)
        message.body = result.html;
    remember(message.id, { blocked: result.blocked, allowed });
}
/**
 * Removes the trackers from the message quoted in a reply or a forward. Its links are left as they
 * were received: they are someone else's words, passed on to other people.
 */
function filterDraft(draft) {
    if (!(0, settings_1.setting)('enabled') || typeof draft.body !== 'string')
        return;
    const result = run(draft.body, { cleanLinks: false });
    if (result.blocked.length)
        draft.body = result.html;
}
function reportFor(id) {
    return reports.get(id) || null;
}
function onReportsChanged(callback) {
    listeners.add(callback);
    return () => {
        listeners.delete(callback);
    };
}
// Mailspring keeps the processed bodies: this makes it run the filter again on open messages.
function refreshMessages() {
    mailspring_exports_1.MessageBodyProcessor.resetCache();
}
function allowMessage(id) {
    allowedMessages.add(id);
    refreshMessages();
}
function allowSender(email) {
    if (!email)
        return;
    (0, settings_1.setSetting)('allowedSenders', Array.from(new Set([...(0, settings_1.setting)('allowedSenders'), email])).sort());
}
function disallowSender(email) {
    (0, settings_1.setSetting)('allowedSenders', (0, settings_1.setting)('allowedSenders').filter((e) => e !== email));
}
function blockAgain(message) {
    allowedMessages.delete(message.id);
    const sender = senderOf(message);
    if ((0, settings_1.setting)('allowedSenders').includes(sender))
        disallowSender(sender);
    else
        refreshMessages();
}
let configSubscription = null;
function start() {
    configSubscription = AppEnv.config.onDidChange(settings_1.CONFIG_ROOT, refreshMessages);
    refreshMessages();
}
function stop() {
    if (configSubscription)
        configSubscription.dispose();
    configSubscription = null;
    reports.clear();
    allowedMessages.clear();
    refreshMessages();
}
