import { useState } from 'react';
import { STATUS_COLORS, type StationStatus } from '../domain/status';
import { useLang, type TextKey } from '../i18n';

const ITEMS: { status: StationStatus; key: TextKey }[] = [
  { status: 'normal', key: 'statusNormal' },
  { status: 'delay', key: 'statusDelay' },
  { status: 'disruption', key: 'statusDisruption' },
  { status: 'data-unavailable', key: 'statusUnavailable' },
  { status: 'non-service', key: 'statusNonService' },
  { status: 'no-trains', key: 'statusNoTrains' },
  { status: 'error', key: 'statusError' },
];

function LegendList() {
  const { t } = useLang();
  return (
    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
      {ITEMS.map(({ status, key }) => (
        <div key={status} className="flex items-center gap-2">
          <span
            className="inline-block h-3 w-3 shrink-0 rounded-full ring-1 ring-white shadow"
            style={{ background: STATUS_COLORS[status] }}
          />
          <span>{t(key)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Legend() {
  const [open, setOpen] = useState(false);
  const { t } = useLang();

  return (
    <>
      <div className="pointer-events-auto absolute bottom-4 left-4 z-20 hidden rounded-xl bg-white/95 p-3 text-xs shadow-lg ring-1 ring-slate-200 sm:block">
        <div className="mb-2 font-bold text-ink">{t('legend')}</div>
        <LegendList />
      </div>

      <div className="pointer-events-auto absolute bottom-16 right-4 z-20 sm:hidden">
        {open && (
          <div className="mb-2 w-56 rounded-xl bg-white/95 p-3 text-xs shadow-lg ring-1 ring-slate-200">
            <div className="mb-2 font-bold text-ink">{t('legend')}</div>
            <LegendList />
          </div>
        )}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="ml-auto block rounded-full bg-white px-3 py-2 text-xs font-semibold text-ink shadow-lg ring-1 ring-slate-200"
        >
          {open ? t('legendClose') : t('legend')}
        </button>
      </div>
    </>
  );
}
