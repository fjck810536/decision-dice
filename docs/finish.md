# 2.9 ｜ 映像管封面與原尺寸操作

[直接試玩](http://127.0.0.1:5183/lab/machine/cover/?preset=e2) · [開啟調校](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=e2) · [E0 定格基準](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=e0) · [原始 2.8 網址](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d2&lamp=rake&shade=50&beam=120&entry=tube&density=220)

執行 `npm run cover -- --finish`。手機在同一個可信任的 Wi-Fi，用 `npm run cover:phone -- --finish` 顯示網址和 QR Code。若連接埠已被占用，請依終端機的網址開啟。

[2.9.1 玩家版與機件試音室](mobile.md)另收錄兩平台建置方式、取樣與合成的試聽比較。

## 陰極射線與線稿試玩

[0／2／4px 同拍比較](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&tools=1&compare=1&axis=depth) · [2px 薄鑄](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&depth=2) · [4px 厚鑄](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&depth=4) · [停在線稿畫面](http://127.0.0.1:5183/lab/machine/cover/?preset=e2&depth=4&wire=1)

三欄固定字級、色相、待機與感應亮度。手機在「調校項目」選「陰極字厚」，可調 0–5px。達 3px 厚且字級至少 32px 時，字面額外加一列墨點，避免放大整個入口。只影響 G5。

![陰極字厚打樣](finish/cathode-cast.png)

| [線稿 D20](finish/cathode-D20.png) | [線稿 D100](finish/cathode-D100.png) | [讀號後直達結果](finish/cathode-ready.png) |
| --- | --- | --- |
| ![D20 線稿](finish/cathode-D20.png) | ![十位骰與個位骰同時顯示](finish/cathode-D100.png) | ![全畫面輕點看結果](finish/cathode-ready.png) |

1. 載入時輕點畫面任一處切下一顆。每顆只播 3 格，減少動態下顯示靜格。正常啟動時就緒即進首頁。`wire=1` 供逐顆試看，出現「進入」後手動繼續。
2. 先載入封面、字庫與機身。進擲骰機或選用骰子抽選時預載物理模組，實擲才建立引擎。純滾輪路徑不載入物理。
3. 鬆開拉桿、滾輪運轉、骰子尚未落定及不計重擲時保留演出。底部出現「點一下看結果」後，輕點畫面任一處可跳過分批讀值、小計、讀號與剩餘送紙。輕點一次就能拿到完整單據。重播同樣可略過，歷史筆數不變。

[線稿製版程式](../art-source/cover/wire.mjs)直接讀取 polyhedra.json，去除共面三角形的對角線、隱藏背面，將一次對稱旋轉分為三格，寫回首頁 SVG 區段。執行 `node art-source/cover/wire.mjs` 即可重建[七種共 21 格打樣表](finish/wire.svg)。原始 SVG 約 5.7 KB，瀏覽器不需額外下載模型來播放線稿。

## 上輪比較基準

| [E1 待機](http://127.0.0.1:5183/lab/machine/cover/?preset=e1) | 指向左機 | [移開標題看骰面](http://127.0.0.1:5183/lab/machine/cover/?preset=e1&noTitle=1) |
| --- | --- | --- |
| ![E1 原尺寸](finish/e1.png) | ![左機殼和擲骰入口一起變亮](finish/left.png) | ![四排混合骰](finish/cast.png) |

## 一次比較一件事

E0 保留作者在 2.8 的 D2 鑄字、青瓷與墨綠、雙機占寬 70%、中心 81%、L1、輪廓 50%、探照 120%、G3、純 D6、骰影 220% 與節拍 50%。E0 沿用游標追光和無效果畫面。進入機器後，E 系列都能試用新手勢。原始 D2 網址仍保有舊操作。

[E1 青磷](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=e1)、[E2 陰極射線](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=e2)、[E3 厚字](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=e3) 都使用固定雙區、七種混合與 T1。作者選定 E2 陰極射線。預設沿用平面 32px，鑄字厚度待定。

寬高均至少 640px 可並排。先暫停，再按「下一格」檢查同一拍。指向一台機器可同時觀察三欄，點一欄帶回那項設定。小螢幕可逐款切換。按「預設」還原當前組合。複製網址可分享外觀，另開或重整會開始新工作階段。

| 並排試玩 | 觀察重點 | 定格 |
| --- | --- | --- |
| [入口](http://127.0.0.1:5183/lab/machine/cover/?preset=e1&tools=1&compare=1&axis=entry) | G4 青磷 36px、G5 陰極射線 32px、G6 厚字 40px。可再調色相、字級、待機與感應亮度、光暈 | [比較圖](finish/entry.png) |
| [玻璃](http://127.0.0.1:5183/lab/machine/cover/?preset=e1&tools=1&compare=1&axis=tube) | T0 關閉、T1 深黑、T2 帶灰綠底光。在字標內孔、桌緣與畫面外觀察差異 | [比較圖](finish/tube.png) |
| [骰型](http://127.0.0.1:5183/lab/machine/cover/?preset=e1&tools=1&compare=1&axis=assortment) | 純 D6、七種混合、混合剪影。可關閉字標比較四排轉面 | [比較圖](finish/assortment.png) |

## 機器操作

- **單擲**　點頂列換骰型，顆數左右側分別減加。超過 50 個物理骰體時保留原設定。D100 每組占兩個骰體。
- **混擲**　按住一格，頂列顯示指到的骰型和顆數。可以滑到另一格，放開後旋鈕才轉。滑出玻璃取消。用實體加減鍵修改顆數與調整值。
- **選擇機**　點項數兩側調整 2 至 20 項，點右上抽法切換。握把、桿身、滑槽均可往下拉，到 85% 卡住後放開抽選。未卡住放開就復位。只有紅握把能輕點抽選。結果液晶供讀值，點紙條看明細，票夾翻歷史。
- **左右換機**　從桌面、機殼空白處、骰盤或鼓輪拖動。擲骰往左，選擇往右。水平超過 10px 且大於垂直的 1.3 倍就跟手。超過畫寬四分之一，或超過 32px 且末速高於 0.55px/ms 才換機。慢拖一小段後放開會退回。原有換機文字和實體鍵仍可用。
- **鍵盤**　左右轉旋鈕，上下增減數量，M 切模式，方括號調整加值，空白鍵啟動，H 看存根。首頁用 Tab 選入口。操作中按 Esc 取消手勢。

| [單擲 320px](finish/single-568.png) | [混擲按住改選](finish/selected.png) | [拖到兩機中間](finish/slide.png) | [拉桿行程](finish/pull.png) |
| --- | --- | --- | --- |
| ![單擲](finish/single-568.png) | ![混擲](finish/selected.png) | ![換機](finish/slide.png) | ![拉桿](finish/pull.png) |

## 製作與驗收

- [先製版](../art-source/cover/reel.mjs)時在 5183 啟動封面，另開終端機執行 `node art-source/cover/reel.mjs`。由既有幾何與刻字生成 [JSON](../lab/machine/cover/polyhedra.json) 和[圖集](../lab/machine/cover/polyhedra.png)。一般試玩可直接用已保存的檔案。[混合背景](../lab/machine/cover/polyhedra.js)只使用外形與印記，D100 十位和個位共用一格。四排依固定次序與起始姿態翻轉，50% 速度每 2.12 秒一拍，16 拍復位。首頁不載入物理引擎。
- [光學收尾](../lab/machine/cover/glass.js)在合成 480 × 720 畫面後取樣亮處 1–3px，依畫面縮圖產生外溢光。掃描線依實際螢幕像素間距另繪。雙區定位以機殼為準，約 160ms 交替、180ms 退光。推鏡時淡出，坐定沿用 D2 與 K2。
- [座標和手勢](../lab/kit/direct.js)只接收投影與指標座標。液晶射線交點映回 160 × 84 的[格線](../lab/machine/cover/panel.js)。裝置像素密度不會放大手指的可點範圍，精細操作另有實體控制及鍵盤。拉桿以鏡頭投影行程換算。
- `npm run test:lab -- finish.spec.js cathode.spec.js` 檢查 E0 與原網址、三項比較、局部投光、混合循環、液晶與手勢。尺寸為 320 × 568、375 × 667、390 × 664、390 × 844、430 × 932、768 × 1024。另測 DPR 1、2、3。完整回歸使用 `npm run test:lab` 和 `npm run check`。[iPhone 實機](iphone-checklist.md)單獨驗收。
