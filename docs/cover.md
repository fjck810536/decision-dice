# 2.7 ｜ 尚未通電

[主提案 C](http://127.0.0.1:5183/lab/machine/cover/) · [比較工具](http://127.0.0.1:5183/lab/machine/cover/?tools=1) · [回看 2.6](http://127.0.0.1:5183/lab/machine/home/)

用 `npm run cover` 或雙擊 [遊戲封面試玩.command](../遊戲封面試玩.command)。同一可信任 Wi-Fi 用 `npm run cover:phone` 掃碼。網址以終端機當次顯示的埠號為準。需要 WebGL 和網路連線。

| [A 舊街機](http://127.0.0.1:5183/lab/machine/cover/?preset=a) | [B 打烊以後](http://127.0.0.1:5183/lab/machine/cover/?preset=b) | [C 決策作業](http://127.0.0.1:5183/lab/machine/cover/?preset=c) |
| --- | --- | --- |
| ![特粗明體與六列骰影](cover/a.png) | ![直排細長字與遠桌](cover/b.png) | ![雙行重字、紅色的與及小字副標](cover/c.png) |

新一輪的[混合字標與受光實驗](mix.md)保留這一版的 A、B、C，並把作者的調校值獨立存為 D0。

## 試玩

點左機或「擲骰」，點右機或「選擇」。C 開場可點上半部或按空白鍵、Enter 跳過。直接選機也能走近。[推鏡中](cover/walking.png)仍熄燈，坐定才回到 K2 與 D2。上方綠字換機，點票讀本次，桌邊票夾翻舊單。選單內可回首頁，鍵盤用 Esc。

遠景的選單可以靜音、翻閱存根、看說明或叫出開發工具。兩台的設定、結果及合計最近 20 筆存根留在同一個分頁。比較封面、重播進場、翻存根都不抽選。重新載入、開新分頁或重設全部才開始新工作階段。網址只保存外觀調校。

## 比較順序

1. 先無聲看 C。遠桌先出現，280ms 開始送料，600ms「擲骰」帶著紅色的「與」落下，第二排「選擇」從另一側進場。980–1,300ms 接合下排六字，1,300–1,600ms 左右入口依序出現。回程用四倍速復位。系統減少動態會直接到定格。
2. 轉到 B 檢查留黑與字的力量。右起三列，視線跟著落差向左、向下。背景沒有走帶。再看 A 的上方細帶、中間三排暗骰和下方兩排斜骰。A 的窄橫、粗豎、三角收筆和暗紅套印隨標題每秒八次取樣，骰影用螢幕更新時鐘。
3. 在[桌面並排](http://127.0.0.1:5183/lab/machine/cover/?tools=1&compare=1)比較三套完整構圖，或看[三款同鏡截圖](cover/proof.png)。視窗至少 640 × 640 才顯示「並排」。點一張即可放大試玩。三欄共用同一個 WebGL 畫面、鏡位和時間軸。在單張模式獨立更換字標與背景。手機底部先選調校項目，再改右側的值。「雙機占寬快選」可直接跳到 20%、30%、45% 或 60%。
4. 固定鏡位，改「字內圖形」。C1 是試玩起點。用純黑背景和純剪影排除背景和側壁影響。逐字檢視預覽 104 × 104 像素字面，可放大四倍。回到「整張封面」再試兩個入口。

| [C0 純字](http://127.0.0.1:5183/lab/machine/cover/?cut=0) | [C1 切面](http://127.0.0.1:5183/lab/machine/cover/?cut=1) | [C2 分岔](http://127.0.0.1:5183/lab/machine/cover/?cut=2) | [C3 撕口](http://127.0.0.1:5183/lab/machine/cover/?cut=3) |
| --- | --- | --- | --- |
| ![未刻槽的表面](cover/c0.png) | ![多面體](cover/c.png) | ![分支槽](cover/c2.png) | ![齒孔](cover/c3.png) |

## 攝影機和斷電

以雙機的三維包圍盒反推距離，用移軸保持俯角。預設占寬 30%、中心 79%、俯角 30°、視野 38°、水平 0°、走近 1500ms。可改到 18–70%、58–87%、12–65°、22–58°、水平 ±18°、500–3000ms。占寬包含包圍盒的空角。大機身配低中心時會自動往上讓位給入口。畫面用 480 × 720 取樣，遠景與坐姿共用攝影機和原模型。

首頁與走近途中，場景覆寫成只計算法線、材料深淺及高度的灰黑材質。完全略過照明、色圖、自發光與票夾切光。[探照燈](cover/spot.png)預設關閉，工具中單獨開啟後，在游標附近調亮一小塊。遊戲本身的出紙、聲音、滾輪、骰面與物理仍由舊模組負責。

## 十一字製作

- [筆畫座標](../art-source/cover/strokes.mjs) 以 48 格寫出十一字，四周各留兩格。先比較「擲、骰、礙、置」的手部、骨部、左右密度和重複橫筆，再處理其餘七字。三種收筆、粗細補償和墨邊在[製版程式](../art-source/cover/build.mjs)與[前端排版](../lab/machine/cover/lettering.js)分開調整。
- 在專案根目錄跑 `node art-source/cover/build.mjs` 產生[分組 SVG](../art-source/cover/signs.svg)和[點陣版](../lab/machine/cover/signs.png)。使用本機 Chrome。若已在向量工具直接改 SVG，用 `node art-source/cover/build.mjs --raster` 保留手改。重新生成前同步保存手改來源。
- [初版 C](cover/first.png) 的「擲」在 320px 幾乎塞住了中宮。把酋部內豎減到原本的 45%，放開骨部上方的間距。B 反過來加粗橫筆和放寬字面。C 的切痕在生成側壁前完成，每層向同一消失點收縮。六字副標保留完整筆畫。
- 字標骨架在本專案繪製。入口沿用[正格點黑點陣字庫](../lab/machine/type/)和既有授權，A 使用 [2.6 無字骰型圖](../lab/machine/home/strip.png)。遊戲參考僅用於研究，沒有匯入其圖像、文字或音樂。

## 研究與驗收

[Papers, Please 早期開發討論](https://dukope.com/devlogs/papers-please/tig-02/)裡有玩家建議先空兩拍再進標誌。C 用空場與送紙形成起拍，時間表由這件作品另訂。[多語言工具](https://github.com/PapersPleaseLoc/PapersPleaseLoc.github.io)及[點陣字製作紀錄](https://dukope.com/devlogs/papers-please/localizing-1/)讓我們把字面點陣化和最後排版分開驗收。[手機版改造紀錄](https://dukope.com/devlogs/papers-please/mobile/)則用來檢視直向時資訊的取捨。

B 參考 justfont 對[台灣招牌與舊書封](https://blog.justfont.com/2023/11/kamabit-designstory/)的觀察。十一字修形對照[中文字的視覺重心](https://blog.justfont.com/2018/07/jf-typeclass-intro-1/)與[標準字減法設計](https://blog.justfont.com/2021/11/greenvines-new-logotype/)。[源樣明體](https://github.com/ButTaiwan/genyo-font)、[源流明體](https://github.com/ButTaiwan/genryu-font)、[Fontra](https://github.com/fontra/fontra) 及 [Bits'N'Picas](https://github.com/kreativekorp/bitsnpicas) 留作比較與後續編修選項。

`npm run test:lab -- cover.spec.js` 驗證 Chrome、WebKit 的版面、跳過、推鏡、極端鏡位、存根、照單與延遲載入。打光測試會在 60% 占寬下移動游標，對照斷電的兩側像素，然後開探照燈確認左機局部提亮、右機亮度維持不變，關閉後再核對一次。尺寸為 320 × 568、375 × 667、390 × 664、390 × 844、430 × 932、768 × 1024。原版用 `npm run check`，歷代用 `npm run test:lab`。[iPhone 實機](iphone-checklist.md)另記，三款均待作者試玩。
