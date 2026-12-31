import { React } from 'mailspring-exports';
import { SettingsGroup, SettingsRow, Switch } from 'mailspring-component-kit';
import { disallowSender, listInfo } from '../blocker';
import { CONFIG_ROOT, SettingKey, language, setSetting, setting, t } from '../settings';

const { useEffect, useState } = React;

const Toggle = ({ name, label, hint }: { name: SettingKey; label: string; hint?: string }) => (
  <SettingsRow label={label} hint={hint}>
    <Switch
      checked={!!setting(name)}
      onChange={() => setSetting(name, !setting(name) as any)}
      label={label}
    />
  </SettingsRow>
);

export default function TrackerBlockerPreferences() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const sub = AppEnv.config.onDidChange(CONFIG_ROOT, () => setTick((x) => x + 1));
    return () => sub.dispose();
  }, []);

  const info = listInfo();
  const date = new Date(`${info.date}T12:00:00`).toLocaleDateString(language());
  const footnote = t('prefsFootnote')
    .replace('%1', String(info.vendors))
    .replace('%2', String(info.rules))
    .replace('%3', date);
  const senders = setting('allowedSenders');

  return (
    <div className="container-tracker-blocker">
      <SettingsGroup heading={t('prefsBlocking')} footnote={footnote}>
        <Toggle name="enabled" label={t('prefsEnabled')} hint={t('prefsEnabledHint')} />
        <Toggle name="heuristics" label={t('prefsHeuristics')} hint={t('prefsHeuristicsHint')} />
        <Toggle
          name="blockMailspringReceipts"
          label={t('prefsMailspring')}
          hint={t('prefsMailspringHint')}
        />
        <Toggle name="showHeader" label={t('prefsHeader')} />
      </SettingsGroup>

      <SettingsGroup heading={t('prefsLinks')}>
        <Toggle name="cleanLinks" label={t('prefsCleanLinks')} hint={t('prefsCleanLinksHint')} />
      </SettingsGroup>

      <SettingsGroup heading={t('prefsAllowed')}>
        {senders.length === 0 && <SettingsRow label={t('prefsAllowedNone')} />}
        {senders.map((email) => (
          <SettingsRow key={email} label={email}>
            <button className="btn" onClick={() => disallowSender(email)}>
              {t('prefsRemove')}
            </button>
          </SettingsRow>
        ))}
      </SettingsGroup>
    </div>
  );
}

TrackerBlockerPreferences.displayName = 'TrackerBlockerPreferences';
