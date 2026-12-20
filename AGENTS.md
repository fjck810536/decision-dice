# Decision Dice 協作指引

## 階段結案與下件作品

- Decision Dice 網頁版在 3.0.2 結案，main `8d96c2b`、Pages `40d3b00`。以下早期候選與各時期例外供回查，以[階段覆盤](docs/retrospective.md)、[正式音色](docs/mobile.md)和[網頁交付](docs/web-app.md)確認最後採用的設定。另有 iPhone 原生開發版 3.0.1。保留作者在原圖示的升級驗收待確認。
- 新作品先讀[開工單](docs/start-a-toy.md)，使用 [interactive-toy-art-direction](.agents/skills/interactive-toy-art-direction/SKILL.md)。想法多時先找不能失去的一刻，空白時做同物件兩個動詞。先診斷再提問，原型預設與明示定案分開。勿直接沿用前作品牌與世界觀。
- 用 `npm run parts` 開啟[實驗零件庫](docs/parts.md)，`npm run parts:phone` 供手機使用，`npm run parts:pack` 重建離線版與來源包。新增試片後用 `npm run test:lab -- parts.spec.js` 驗證。零件庫與新嘗試留在實驗分支，未要求不得發布。

## 實驗分支例外

- [3.0 機械近聽室](docs/near.md) 用 `npm run sound` 或 `npm run sound:phone`。真機、舊聲與重製聲先盲聽。實際操作限實驗室 E2 的 `audio=near`，未定案前保留 2.9.1 手機版與公開網站。改音效後跑 `npm run test:near`、`npm run test:lab -- near.spec.js`，試聽連續操作並核對授權。

- [2.9.1 離線玩家版與機件試音室](docs/mobile.md)用 E2，暫取 4px 字厚及 Kenney 取樣。線稿和「點一下看結果」全畫面可輕點，拖動取消，結果未定時不可略過。試聽頁在 `/lab/sound/`。用 `npm run test:player`、`npm run test:sound` 驗收，`npm run ios`、`npm run android` 建置。實機版不含調校和比較入口，保留實驗室。勿提交金鑰、簽署檔、裝置資訊或安裝包。

- `experiment/ui-lab-v1` 以 `dev/mac-workbench` 的 `751ea5c` 為基準。先讀 [UI 設計與驗收](docs/ui-lab.md) 和 [決策紀錄](docs/ui-decisions.md)。`npm run lab` 與 `npm run test:lab` 獨立於原版。只備份到實驗分支，不發布。
- 使用者已開放 `lab/` 的首頁、字標、機身、按鍵及演出提案。原產品與骰面鎖定不變。按下「再擲一次」必須啟動真實物理，回看姿態只供實驗。可攜元件留在 `lab/kit/`，不可載入產品模組。
- A、B 保留作比較。作者指定把實體操作與老軟體結合在整台低模機器內。先讀 [C 款試玩與製作](docs/machine.md)。美術與操作調整使用 [interactive-toy-art-direction](.agents/skills/interactive-toy-art-direction/SKILL.md)。用 `npm run machine` 開啟 C2，以 `npm run test:lab` 驗收三款和舊實驗室。
- 保留 C1、C2、C3 與 [C3 精修台](docs/refine.md) 的 v2 至 v4。作者選定 D2 的老液晶、全息格線與盤底光、夜燈和 K2 固定鏡位，採用親手調整的亮度 74%、色調 31%、盤底光 129%。
- [吉成電機 2.2](docs/controls.md) 留作比較。`npm run controls` 或 `npm run controls:phone`。調校另存 v5。擲骰鍵固定標字，亮燈可擲、放開實擲，取消確認步驟。另有實體查詢鍵，保留液晶與紙條捷徑。操作手感仍待試玩，完整產品及水見式待作者確認。
- 三款比較在[雙機工作桌 2.3](docs/desk.md)，用 `npm run desk` 或 `npm run desk:phone`。保留 2.2 獨立操作台。JC-89 的 A、B、C 共用一次抽選。兩台合計只留最近 20 張存根。重播、翻閱、照單設定不得抽新結果或寫歷史。用 `npm run test:lab -- desk.spec.js ledger.spec.js` 驗證。
- 減法版本在[雙機試玩 2.4](docs/quiet.md)，用 `npm run quiet` 或 `npm run quiet:phone`。沿用作者偏好的 A 雙鼓輪、D2 與 K2。「吉成電機」為暫名，綠字強度與票夾造型待定。取消查詢鍵、Q 和液晶點擊。短票看本次，桌邊存根夾回顧與照單，選填名單只從登記表開啟。用 `npm run test:lab -- quiet.spec.js ledger.spec.js` 驗證。
- 比較基準在[懸浮字與局部切光 2.5](docs/relief.md)。用 `npm run relief` 或 `npm run relief:phone`。作者選定存根 H2、換機 H3。分開調整字面與桌面的夾角，90° 垂直，舊頁預設 80° 和 L2。保留 2.4 供比較，切換外觀不得重抽。用 `npm run test:lab -- relief.spec.js` 及完整回歸檢查。
- 上輪比較在[走近決策機 2.6](docs/home.md)。用 `npm run home` 或 `npm run home:phone`。作者暫定換機 H3 69°、存根 H2 90°，沿用 L3、亮度 115%、厚度 100%。首頁遠景、字標和進場待試玩。遠近共用同一桌、狀態與存根，點機器只推鏡。跑 `npm run test:lab -- home.spec.js` 和完整回歸。保留 2.5 與原產品。
- 前版保留[遊戲封面 2.7](docs/cover.md)，用 `npm run cover` 或 `npm run cover:phone`。A 舊街機、B 打烊以後、C 決策作業待試玩。遠景預設全熄燈，坐定才恢復 2.6 的調校。標題骨架在 art-source/cover/，先讀製版說明。用 `npm run test:lab -- cover.spec.js` 和完整回歸檢查。
- 前版在[A × C 封面 2.8](docs/mix.md)，用 `npm run cover -- --mix` 或 `npm run cover:phone -- --mix`。D0 是作者 2.7 的遠景調校。D1–D3 保留 A 的三行與 C 的送料節拍，字形、配色、光線、入口綠字待定。封面 D2 鑄字與坐姿 D2 液晶分開。背景骰只做展示，不載入物理。製版用 `node art-source/cover/build.mjs --mix`，保留舊字版。跑 `npm run test:lab -- mix.spec.js cover.spec.js` 和完整回歸。
- 最新實驗在[映像管封面 2.9](docs/finish.md)，用 `npm run cover -- --finish` 或 `npm run cover:phone -- --finish`。E0 必須與 2.8 作者 D2 網址定格一致。作者選 E2 陰極射線，入口 32px。原字厚度 0，2px 和 4px 待比較。E 系列啟用原尺寸液晶、跟手換機與投影拉桿。保留其餘版本的操作。背景用 `node art-source/cover/reel.mjs` 讀取定案骰面。線稿三格用 `node art-source/cover/wire.mjs` 由背景幾何產生，載入完成即進場。進骰子模式才備妥物理。只在結果確定後提供「看結果」。跑 `npm run test:lab -- finish.spec.js cathode.spec.js` 和完整回歸。

## 從這裡繼續

- 使用繁體中文溝通。工作分支為 `dev/mac-workbench`，起點是 PR #11 的 `0a0ab25`。保留 `main` 和原本的 Milestone 6 分支。
- 開始前讀 `git status`、[美術進度](docs/art-director-cut-list.md)、[骰面定案](docs/m6-dice-art-locks.md) 和 [iPhone 驗收](docs/iphone-checklist.md)。M6 的美術決定和目前實作比 PR 摘要及早期 v0.1 的待辦更近。
- 保持靜態 HTML、CSS 和 ES modules，Node 套件僅供開發。兩個模式共用 DiceEngine。首頁與設定頁用快取的骰子預覽圖，滾輪不載入物理引擎。
- 開發用 `npm run dev` 或 `npm run phone`。完成前跑 `npm run check` 並看截圖。一般備份僅推工作分支。收到明確發布指示才使用 `npm run publish:preview`，部署後跑 `npm run test:public`。驗收前不清除舊版 CSS 或實驗頁。

## 骰子與選擇

- [物理規格](docs/physics-contract-v0.1.md) 與 [架構](docs/architecture-freeze-v0.1.md) 定義模組邊界。使用 cannon-es 固定步長、分批投料、完整碰撞、逐顆定格及最終收尾。FaceResolver 從最後姿態讀值，禁止預選骰點。單次最多 50 個物理骰體。
- 七種美術已定案。D3 為成對面圓、紅叉、無填色方槽。D4 由底面對應頂點讀值。D6 一點為暗紅。D8 的 6 有底線。D10 面上 0 代表單骰的 10。D20 用 A 版、medianT 0.47。D100 由兩顆 0–9 數字骰組成，00 + 0 為 100。尺寸、方向、雕刻與顏色須經使用者明確重啟設計才調整。
- Choice 支援 2–20 項。骰子走等量分組，拒絕值需重擲並保留原始順序。滾輪用 Web Crypto 等機率決定索引，動畫只負責演出。保留已確認的滾輪節奏。
- 調整值在骰子落定後計入。UI 上限 ±99，狀態上限 ±9999。結算依序呈現分組骰值、小計與調整值、TOTAL、詳細資料。ROLL 在物理和結算期間鎖定，完成後可直接重擲。詳細資料由底部展開，保留結算結果。
- 使用單一瀏覽器工作階段，跨模式保留設定和合計最近 20 筆紀錄。清除模式保留歷史，重新整理或重設工作階段才全部清空。

## 視覺與觸控

- 保留 M6.2A 的俯視透視、360px 內部寬度、約 12fps 的 3D 畫面、低強度頂點抖動與霧、4×4 有序抖色、128px 陰影及 Cutting Mat A。物理與 DOM 更新不跟著降幀。
- 保留首頁跑馬燈節奏和三層構圖。可續做機體一致性、固定操作列、選項抽屜、結算可讀性、首頁字標與音色。不要擅自新增裝飾或更改玩法。
- 直向優先。檢查橫向提示、44px 觸控目標、快速連按、縮放與安全區。模擬結果及 iPhone 實測分開記錄。
