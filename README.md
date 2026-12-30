# FabHub

[開啟入口頁](https://devilbats80224-pixel.github.io/LYWU/)

這個 Repo 是常用工具的入口：統一列出 13 個工具網頁；每個工具均有獨立圖文 SOP。它不是共用資料庫，也不會替工作網頁登入或授權。

## 工具網頁

| 工具 | 用途 |
| --- | --- |
| [SOP 管理](https://devilbats80224-pixel.github.io/sop-browser/) | 依資料夾和機型找手冊、搜尋關鍵字，在同一個預覽畫面閱讀或框選翻譯。 [圖文 SOP](https://devilbats80224-pixel.github.io/sop-browser/sop/index.html) |
| [SOP 製作器](https://devilbats80224-pixel.github.io/sop-maker/) | 加入截圖、畫紅框與步驟說明，快速編輯、排序及匯出圖文 SOP。 [圖文 SOP](https://devilbats80224-pixel.github.io/sop-maker/sop/) |
| [翻譯翻譯](https://devilbats80224-pixel.github.io/offline-manual-translator/) | 在瀏覽器翻譯手冊，查看原文與譯文、框選局部並匯出。 [圖文 SOP](https://devilbats80224-pixel.github.io/offline-manual-translator/sop/) |
| [機台日誌](https://machine-logbook-beta.vercel.app/) | 填寫機台處理紀錄、用料和交接，也可查歷史紀錄。共用資料要連線；第一次請使用管理者提供的邀請連結。 [圖文 SOP](https://machine-logbook-beta.vercel.app/sop/) |
| [料件訂單](https://parts-order-log.vercel.app/) | 以料號查料、開單，追蹤交期及到料，並匯入領料單。沿用既有私有權限，入口頁不提供登入或邀請。 [圖文 SOP](https://parts-order-log.vercel.app/sop/index.html) |

## 入口內的工具

| 編號 | 工具 | 用途 | 連結 |
| --- | --- | --- | --- |
| 1 | 氣體偵測器查詢 | 依氣體查可用的偵測器與 CLPX 紙帶，也能用紙帶反查對應氣體。 | [打開](https://devilbats80224-pixel.github.io/gas-detector-app/index.single.html)、[圖文 SOP](https://devilbats80224-pixel.github.io/gas-detector-app/sop/) |
| 2 | 氣體洩漏應變 | 查找各種氣體的危害資訊與洩漏應變資料，並管理相關照片與附件。 | [打開](https://devilbats80224-pixel.github.io/gas-leak-response-app/index.html)、[圖文 SOP](https://devilbats80224-pixel.github.io/gas-leak-response-app/sop/) |
| 3 | 照片去背合成助手 | 可離線載入背景圖與前景圖，做取樣色去背、筆刷修邊、陰影與光色融合後匯出。 | [打開](https://devilbats80224-pixel.github.io/photo-cutout-composer/)、[圖文 SOP](https://devilbats80224-pixel.github.io/photo-cutout-composer/sop/) |
| 4 | 緊急應變資訊整合系統 | 把應變工具與參考資料集中成分頁，方便依需求切換查找。 | [打開](https://devilbats80224-pixel.github.io/f20-emergency-info-app/)、[圖文 SOP](https://devilbats80224-pixel.github.io/f20-emergency-info-app/sop/) |
| 5 | 施工報表整理 | 匯入施工資料，依規則分類、核對與修改，再匯出報表及件數統計。 | [打開](https://devilbats80224-pixel.github.io/construction-report-organizer/)、[圖文 SOP](https://devilbats80224-pixel.github.io/construction-report-organizer/sop/) |
| 6 | 輻射臂章檢點 | 記錄輻射臂章的發放與繳回，快速核對未繳回臂章並查詢歷史紀錄。 | [打開](https://devilbats80224-pixel.github.io/radiation-armband-app/)、[圖文 SOP](https://devilbats80224-pixel.github.io/radiation-armband-app/sop/) |
| 7 | 送氣／送化作業申請與隔離管理系統 | 新增送氣或送化申請、記錄隔離點位，並追蹤作業狀態與結束確認。 | [打開](https://devilbats80224-pixel.github.io/gas-chemical-workflow/)、[圖文 SOP](https://devilbats80224-pixel.github.io/gas-chemical-workflow/sop/) |
| 8 | 添加劑紀錄管理 | 記錄各機台的水位、巡檢結果與加酸批次，方便回查、匯出與備份。 | [打開](https://devilbats80224-pixel.github.io/additive-record-tool/)、[圖文 SOP](https://devilbats80224-pixel.github.io/additive-record-tool/sop/) |

## 手機安裝方式（iOS／Android）

1. 在手機瀏覽器開啟入口，再點「打開」進入需要的工具。
2. 手機安裝：iOS Safari「分享」→「加入主畫面」；Android Chrome「⋮」→「加到主畫面」或「安裝應用程式」。
3. 需要離線時，先在線上開啟工具，之後用飛航模式確認要用的頁面與功能可開啟。外部工作網頁、連線查詢與共用資料不保證離線可用。
4. 如工具有備份功能，換裝置、改用獨立新版主畫面 App 或清除瀏覽器資料前請先備份。新圖示可能有獨立儲存空間，先讀回匯入內容並確認離線，再移除舊圖示。

## 維護

- `assets/tool-icons.json` 記錄 13 個工具的精確網址與圖示雜湊：11 個新原創圖示提供 180／192／512 像素版本，512 為可遮罩完整背景圖示；氣體偵測器與氣體洩漏應變完整保留原本 1024 像素公開圖示，不重新繪製。新圖示由 `checks/generate_tool_icons.py`（Pillow）產生，入口載入對應 192 或原始 1024 版本。FabHub 自身圖示、manifest 與原有獨立工具資料功能不變。
- `index.html` 是入口。GitHub Pages 由 `main` 發布；工作網頁各自在原站維護。
- 在 Repo 根目錄執行 `./serve_apps.sh 8787` 可開本機測試站。同一 Wi-Fi 的 iPhone 可在 Safari 開啟終端顯示的區網網址。
- `./build_apps.sh` 僅核對現有入口及相容路徑，不再重建任何舊版 App。13 個工具均由各自原站維護；舊網址僅為本機備份或固定導向，不再重複提供舊版操作介面。
- GitHub Actions 檢查入口、連結、HTML 與離線 App 資產。
