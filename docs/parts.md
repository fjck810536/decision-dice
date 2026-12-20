# 實驗零件庫　01　｜　Decision Dice

這裡保存可操作的東西，也保存何時不要用它。為了讓下一件作品能從空白開始，零件用手感、字與光、構圖、聲音、流程編目。不同版本的同名代號只在當時的實驗有意義。例如 D2 在液晶、封面和音色指三種不同的東西。

## 一分鐘試用

在專案執行 `npm run parts` 或雙擊「實驗零件庫.command」。同 Wi-Fi 用 `npm run parts:phone`。目錄在 `/lab/parts/`，可用 `#pull`、`#type`、`#paper`、`#voices`、`#impacts` 直達試片。

1. 拉紅色握把試過刻線前後的差別。再選「翻頁與存根」，撥一張。選「點陣印刷」換上自己的字。聲音頁有 13 個定案聲部與一次實擲回聽。
2. 選「選入新作」，在「新作開工單」切換點子多與空白兩條路。每件帶一題反問，草稿依此瀏覽器與來源保存。下載 Markdown 才能跨裝置帶走，資料不會上傳。
3. 在「考察與原型」回到歷代實驗。原始碼連結釘在網頁 3.0.2 的原始碼。圖庫是當時的試片，不能當成今天的出貨參數。要比較動態請回到原型。
4. `npm run parts:pack` 重建一份可直接開的離線 HTML 和一包可拆的來源。離線檔可試操作、讀覆盤、聽聲音與匯出，完整 3D 機台需從專案開啟。轉交時保留授權和來源。開發工具不進入正式網站。

## 已拆開的能力

| 編號 | 可以拿走 | 接法與邊界 |
| --- | --- | --- |
| 01 | [行程](../lab/kit/travel.js)、[連桿](../lab/kit/direct.js) | 傳入 button 與 length、move、engage、release。舊作 85% 落榫，取消回傳 false。示範是正面量具，真 3D 應用要從轉軸重投影。不能在 move 內提交結果 |
| 02–03 | [按鍵](../lab/kit/parts.js)、[鍵帽](../lab/machine/controls/parts.js)、[面板](../lab/machine/refine/display.js) | HTML 基礎控制可搭配 parts.css。3D 鍵帽、玻璃 UV 對應、機身明暗要配合新場景。字串模板只傳可信文字，玩家輸入走文字節點 |
| 04–05 | [翻頁](../lab/kit/mechanics.js)、[熱感紙](../lab/kit/thermal.js)、[拖鏡](../lab/kit/direct.js) | 由外部提供資料與事件。熱感紙需 dotType、phosphor、thermal.css 和按鈕基本樣式。模板仍有「吉凶自負」等原作字樣，跨作先換文案、章與 restore 語意。ledger.js 綁原本的 SessionState |
| 06–09 | [像素工具](../lab/kit/raster.js)、[點陣字](../lab/kit/dot-type.js)、[擠出字](../lab/kit/raised-type.js) | 前兩者使用原生 Canvas，傳入字庫和固定 seed。擠出字需 Three.js r179。盤面、攝影機、切光材質和低模須為新物件校正 |
| 10–13 | [視角](refine.md)、[舞台](desk.md)、[字標](cover.md)、[投光與玻璃](finish.md) | 可重用比較法、鏡頭參數結構和製版工具。字標是手改資產，保留 SVG 再做光柵。換題材要重新選代表字、分行與節奏 |
| 14–15 | [候選錄音](../lab/sound/near/sources.json)、[實際搭配](../lab/sound/near/score.js)、[接觸時序](../lab/sound/near/impact-fixtures.js) | 聲音由 Web Audio 和 Vite 資產解析供應，第一次互動才解鎖。四層為接觸、傳動、機身與收尾。播放資料只帶時間、力道和聲像，不餵物理引擎 |
| 16–18 | [三格線稿](../art-source/cover/wire.mjs)、[決策](../src/choice/decision-engine.js)、[離線更新](web-app.md) | 移植「結果和演出分離」、舊版升級測試與白名單。新作品要換 cache 前綴、作用範圍、清單與版本。機率、骰面判值、裝置簽署和發布命令保留原專案 |

### 最小使用例

在新專案保留 travel.js 和 direct.js 的相對位置，建立任意按鈕。請給按鈕至少 44px 的命中面積，鍵盤也能操作。樣機見 [lever.js](../lab/parts/lever.js)。

```html
<button id="handle" style="min-height:48px;touch-action:none">拉動</button>
<output id="note">尚未開始</output>
<script type="module">
import {bindTravel} from './lab/kit/travel.js';
const handle=document.querySelector('#handle');
const note=document.querySelector('#note');
const detach=bindTravel(handle,{
  length:()=>96,
  move:f=>handle.style.transform='translateY('+96*f+'px)',
  engage:()=>{note.textContent='已到位';},
  release:ok=>{note.textContent=ok?'已啟動':'已取消';}
});
// 移除元件時呼叫 detach()
</script>
```

## 重新打開所有實驗

| 時期 | 指令或入口 | 看哪個差異 |
| --- | --- | --- |
| M6、A／B | `npm run dev`、`npm run lab`、`/lab/kit/` | 舊式舞台、實體機和光碟軟體。獨立元件用訊號脈衝示範 |
| C1–C3、精修 | `npm run machine`、`npm run refine` | 同一姿態比渲染，再拆盤面、顯示器、三種燈、五個鏡位和 D 組試色 |
| 2.2–2.5 | `npm run controls`、`desk`、`quiet`、`relief` 均加 npm run | 對照查詢鍵、A／B／C 舞台、紙與票夾、平面與立體提示 |
| 2.6–2.9 | `npm run home`、`npm run cover`、後者加 `-- --mix` 或 `-- --finish` | 原遠景、三封面、D0–D3、E0–E3。正式 E2 在 mobile/player-config.js 另設 4px |
| 音效 | `/lab/sound/`、`npm run sound` 加 `-- --second`、`-- --third` 或 `-- --fourth` | 電子／取樣／合成、真機、送料、大小鍵與紙、接觸。單聽後要回原型實操 |
| 上線驗證 | `npm run web`、`npm run test:site`、`npm run test:update` | 新裝、離線、升級失敗、恢復連線、不中斷和下一次啟動。最終 iPhone 實測另列 |

## 考察簿

以下是本案用過或列為候選的資料，按用途回填。外部 Skill 只作研究，沒有整包安裝。遊戲的圖像、字標與音檔不隨零件庫轉交。

### 畫面與互動

- [Inscryption 開發訪談](https://www.gamedeveloper.com/design/how-game-jam-sacrifices-became-inscryption)　物件自己承載訊息，局部打光引導閱讀。2.4 之後也允許玩家視角的文字，避免硬加實體牌子。
- [Pony Island 操作研究](https://www.gamedeveloper.com/design/how-i-pony-island-i-teaches-players-to-break-a-game) 與 [Sauna2000 開發畫面](https://moyahorror.itch.io/sauna2000/devlog/145832/fresh-pics-from-muhvijrvi)　前者看舊軟體的行為，後者看粗糙日常物件的比例。回到 C3 檢查兩者如何共處。
- [Papers, Please 進場節拍](https://dukope.com/devlogs/papers-please/tig-02/)、[多語言工具](https://github.com/PapersPleaseLoc/PapersPleaseLoc.github.io)、[點陣排版](https://dukope.com/devlogs/papers-please/localizing-1/) 和 [手機構圖](https://dukope.com/devlogs/papers-please/mobile/)　研究整張畫面的空拍、分組標題、背景和入口。Downwell、返校與 Balatro 為當時提過的次要候選，沒有主導定案。
- [低模](https://github.com/arjun988/blender-skills/blob/main/.claude/skills/lowpoly-style/SKILL.md)、[PSX 風格](https://github.com/arjun988/blender-skills/blob/main/.claude/skills/psx-horror-style/SKILL.md)、[Summer 渲染](https://github.com/SummerEngine/summer/blob/main/library/skills/psx-retro-rendering/SKILL.md)、[PS2 架構](https://www.copetti.org/writings/consoles/playstation-2/)、[Three.js Skills](https://github.com/CloudAI-X/threejs-skills)　拆開幾何跳動、紋理取樣與解析度。可執行的依據是本案的 art-source/machine.py、moulds.json 和 render.js，版本以專案鎖檔為準。
- [PixelForge](https://github.com/ervareza/agent-skill-pixel-art)、[Retro Web UI](https://github.com/ririri-rgb/retro-web-ui)、[JS Paint](https://github.com/1j01/jspaint/blob/master/src/image-manipulation.js)　研究低解析筆刷、圖示與原生操作習慣。復古主題直接套用容易又回到範本。

### 字體與印刷

- [柑仔蜜](https://blog.justfont.com/2023/11/kamabit-designstory/)、[視覺重心](https://blog.justfont.com/2018/07/jf-typeclass-intro-1/)、[標準字減法](https://blog.justfont.com/2021/11/greenvines-new-logotype/)　看招牌外形、字面補償和密字簡化。Font Aesthetics Skill 只留發想備查，字骨要逐字看。
- [源樣明體](https://github.com/ButTaiwan/genyo-font)、[源流明體](https://github.com/ButTaiwan/genryu-font)、[Fontra](https://github.com/fontra/fontra)、[Bits'N'Picas](https://github.com/kreativekorp/bitsnpicas)　研究比例和編修方法。實際製版由 art-source/cover/strokes.mjs 和 build.mjs 生成。早期 A／B 的 Noto 輪廓保留於舊樣。
- [長坂點宋](https://github.com/yzdnn/ChangBanDianSong-16)、[正格點黑](https://github.com/yzdnn/ZhengGeDianHei-16)、[俐方體](https://github.com/ACh-K/Cubic-11)　機身、螢幕與小字。輸入版本見 art-source/machine-type.mjs。改名字庫與 OFL 一起留存。

### 聲音與交付

- [近聽室出處](../lab/sound/near/CREDITS.md)保留錄音者、原作網址、授權、擷取毫秒與加工。來源表有 25 筆用途，含重複來源的不同片段。Epson、熱感機、標籤機、Zebra 電磁收音、Olympia、古董拉霸、投影機鍵、街機鍵、旋鈕、開關、書頁和碰撞分開。早期 [Kenney 取樣](../lab/sound/CREDITS.md)另存。研究時另聽 Panasonic、對講機、InspectorJ、Space Station 14 和 Mindustry 作比較。
- [sfx-skill](https://github.com/owoevan-dev/sfx-skill)、[Phantom Mix Engineer](https://github.com/fadelabs/phantom/blob/main/plugin/skills/mix-engineer/SKILL.md)、[Sound Design Toolkit](https://github.com/SkAT-VG/SDT)　分層、增益比較、摩擦與接觸。候補 [Game Sound Effect](https://github.com/GhazaGG/Game-Sound-Effect-for-Claude)、[ZzFX](https://github.com/KilledByAPixel/ZzFX)、[Game Audio Design](https://github.com/gamedev-skills/awesome-gamedev-agent-skills/blob/main/skills/disciplines/audio-design/SKILL.md) 和 [年代聲響](https://github.com/abagames/agentic-gamedev-skills/blob/main/.agents/skills/building-era-authentic-game-audio/SKILL.md)。
- 真正的交付工具為 Vite、Playwright、Node、esbuild、Three.js、cannon-es、Web Audio、Blender、Python、ffmpeg、Xcode 與 Android 建置工具。Godot、Illustrator、Photoshop 是當時候選，這次不把它們列為必備。參閱 [Apple 加入主畫面](https://support.apple.com/zh-tw/guide/iphone/iphea86e5236/ios)、[Apple 帳號限制](https://developer.apple.com/help/account/basics/about-your-developer-account) 和 [WebKit 儲存政策](https://webkit.org/blog/14403/updates-to-storage-policy/)。

## 繼續累積

在 [catalog.js](../lab/parts/catalog.js) 加入一筆。保留穩定代號、操作方式、具體觀察、反問、適用邊界、來源和至少一個可還原的例子。試片可在 [samples.js](../lab/parts/samples.js) 新增，公用事件與繪圖留在 lab/kit。先確認沒有作品專用依賴，再列作可搬。加入素材要同步補授權。測試用 `npm run test:lab -- parts.spec.js` 和 `npm run parts:pack`。
