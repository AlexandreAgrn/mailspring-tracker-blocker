// Compiles the tracker list (data/trackers.json) and matches URLs against it.

export interface TrackerList {
  vendors: { [vendor: string]: string[] };
}

export interface RuleMatch {
  vendor: string;
  // 'url': a known tracking address. 'host': a domain used for tracking, with no path in the
  // rule, so a picture that is plainly visible is left alone. 'path': only the shape of the path
  // is known ("/open.gif"), which ordinary images can share, so it needs a second sign.
  strength: 'url' | 'host' | 'path';
}

interface CompiledRule extends RuleMatch {
  regex: RegExp;
}

const FILE_EXTENSION = /\.(php|ashx|aspx|asp|dll|html?|gif|png|jpe?g)/i;

/** True when the rule starts with a domain, even one with a pattern in it ("cmail[0-9].com/t/"). */
export function startsWithHost(rule: string): boolean {
  if (!/^\.?[a-z0-9]/i.test(rule)) return false;
  const host = rule.split('/')[0];
  return host.includes('.') && !FILE_EXTENSION.test(host);
}

// The list leaves dots unescaped. In the domain that matters: "t.co" must not match "taco".
// A dot followed by a quantifier is a real wildcard and is kept.
function escapeHostDots(host: string): string {
  return host.replace(/(^|[^\\])\.(?![*+?])/g, '$1\\.');
}

export function compileRule(rule: string): { regex: RegExp; strength: RuleMatch['strength'] } {
  if (!startsWithHost(rule)) return { regex: new RegExp(rule, 'i'), strength: 'path' };
  const clean = rule.replace(/^\./, '');
  const slash = clean.indexOf('/');
  const host = slash < 0 ? clean : clean.slice(0, slash);
  const rest = slash < 0 ? '' : clean.slice(slash);
  // The domain starts right after the scheme, after a subdomain, or inside a proxied URL.
  return {
    regex: new RegExp(`(?:^|[/.@=])${escapeHostDots(host)}${rest}`, 'i'),
    strength: rest.length > 1 ? 'url' : 'host',
  };
}

const ORDER = { url: 0, host: 1, path: 2 };

export class RuleSet {
  private rules: CompiledRule[] = [];

  constructor(list: TrackerList) {
    for (const vendor of Object.keys(list.vendors)) {
      for (const rule of list.vendors[vendor]) this.rules.push({ vendor, ...compileRule(rule) });
    }
    // Most reliable rules first, so the vendor's name comes from the best match.
    this.rules.sort((a, b) => ORDER[a.strength] - ORDER[b.strength]);
  }

  get size() {
    return this.rules.length;
  }

  match(url: string): RuleMatch | null {
    const candidates = [url];
    // Image proxies carry the original address percent-encoded.
    if (/%2f/i.test(url)) {
      try {
        candidates.push(decodeURIComponent(url));
      } catch (err) {
        // Not valid percent-encoding: the raw URL is enough.
      }
    }
    for (const { regex, vendor, strength } of this.rules) {
      if (candidates.some((c) => regex.test(c))) return { vendor, strength };
    }
    return null;
  }
}
