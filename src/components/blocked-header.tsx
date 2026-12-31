import { React } from 'mailspring-exports';
import {
  allowMessage,
  allowSender,
  blockAgain,
  onReportsChanged,
  reportFor,
  senderOf,
} from '../blocker';
import { groupByHost, summarize } from '../detector';
import { setting, t } from '../settings';
import { ShieldIcon } from './icon';

const { useEffect, useState } = React;

const MAX_NAMES = 3;

function describe(blocked: { vendor: string | null }[]): string {
  const { vendors, unknown } = summarize(blocked as any);
  const names = vendors.slice(0, MAX_NAMES);
  if (vendors.length > MAX_NAMES) names.push(`+${vendors.length - MAX_NAMES}`);
  if (unknown) names.push(unknown === 1 ? t('oneUnknown') : t('unknown', String(unknown)));
  return names.join(', ');
}

/** Line above the body of a message (role "message:BodyHeader"). */
export default function BlockedHeader({ message }: { message: any }) {
  const [, setTick] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => onReportsChanged(() => setTick((x) => x + 1)), []);
  useEffect(() => setOpen(false), [message && message.id]);

  const report = message && !message.draft ? reportFor(message.id) : null;
  if (!report || !report.blocked.length || !setting('showHeader')) return null;

  const sender = senderOf(message);
  if (report.allowed) {
    return (
      <div className="tracker-blocker-header is-allowed">
        <ShieldIcon />
        <span className="tracker-blocker-text">
          {report.allowed === 'sender' ? t('allowedSender', sender) : t('allowedMessage')}
        </span>
        <a role="button" onClick={() => blockAgain(message)}>
          {t('blockAgain')}
        </a>
      </div>
    );
  }

  const count = report.blocked.length;
  return (
    <div className="tracker-blocker-header">
      <ShieldIcon />
      <span className="tracker-blocker-text">
        <strong>{count === 1 ? t('oneTracker') : t('trackers', String(count))}</strong>
        {t('colon')}
        {describe(report.blocked)}
      </span>
      <a role="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t('details')}
      </a>
      {open && (
        <div className="tracker-blocker-details">
          <ul>
            {groupByHost(report.blocked).map(({ vendor, host, count: times }) => (
              <li key={`${vendor} ${host}`}>
                <span>{vendor || t('unknownName')}</span> <code>{times > 1 ? `${host} (${times})` : host}</code>
              </li>
            ))}
          </ul>
          <div className="tracker-blocker-actions">
            <a role="button" onClick={() => allowMessage(message.id)}>
              {t('allowOnce')}
            </a>
            {sender && (
              <a role="button" title={sender} onClick={() => allowSender(sender)}>
                {t('allowSender', sender)}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

BlockedHeader.displayName = 'TrackerBlockerHeader';
