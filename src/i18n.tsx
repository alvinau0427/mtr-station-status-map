import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { LineInfo } from './data/lines';
import type { StationInfo } from './data/stations';
import { STATUS_LABELS, type StationStatus, type StatusResult } from './domain/status';

export type Lang = 'zh' | 'en';

/** Text produced by the server or the sync hook, which is shared by all clients. */
export interface LocalizedText {
  tc: string;
  en: string;
}

const STORAGE_KEY = 'mtr-status-lang';

function detectLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'zh' || saved === 'en') return saved;
  } catch {
    // Storage can be blocked (private mode); fall through to browser detection.
  }
  if (typeof navigator !== 'undefined') {
    const primary = navigator.languages?.[0] ?? navigator.language ?? '';
    return primary.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  }
  return 'zh';
}

/** Short English copy is deliberate: the panels have fixed widths. */
const TEXT = {
  appTitle: { zh: '港鐵車務狀況圖', en: 'MTR Status Map' },
  degraded: { zh: '降級模式', en: 'Degraded' },
  loading: { zh: '載入中…', en: 'Loading…' },
  syncing: { zh: '同步中…', en: 'Syncing…' },
  synced: { zh: '已同步', en: 'Up to date' },
  updating: { zh: '更新中 {done}/{total}', en: 'Updating {done}/{total}' },
  update: { zh: '更新', en: 'Update' },
  updateBusy: { zh: '更新中', en: 'Updating' },
  fullScan: { zh: '完整掃描', en: 'Full scan' },
  fullScanBusy: { zh: '掃瞄中', en: 'Scanning' },
  fullScanHint: { zh: '完整掃描所有車站（約 121 個請求）', en: 'Scan all stations (~121 requests)' },
  moreOptions: { zh: '更多選項', en: 'More options' },
  autoRefresh: { zh: '自動更新', en: 'Auto refresh' },
  updatedAt: { zh: '更新 {time}', en: 'Updated {time}' },
  scannedAt: { zh: '完整掃描 {time}', en: 'Scanned {time}' },
  scanShort: { zh: '掃描 {time}', en: 'Scanned {time}' },

  legend: { zh: '圖例', en: 'Legend' },
  legendClose: { zh: '關閉圖例', en: 'Close legend' },
  statusNormal: { zh: '服務正常', en: 'Normal' },
  statusDelay: { zh: '服務延誤', en: 'Delayed' },
  statusDisruption: { zh: '服務受阻', en: 'Disrupted' },
  statusUnavailable: { zh: '資料異常／待確認', en: 'Unconfirmed' },
  statusNonService: { zh: '非服務時間', en: 'Non-service' },
  statusNoTrains: { zh: '目前無班次', en: 'No trains' },
  statusError: { zh: '無法取得資料', en: 'No data' },

  journeyTitle: { zh: '行程 / 站點搜尋', en: 'Journey / find station' },
  clearRoute: { zh: '清除路線', en: 'Clear' },
  expand: { zh: '展開', en: 'Expand' },
  collapse: { zh: '收起', en: 'Collapse' },
  fromLabel: { zh: '起點', en: 'From' },
  toLabel: { zh: '終點', en: 'To' },
  searchPlaceholder: { zh: '站名 / 英文 / 代碼', en: 'Station / Code' },
  showRoute: { zh: '顯示行程與受影響路段', en: 'Show route & issues' },
  locateLabel: { zh: '在地圖上定位車站', en: 'Find on map' },
  locatePlaceholder: { zh: '輸入站名搜尋', en: 'Search by station name' },
  stops: { zh: '{count} 站', en: '{count} stops' },
  transfers: { zh: '轉車 {count} 次', en: '{count} transfers' },
  segment: { zh: '{from} → {to}（{count} 站）', en: '{from} → {to} ({count} stops)' },
  limitedNote: { zh: '此路線途經{names}，該等車站服務時間有限（馬場僅於賽馬日、羅湖／落馬洲受口岸開放時間影響），出發前請先確認。', en: 'This route serves {names}, which have limited service hours (Racecourse only on racedays, Lo Wu / Lok Ma Chau depend on border control hours). Please check before travelling.' },
  affectedTitle: { zh: '沿途受影響車站：{value}', en: 'Affected stations: {value}' },
  affectedNone: { zh: '無', en: 'None' },
  affectedCount: { zh: '{count} 個', en: '{count}' },
  journeyFootnote: { zh: '路線以最少站數計算，並對轉車作 penalties；受影響判定為沿途最差狀態，僅供參考。', en: 'Route uses the fewest stops with a transfer penalty. Affected status is the worst along the route, for reference only.' },

  noStationsFound: { zh: '找不到車站', en: 'No stations found' },

  towards: { zh: '往{name}', en: '{name}' },
  minutes: { zh: '{count} 分', en: '{count} min' },
  platform: { zh: '月台 {value}', en: 'Plat. {value}' },
  officialDetails: { zh: '官方詳情', en: 'Official details' },
  up: { zh: '上行', en: 'To' },
  down: { zh: '下行', en: 'From' },
  popoverFootnote: { zh: '資料僅供參考，請以港鐵公告為準。', en: 'For reference only, refer to MTR announcements.' },
  staleBadge: { zh: '資料過期', en: 'Stale' },

  mapAria: { zh: '港鐵路綫圖，可用鍵盤方向鍵平移、加减號縮放、Esc 重置', en: 'MTR route map. Use arrow keys to pan, +/- to zoom, Esc to reset.' },
  mapLoading: { zh: '正在載入車務資料…', en: 'Loading service data…' },
  resetView: { zh: '重置視角', en: 'Reset view' },

  footerHint: { zh: '點按查看完整說明', en: 'Click to view the full note' },
  footer: { zh: '本網站所示站點狀態為依據公開數據之推論結果，僅供參考，實際車務安排請以', en: 'Station statuses on this site are inferred from public data and are for reference only, actual arrangements follow ' },
  footerCopyright: { zh: '為準。路線圖版權屬', en: '. Route map artwork is copyright of ' },
  footerNonOfficial: { zh: '所有。', en: '.' },
  mtrOfficial: { zh: '港鐵官方公告', en: 'MTR official announcements' },
  mtrCompany: { zh: '港鐵有限公司', en: 'MTR Corporation Limited' },

  langSwitch: { zh: 'EN', en: '中' },
} as const;

export type TextKey = keyof typeof TEXT;

interface LanguageValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: TextKey, vars?: Record<string, string | number>) => string;
  stationName: (station: StationInfo | undefined) => string;
  lineName: (line: LineInfo | undefined) => string;
  statusLabel: (result: StatusResult) => string;
  statusLabelByCode: (code: string) => string;
  statusDetail: (result: StatusResult) => string | undefined;
  localized: (value: LocalizedText | undefined) => string;
  time: (value?: string | number | null) => string;
}

const LanguageContext = createContext<LanguageValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(detectLang);

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    document.title = lang === 'zh' ? '港鐵車務狀況圖' : 'MTR Status Map';
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore blocked storage; the choice still applies for this session.
    }
  }, [lang]);

  const value = useMemo<LanguageValue>(() => ({
    lang,
    setLang,
    toggleLang: () => setLang((current) => (current === 'zh' ? 'en' : 'zh')),
    t: (key, vars) => {
      let text: string = TEXT[key][lang];
      if (vars) {
        for (const [name, replacement] of Object.entries(vars)) {
          text = text.split(`{${name}}`).join(String(replacement));
        }
      }
      return text;
    },
    stationName: (station) => (station ? (lang === 'zh' ? station.nameTc : station.nameEn) : ''),
    lineName: (line) => (line ? (lang === 'zh' ? line.nameTc : line.nameEn) : ''),
    statusLabel: (result) => (lang === 'zh' ? result.labelTc : result.labelEn),
    statusLabelByCode: (code) => {
      const labels = STATUS_LABELS[code as StationStatus];
      return labels ? (lang === 'zh' ? labels.tc : labels.en) : code;
    },
    statusDetail: (result) => {
      const detail = lang === 'zh' ? result.detail : (result.detailEn ?? result.detail);
      if (!detail) return undefined;
      // Upstream MTR messages are official free text. Keep them verbatim and
      // label them in English rather than translating them ourselves.
      if (lang === 'en' && result.rawDetail && /[\u4e00-\u9fff]/.test(detail)) {
        return `Official message (Chinese): ${detail}`;
      }
      return detail;
    },
    localized: (value) => (value ? (lang === 'zh' ? value.tc : value.en) : ''),
    time: (value) => {
      if (!value) return '—';
      return new Date(value).toLocaleTimeString(lang === 'zh' ? 'zh-Hant' : 'en-GB', { hour12: false });
    },
  }), [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang(): LanguageValue {
  const value = useContext(LanguageContext);
  if (!value) throw new Error('useLang must be used within LanguageProvider');
  return value;
}

/** For components rendered outside LanguageProvider, e.g. the crash screen. */
export const getInitialLang = detectLang;
