"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CONFIG_ROOT = exports.DEFAULTS = void 0;
exports.setting = setting;
exports.setSetting = setSetting;
exports.language = language;
exports.t = t;
const mailspring_exports_1 = require("mailspring-exports");
// Settings live in Mailspring's config.json under "tracker-blocker", and are edited in
// Preferences > Tracker Blocker.
exports.DEFAULTS = {
    enabled: true,
    // Tiny and hidden images that are not on the list.
    heuristics: true,
    // The line above the message that says what was blocked.
    showHeader: true,
    // Mailspring's own read receipts are part of Mailspring Pro: exempt unless asked otherwise.
    blockMailspringReceipts: false,
    // Removes utm_* and similar parameters from links.
    cleanLinks: false,
    // Lowercase addresses whose trackers are allowed.
    allowedSenders: [],
};
exports.CONFIG_ROOT = 'tracker-blocker';
function setting(key) {
    try {
        const value = AppEnv.config.get(`${exports.CONFIG_ROOT}.${key}`);
        if (value === undefined || value === null)
            return exports.DEFAULTS[key];
        if (typeof value !== typeof exports.DEFAULTS[key])
            return exports.DEFAULTS[key];
        if (Array.isArray(exports.DEFAULTS[key]) !== Array.isArray(value))
            return exports.DEFAULTS[key];
        return value;
    }
    catch (err) {
        return exports.DEFAULTS[key];
    }
}
function setSetting(key, value) {
    AppEnv.config.set(`${exports.CONFIG_ROOT}.${key}`, value);
}
const STRINGS = {
    en: {
        prefsTab: 'Tracker Blocker',
        oneTracker: '1 tracker blocked',
        trackers: '%@ trackers blocked',
        colon: ': ',
        oneUnknown: '1 unknown',
        unknown: '%@ unknown',
        unknownName: 'Unknown',
        details: 'Details',
        allowOnce: 'Allow for this message',
        allowSender: 'Always allow %@',
        allowedMessage: 'Trackers are allowed in this message.',
        allowedSender: 'Trackers from %@ are allowed.',
        blockAgain: 'Block again',
        prefsBlocking: 'Received mail',
        prefsEnabled: 'Block trackers',
        prefsEnabledHint: 'Other images keep loading.',
        prefsHeuristics: 'Block unknown trackers',
        prefsHeuristicsHint: 'Removes invisible images that are not on the list of known trackers.',
        prefsHeader: 'Show what was blocked above the message',
        prefsMailspring: 'Block Mailspring read receipts too',
        prefsMailspringHint: 'Senders who use Mailspring will no longer see that you opened their mail.',
        prefsLinks: 'Links',
        prefsCleanLinks: 'Remove tracking parameters from links',
        prefsCleanLinksHint: 'For example utm_source or mc_eid. Unsubscribe links are left as they are.',
        prefsAllowed: 'Allowed senders',
        prefsAllowedNone: 'No sender is allowed to track you.',
        prefsRemove: 'Remove',
        prefsFootnote: 'Everything happens on this computer. List: MailTrackerBlocker, %1 services, %2 rules, dated %3.',
    },
    fr: {
        prefsTab: 'Bloqueur de trackers',
        oneTracker: '1 tracker bloqué',
        trackers: '%@ trackers bloqués',
        colon: ' : ',
        oneUnknown: '1 inconnu',
        unknown: '%@ inconnus',
        unknownName: 'Inconnu',
        details: 'Détails',
        allowOnce: 'Autoriser pour ce message',
        allowSender: 'Toujours autoriser %@',
        allowedMessage: 'Les trackers sont autorisés dans ce message.',
        allowedSender: 'Les trackers de %@ sont autorisés.',
        blockAgain: 'Bloquer à nouveau',
        prefsBlocking: 'Mails reçus',
        prefsEnabled: 'Bloquer les trackers',
        prefsEnabledHint: 'Les autres images continuent de se charger.',
        prefsHeuristics: 'Bloquer les trackers inconnus',
        prefsHeuristicsHint: 'Retire les images invisibles qui ne figurent pas dans la liste des trackers connus.',
        prefsHeader: 'Afficher ce qui a été bloqué au-dessus du message',
        prefsMailspring: 'Bloquer aussi les accusés de lecture Mailspring',
        prefsMailspringHint: 'Les expéditeurs qui utilisent Mailspring ne verront plus que vous avez ouvert leur mail.',
        prefsLinks: 'Liens',
        prefsCleanLinks: 'Retirer les paramètres de suivi des liens',
        prefsCleanLinksHint: 'Par exemple utm_source ou mc_eid. Les liens de désinscription ne sont pas modifiés.',
        prefsAllowed: 'Expéditeurs autorisés',
        prefsAllowedNone: "Aucun expéditeur n'est autorisé à vous suivre.",
        prefsRemove: 'Retirer',
        prefsFootnote: 'Tout se passe sur cet ordinateur. Liste : MailTrackerBlocker, %1 services, %2 règles, datée du %3.',
    },
    de: {
        prefsTab: 'Tracker-Blocker',
        oneTracker: '1 Tracker blockiert',
        trackers: '%@ Tracker blockiert',
        colon: ': ',
        oneUnknown: '1 unbekannt',
        unknown: '%@ unbekannt',
        unknownName: 'Unbekannt',
        details: 'Details',
        allowOnce: 'Für diese Nachricht erlauben',
        allowSender: '%@ immer erlauben',
        allowedMessage: 'Tracker sind in dieser Nachricht erlaubt.',
        allowedSender: 'Tracker von %@ sind erlaubt.',
        blockAgain: 'Wieder blockieren',
        prefsBlocking: 'Empfangene E-Mails',
        prefsEnabled: 'Tracker blockieren',
        prefsEnabledHint: 'Andere Bilder werden weiterhin geladen.',
        prefsHeuristics: 'Unbekannte Tracker blockieren',
        prefsHeuristicsHint: 'Entfernt unsichtbare Bilder, die nicht auf der Liste bekannter Tracker stehen.',
        prefsHeader: 'Über der Nachricht anzeigen, was blockiert wurde',
        prefsMailspring: 'Auch Lesebestätigungen von Mailspring blockieren',
        prefsMailspringHint: 'Absender, die Mailspring nutzen, sehen nicht mehr, dass Sie ihre E-Mail geöffnet haben.',
        prefsLinks: 'Links',
        prefsCleanLinks: 'Tracking-Parameter aus Links entfernen',
        prefsCleanLinksHint: 'Zum Beispiel utm_source oder mc_eid. Abmeldelinks bleiben unverändert.',
        prefsAllowed: 'Erlaubte Absender',
        prefsAllowedNone: 'Kein Absender darf Sie verfolgen.',
        prefsRemove: 'Entfernen',
        prefsFootnote: 'Alles geschieht auf diesem Computer. Liste: MailTrackerBlocker, %1 Dienste, %2 Regeln, Stand %3.',
    },
};
function language() {
    let locale = '';
    try {
        locale = (0, mailspring_exports_1.getCurrentLocale)() || '';
    }
    catch (err) {
        locale = '';
    }
    if (!locale && typeof navigator !== 'undefined')
        locale = navigator.language || '';
    const lang = locale.slice(0, 2).toLowerCase();
    return lang in STRINGS ? lang : 'en';
}
function t(key, sub) {
    const s = STRINGS[language()][key] || STRINGS.en[key];
    return sub === undefined ? s : s.replace('%@', () => sub);
}
