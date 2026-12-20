# 2.8 ｜ A 的排版，C 的厚度

[試玩 D2](http://127.0.0.1:5183/lab/machine/cover/?preset=d2) · [三款並排](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d2&compare=1) · [作者原始網址](http://127.0.0.1:5183/lab/machine/cover/?tools=1&center=81&width=70&cut=0&spot=1&shade=55&tempo=50&frontOn=0&topSpeed=10&title=a) · [2.7 製版紀錄](cover.md)

啟動用 `npm run cover -- --mix`。在信任的區域網路用 `npm run cover:phone -- --mix`，依終端機當次顯示的網址或 QR Code 開啟。既有「遊戲封面試玩」捷徑仍開 2.7，在選單顯示開發工具後可切換到 2.8。

## 比較基準

D0 保存原來的 A 字標、C 送料背景、紙白入口和石墨斷電材質。從 2.7 的調校網址讀到雙機占寬 70%、機身中心 81%、輪廓亮度 55%、探照燈開、節拍速度 50%、純文字、前排關、頂帶速度 10%。後兩項留給 A 背景，用 C 送料時沒有作用。所有提案沿用同一組攝影機與入口位置。中心設定仍受底部操作區保護。

| [D0 原調校](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d0) | [D1 鉛印](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d1) | [D2 鑄字](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d2) | [D3 方切](http://127.0.0.1:5183/lab/machine/cover/?tools=1&preset=d3) |
| --- | --- | --- | --- |
| ![調校基準](mix/d0.png) | ![鉛印](mix/d1.png) | ![鑄字](mix/d2.png) | ![方切](mix/d3.png) |
| 套紅與舊塊面 | 明體三角收筆、薄側壁、象牙與苔綠 | 中等橫筆、削平收筆、青瓷與墨綠 | 厚橫、方肩、深側壁、霜銀與孔雀綠 |

三款同樣將「與」縮小，字級、三行斷行、斜度、字距、浮動節奏與 A 一致。「擲骰」的側壁最厚，第二、三行依序收薄。新色盤讓字面、側壁和骰影共享一組色調，收去紅色套印。D2 是提案起點，尚待作者選定。

## 一次看一個差別

- 先按暫停，再按 D0–D3。切換、並排、從並排選出一款都保留 2.8 的時鐘。按「下一格」推進約 16.7ms，只有「重播進場」主動重新起拍。減少動態時先顯示 1600ms 的定格。
- 寬高均至少 640px 可比較[字形](http://127.0.0.1:5183/lab/machine/cover/?preset=d2&tools=1&compare=1&axis=title)、[配色](http://127.0.0.1:5183/lab/machine/cover/?preset=d2&tools=1&compare=1&axis=ink)、[入口綠字](http://127.0.0.1:5183/lab/machine/cover/?preset=d2&tools=1&compare=1&axis=entry)或[背景](http://127.0.0.1:5183/lab/machine/cover/?preset=d2&tools=1&compare=1&axis=field)。點其中一欄只帶回正在看的變數。窄手機用 D0–D3 和下方的調校選單。
- 入口可在紙白、G1 草綠平面、G2 青磷厚字、G3 映像管亮綠間切換。[入口打樣](mix/compare-entry.png)使用同一套正格點黑，綠字每個墨點在 480px 內部畫面佔 2 × 2 像素。觸控區保持原位。
- 外觀參數保存在網址。要比較同一張存根時，請在同一分頁切換。另開網址或重新整理都會開始新的工作階段。

## 外光與電源分開

2.7 為確實斷電，遠景把所有物件換成灰黑材質。游標只能提高這層材質的亮度，原本泛黃的塑膠、磨損和印刷都看不到了。2.8 的 L1、L2 重新取樣物件的顏色、貼圖和法線。液晶維持暗色，機器內部的發光圖不參與反射。L3 另走通電時的場景照明。坐定後統一回到既有 D2 液晶與 K2 鏡位。

| [L0 石墨斷電](http://127.0.0.1:5183/lab/machine/cover/?preset=d2&lamp=off) | [L1 隨指照明](http://127.0.0.1:5183/lab/machine/cover/?preset=d2&lamp=rake) | [L2 暖光照殼](http://127.0.0.1:5183/lab/machine/cover/?preset=d2) | [L3 雙機通電](http://127.0.0.1:5183/lab/machine/cover/?preset=d2&lamp=live) |
| --- | --- | --- | --- |
| 保留 2.7 的灰黑色塊 | 暗底，光隨游標、按住或鍵盤焦點移動 | [左機受光](mix/hover.png)，右機仍保留原亮度 | [開啟液晶、格線、按鍵與票夾光](mix/powered.png) |

「隱形探照燈」和「探照亮度」獨立控制互動光。L2 留有固定桌燈，方便沒有滑鼠的裝置辨認入口。要看全斷電原貌，選 L0 並關閉探照燈。

## 骰子怎麼轉

[背景比較](mix/compare-field.png)保留 C 原版塊面。新背景另有立體平移、隨拍翻骰和立體定格。用「骰影濃度」控制明暗，也能隱藏文字檢查骰子運動。

[背景模型](../lab/machine/cover/reel.js)沿用待機 D6 的面向與點數，建立六個面、十二個倒角和八個角面。以四元數計算轉動，再依透視、遮擋與法線亮度投影到同一個點陣畫布。點孔是跟隨各面投影的印記。每拍平移 72 個內部像素，約前 37% 的時間翻四分之一圈，接著停住。四排沿用 C 的 1060ms 週期與逐排 6.5% 延遲。作者的 50% 速度約每 2.12 秒一拍。完全不取亂數、不載入物理、不寫存根，遊戲中的擲骰仍然讀取實際落定姿態。

## 來源與檢查

- [製版程式](../art-source/cover/build.mjs)共用十一字骨架。用 `node art-source/cover/build.mjs --mix` 生成[可編輯 SVG](../art-source/cover/mix.svg)與[點陣圖](../lab/machine/cover/mix.png)。手動修 SVG 後加 `--raster` 只更新點陣圖。2.7 的 signs.svg 與 signs.png 保留。
- [調校組合](../lab/machine/cover/study.js)、[字標排版](../lab/machine/cover/lettering.js)、[入口](../lab/machine/cover/entrances.js)、[光線](../lab/machine/cover/lamps.js)分開維護。
- `npm run test:lab -- mix.spec.js cover.spec.js` 檢查 D0 定格畫面、左右受光、切換世代與網址、相同節拍、六種直向尺寸和進機返回。原版用 `npm run check`，實驗室用 `npm run test:lab`。[iPhone 實機驗收](iphone-checklist.md)另記。
