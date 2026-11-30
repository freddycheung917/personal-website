# Personal Hub — 個人工具與資源頁

簡潔、整齊嘅靜態個人資源與工具網站（支援深淺色模式切換），可直接部署於 Cloudflare Pages 或 GitHub Pages，無需 build step。

## 專案結構

```text
personal-website/
├── index.html                   主頁（分類篩選：查經資料、講道回顧、AI 資訊〔暫時隱藏〕、小工具）
├── biblestudy/
│   ├── index.html               /biblestudy 查經總目錄頁（支援新舊約篩選與關鍵字搜尋）
│   └── 1-samuel-25.html         《撒母耳記上》25 章互動查經
├── mathgame/
│   └── index.html               /mathgame 數學小遊戲
├── sneaky/
│   └── index.html               /sneaky Campground Sasquatch 潛行小遊戲（主頁「小工具」有連結）
├── sermon/
│   ├── index.html               /sermon 《超過所求所想》講道簡報（主頁「講道回顧」有連結）
│   └── script/index.html        /sermon/script 對應講稿
├── 11272026/
│   ├── index.html               /11272026 差遣禮簡報（noindex，主頁冇連結，只俾有 link 嘅人用）
│   ├── poster.jpg
│   └── script/index.html        /11272026/script 〈行程的設計者〉講稿（noindex）
├── functions/
│   └── api/sermons.js           Cloudflare Pages Function：讀 YouTube Playlist 最新影片
├── data/
│   ├── biblestudy.json          查經目錄資料（主頁與 /biblestudy 共用）
│   ├── sermons.json             講道回顧 YouTube Playlist 設定
│   ├── ai.json                  AI 資訊與書籤清單（"enabled" 控制顯示與否）
│   └── tools.json               小工具列表
└── assets/
    ├── css/style.css            全站統一樣式（淺色／深色主題）
    └── js/hub.js                主題切換、分類篩選與 JSON 資料載入
```

## 日常更新方式

- **新增查經資料**：將新 HTML 放進 `biblestudy/`（例如 `1-samuel-26.html`、`romans-8.html`），再喺 `data/biblestudy.json` 加一條紀錄，主頁同 `/biblestudy` 總目錄會自動更新。
- **接上講道 YouTube Playlist**：喺 `data/sermons.json` 填入 `playlistId`（YouTube 清單網址 `list=` 後面嗰串字）同 `url`，主頁會自動嵌入播放器。
- **更新小工具**：喺 `data/tools.json` 加一條紀錄，再將新頁放入對應資料夾。
- **AI 資訊**：而家 `data/ai.json` 入面 `"enabled": false`，所以主頁成個 AI 資訊 section、導覽連結同篩選掣都會隱藏。有內容（填好每張卡嘅 `url`）之後，改做 `"enabled": true` 就會自動出返，唔使改 HTML。
- **新頁面加圖示同分享預覽**：由 `index.html` 嘅 `<head>` 抄 `description`、`icon` 同 `og:` 嗰幾行，改 `og:url`、`og:title` 同 `description` 就得。圖示放喺 `assets/icons/`，分享圖係 `assets/og/default.png`。
- **新增講道簡報**：而家主頁「講道回顧」下面有一張《超過所求所想》簡報卡，係直接寫喺 `index.html`（`sermon-slides` 嗰段）。有新簡報可以照抄嗰段改連結。

## 唔想俾搜尋器收錄嘅頁面

喺該頁 `<head>` 加 `<meta name="robots" content="noindex">`，同埋唔好喺主頁連過去。留意：noindex 只係叫 Google 唔好收錄，有 link 嘅人照樣睇到；要真係鎖住，要喺 Cloudflare 設定 Access（密碼／登入）。

## 本地預覽

```bash
python3 -m http.server 8000
```

然後打開 `http://localhost:8000` 及 `http://localhost:8000/biblestudy/`。
