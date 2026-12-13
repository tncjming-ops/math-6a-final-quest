# 115 學年度六上數學・期末闖關大冒險網頁

本資料夾為純靜態互動式教學網頁（零外部 CDN 依賴），整合 **第 5～8 單元平時練習卷 + 期末總複習卷共 5 份（190 題）**，含 29 張幾何配圖、數位計算草稿白板、即時詳解與跨章錯題急救箱。

## 檔案結構

- `index.html`：冒險總地圖大廳（總進度、徽章牆、錯題急救箱、QR Code 中心）
- `ch05.html`：第 5 單元・比和比值（4 關 38 題）
- `ch06.html`：第 6 單元・扇形的周長和面積（4 關 38 題）
- `ch07.html`：第 7 單元・速率（4 關 38 題）
- `ch08.html`：第 8 單元・數量關係（4 關 38 題）
- `final.html`：期末總複習城堡（全範圍 4 關 38 題）
- `assets/`：樣式表、遊戲引擎、題庫 JS 與 29 張配圖 PNG
- `.nojekyll`：確保 GitHub Pages 原樣發佈靜態檔

## 使用與發佈方式

### 方式一：本機離線直接使用
直接雙擊開啟 `index.html`，即可在電腦或平板瀏覽器離線闖關（進度會自動儲存在瀏覽器 `localStorage` 中）。

### 方式二：發佈至 GitHub Pages（產生 QR Code 給學生掃描）
1. 在 GitHub 建立一個新的公開 Repository（例如 `math6a-quest`）。
2. 將本資料夾內**所有檔案與 `assets` 資料夾**上傳至該 Repository 的 `main` 分支根目錄。
3. 至 GitHub Repository 的 **Settings ➔ Pages**，將 Source 設為 `Deploy from a branch`，分支選 `main`、資料夾選 `/ (root)` 後按 Save。
4. 等待 1～3 分鐘網站上線後，開啟 `https://<您的帳號>.github.io/<repo>/`，點擊首頁「📱 分享連結與 QR Code」即可直接投影或列印總頁與各關卡 QR Code！
