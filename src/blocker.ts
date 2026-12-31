import { MessageBodyProcessor } from 'mailspring-exports';
import { Analysis, BlockedTracker, analyze } from './detector';
import { RuleSet } from './rules';
import { CONFIG_ROOT, setSetting, setting } from './settings';

// eslint-disable-next-line @typescript-eslint/no-var-requires
const LIST = require('../data/trackers.json');

export interface MessageReport {
  blocked: BlockedTracker[];
  // Why nothing was blocked although something would have been.
  allowed: 'message' | 'sender' | null;
}

const MAX_REPORTS = 500;

let rules: RuleSet | null = null;
let parser: DOMParser | null = null;
const reports = new Map<string, MessageReport>();
const allowedMessages = new Set<string>();
const listeners = new Set<() => void>();

export function listInfo() {
  const vendors = Object.keys(LIST.vendors);
  return {
    vendors: vendors.length,
    rules: vendors.reduce((n, v) => n + LIST.vendors[v].length, 0),
    date: LIST.date as string,
  };
}

function run(html: string, { cleanLinks }: { cleanLinks: boolean }): Analysis {
  rules = rules || new RuleSet(LIST);
  parser = parser || new DOMParser();
  return analyze(html, {
    rules,
    parse: (source) => parser.parseFromString(source, 'text/html'),
    heuristics: setting('heuristics'),
    blockMailspringReceipts: setting('blockMailspringReceipts'),
    cleanLinks,
  });
}

export function senderOf(message: any): string {
  const from = message && message.from && message.from[0];
  return ((from && from.email) || '').trim().toLowerCase();
}

function allowance(message: any): MessageReport['allowed'] {
  if (allowedMessages.has(message.id)) return 'message';
  if (setting('allowedSenders').includes(senderOf(message))) return 'sender';
  return null;
}

function remember(id: string, report: MessageReport) {
  if (!id) return;
  reports.delete(id);
  reports.set(id, report);
  if (reports.size > MAX_REPORTS) reports.delete(reports.keys().next().value);
  // Bodies are processed while messages render: tell the header afterwards.
  setTimeout(() => listeners.forEach((l) => l()), 0);
}

/** Removes the trackers from the body of a message about to be displayed. */
export function filterMessage(message: any) {
  if (!setting('enabled') || typeof message.body !== 'string') {
    if (reports.has(message.id)) remember(message.id, { blocked: [], allowed: null });
    return;
  }
  const result = run(message.body, { cleanLinks: setting('cleanLinks') });
  const allowed = allowance(message);
  if (!allowed) message.body = result.html;
  remember(message.id, { blocked: result.blocked, allowed });
}

/**
 * Removes the trackers from the message quoted in a reply or a forward. Its links are left as they
 * were received: they are someone else's words, passed on to other people.
 */
export function filterDraft(draft: any) {
  if (!setting('enabled') || typeof draft.body !== 'string') return;
  const result = run(draft.body, { cleanLinks: false });
  if (result.blocked.length) draft.body = result.html;
}

export function reportFor(id: string): MessageReport | null {
  return reports.get(id) || null;
}

export function onReportsChanged(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

// Mailspring keeps the processed bodies: this makes it run the filter again on open messages.
export function refreshMessages() {
  MessageBodyProcessor.resetCache();
}

export function allowMessage(id: string) {
  allowedMessages.add(id);
  refreshMessages();
}

export function allowSender(email: string) {
  if (!email) return;
  setSetting('allowedSenders', Array.from(new Set([...setting('allowedSenders'), email])).sort());
}

export function disallowSender(email: string) {
  setSetting(
    'allowedSenders',
    setting('allowedSenders').filter((e) => e !== email)
  );
}

export function blockAgain(message: any) {
  allowedMessages.delete(message.id);
  const sender = senderOf(message);
  if (setting('allowedSenders').includes(sender)) disallowSender(sender);
  else refreshMessages();
}

let configSubscription: any = null;

export function start() {
  configSubscription = AppEnv.config.onDidChange(CONFIG_ROOT, refreshMessages);
  refreshMessages();
}

export function stop() {
  if (configSubscription) configSubscription.dispose();
  configSubscription = null;
  reports.clear();
  allowedMessages.clear();
  refreshMessages();
}
