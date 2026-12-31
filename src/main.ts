import {
  ComponentRegistry,
  ComposerExtension,
  ExtensionRegistry,
  MessageViewExtension,
  PreferencesUIStore,
} from 'mailspring-exports';
import { filterDraft, filterMessage, start, stop } from './blocker';
import BlockedHeader from './components/blocked-header';
import { ShieldIcon } from './components/icon';
import { t } from './settings';

const PREFS_TAB_ID = 'TrackerBlocker';

class TrackerBlockerMessageExtension extends MessageViewExtension {
  static formatMessageBody = ({ message }: { message: any }) => filterMessage(message);
}

class TrackerBlockerComposerExtension extends ComposerExtension {
  static prepareNewDraft = ({ draft }: { draft: any }) => filterDraft(draft);
}

export function activate() {
  ExtensionRegistry.MessageView.register(TrackerBlockerMessageExtension);
  ExtensionRegistry.Composer.register(TrackerBlockerComposerExtension);
  ComponentRegistry.register(BlockedHeader, { role: 'message:BodyHeader' });
  PreferencesUIStore.registerPreferencesTab(
    new PreferencesUIStore.TabItem({
      tabId: PREFS_TAB_ID,
      displayName: t('prefsTab'),
      componentClassFn: () => require('./components/preferences').default,
      icon: ShieldIcon,
      order: 8,
    })
  );
  start();
}

export function deactivate() {
  ExtensionRegistry.MessageView.unregister(TrackerBlockerMessageExtension);
  ExtensionRegistry.Composer.unregister(TrackerBlockerComposerExtension);
  ComponentRegistry.unregister(BlockedHeader);
  PreferencesUIStore.unregisterPreferencesTab(PREFS_TAB_ID);
  stop();
}
