"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const mailspring_exports_1 = require("mailspring-exports");
const blocker_1 = require("./blocker");
const blocked_header_1 = __importDefault(require("./components/blocked-header"));
const icon_1 = require("./components/icon");
const settings_1 = require("./settings");
const PREFS_TAB_ID = 'TrackerBlocker';
class TrackerBlockerMessageExtension extends mailspring_exports_1.MessageViewExtension {
}
TrackerBlockerMessageExtension.formatMessageBody = ({ message }) => (0, blocker_1.filterMessage)(message);
class TrackerBlockerComposerExtension extends mailspring_exports_1.ComposerExtension {
}
TrackerBlockerComposerExtension.prepareNewDraft = ({ draft }) => (0, blocker_1.filterDraft)(draft);
function activate() {
    mailspring_exports_1.ExtensionRegistry.MessageView.register(TrackerBlockerMessageExtension);
    mailspring_exports_1.ExtensionRegistry.Composer.register(TrackerBlockerComposerExtension);
    mailspring_exports_1.ComponentRegistry.register(blocked_header_1.default, { role: 'message:BodyHeader' });
    mailspring_exports_1.PreferencesUIStore.registerPreferencesTab(new mailspring_exports_1.PreferencesUIStore.TabItem({
        tabId: PREFS_TAB_ID,
        displayName: (0, settings_1.t)('prefsTab'),
        componentClassFn: () => require('./components/preferences').default,
        icon: icon_1.ShieldIcon,
        order: 8,
    }));
    (0, blocker_1.start)();
}
function deactivate() {
    mailspring_exports_1.ExtensionRegistry.MessageView.unregister(TrackerBlockerMessageExtension);
    mailspring_exports_1.ExtensionRegistry.Composer.unregister(TrackerBlockerComposerExtension);
    mailspring_exports_1.ComponentRegistry.unregister(blocked_header_1.default);
    mailspring_exports_1.PreferencesUIStore.unregisterPreferencesTab(PREFS_TAB_ID);
    (0, blocker_1.stop)();
}
