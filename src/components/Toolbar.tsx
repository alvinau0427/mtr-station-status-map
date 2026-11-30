import { useState } from 'react';
import { useLang, type LocalizedText } from '../i18n';

interface Props {
  lastUpdated?: string | null;
  hasSnapshot: boolean;
  progress: { done: number; total: number };
  autoRefresh: boolean;
  onToggleAuto: () => void;
  onRefresh: () => void;
  onFullScan: () => void;
  isFetching: boolean;
  error?: LocalizedText;
  counts: Record<string, number>;
  lastPlan: LocalizedText;
  lastFullScanAt: number | null;
}

function BusyLabel({ children }: { children: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      {children}
    </span>
  );
}

export default function Toolbar({
  lastUpdated, hasSnapshot, progress, autoRefresh, onToggleAuto, onRefresh, onFullScan,
  isFetching, error, counts, lastPlan, lastFullScanAt,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { lang, t, toggleLang, time, statusLabelByCode, localized } = useLang();
  const syncing = progress.total > 0 && progress.done < progress.total;
  const errorText = localized(error);
  const planText = localized(lastPlan);

  const languageButton = (
    <button
      type="button"
      onClick={toggleLang}
      aria-label={lang === 'zh' ? 'Switch to English' : '切換至中文'}
      className="inline-flex min-w-[2.5rem] items-center justify-center rounded-lg bg-white/20 px-2 py-1.5 text-xs font-semibold"
    >
      {t('langSwitch')}
    </button>
  );

  return (
    <header className="relative z-40 bg-ink px-4 py-2 text-white shadow-lg">
      <div className="flex items-center gap-x-3 gap-y-1">
        <div className="mr-auto">
          <h1 className="text-sm font-bold leading-tight sm:text-lg">{t('appTitle')}</h1>
        </div>

        <div className="hidden items-center gap-3 text-xs sm:flex">
          {Object.entries(counts).slice(0, 4).map(([key, value]) => (
            <span key={key} className="whitespace-nowrap text-blue-100">{statusLabelByCode(key)}: <b className="text-white">{value}</b></span>
          ))}
        </div>

        <div className="text-right text-[11px] leading-tight">
          <div className={error ? 'text-red-300' : 'text-blue-100'}>
            {error && <span className="mr-1 rounded bg-red-500/30 px-1.5 py-0.5 text-[10px]">{t('degraded')}</span>}
            {errorText || (!hasSnapshot
              ? t('loading')
              : isFetching
                ? syncing ? t('updating', { done: progress.done, total: progress.total }) : t('syncing')
                : t('synced'))}
          </div>
          <div className="hidden text-blue-200 sm:block">
            {t('updatedAt', { time: time(lastUpdated) })} · {t('scannedAt', { time: time(lastFullScanAt) })}
          </div>
          <div className="hidden text-[10px] text-blue-300 sm:block">{planText}</div>
        </div>

        <label className="hidden cursor-pointer items-center gap-1 text-xs sm:flex">
          <input type="checkbox" checked={autoRefresh} onChange={onToggleAuto} className="accent-blue-400" />
          {t('autoRefresh')}
        </label>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isFetching}
          aria-live="polite"
          className="inline-flex min-w-[4.5rem] items-center justify-center rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-ink transition-transform active:scale-95 disabled:opacity-70"
        >
          {isFetching ? <BusyLabel>{t('updateBusy')}</BusyLabel> : t('update')}
        </button>
        <button
          type="button"
          onClick={onFullScan}
          disabled={isFetching}
          title={t('fullScanHint')}
          className="hidden min-w-[5.5rem] items-center justify-center rounded-lg bg-blue-300 px-3 py-1.5 text-xs font-semibold text-ink transition-transform active:scale-95 disabled:opacity-70 sm:inline-flex"
        >
          {isFetching ? <BusyLabel>{t('fullScanBusy')}</BusyLabel> : t('fullScan')}
        </button>
        <span className="hidden sm:inline">{languageButton}</span>
        <button
          type="button"
          onClick={() => setMenuOpen((value) => !value)}
          className="rounded-lg bg-white/20 px-3 py-1.5 text-xs font-semibold sm:hidden"
          aria-label={t('moreOptions')}
        >
          ⋯
        </button>
      </div>

      {menuOpen && (
        <div className="absolute right-4 top-full z-50 mt-1 w-56 rounded-lg bg-white p-3 text-xs text-ink shadow-xl sm:hidden">
          <label className="flex cursor-pointer items-center gap-2">
            <input type="checkbox" checked={autoRefresh} onChange={onToggleAuto} className="accent-blue-600" />
            {t('autoRefresh')}
          </label>
          <div className="mt-2">{languageButton}</div>
          <button
            type="button"
            onClick={() => { onFullScan(); setMenuOpen(false); }}
            className="mt-2 w-full rounded bg-blue-100 px-2 py-1.5 font-semibold transition-transform active:scale-95"
          >
            {isFetching ? <BusyLabel>{t('fullScanBusy')}</BusyLabel> : t('fullScan')}
          </button>
          <p className="mt-2 text-[10px] text-slate-500">
            {t('updatedAt', { time: time(lastUpdated) })} · {t('scanShort', { time: time(lastFullScanAt) })}
          </p>
          <p className="mt-1 text-[10px] text-slate-500">{planText}</p>
          <div className="mt-1 flex flex-wrap gap-x-2 text-[10px] text-slate-500">
            {Object.entries(counts).slice(0, 4).map(([key, value]) => (
              <span key={key}>{statusLabelByCode(key)}: {value}</span>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
