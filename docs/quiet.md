# 雙機試玩 2.4

這輪想知道，拿走查詢鍵和品牌之後，玩家能否靠讀數、物件的位置和幾個綠字，自行完成抽選與翻單。

[純試玩](http://127.0.0.1:5183/lab/machine/quiet/) · [直接開擲骰機](http://127.0.0.1:5183/lab/machine/quiet/?station=dice) · [打開比較工具](http://127.0.0.1:5183/lab/machine/quiet/?tools=1) · [回看 2.3](http://127.0.0.1:5183/lab/machine/desk/?method=slot)

雙擊 [雙機試玩.command](../雙機試玩.command) 或執行 `npm run quiet`。開發伺服器優先使用 5183，已占用時以終端機顯示的埠號為準。手機在信任的 Wi-Fi 上用 `npm run quiet:phone` 掃碼。若直接打開 HTML，頁面會提供預設伺服器入口與啟動說明。歷史只存在當前頁面，重載會清空。

## 第一次試玩

| 想做的事 | 操作 |
| --- | --- |
| 三選一 | 從 A 款雙鼓輪開場。直接輕點紅握把，或下拉超過行程的 85% 再放開。短拉後鬆手會取消 |
| 改成七選一 | 轉左下旋鈕。右上撥桿切換滾輪與骰子。要命名才拉「填寫選項」，空白時採用選項編號 |
| 擲骰 | 點左上方「擲骰機」，等鏡頭停穩。用旋鈕、數量和調整鍵設定，按紅鍵一次 |
| 混擲 | 右上撥到混擲。液晶中反白的那一列跟著旋鈕走，上排加減鍵只改該型。顆數按遊戲骰計，D100 一顆占用兩個實體 |
| 看剛才的結果 | 點短票。長單能上下捲動。按「收回」、點紙外或按 Esc 原路放回 |
| 看以前的結果 | 找靠近另一台機器那一側的桌邊票夾。點或拉出，向左撥看舊單，向右撥回新單，也可點頁碼兩側箭頭 |
| 沿用當時設定 | 在票夾內按「照單設定」。設定不同時可以取消取代。回到相應機器後仍要親手啟動 |
| 聲音及重設 | 下角控制聲音與選單。「清除此機」會保留存根，「重設全部」同時清除兩台設定和歷史。兩者都先確認 |

鍵盤可用 Tab 選機件、Enter 操作。左右鍵轉旋鈕，擲骰機上下鍵改顆數，左右方括號改調整值。M 切換模式，H 開存根夾，空白鍵在機台上啟動。票夾內左右鍵翻頁。螢幕和 Q 已無操作功能。

## 同一局比較三種光

在「選單」按「顯示開發工具」，即可原地切換。初始 G1。工具列的「重播」取用本台最後一次演出，結果不變。比較時保留 D2 亮度 74%、色調 31%、盤底光 129%、K2、480 × 720、18fps。品牌、票夾外形和綠字亮度仍在試玩中。

| [G1 微弱磷光](quiet/g1.png) | [G2 映像管文字](quiet/g2.png) | [G3 低解析殘影](quiet/g3.png) |
| --- | --- | --- |
| ![暗綠，微小光暈](quiet/g1.png) | ![較亮的綠色核心](quiet/g2.png) | ![錯位與局部斷筆](quiet/g3.png) |

這組截圖使用七選一的測試情境，先擲出 8 再擲出 3。正式操作仍取自當次物理姿態，滾輪由原抽選演算法決定。

| [A 款雙鼓輪](quiet/choice.png) | [七種混擲](quiet/seven.png) | [三項登記與重名提示](quiet/list.png) |
| --- | --- | --- |
| ![選擇機](quiet/choice.png) | ![混擲液晶](quiet/seven.png) | ![短登記表](quiet/list.png) |

| [剛印出](quiet/short.png) | [手上這一張](quiet/detail.png) | [開夾翻單](quiet/replace.png) |
| --- | --- | --- |
| ![短票](quiet/short.png) | ![單張明細](quiet/detail.png) | ![舊存根取代確認](quiet/replace.png) |

## 其他作品如何取用

- [機身組裝](../lab/machine/desk/room.js) 共用鏡頭與物理接口。只有 [新版](../lab/machine/quiet/edition.js) 會裝入 [單向液晶、出紙與票夾](../lab/machine/quiet/surfaces.js)。[舊版](desk.md) 保留原有查詢、換機牌、三款切換和紙張。
- [點陣字與紙材](../lab/kit/dot-type.js) 的 `dotType(url)` 提供排字和繪製，`stock(surface,seed)` 用序號固定摺痕與磨損。設定、提示和紙面採正格點黑 16，機身銘牌用長坂點宋 16。編輯中的欄位交由原生輸入法處理。罕用字和表情符號按字素光柵化，細節取決於裝置可用字形，另保留原文字串。
- [製字來源](../art-source/machine-type.mjs) 用 `node art-source/machine-type.mjs --spool` 讀取固定版 BDF，產生 13,650 個記錄的 [點陣字庫](../lab/machine/type/terminal-spool.bin)。每個記錄依序為 4 位元組 Unicode 碼位、1 位元組字寬、16 列各 2 位元組的高位在前點陣。沿用[字型授權](../lab/machine/type/terminal-OFL.txt)。
- [綠字](../lab/kit/phosphor.js) 的 `cue(element,text,direction)` 產生文字和箭頭，原按鈕保留命中區和可讀名稱。[紙張](../lab/kit/thermal.js) 搭配[樣式](../lab/kit/thermal.css)，依賴字庫、提示繪製器、音效回呼、起點與退場回呼。讀單用 `read(docs,options)`，名單用 `edit(options)`。文件攜帶標題、序號、時間、資料列及固定種子。這些工具不載入計分或物理模組。
- [設計決策](ui-decisions.md) 記錄入口取捨和手指誤觸案例。[美術 Skill](../.agents/skills/interactive-toy-art-direction/SKILL.md) 記錄跨作品檢查方法。

## 驗收

`npm run test:lab -- quiet.spec.js ledger.spec.js` 檢查新版和共用存根。`npm run test:lab` 跑歷代實驗頁，`npm run check` 跑原產品。測試檔在 [quiet.spec.js](../lab/tests/quiet.spec.js) 及 [ledger.spec.js](../lab/tests/ledger.spec.js)。

- 直向尺寸為 320 × 568、375 × 667、390 × 664、390 × 844、430 × 932、768 × 1024。測兩台機器的 44px 中心操作區、相鄰機件、頁面邊界與停用的舊入口。
- [25D100 負調整](quiet/d100.png) 和七種混擲使用真實物理。拒絕重擲的邊界用測試專屬的 8、3 序列。滿夾測試以 23 張兩種模式的快照核對 20 張上限、翻頁與兩端停止。
- [20 項名單末端](quiet/long.png) 檢查換行。自動測試另檢查組字中的 Enter、同名提示、隱藏項目復原與紙外收回。iPhone Safari 的原生注音、觸感、音量、鍵盤高度和安全區另記於[實機清單](iphone-checklist.md)。

### 2026-12-20 驗收紀錄

| 範圍 | Chrome | WebKit |
| --- | --- | --- |
| 2.4 雙機試玩 | 7 項通過 | 7 項通過 |
| 歷代實驗室與共用邏輯 | 29 項通過 | 29 項通過 |
| 原產品瀏覽器測試 | 5 項通過 | 5 項通過 |

原產品另有 5 項 Node 測試通過。完整實驗室首輪有兩項滿夾測試同時選到測試票夾及機身自帶的隱藏票夾，已改為核對開啟中的紙張數量。補入直接開啟 HTML 的入口檢查後，重跑 2.4 整組，兩套瀏覽器均通過。iPhone 實機尚待試玩。
