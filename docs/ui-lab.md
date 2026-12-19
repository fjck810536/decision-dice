# 互動媒體玩具實驗室 · UI 設計系統 v1 候選

第一件作品是 Decision Dice。這裡保留 A、B 最初的比較方式。最新候選請看 [實驗室 02 · 吉成電機](machine.md)。歷次取捨請看[設計決策紀錄](ui-decisions.md)。

## 三分鐘試玩

1. 在實驗分支雙擊 [設計實驗室.command](../設計實驗室.command)，或從根目錄執行 `npm run lab`。預設網址為 [localhost](http://127.0.0.1:5183/lab/)。若埠號被占用，依終端機印出的網址為準。第一次擲骰須連網載入原產品的 Three.js 和 cannon-es。
2. 先單看 A。按「開始選骰」，保留 D6，再加一組 D100，調整值減一。確認骰池，按「擲骰」。看清楚個別點數、小計和合計後打開明細。再按「再擲一次」感受連續操作。
3. 改為 B，按重播看同一批骰子。按「再擲一次」聽 B 的啟動聲。回首頁再用 B 跑一輪。擲骰可從任一側操作，兩側共用同一份狀態。窄螢幕的雙款比較採上下排列，單看可即時互換。
4. 切「並排」，用底列的上一階段、下一階段或下拉選單檢查首頁、按下、選骰、待機、運作、個別點數、小計、結算和錯誤。沒有回放時，直接選結算會先實擲一次。錯誤預覽可回選骰或首頁。
5. 按右上的「調校」，每次只動一項。把喜歡和想刪的地方寫入「試玩筆記」，按「儲存此組」。跨裝置比較可匯出 JSON，再在另一台匯入。要記下哪組筆記才是最後決定，請一併更新[決策紀錄](ui-decisions.md)。

### 手機與資料

- Mac、手機連同一個可信任的 Wi-Fi。雙擊 [實驗室手機版.command](../實驗室手機版.command) 或執行 `npm run lab:phone`，掃終端機 QR Code。預設埠為 5184，試完按 Control + C。該區網可存取開發伺服器。
- 同一頁內才共用擲骰和時間軸。Mac 與手機各自執行。每個瀏覽器來源各有一組手動存檔，包含兩款設定和最多 600 字筆記。匯入及還原只改目前畫面，再按儲存才會更新本機存檔。
- 「讀取已存」取回上次儲存的兩款和筆記。「還原本款原始設定」只還原這一款的出廠參數。目前的出廠值是比較基準。版本 1 的 JSON 只收已定義的數字欄位和筆記，不含骰點、物理軌跡或歷史。以 16 KiB 為上限。
- 暫停會凍結畫面和聲音，已啟動的物理模擬仍會完成。待姿態記錄完才可用桌面時間軸拖曳。重播回看最後一次的動作及結算，不重放現場碰撞聲。調整骰池、再擲或重新整理會清掉舊軌跡。正式遊戲沒有讀取回放的入口。

## 設計準則

| 準則 | 動手前的問題 | 這輪如何判斷 |
| --- | --- | --- |
| 物件有來歷 | 它來自哪裡，誰會一直用它？ | A 的金屬固定點、磨損和失效保固章都在可碰到的位置。B 的功能像隨光碟附贈的小軟體，標題列和狀態列會回報任務。 |
| 粗糙有控制 | 哪裡可以犧牲精度？ | 插圖、印刷和立體舞台可量化。標題輪廓、數值、操作文字和焦點邊界保持清楚。用最小尺寸及最大字距找破綻。 |
| 操作有重量 | 手指落下與離開時發生什麼？ | 機械鍵位移和低音配對，視窗鍵縮短行程並提高音高。按住有凹陷，放開回彈。靜音時仍看得出操作有沒有被接收。 |
| 日常裡有異樣 | 有什麼細節讓人想再看一次？ | A 認真替失效保固蓋章，B 把一個骰點當成系統檔案顯示。刪掉無原因的故障或打斷操作的笑點。 |
| 每個狀態只留一個主角 | 瞇眼時第一個看到什麼？ | 首頁先看名稱和物件，選骰看啟用的行，擲骰看碰撞，揭曉看總數。明細、修改和實驗室工具各退一級。 |

### 物件與字標

- **A · 吉成電機 JC–88**。虛構的老店桌上機。暖光從左上落下，外殼用奶油塑膠，內盤用暗綠，朱紅留給主操作和印章。兩段中文橫排，上段深綠，下段朱紅配兩側印刷線。結果紙從上方分六步送出。
- **B · DECIDE.EXE**。虛構的光碟軟體。深藍星空讓白色視窗邊緣突出，主標有弧度和階梯式立體側面。結果像一個叫 Result.dat 的檔案，視窗分四步彈出。
- 兩款均採「擲骰與選擇障礙／輔助裝置」七加四。以 SVG 路徑固定字形，逐行依實際字數與字距重算縮放，再置中。每行留出描邊、投影及旋轉後的餘量。HTML h1 保留完整名稱，SVG 對輔助技術隱藏。不要用遮罩修補越界字。
- 標題先看輪廓和空白，再看紋理。光源、按壓與結算各自比較一次。要換作者風格時，先寫下要沿用的形狀、音色、時間與理由，再改預設。

### 可調範圍與預設

| 參數 | A | B | 實際影響 |
| --- | ---: | ---: | --- |
| 光源強度 | 100% | 100% | 55–140%，機身曝光及 3D 主光。首頁插圖的光向烘在 Blender 輸出內。 |
| 材質顆粒 | 45% | 18% | 0–100%，印刷顆粒或螢幕掃描線的混合量。 |
| 畫面解析度 | 360 | 270 | 120–540 px，每 30 px 一級，調整插圖與實驗骰盤的取樣。 |
| 色階 | 64 | 32 | 每個色彩通道 4–128 階。 |
| 投影濃度 | 100% | 80% | 0–130%，首頁物件投影及舞台的真實陰影。 |
| 字距 | 0 | 0 | −50 到 +110 ‰，先調字距後保持行寬。 |
| 按壓行程 | 5 | 3 | 1–9 px。按下轉場 15 ms，放開基準 85 ms。 |
| 動作時長 | 100% | 100% | 50–180%。各自改變局部動畫。啟動擲骰的一側決定共用的結算時鐘。 |

基準節奏為最後一顆落定後顯示個別點數，520 ms 後進入小計，再過 390 ms 顯示合計。A 送紙 270 ms，B 彈窗 190 ms。調整這些時間不改物理步長。遵循系統減少動態偏好，關閉裝飾循環和出場動畫。

## 移植與維護

[獨立元件試玩](http://127.0.0.1:5183/lab/kit/) 用訊號脈衝展示輸入、等待、燈號和回饋。可以複製整個 [kit](../lab/kit/) 到另一個 Vite 專案，開啟其中的 index.html。頁面不載入任何骰子程式或產品資源。

| 層級 | 程式入口 | 責任 |
| --- | --- | --- |
| 參數 | [presets.json](../lab/kit/presets.json)、[preferences.js](../lab/kit/preferences.js) | 取得預設、限制範圍、驗證版本、套用 CSS 變數及管理調校面板。 |
| 基礎元件 | [parts.js](../lab/kit/parts.js)、[parts.css](../lab/kit/parts.css) | 按鍵、燈號、選擇器、開關、數字輸入、讀數。保留原生鍵盤操作及可見焦點。 |
| 組合與外觀 | [finishes.css](../lab/kit/finishes.css)、[demo.js](../lab/kit/demo.js) | 在 .unit 內組合 stage、drawer、keys、readout，選 a 或 b 外觀。作品自己決定舞台內容和構圖。 |
| 行為 | bindActions、[feedback.js](../lab/kit/feedback.js) | 回傳操作與來源元素，由作品處理狀態。宿主負責音訊解鎖、音量和生命週期。 |

元件字串只接受開發者提供的可信模板。來自玩家的選項與筆記一律用 textContent 或 value 寫入。根容器應給定尺寸，或像訊號測試台改用 inline-size 容器。最小範例可在 Vite 頁面內使用。

```html
<link rel="stylesheet" href="./kit/parts.css">
<link rel="stylesheet" href="./kit/finishes.css">
<section class="unit a" style="width:280px;height:180px"></section>
<script type="module">
  import {bindActions, key, stage, readout} from './kit/parts.js';
  import {fresh, properties} from './kit/preferences.js';
  const unit = document.querySelector('.unit');
  properties(unit, fresh().a);
  unit.innerHTML = stage('觀察區', readout('訊號', '待機')) + key('start', '啟動', 'primary');
  bindActions(unit, action => {
    if (action === 'start') unit.querySelector('strong').textContent = '已接收';
  });
</script>
```

### 美術來源

- [objects.py](../art-source/objects.py) 用 Blender 建立首頁靜物、燈光、機位和程序材質。以背景模式執行，腳本會初始化空場景。輸出 [counter.png](../lab/art/counter.png) 和 [disc.png](../lab/art/disc.png)。兩組靜物僅出現在封面。
- [lettering.mjs](../art-source/lettering.mjs) 從 Noto Serif TC、Noto Sans TC 的 900 字重取出標題所用的 11 個字，保留 [襯線](../lab/art/noto-serif-tc-LICENSE.txt)及[黑體](../lab/art/noto-sans-tc-LICENSE.txt)授權。[artwork.js](../lab/artwork.js) 排字，生成夜景、印刷顆粒與向量標記。
- 一般試玩直接使用 `lab/art/`，不必安裝美術套件。需要重建時，在根目錄執行以下指令。

```sh
npm ci --prefix art-source
node art-source/lettering.mjs
/Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python-exit-code 1 -P art-source/objects.py
```

### 驗收與回復

- `npm run test:lab` 會分開跑 Chrome 和 WebKit，截圖輸出至 `test-results/lab/`。測試每一行字的實際邊界，保留相當於容器寬 2.4% 向上取整的描邊與陰影空間。檢查 320×568、375×667、390×664、390×844、430×932、768×1024，以及桌面並排。
- `npm run check` 保護產品的骰點、選擇機率、歷史與操作。`npm run publish:preview -- --dry-run` 只檢查發行清單。正式版維持在原分支，此輪沒有更換 GitHub Pages。
- 要看原版可直接執行 `npm run dev`。實驗室只從 `/lab/` 載入，沒有更動原版字標、舊 CSS 或任何玩法。要比較之前的設計可載入當時的 JSON，程式與素材則按 [Git 分支](https://github.com/fjck810536/decision-dice/tree/experiment/ui-lab-v1) 中的提交版本復原。
