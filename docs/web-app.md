# 3.0.2 ｜ 主畫面網頁 App

[正式入口](https://fjck810536.github.io/decision-dice/)使用 HTTPS。iPhone 在 Safari 分享選單點「加入主畫面」並打開為網頁 App。第一次從新圖示進入時請保持連線，在「選單」看見「已可離線使用」後再斷網。獨立視窗保留系統安全區，沒有網址列。舊的 Xcode 測試版是另一個圖示，有自己的簽署期限。參考 [Apple 主畫面操作](https://support.apple.com/zh-tw/guide/iphone/iphea86e5236/ios) 和 [Apple 開發帳號限制](https://developer.apple.com/help/account/basics/about-your-developer-account)。

## 選單底部的版本和更新提示

- 版本號取自 `package.json`，建置時同時寫進頁面和 Service Worker。紙面左下角固定顯示目前正在玩的版本。右側顯示離線狀態，若另一版已下載並接手，才把右側換成新版號與「重新啟動以更新」。開著的遊戲不會被重載。
- 從 3.0.1 升級的第一次，舊介面只能顯示「已可離線使用」。連網開啟原圖示讓檔案下載，完整關閉並重開，從紙張底部確認版本。之後網頁 App 回到前景或恢復連線也會檢查。重新啟動仍會清空這一局的設定與存根。
- 發布前用 `npm run test:update` 在本機切換暫時的下一版，核對其中一份下載失敗、離線開舊版、回到前景、已開啟選單的即時提示、離線開新版。測試不會發布模擬版本。手機開發安裝包另行編版。

## 儲存和更新

- 玩家版與手機版共用一份遊戲模組。網頁版把線稿及基本畫面放在小型 HTML，音效、圖版、字庫和 3D 模組由同站的版本化腳本載入。公開檔案中沒有實驗室入口。
- Service Worker 僅處理本站子路徑內列出的資源。完整取得本版入口、程式、圖示、清單並對照版本後再啟用。舊的工作階段不強制重開，下次開啟套用更新。離線快取不保存設定或存根。系統可能[回收網站儲存](https://webkit.org/blog/14403/updates-to-storage-policy/)，必要時連網重開。
- 將網頁加到主畫面後，實測斷網關閉再開、切兩台機器、擲骰和抽選，記錄 iOS 版本和首次進場流暢度。電腦模擬不代替 iPhone 驗收。

## 冷啟動與觸控

先備妥遠景、兩端及桌面移動時的不同光源、材質和骰影，等首張封面可用才收起線稿。預建音訊裝置並解碼兩份音帶，啟動播放仍在第一次操作。實擲才建立 DiceEngine，不在等待期間預擲或寫入存根。

Mac 上 390 × 844 的單次冷啟動比較，先進擲骰機。表內為 requestAnimationFrame 最長間隔，受硬體與當時系統負載影響。

| 測項 | 3.0.0 | 3.0.1 |
| --- | ---: | ---: |
| 首頁前完成的 WebGL 程式連結 | 4 | 42 |
| 進場與第一次左右換機新增的連結，含封面成形 | 38 | 0 |
| 首頁前解碼錄音 | 1 | 2 |
| Chrome 首次走近 | 132 ms | 20 ms |
| WebKit 首次走近 | 70 ms | 24 ms |
| WebKit 首次換機 | 54 ms | 18 ms |

預熱增加了進入封面前的等待。這次本機樣本中 WebKit 從約 212 ms 變成 374 ms，Chrome 從 238 ms 變成 552 ms。線稿可以點擊換骰。玩家版不顯示觸控虛線，鍵盤保留焦點標記。紙張、機身、按鍵與提示禁止選字，登記表的文字輸入欄保留原生選取與複製貼上。

## 發布與備份

`npm run build:site` 後執行 `npm run test:entry`、`npm run test:site`、`npm run test:update`。手機包另跑 `npm run test:player`。發布前比對遠端 main、工作目錄與已驗收的內容，取得發布指示後才執行 `npm run publish:preview`。部署完成後跑 `npm run test:public`。若需回看舊版，Git 標籤 `backup/main-before-3.0.1` 與 `backup/pages-before-3.0.1` 分別保存切換前的原始碼與實際上線檔案。
