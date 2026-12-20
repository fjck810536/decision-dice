# Decision Dice｜擲骰與選擇障礙輔助裝置

[手機試玩](https://fjck810536.github.io/decision-dice/) · [iPhone 驗收清單](docs/iphone-checklist.md) · [美術進度](docs/art-director-cut-list.md)

這是一台直向使用的網頁玩具。選「骰子」可以混擲七種骰型並加上調整值。選「選擇」可以輸入 2 到 20 個選項，交給骰子或滾輪決定。回首頁會保留設定與最近 20 筆紀錄，重新整理就會清空。

## 實驗零件庫 · 從這裡做下一件

雙擊「實驗零件庫.command」或執行 `npm run parts`。翻查 18 件試作、聽正式音色、選入新作並下載開工單。[七頁列印版](docs/Decision-Dice-review.pdf) · [階段覆盤](docs/retrospective.md) · [考察與移植](docs/parts.md) · [空白開工單](docs/start-a-toy.md) · [美術指引](.agents/skills/interactive-toy-art-direction/SKILL.md)。這些工具獨立於正式網站。

## 3.0.2 · 加到 iPhone 主畫面

1. 用 Safari 開啟[擲骰與選擇](https://fjck810536.github.io/decision-dice/)，點分享，選「加入主畫面」。
2. 開啟「打開為網頁 App」並點「加入」。舊版 iOS 沒有這個開關時，直接加入即可。
3. 從主畫面圖示連網開一次。打開「選單」，滑到紙張底部。看到「VER 3.0.2」和「已可離線使用」後就可以斷網。這個圖示不需要開發簽署。清掉網站資料或系統回收儲存空間後，請再連網開啟一次。

更新沿用原圖示。連網開啟或回到前景後，若底部出現「已備妥」和「重新啟動以更新」，可先玩完這一局，再完整關閉並重開。重新開啟會開始新的一局，存根隨工作階段清空。

這一版使用四輪定案的[機械聲音](docs/mobile.md)。手機直向滑動桌面可以換機，點上方液晶可選骰型，點紙條看明細。加入主畫面的步驟見 [Apple 說明](https://support.apple.com/zh-tw/guide/iphone/iphea86e5236/ios)及[網頁版驗收](docs/web-app.md)。

## 實驗分支 · 映像管封面 2.9

執行 `npm run cover -- --finish`，手機用 `npm run cover:phone -- --finish`。[試玩 E2](http://127.0.0.1:5183/lab/machine/cover/?preset=e2) · [三格線稿與陰極厚字](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&wire=1&depth=4) · [E0 原調校](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=e0)。點液晶選骰，拖動骰盤或鼓輪換機。握把、桿身、滑槽都能下拉，卡住後放開抽選。結算時可點「看結果」直接出單。[操作和比較圖](docs/finish.md)收錄三款入口、三種玻璃、混合骰與同拍比較連結。

## 實驗分支 · A × C 封面 2.8

執行 `npm run cover -- --mix`，手機用 `npm run cover:phone -- --mix`。從 [D0 原調校](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d0) 切到 [D2 鑄字](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d2)，或看[三款並排](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d2&compare=1)。機殼受光、通電、入口綠字和背景骰子可以分開比較。[試玩與製版說明](docs/mix.md)收錄作者原調校值和各組截圖。

## 實驗分支 · 遊戲封面 2.7

雙擊 [遊戲封面試玩.command](遊戲封面試玩.command) 或執行 `npm run cover`。[先看 C 的無聲進場](http://127.0.0.1:5183/lab/machine/cover/)，再試 [A 舊街機](http://127.0.0.1:5183/lab/machine/cover/?preset=a)、[B 打烊以後](http://127.0.0.1:5183/lab/machine/cover/?preset=b)。點暗機身或下方兩個小字走近。選單可翻存根、靜音或開啟[比較工具](http://127.0.0.1:5183/lab/machine/cover/?tools=1)。手機用 `npm run cover:phone`。[試玩、打樣與來源](docs/cover.md)保留三款截圖及文字製版方法。

## 實驗分支 · 走近決策機 2.6

雙擊 [雙機首頁試玩.command](雙機首頁試玩.command) 或執行 `npm run home`。[從雙機首頁開始](http://127.0.0.1:5183/lab/machine/home/)，點左機擲骰、右機抽選，或從中間的票夾翻存根。點「選單 → 回首頁」回到遠景。手機用 `npm run home:phone`。[調校鏡位、字標及光線](http://127.0.0.1:5183/lab/machine/home/?tools=1) · [製作和試玩紀錄](docs/home.md)

## 實驗分支 · 懸浮字與局部切光 2.5

雙擊 [懸浮字試玩.command](懸浮字試玩.command) 或執行 `npm run relief`。[直接試玩](http://127.0.0.1:5183/lab/machine/relief/)先看存根 H2 微飄與換機 H3 感應。從「選單」打開[比較工具](http://127.0.0.1:5183/lab/machine/relief/?tools=1)，兩組字可分開調動態和角度，90° 垂直桌面。切換外觀保留當局紀錄。手機用 `npm run relief:phone`。[操作、截圖與製作紀錄](docs/relief.md)

## 實驗分支 · 雙機試玩 2.4

雙擊 [雙機試玩.command](雙機試玩.command) 或執行 `npm run quiet`。[直接試玩](http://127.0.0.1:5183/lab/machine/quiet/)從 A 款雙鼓輪開始。點上角綠字換機，點剛印出的票看明細，拉桌邊的票夾翻舊單。選單可打開[綠字比較與重播](http://127.0.0.1:5183/lab/machine/quiet/?tools=1)。手機用 `npm run quiet:phone`。[操作與驗收](docs/quiet.md)

## 實驗分支 · 吉成電機雙機工作桌 2.3

雙擊 [吉成電機雙機台.command](吉成電機雙機台.command) 或執行 `npm run desk`。先開[選擇機](http://127.0.0.1:5183/lab/machine/desk/?method=slot)，轉左下旋鈕、點亮紅的握把。點上方木牌換到擲骰機，從側邊抽出共用存根。電腦可[並排比較三款機構](http://127.0.0.1:5183/lab/machine/desk/?view=all&method=slot)，手機用 `npm run desk:phone`。[圖解與操作紀錄](docs/desk.md)

## 實驗分支 · 吉成電機 2.2

雙擊 [吉成電機操作台.command](吉成電機操作台.command) 或執行 `npm run controls`，打開[燈鍵操作台](http://127.0.0.1:5183/lab/machine/controls/)。手機用 `npm run controls:phone`。先切「純試玩」，轉旋鈕換骰型，亮紅燈就能直接擲。按右側「查詢」看骰池或明細，再按一次返回。[操作、燈鍵對照與下一輪規劃](docs/controls.md)

## 實驗分支 · C3 精修台 2.1

[夜間液晶試色](http://127.0.0.1:5183/lab/machine/refine/?set=d) 已加入「調校」。三款採用 A 的老液晶、B 的夜燈和坐姿鏡位，以及 C 的全息格線與盤底光。先用 D2，再比較 D1 的色調和 D3 的亮度。

雙擊 [吉成電機精修.command](吉成電機精修.command) 或執行 `npm run refine`，手機使用 `npm run refine:phone`。從 B 夜間終端機開始，試擲一次後，在「鏡位」選取落定或送紙的同一瞬間，切換五種角度。可在「並排」中套用同一個鏡位，單獨比較燈光、螢幕和絨布。[試玩方法、對照圖與美術來源](docs/refine.md)

## 實驗分支 · 玩具實驗室 02

雙擊 [吉成電機.command](吉成電機.command) 或執行 `npm run machine`。試試旋鈕和四個加減鍵，再按紅鍵確認、擲骰、看出紙。點「並排」比較相同骰池、鏡頭和姿態下的 C1、C2 與 C3。手機使用 `npm run machine:phone`。參閱 [操作、截圖與製作來源](docs/machine.md)。C2 為試玩起點，美術尚待確認。要在另一台 Mac 取得實驗室，請在下方的複製指令改用 `--branch experiment/ui-lab-v1`。

## 實驗分支 · 玩具實驗室 01

雙擊 [設計實驗室.command](設計實驗室.command) 或執行 `npm run lab`。電腦上可並排操作舊店決策器與私人軟體，兩邊共用同一次物理擲骰。手機請用 [實驗室手機版.command](實驗室手機版.command) 或 `npm run lab:phone`。

在 [設計準則與試玩方式](docs/ui-lab.md) 查看調校項目、元件用法與素材來源。用 `npm run test:lab` 驗證候選版。兩款都保留在 `experiment/ui-lab-v1`，公開試玩連結提供無開發工具的玩家版。

## 在這台 Mac 上試玩

在 Finder 打開專案資料夾，雙擊其中一個捷徑。使用時保持終端機視窗開啟，結束時按 **Control + C**。

| 捷徑 | 用法 |
| --- | --- |
| [本機預覽.command](本機預覽.command) | 在預設瀏覽器開啟本機頁面。可把視窗調成直向，存檔後 Vite 會自動更新。 |
| [手機試玩.command](手機試玩.command) | Mac 與手機連上同一個可信任的 Wi-Fi，再用手機相機掃描終端機中的 QR Code。 |

手機模式會將開發伺服器開放給該區網，請避免在公共網路使用。若掃碼連不上，確認沒有使用會隔離裝置的訪客網路。若 Mac 有多個網路介面，可用 `PHONE_IP=你的區網IP npm run phone` 指定其中一個本機私有 IPv4 位址。

傳統 M6 預覽從 jsDelivr 載入固定版本的 Three.js 與 cannon-es，首次預覽需連網。請用上面的網址或捷徑開啟，直接雙擊 HTML 會受瀏覽器模組載入限制。

## 在另一台 Mac 恢復環境

使用 Node.js 22.12 以上、npm、Git、GitHub CLI 與 Google Chrome。以下指令適用於新目錄。

```sh
git clone --branch main https://github.com/fjck810536/decision-dice.git
cd decision-dice
npm ci
npx playwright install webkit
npm run web
```

## 開發與測試

| 指令 | 功能 |
| --- | --- |
| `npm run web` | 建置並在本機開啟同一份主畫面網頁 App，終端機會顯示網址。 |
| `npm run build:site` | 產生 `dist/site/` 的 Pages 成品與 `dist/player/` 的手機內嵌版。 |
| `npm run test:site` | 在本機驗證 Pages 子路徑、離線快取和重開後實際操作。 |
| `npm run test:player` | 驗證手機包的音效和純玩家介面。 |
| `npm run test:entry` | 量測建置後玩家包的繪圖與音訊預備工作。 |
| `npm run dev` | M6 本機預覽，預設使用 5173 埠。 |
| `npm run phone` | 區網預覽及 QR Code，預設使用 5174 埠。 |
| `npm test` | 測試骰值、選項分配、滾輪、狀態與發布檔案清單。 |
| `npm run test:ui` | 使用獨立的 4173 埠，以 Chrome 和 WebKit 模擬手機觸控操作。 |
| `npm run check` | 執行上述兩組測試。 |
| `npm run test:public` | 核對已部署版本，在兩個瀏覽器斷網後重新開啟並遊玩。 |

本機和公開版的截圖分別存於 `test-results/local/` 與 `test-results/public/`，下一次同類測試會更新。若測試失敗，使用 `npx playwright show-trace 路徑/trace.zip` 檢查操作紀錄。WebKit 模擬通過後仍需在 iPhone 上確認手感、安全區與瀏覽器工具列。

## 備份與手動發布

日常開發沿用 `experiment/ui-lab-v1`，驗收後再將選定版本整合到 `main`。確認差異、提交後用 `git push` 備份。此 repo 是公開的，提交前請確認沒有個資或密鑰。一般推送工作分支不會更新試玩網站。

1. 執行 `npm run publish:preview -- --dry-run` 建置並列出發布檔案，不會上傳。
2. 指定要更新公開版時，確認 `gh auth status` 已登入，執行 `npm run publish:preview`。指令會檢查工作區乾淨且已備份，再跑完整測試。
3. 發布指令核對目前內容與遠端 `main` 一致，從 `dist/site/` 只取八個發布檔到 `gh-pages`，不會上傳工作目錄、調校頁或安裝包。原始碼根目錄的 `index.html` 保留 M6 相容性測試。
4. 等 [Pages 部署](https://github.com/fjck810536/decision-dice/actions) 成功後，執行 `npm run test:public`，並在 iPhone Safari 開啟試玩網址。

如需回復舊版，在工作分支以 `git revert` 撤銷指定修改，重新備份並發布。每次更新都會保留發布歷史。
