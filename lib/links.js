"use strict";
// Removes known tracking parameters from links. Redirects are left as they are: unwrapping them
// would mean guessing, or asking the tracker.
Object.defineProperty(exports, "__esModule", { value: true });
exports.cleanLink = cleanLink;
const EXACT = new Set([
    '__hsfp',
    '__hssc',
    '__hstc',
    '_hsenc',
    '_hsmi',
    '_openstat',
    'dclid',
    'fbclid',
    'gbraid',
    'gclid',
    'hsctatracking',
    'igshid',
    'mc_cid',
    'mc_eid',
    'msclkid',
    'oly_anon_id',
    'oly_enc_id',
    'rb_clickid',
    'twclid',
    'vero_conv',
    'vero_id',
    'wbraid',
    'wickedid',
    'yclid',
]);
const PREFIXES = ['utm_', 'mtm_', 'pk_'];
// Links whose parameters may identify a request rather than a campaign.
const UNSUBSCRIBE = /unsub|opt-?out|preference|d[ée]sabo|d[ée]sinscri|abmeld|darse-?de-?baja/i;
const SIGNED = /^(sig|sign|signature|hmac|hash|token|expires|x-amz-.*|x-goog-.*)$/i;
function parameterName(pair) {
    const raw = pair.split('=')[0];
    try {
        return decodeURIComponent(raw).toLowerCase();
    }
    catch (err) {
        return raw.toLowerCase();
    }
}
function isTracking(name) {
    return EXACT.has(name) || PREFIXES.some((p) => name.startsWith(p));
}
/** The link without its tracking parameters, or the same string when there is nothing to do. */
function cleanLink(href) {
    if (!/^https?:\/\//i.test(href))
        return href;
    const hashAt = href.indexOf('#');
    const fragment = hashAt < 0 ? '' : href.slice(hashAt);
    const address = hashAt < 0 ? href : href.slice(0, hashAt);
    const queryAt = address.indexOf('?');
    if (queryAt < 0)
        return href;
    const pairs = address.slice(queryAt + 1).split('&');
    const names = pairs.map(parameterName);
    if (!names.some(isTracking))
        return href;
    // A signed URL stops working when its query changes.
    if (names.some((n) => SIGNED.test(n)) || UNSUBSCRIBE.test(address))
        return href;
    const kept = pairs.filter((_, i) => !isTracking(names[i]));
    return address.slice(0, queryAt) + (kept.length ? `?${kept.join('&')}` : '') + fragment;
}
