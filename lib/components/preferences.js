"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = TrackerBlockerPreferences;
const mailspring_exports_1 = require("mailspring-exports");
const mailspring_component_kit_1 = require("mailspring-component-kit");
const blocker_1 = require("../blocker");
const settings_1 = require("../settings");
const { useEffect, useState } = mailspring_exports_1.React;
const Toggle = ({ name, label, hint }) => (mailspring_exports_1.React.createElement(mailspring_component_kit_1.SettingsRow, { label: label, hint: hint },
    mailspring_exports_1.React.createElement(mailspring_component_kit_1.Switch, { checked: !!(0, settings_1.setting)(name), onChange: () => (0, settings_1.setSetting)(name, !(0, settings_1.setting)(name)), label: label })));
function TrackerBlockerPreferences() {
    const [, setTick] = useState(0);
    useEffect(() => {
        const sub = AppEnv.config.onDidChange(settings_1.CONFIG_ROOT, () => setTick((x) => x + 1));
        return () => sub.dispose();
    }, []);
    const info = (0, blocker_1.listInfo)();
    const date = new Date(`${info.date}T12:00:00`).toLocaleDateString((0, settings_1.language)());
    const footnote = (0, settings_1.t)('prefsFootnote')
        .replace('%1', String(info.vendors))
        .replace('%2', String(info.rules))
        .replace('%3', date);
    const senders = (0, settings_1.setting)('allowedSenders');
    return (mailspring_exports_1.React.createElement("div", { className: "container-tracker-blocker" },
        mailspring_exports_1.React.createElement(mailspring_component_kit_1.SettingsGroup, { heading: (0, settings_1.t)('prefsBlocking'), footnote: footnote },
            mailspring_exports_1.React.createElement(Toggle, { name: "enabled", label: (0, settings_1.t)('prefsEnabled'), hint: (0, settings_1.t)('prefsEnabledHint') }),
            mailspring_exports_1.React.createElement(Toggle, { name: "heuristics", label: (0, settings_1.t)('prefsHeuristics'), hint: (0, settings_1.t)('prefsHeuristicsHint') }),
            mailspring_exports_1.React.createElement(Toggle, { name: "blockMailspringReceipts", label: (0, settings_1.t)('prefsMailspring'), hint: (0, settings_1.t)('prefsMailspringHint') }),
            mailspring_exports_1.React.createElement(Toggle, { name: "showHeader", label: (0, settings_1.t)('prefsHeader') })),
        mailspring_exports_1.React.createElement(mailspring_component_kit_1.SettingsGroup, { heading: (0, settings_1.t)('prefsLinks') },
            mailspring_exports_1.React.createElement(Toggle, { name: "cleanLinks", label: (0, settings_1.t)('prefsCleanLinks'), hint: (0, settings_1.t)('prefsCleanLinksHint') })),
        mailspring_exports_1.React.createElement(mailspring_component_kit_1.SettingsGroup, { heading: (0, settings_1.t)('prefsAllowed') },
            senders.length === 0 && mailspring_exports_1.React.createElement(mailspring_component_kit_1.SettingsRow, { label: (0, settings_1.t)('prefsAllowedNone') }),
            senders.map((email) => (mailspring_exports_1.React.createElement(mailspring_component_kit_1.SettingsRow, { key: email, label: email },
                mailspring_exports_1.React.createElement("button", { className: "btn", onClick: () => (0, blocker_1.disallowSender)(email) }, (0, settings_1.t)('prefsRemove'))))))));
}
TrackerBlockerPreferences.displayName = 'TrackerBlockerPreferences';
