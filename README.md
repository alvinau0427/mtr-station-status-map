# 港鐵車站狀態地圖

![港鐵服務狀態地圖截圖](public/img-ui-screenshot.png)

![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB) &nbsp;
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white) &nbsp;
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white) &nbsp;
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

**在港鐵官方地圖上，以顏色即時顯示全部 98 個車站的服務狀態。**

[🔗 線上示範](https://mtr-station-status-map.onrender.com) · [DATA.GOV.HK](https://data.gov.hk/) · [如何運作](#如何運作)

> 🌐 語言：**繁體中文** · [English](README.EN.md)

本專案為非官方示範，而狀態由公開 API 推算，並非官方公布 · 港鐵路綫圖來自 © 香港鐵路有限公司

## 關於本專案

乘搭港鐵時最關心的是目前服務是否正常。本專案將 DATA.GOV.HK 與港鐵公開 API 的資料整合於同一張地圖，讓使用者一目了然地掌握各車站與路線的異常情況，無須逐一查詢。本專案為純技術示範，與港鐵官方無任何關聯。

## 如何運作

- **桌面版** — 完整系統地圖，98 個車站以顏色標示，並提供行程規劃面板、車站搜尋與狀態圖例。
- **手機版（寬度 <640px）** — 地圖旋轉 90° 並填滿畫面；行程面板、縮放按鈕與頁尾會隱藏。使用者可以單指拖曳平移、雙指捏合縮放、雙擊重置。工具列收合為單行，透過 `⋯` 選單操作；圖例則改為浮動按鈕。

分頁圖示會跟隨最嚴重的路線狀態：**紅色**（服務受阻）、**黃色**（延誤）、**橙色**（資料不足）、**灰色**（≥50% 車站非服務），其餘情況為 **綠色**。

## 功能

### 狀態推算

- 根據 Next Train API 與 RYG 路線資訊推算車站層級狀態；資料缺失時採用審慎措辭。
- 動態 favicon：以提供的列車 SVG 搭配程式的狀態調色板產生。

### 地圖與操作

- SVG viewBox 中包含 98 個實測座標；轉車站使用膠囊形標記，普通車站使用圓形標記。標記為不透明並帶白色外框。
- 行程規劃（桌面）：以 Dijkstra 演算法於路線網絡上計算，轉車設有 penalty，列出受影響車站，並以藍色圈標示行程車站；不繪製連接線。
- 車站搜尋／定位：支援中文名稱、英文名稱或車站代碼；建議列表透過 portal dropdown 顯示，並支援鍵盤操作。
- 車站資訊卡：各路線狀態、接下來三班列車的對齊表格（目的地／分鐘／月台）、官方通告連結。
- PWA 基本配備：manifest、favicon 與主題顏色。

### 伺服器與輪詢

- 伺服器持有 snapshot：Node 伺服器替所有使用者向兩個上游 API 各查詢一次，保留一份 in-memory snapshot。每個客戶端僅需一個請求即可讀取，因此 snapshot 一送達地圖便能上色，請求數量不會隨使用人數增長。
- 低流量輪詢：RYG 優先的自適應策略；當所有路線皆為綠色且資料完整時，不進行車站查詢；約每秒 2 個請求滾動更新（121 對 ≈ 60 秒）；每 10 分鐘執行一次完整掃描；RYG cache 3 分鐘。
- 429 處理：每個車站短暫重試一次；持續被限速時，伺服器會暫停佇列，但保留（並標示為過期）所有觀測值，並於下一個週期修補未完成路線。
- 壓縮 snapshot：當客戶端接受時，`/api/snapshot` 採用 gzip 編碼，使每 10 秒一次的輪詢在流動網絡上也能節省流量。
- 生產伺服器負責提供 `dist/`、持有 aggregator，並提供 `/api/snapshot`、`/api/refresh` 與 `/api/full-scan` 端點。

### 穩定性與容錯

- 在第一個伺服器 snapshot 送達前，地圖會顯示明確的載入覆蓋層，而非灰色標記；React 掛載前會預取 snapshot，並以 localStorage 作為備援；綠色 RYG 路線會先行暫時繪製，待車站資料送達後再替換；stale-while-revalidate 保留最後一份有效資料，更新失敗不會使地圖空白；ErrorBoundary 提供容錯備援。
- 操作節流：短時間內重複按下 `refresh`／`full-scan` 會被忽略（10 秒／60 秒視窗），避免使用者點擊放大上游請求。

單元測試涵蓋狀態推算、行程規劃、aggregator 排程與節流、API 解析與 favicon 規則。

### 介面操作

- **桌面**：拖曳平移、捲動縮放、`←/→/↑/↓` 平移、`+`／`-` 縮放、`Esc` 或目標按鈕重置；`Update` 要求伺服器更新 RYG 與急需／未完成路線，`Full Scan` 要求完整 121 對掃描（最多每 60 秒一次）。兩個按鈕皆提供即時的忙碌狀態回饋。
- **手機**：單指平移、捏合縮放、雙擊重置、`⋯` 選單操作自動更新／完整掃描、浮動圖例開關。
- **行程面板**：預設為收起狀態，按「展開」開啟。輸入或搜尋 `From`／`To`，按 Enter 選擇建議，再按下「顯示行程與受影響路段」。

## 資料來源

| 來源 | Endpoint | 用途 |
| --- | --- | --- |
| Next Train API（DATA.GOV.HK／港鐵） | `https://rt.data.gov.hk/v1/transport/mtr/getSchedule.php` | 各站 `isdelay`、`status`、`message` 與接下來的列車班次 |
| RYG 路線狀態資訊 | `https://tnews.mtr.com.hk/alert/ryg_line_status.xml` | 路線層級綠／黃／紅／灰與非服務時段 |

兩個端點**僅由伺服器 aggregator 呼叫**。Next Train API 每次請求僅接受一對路線／車站（沒有 batch endpoint），因此完整掃描為 121 個請求；aggregator 將請求間隔設為約 500 ms，以避開 CDN 限速。客戶端不會直接存取這些端點。

### 輪詢策略

| 設定 | 數值 |
| --- | --- |
| 伺服器掃描 | 滾動式，約每秒 2 個請求（間隔 500 ms） |
| 客戶端 snapshot 輪詢 | 每 10 秒一次（每個客戶端一個請求） |
| RYG cache | 180 秒 |
| 完整掃描 | 每 10 分鐘一次（121 對），優先處理黃／紅路線 |
| 首次顯示 | `index.html` 自第一個位元組起顯示靜態 splash；React 掛載前預取 snapshot；載入覆蓋層保留至 RYG 資料送達 |
| 操作節流 | refresh 間隔 ≥10 秒，full scan 間隔 ≥60 秒；重複按下則返回當前的 snapshot |
| Snapshot 編碼 | 帶有 `Accept-Encoding: gzip` 時採用 gzip |
| HTTP 429 | 每個車站重試一次並遵守 `Retry-After`（上限 1.5 秒）；短暫暫停伺服器佇列會保留所有觀測值並標示為過期；下個週期修補未完成路線 |

## 狀態推算

| API 情況 | 標記 |
| --- | --- |
| `status = 0` + 暫停／關閉 | 紅色 — 服務受阻 |
| `status = 0` + 特別安排 URL | 琥珀色 |
| `isdelay = Y` 有列車資料 | 黃色 — 延誤 |
| `isdelay = Y` 沒有列車資料 | 橙色 — 資料不足／未能確認 |
| `isdelay = N` 有列車資料 | 綠色 — 正常 |
| `isdelay = N` 沒有列車 | 灰色 — 目前沒有列車服務 |
| RYG `grey` | 灰色 — 非服務時段 |
| RYG `green` 但尚無任何車站資料 | 綠色 — 暫時性首次顯示，觀測值送達後隨即替換 |
| 過期觀測值 | 灰色 —「資料過期」，資訊卡保留最後已知狀態 |

轉車站只顯示一個標記，其狀態取各路線中最嚴重者。

## 快速開始

```bash
git clone https://github.com/alvinau0427/mtr-station-status-map.git
cd mtr-station-status-map
npm install
npm run dev      # http://localhost:5173 (development, HMR)
npm test         # unit tests
npm run build    # production build in dist/
npm start        # http://localhost:8787 (built app + server snapshot)
```

使用 Docker：

```bash
docker build -t mtr-status .
docker run -p 8787:8787 mtr-status
```

`npm run dev` 將同一個 aggregator 掛載為 Vite middleware；`npm start` 則使用 `server/line-status-proxy.js`，在單一 process 中提供 `dist/`、持有 aggregator 並提供 snapshot 端點。

## API 端點

| Endpoint | 用途 |
| --- | --- |
| `GET /api/snapshot` | 當前 in-memory snapshot（不會阻塞等待上游） |
| `POST /api/refresh` | 強制更新 RYG 與急需／未完成路線（間隔 ≥10 秒），即時返回 snapshot |
| `POST /api/full-scan` | 強制完整 121 對掃描（間隔 ≥60 秒），即時返回 snapshot |

此設計需要一個長期運行的 Node process。若要採用 serverless hosting，須將 in-memory aggregator 替換為排程 function，並將 snapshot 寫入共用儲存。

## 項目結構

```
src/
├── assets/train.svg         # 用作 favicon 的列車圖形
├── components/              # 地圖、資訊卡、工具列、圖例、行程面板、下拉選單
├── data/                    # 路線／車站資料、實測座標與形狀
├── domain/                  # 純狀態推算與行程規劃
├── hooks/useStatusSync.ts   # Snapshot poll、首次顯示快取、批次更新
├── services/snapshotApi.ts  # 伺服器 snapshot client
├── utils/                   # 動態 favicon 產生
├── App.tsx
└── main.tsx
public/                      # routemap.svg、favicon.svg、manifest.webmanifest
shared/lines.json            # client 與 server 共用的路線／車站代碼
server/
├── aggregator.js            # 上游輪詢、snapshot 儲存、429 處理
├── aggregator.test.js
└── line-status-proxy.js     # 靜態伺服器 + snapshot endpoints
```

## 限制

- 不包含輕鐵資料（Next Train API 沒有涵蓋）。
- 不提供結構化的事故原因、受影響區段或預計恢復時間 — 僅有自由文字 `message` 與可選的官方 URL。
- 不支援颱風訊號（現有資訊源沒有提供）。
- 車站狀態為推算結果，可能與官方路線層級顯示不同。
- 手機版隱藏行程規劃，以保持地圖可讀。

## 授權與鳴謝

原始碼以 [MIT License](LICENSE) 發布。第三方素材（港鐵系統圖、列車圖形與公開 API 資料）**不受** MIT License 涵蓋 — 請參閱 [NOTICE](NOTICE)。

本專案為**非商業示範項目**。`public/routemap.svg` 的港鐵路綫圖 artwork 屬港鐵公司所有。

車站顏色由各站列車資料（`isdelay`、`status`、`message`）加上路線層級 RYG 資訊推算，可能與港鐵官方服務狀態顯示不同。Next Train API 沒有涵蓋輕鐵，因此輕鐵沒有標記。

車站與到站資料來自 [DATA.GOV.HK](https://data.gov.hk/) 與港鐵公開 API。港鐵系統圖版權屬港鐵公司所有 — 請參閱[官方系統圖頁面](https://www.mtr.com.hk/en/customer/services/system_map.html)與[港鐵公布](https://www.mtr.com.hk/)。
