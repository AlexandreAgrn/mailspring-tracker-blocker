"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = BlockedHeader;
const mailspring_exports_1 = require("mailspring-exports");
const blocker_1 = require("../blocker");
const detector_1 = require("../detector");
const settings_1 = require("../settings");
const icon_1 = require("./icon");
const { useEffect, useState } = mailspring_exports_1.React;
const MAX_NAMES = 3;
function describe(blocked) {
    const { vendors, unknown } = (0, detector_1.summarize)(blocked);
    const names = vendors.slice(0, MAX_NAMES);
    if (vendors.length > MAX_NAMES)
        names.push(`+${vendors.length - MAX_NAMES}`);
    if (unknown)
        names.push(unknown === 1 ? (0, settings_1.t)('oneUnknown') : (0, settings_1.t)('unknown', String(unknown)));
    return names.join(', ');
}
/** Line above the body of a message (role "message:BodyHeader"). */
function BlockedHeader({ message }) {
    const [, setTick] = useState(0);
    const [open, setOpen] = useState(false);
    useEffect(() => (0, blocker_1.onReportsChanged)(() => setTick((x) => x + 1)), []);
    useEffect(() => setOpen(false), [message && message.id]);
    const report = message && !message.draft ? (0, blocker_1.reportFor)(message.id) : null;
    if (!report || !report.blocked.length || !(0, settings_1.setting)('showHeader'))
        return null;
    const sender = (0, blocker_1.senderOf)(message);
    if (report.allowed) {
        return (mailspring_exports_1.React.createElement("div", { className: "tracker-blocker-header is-allowed" },
            mailspring_exports_1.React.createElement(icon_1.ShieldIcon, null),
            mailspring_exports_1.React.createElement("span", { className: "tracker-blocker-text" }, report.allowed === 'sender' ? (0, settings_1.t)('allowedSender', sender) : (0, settings_1.t)('allowedMessage')),
            mailspring_exports_1.React.createElement("a", { role: "button", onClick: () => (0, blocker_1.blockAgain)(message) }, (0, settings_1.t)('blockAgain'))));
    }
    const count = report.blocked.length;
    return (mailspring_exports_1.React.createElement("div", { className: "tracker-blocker-header" },
        mailspring_exports_1.React.createElement(icon_1.ShieldIcon, null),
        mailspring_exports_1.React.createElement("span", { className: "tracker-blocker-text" },
            mailspring_exports_1.React.createElement("strong", null, count === 1 ? (0, settings_1.t)('oneTracker') : (0, settings_1.t)('trackers', String(count))),
            (0, settings_1.t)('colon'),
            describe(report.blocked)),
        mailspring_exports_1.React.createElement("a", { role: "button", "aria-expanded": open, onClick: () => setOpen(!open) }, (0, settings_1.t)('details')),
        open && (mailspring_exports_1.React.createElement("div", { className: "tracker-blocker-details" },
            mailspring_exports_1.React.createElement("ul", null, (0, detector_1.groupByHost)(report.blocked).map(({ vendor, host, count: times }) => (mailspring_exports_1.React.createElement("li", { key: `${vendor} ${host}` },
                mailspring_exports_1.React.createElement("span", null, vendor || (0, settings_1.t)('unknownName')),
                " ",
                mailspring_exports_1.React.createElement("code", null, times > 1 ? `${host} (${times})` : host))))),
            mailspring_exports_1.React.createElement("div", { className: "tracker-blocker-actions" },
                mailspring_exports_1.React.createElement("a", { role: "button", onClick: () => (0, blocker_1.allowMessage)(message.id) }, (0, settings_1.t)('allowOnce')),
                sender && (mailspring_exports_1.React.createElement("a", { role: "button", title: sender, onClick: () => (0, blocker_1.allowSender)(sender) }, (0, settings_1.t)('allowSender', sender))))))));
}
BlockedHeader.displayName = 'TrackerBlockerHeader';
