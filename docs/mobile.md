# 3.0.0 ｜ 離線玩家版

iPhone 和 Android 共用組建 2 的離線玩家檔。聲音不依賴瀏覽器儲存的偏好。程式採用 [playerMix](../lab/sound/near/score.js)，四層增益各為 100%。

| 機件 | 定案 |
| --- | --- |
| 擲骰機、選擇機送料 | P4 連續推送、P5 分段推送。依機台分配，使用骰子抽選也保留 P5 |
| 拉桿與雙鼓輪 | R3 滑順入扣、R1 桌前 |
| 大鍵、小鍵 | B4 鋼簧跳扣、S5 薄膜悶扣 |
| 旋鈕、撥桿、紙張 | D5 阻尼轉盤、T4 彈片快撥、F3 厚紙存根 |
| 落盤、互撞 | L3 絨布悶落、K2 清脆樹脂 |
| 撞框、滾停 | W2 硬殼短響、G3 軟墊收尾 |

[打包程式](../tools/mobile/audio.mjs)從實際播放規則收集 120 個切點區間，合併重疊樣本並為重採樣保留邊界，總長 17.051 秒。選單內展開「音效來源與授權」可離線讀取錄音者、原作與授權。保留實驗室和舊的 [2.9.1 取樣說明](#機件試音室)，手機版不含試音、調校或重播入口。

`npm run test:player` 逐段比對原始 PCM，離線操作兩台機器，檢查出紙分流、鼓輪、碰撞、紙聲、靜音、快進、存根和開發參數隔離。`npm run test:near -- --fourth` 另在實驗室量測定案組合的連續操作與密集碰撞。安裝紀錄見[實機表](iphone-checklist.md)。

## 封面與操作

手機版共用一份 [E2、4px 陰極射線字面](../mobile/player-config.js)。進入封面不設最低等待秒數。載入時輕點畫面任何地方切換線稿。點數與選項真正確定後才顯示「點一下看結果」，此時輕點任一位置可結束剩餘演出，拖動或取消觸控不算輕點。實擲、無效值重擲、採用結果與單據編號沿用同一條路徑。

## 機件試音室

執行 `npm run cover -- --finish`，開啟[試音室](http://127.0.0.1:5183/lab/sound/)。區網預覽使用 `npm run cover:phone -- --finish`，將網址路徑改成 `/lab/sound/`。先比較同一列，再聽整段。最下方「玩電子／玩取樣／玩合成」可以實際操作同一台機器。試音室不放進 App。

| 配置 | 聽感與取捨 |
| --- | --- |
| [電子](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&depth=4&audio=classic) | 保留原來的電子音。鼓輪停止的音高變化很明顯，容易聽出哪一拍是結果。 |
| [取樣](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&depth=4&audio=sample) | 2.9.1 試用預設。拉桿先有金屬卡榫與木質短撞，再有彈回聲。骰子碰撞按實際速度改變音量，限制密集撞擊。送料以紙聲、齒輪與馬達疊成，仍可加強與鼓輪的區別。 |
| [合成](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&depth=4&audio=synth) | 以短包絡與幾組不同頻率合成，有較圓的彈性。音檔無法解碼時也能維持操作回應。 |

[11 個 Kenney CC0 片段與來源](../lab/sound/CREDITS.md)由[製版程式](../art-source/sound/bake.py)切成 24 kHz 單聲道音檔。修改裁切才需要 Python 3、ffmpeg 和原始 OGG。碰撞與鼓輪由遊戲事件驅動，聲音不產生結果。音效走同一個靜音開關，跳過列印時停止尚未播完的馬達聲。

`npm run test:sound` 在 Chrome 用 AudioWorklet 擷取遊戲自己的輸出，寫入 `dist/sound/{classic,sample,synth}.wav`。每段依序為旋鈕、按鍵、碰撞、拉桿、鼓輪、出紙、翻紙。用同一串動作量測，本次三組峰值分別為 −16.4、−14.1、−16.5 dBFS，包含空檔的整段 RMS 分別為 −41.1、−40.9、−41.2 dBFS。這是數位音訊的比較，手機喇叭和手掌遮擋仍要另聽。

## 值得沿用的研究

- [Phantom Mix Engineer](https://github.com/fadelabs/phantom/blob/main/plugin/skills/mix-engineer/SKILL.md) 建議先匹配音量再比較，並留意短撞擊的峰值。全段相近後，仍應單聽旋鈕和卡榫。
- [sfx-skill](https://github.com/owoevan-dev/sfx-skill) 把音頭、主體、重量和尾音做成可修改的分層，適合為同一顆零件做多種手感。另有[輕重不同的鐵門示範](https://github.com/owoevan-dev/sfx-skill#readme)。
- [Game Sound Effect for Claude](https://github.com/GhazaGG/Game-Sound-Effect-for-Claude) 將收音、合成、變體、爆音及截尾檢查拆開。其[試聽頁](https://ghazagg.github.io/Game-Sound-Effect-for-Claude/)可用來挑音色。
- [Sound Design Toolkit](https://github.com/SkAT-VG/SDT) 的碰撞、滾動與摩擦模型可研究骰面接觸。若只需要體積很小的電子音，可比較 [ZzFX](https://github.com/KilledByAPixel/ZzFX)。
- [Game Audio Design](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/audio-design/SKILL.md) 適合規劃分組和音量優先順序。[年代音效設計](https://github.com/abagames/agentic-gamedev-skills/blob/main/.agents/skills/building-era-authentic-game-audio/SKILL.md) 可用於為電子訊號選擇一致的年代限制。

這些工具只用於研究，沒有自動安裝外來 Skill 或把它們的執行碼包進遊戲。

## 建置

先執行 `npm ci`。原版和實驗室仍可各自啟動。實驗預覽將固定版本的 Three.js、cannon-es 解析至本機，避免手機熱點中斷讓試玩失敗。

| 指令 | 輸出與驗證 |
| --- | --- |
| `npm run player` | 產生 `dist/player/index.html`，內含向量等待動畫、渲染、物理、圖版、字庫、聲音與授權。離線版直接附帶所有模組，實擲時才建立物理引擎。編譯時移除調校入口、比較頁和重播控制。 |
| `npm run test:player` | Chrome、WebKit 斷網載入，加入開發參數檢查沒有工具，操作兩機、邊角快進並核對存根數。 |
| `npm run ios` | 用 Xcode 自動簽署 iPhone 開發版。預設只建置。自動選取唯一 Apple Development 團隊，多團隊請自行指定 `DEVELOPMENT_TEAM`。明確指定 `IOS_DEVICE` 才會安裝及啟動該支已註冊裝置。 |
| `npm run android` | 以 JDK 17、Android SDK Platform 35、Build Tools 35.0.0 製作 `dist/DecisionDice-android.apk`。檢查簽章、對齊和網頁內容一致。 |

iOS 需 iOS 16.4 或更新版本。也可先產生玩家檔，開啟 [Xcode 專案](../mobile/ios/DecisionDice.xcodeproj) 選取開發團隊和實機。手機完成[配對與開發者模式](https://developer.apple.com/documentation/xcode/enabling-developer-mode-on-a-device/)後才執行。開發簽署有期限，失效時重新簽署安裝。簽署後的 App 和描述檔留在本機的專案目錄之外。

這台 Mac 已將 JDK 和 SDK 放在 `~/Library/Caches/DecisionDice`，未改系統 PATH。換機或快取清空後，Android 使用 `JAVA_HOME`、`ANDROID_HOME`，也可分別透過 `BUILD_TOOLS` 和 `ANDROID_JAR` 指定路徑。需要 Android 8 以上、支援 WebGL 2 的裝置和新版 Android System WebView。APK 只有內建頁面，沒有網路權限。使用本機專用的測試金鑰 `~/.android/decision-dice-debug.keystore`，在同一台 Mac 更新請保留金鑰。此簽署用途為直接試裝，上架須另行處理。

## 驗收範圍

iPhone 16 Pro 已安裝並啟動開發版，確認更新後程序仍在執行。手感待作者在手機上確認，見[實機表](iphone-checklist.md)。Android 已檢查 APK，尚未實機執行。兩個安裝包沒有上架或發布到公開網站。音色、圖示與 4px 字厚均可再調校。
