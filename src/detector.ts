import { cleanLink } from './links';
import { RuleSet } from './rules';

// Finds trackers in the HTML of a message. Works on a parsed document that is never displayed,
// so nothing is fetched while looking.

export interface BlockedTracker {
  // Name from the list, or null when only the shape of the image gave it away.
  vendor: string | null;
  host: string;
}

export interface Analysis {
  html: string;
  blocked: BlockedTracker[];
  cleanedLinks: number;
}

export interface AnalysisOptions {
  rules: RuleSet;
  parse: (html: string) => Document;
  // Mailspring's own read receipts: left alone unless the user asks otherwise.
  blockMailspringReceipts: boolean;
  // Remove tiny and hidden images that are not on the list.
  heuristics: boolean;
  cleanLinks: boolean;
}

const MAILSPRING_RECEIPT = /^https?:\/\/([a-z0-9-]+\.)*getmailspring\.com\/(open|o)\//i;
// Transparent images used for layout. They are removed too, but they are not worth a warning.
const SPACER = /\/(spacer|blank|clear|transparent|trans|dot|pixel_trans|shim)[a-z0-9_-]*\.(gif|png)$/i;
const PICTURE_FILE = /\.(png|jpe?g|webp|svg|bmp|avif)(\?|#|$)/i;
const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]*))\s*\)/gi;
const EMPTY_CSS_URL = 'url("data:,")';

const TINY = 2;
const VISIBLE = 20;

export function isRemote(url: string): boolean {
  return /^(https?:)?\/\//i.test(url);
}

export function hostOf(url: string): string {
  const m = /^(?:https?:)?\/\/(?:[^/?#@]*@)?([^/?#:]+)/i.exec(url);
  return m ? m[1].toLowerCase() : '';
}

/** Declarations of a style attribute, lowercase, the last one winning like in CSS. */
export function parseStyle(style: string | null): { [property: string]: string } {
  const out: { [property: string]: string } = {};
  for (const part of (style || '').split(/;(?![^(]*\))/)) {
    const colon = part.indexOf(':');
    if (colon < 0) continue;
    const name = part.slice(0, colon).trim().toLowerCase();
    const value = part.slice(colon + 1).replace(/!important/i, '').trim().toLowerCase();
    if (name) out[name] = value;
  }
  return out;
}

function pixels(value: string | null | undefined): number | null {
  const m = /^\s*(\d*\.?\d+)\s*(px)?\s*$/i.exec(value || '');
  return m ? parseFloat(m[1]) : null;
}

interface Appearance {
  tiny: boolean;
  hidden: boolean;
  visible: boolean;
  sized: boolean;
}

function smallest(...values: (number | null)[]): number | null {
  const known = values.filter((v) => v !== null) as number[];
  return known.length ? Math.min(...known) : null;
}

export function appearance(el: Element): Appearance {
  const style = parseStyle(el.getAttribute('style'));
  // CSS wins over the attributes, and a maximum caps both.
  const side = (name: 'width' | 'height') => {
    const own = pixels(style[name]);
    const fromAttribute = style[name] === undefined ? pixels(el.getAttribute(name)) : null;
    return smallest(own !== null ? own : fromAttribute, pixels(style[`max-${name}`]));
  };
  const width = side('width');
  const height = side('height');

  // With one side known, the other follows the image's proportions. Only 0 or 1 is conclusive:
  // a 2 px rule between two sections is a common decoration.
  const tiny =
    width !== null && height !== null
      ? (width <= TINY && height <= TINY) || width === 0 || height === 0
      : (width !== null && width <= 1) || (height !== null && height <= 1);
  const visible =
    !tiny && (width === null || width >= VISIBLE) && (height === null || height >= VISIBLE);
  const opacity = style.opacity !== undefined ? parseFloat(style.opacity) : 1;
  const hidden =
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    opacity === 0 ||
    el.hasAttribute('hidden');
  const sized = width !== null || height !== null;
  return { tiny, hidden, visible: visible && sized, sized };
}

// Responsive emails keep a second version of an image hidden until a media query shows it.
function isResponsiveVariant(el: Element, look: Appearance, css: string): boolean {
  if (look.tiny) return false;
  if (look.visible) return true;
  const names = [...(el.getAttribute('class') || '').split(/\s+/), el.getAttribute('id') || ''];
  return names.some((n) => n.length > 0 && css.includes(n));
}

/** Addresses fetched when the element is displayed, except the ones in its style. */
function addressesOf(el: Element): string[] {
  const out: string[] = [];
  const add = (value: string | null) => {
    const url = (value || '').trim();
    if (isRemote(url)) out.push(url);
  };
  add(el.getAttribute('src'));
  add(el.getAttribute('background'));
  add(el.getAttribute('poster'));
  for (const candidate of (el.getAttribute('srcset') || '').split(/,\s+|\s+\d*\.?\d+[wx]\s*,?/)) {
    add(candidate);
  }
  return out;
}

export function analyze(html: string, options: AnalysisOptions): Analysis {
  const { rules, heuristics } = options;
  const unchanged: Analysis = { html, blocked: [], cleanedLinks: 0 };
  if (!html || !/https?:|\/\//i.test(html)) return unchanged;

  // Opening the body first keeps <style> blocks where they were instead of moving them to <head>.
  const doc = options.parse(`<!DOCTYPE html><html><head></head><body>${html}`);
  if (!doc || !doc.body) return unchanged;

  const blocked: BlockedTracker[] = [];
  const seen = new Set<string>();
  let changed = false;

  const report = (vendor: string | null, url: string) => {
    changed = true;
    if (vendor === null && SPACER.test(url.split(/[?#]/)[0]) && !url.includes('?')) return;
    if (seen.has(url)) return;
    seen.add(url);
    blocked.push({ vendor, host: hostOf(url) });
  };

  // Blocks an address known for tracking whatever the element looks like. `look` is missing for
  // backgrounds, which have no size of their own.
  const verdict = (url: string, look: Appearance | null, altText: string): string | null | false => {
    if (MAILSPRING_RECEIPT.test(url)) {
      return options.blockMailspringReceipts ? 'Mailspring' : false;
    }
    const match = rules.match(url);
    if (match && match.strength === 'url') return match.vendor;
    if (match && match.strength === 'host' && !(look && look.visible)) return match.vendor;
    if (!look) return false;
    if (heuristics && (look.tiny || look.hidden)) return match ? match.vendor : null;
    if (match && match.strength === 'path') {
      if (look.tiny || look.hidden) return match.vendor;
      if (!look.sized && !altText && !PICTURE_FILE.test(url)) return match.vendor;
    }
    return false;
  };

  const css = Array.from(doc.querySelectorAll('style'))
    .map((s) => s.textContent || '')
    .join('\n');

  for (const el of Array.from(doc.querySelectorAll('[src],[srcset],[poster],[background]'))) {
    const isImage = /^(img|input|image)$/i.test(el.tagName);
    let look: Appearance | null = null;
    if (isImage) {
      look = appearance(el);
      if (look.hidden && isResponsiveVariant(el, look, css)) look = { ...look, hidden: false };
    }
    const alt = (el.getAttribute('alt') || '').trim();
    for (const url of addressesOf(el)) {
      const vendor = verdict(url, look, alt);
      if (vendor === false) continue;
      report(vendor, url);
      if (isImage || el.tagName === 'SOURCE') {
        el.remove();
      } else {
        for (const name of ['src', 'srcset', 'poster', 'background']) el.removeAttribute(name);
      }
      break;
    }
  }

  const filterCss = (text: string, look: Appearance | null) =>
    text.replace(CSS_URL, (whole, a, b, c) => {
      const url = (a || b || c || '').trim();
      if (!isRemote(url)) return whole;
      const vendor = verdict(url, look, '');
      if (vendor === false) return whole;
      report(vendor, url);
      return EMPTY_CSS_URL;
    });

  for (const el of Array.from(doc.querySelectorAll('[style]'))) {
    const style = el.getAttribute('style') || '';
    if (!/url\(/i.test(style)) continue;
    const look = appearance(el);
    // A hidden block with a background is usually a mobile version: only its size counts.
    const next = filterCss(style, look.tiny ? { ...look, hidden: false } : null);
    // Double quotes would be fine in the DOM, but single quotes keep the source readable.
    if (next !== style) el.setAttribute('style', next.split(EMPTY_CSS_URL).join("url('data:,')"));
  }
  for (const el of Array.from(doc.querySelectorAll('style'))) {
    const text = el.textContent || '';
    const next = filterCss(text, null);
    if (next !== text) el.textContent = next;
  }

  let cleanedLinks = 0;
  if (options.cleanLinks) {
    for (const el of Array.from(doc.querySelectorAll('a[href],area[href]'))) {
      const href = el.getAttribute('href') || '';
      const next = cleanLink(href);
      if (next !== href) {
        el.setAttribute('href', next);
        cleanedLinks += 1;
      }
    }
  }

  // Untouched messages keep their exact source.
  if (!changed && !cleanedLinks) return unchanged;
  return { html: doc.body.innerHTML, blocked, cleanedLinks };
}

/** One line per service and domain, with the number of trackers it had. */
export function groupByHost(blocked: BlockedTracker[]): (BlockedTracker & { count: number })[] {
  const groups = new Map<string, BlockedTracker & { count: number }>();
  for (const tracker of blocked) {
    const key = `${tracker.vendor}\n${tracker.host}`;
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { ...tracker, count: 1 });
  }
  return Array.from(groups.values());
}

/** Trackers grouped for display: named vendors in order of appearance, then the unknown ones. */
export function summarize(blocked: BlockedTracker[]): { vendors: string[]; unknown: number } {
  const vendors: string[] = [];
  let unknown = 0;
  for (const { vendor } of blocked) {
    if (vendor === null) unknown += 1;
    else if (!vendors.includes(vendor)) vendors.push(vendor);
  }
  return { vendors, unknown };
}
