// Each drawer has a stable URL, evidence, one transfer question and a route back to the original bench.
export const groups=['手感','字與光','構圖','聲音','流程'];
const cover='machine/cover/?tools=1&preset=e2&depth=4';
const desk='machine/desk/?method=slot';
const near='sound/near/?round=';
const item=(id,group,title,kind,stage,tryIt,lesson,ask,lab,doc,files,shots={})=>({
  id,group:groups[group],title,kind,stage,tryIt,lesson,ask,lab,doc:'docs/'+doc+'.md',files:files.split(' '),shots
});
export const parts=[
  item('pull',0,'拉桿與卡榫','實作','lever',
    '拖紅色握把，試一次放到一半、一次拉過刻線再放。也能點按或用空白鍵。','三處都能起拉，只有握把可以輕點。越過 85% 只落榫，放手才算一次。這個獨立樣機只計次，不抽選。','手指在哪一刻還能反悔？換了機構，刻線應該放哪裡？',
    cover,'finish','lab/kit/direct.js lab/machine/desk/gestures.js lab/machine/desk/room.js'),
  item('key',0,'內照式按鍵','對照','gallery',
    '切換熄滅、可按與按住，遮住字再猜何時能動。','同一顆鍵先確認再擲骰讓人遲疑。固定它的動詞，深色鍵帽內的紅光只交代可用性。','拿掉「確認」有什麼後果？需要防誤觸，還是需要先看清設定？',
    'machine/controls/','controls','lab/machine/controls/parts.js lab/machine/controls/operation.js',{熄滅:'controls/off',可按:'controls/lit',按住:'controls/held',回彈:'controls/released'}),
  item('glass',0,'原尺寸液晶','對照','gallery',
    '先看有查詢鍵的舊面板，再看直接操作的混擲清單。','移除重複入口後，液晶只做有空間對應的操作。按住預覽，滑出取消，小格另有旋鈕與實體鍵。','手指擋住讀數時，別處能看見現在選到什麼嗎？',
    cover,'finish','lab/kit/direct.js lab/machine/refine/display.js lab/machine/desk/gestures.js',{舊查詢鍵:'controls/lookup',混擲:'finish/selected',小螢幕:'finish/single-568'}),
  item('paper',0,'翻頁與存根','實作','paper',
    '抽出兩張試作記錄。向左看舊頁，往回撥或按箭頭，試一次照單設定。','短票揭曉本次，夾子保存多次。照單設定帶回條件，留給使用者決定何時開始。此處只帶回試片選擇。','這次要找回的是結果、條件，還是當時的動作？',
    'machine/quiet/','quiet','lab/kit/thermal.js lab/kit/thermal.css lab/kit/mechanics.js lab/machine/desk/ledger.js'),
  item('swipe',0,'換景與手勢','對照','gallery',
    '比較舊方向牌、橫移過程與懸浮提示，再到原型試短滑折返。','紙面翻頁、滑動換機、面板選取都會橫移。起手處先取得操作權，判軸後不搶走，取消不能誤啟動。','如果在另一個控制上放手，誰應該收到這次操作？',
    cover,'finish','lab/kit/direct.js lab/kit/mechanics.js lab/machine/desk/gestures.js',{方向牌:'desk/a',過場:'finish/slide',懸浮字:'relief/angled'}),
  item('type',1,'點陣印刷','實作','type',
    '輸入下一件作品最密的幾個字。切換紙面和磷光，縮小再看。','同一套字骨透過紙纖維和發光呈現兩種來歷。字庫外的字另行光柵化，保留可讀取的文字。','輸入罕字、重名警告或空狀態時，還像同一件作品嗎？',
    'machine/quiet/','quiet','lab/kit/raster.js lab/kit/dot-type.js lab/kit/phosphor.js art-source/machine-type.mjs lab/machine/type/terminal-OFL.txt'),
  item('lift',1,'空間中的提示','對照','gallery',
    '比較平面、初次直立和縮短側壁的版本，注意「根」字。','換機字 H3 接近才抬起，存根 H2 輕飄。兩個任務分開處理。字軸沿桌子移，觸控區保持穩定。','哪個入口需要在沒人碰時被發現？哪個應該安靜？',
    'machine/relief/?tools=1','relief','lab/kit/raised-type.js lab/machine/relief/titles.js lab/machine/relief/printing.js',{平面:'relief/flat',直立初試:'relief/upright-first',修形:'relief/upright',按住:'relief/press'}),
  item('beam',1,'票夾的切光','對照','gallery',
    '先看沒有提示的夾子，再添字，最後只換冷暖。','字疊在紙面高光上會消失。讓光找出紙邊，字停在夾口上方，兩者分擔注意力。','關掉字和特效後，看得出這是可以取用的東西嗎？',
    'machine/relief/?tools=1','relief','lab/machine/relief/window.js lab/machine/relief/printing.js',{暖光:'relief/l1',加字:'relief/l2',冷光:'relief/l3',初版:'relief/first'}),
  item('material',1,'低模與可讀性','對照','gallery',
    '先看 C1–C3 的輪廓，再比同鏡位材質和四倍字面。','喜歡 C3 的整體感，也需要更小的鋸齒。先提高取樣、調字面與底座間距，再決定要留多少破碎。','哪一塊要遠看像舊物，哪一行數字必須一眼讀對？',
    'machine/?view=all','machine','art-source/machine.py lab/machine/render.js lab/machine/profiles.json lab/machine/refine/scene.js',{三款:'machine/profiles',同鏡位:'refine/same-view',筆畫:'refine/type-4x'}),
  item('camera',2,'五個鏡位','對照','gallery',
    '切換 K0 到 K4。用目光從螢幕走到旋鈕，留意哪個角度手會擋字。','K2 坐姿保留機身厚度。以同一姿態比構圖，再把狹窄按鍵、出紙和最邊緣都點過。','觀者是站著看、坐著用，還是把東西拿近臉？',
    'machine/refine/?set=d','refine','lab/machine/refine/scene.js lab/machine/controls/profile.json',{K0:'refine/k0',K1:'refine/k1',K2:'refine/k2',K3:'refine/k3',K4:'refine/k4'}),
  item('drums',2,'三種抽選舞台','對照','gallery',
    '比較 A 雙鼓輪、B 映像管與 C 複合機。開原型看停輪回彈。','作者選 A。先讓三個外觀共用同一份結果和時序，避免把抽中的喜悅誤認為偏好造型。','最後一下停住，眼睛是跟著一個零件，還是在找結果？',
    desk,'desk','lab/machine/desk/stages.js lab/machine/desk/play.js lab/machine/desk/ledger.js',{雙鼓輪:'desk/a',映像管:'desk/b',複合機:'desk/c'}),
  item('title',2,'十一字標題','對照','gallery',
    '看 A 的斷行、B 的留黑、C 的側壁，再看混合版 D2。','保留 A 的行框和 C 的重量，獨立處理配色。先做擲、骰、礙、置，再驗證其餘字和陰影。','值得帶走的是語句的斷點、筆畫結構、負空間，還是進場的拍子？',
    'machine/cover/?tools=1&compare=1','cover','art-source/cover/strokes.mjs art-source/cover/signs.svg art-source/cover/mix.svg art-source/cover/build.mjs lab/machine/cover/lettering.js',{街機:'cover/a',打烊:'cover/b',作業:'cover/c',鑄字:'mix/d2'}),
  item('tube',2,'封面玻璃與骰影','對照','gallery',
    '各排只比一軸。看入口亮度，再看骰型與玻璃對暗部的影響。','E2 用混合骰、雙區投光、T1 和 4px 陰極射線字。高密度掃描線留在合成最後，進機台就退場。','把效果全關，還辨認得出作品嗎？投光應該跟手還是照亮目標？',
    cover,'finish','mobile/player-config.js lab/machine/cover/study.js lab/machine/cover/glass.js lab/machine/cover/polyhedra.js art-source/cover/reel.mjs',{厚度:'finish/cathode-cast',入口:'finish/entry',骰影:'finish/assortment',玻璃:'finish/tube'}),
  item('voices',3,'機械近聽','試聽','audio',
    '點一個機件聽定案音，再聽另一個。試著分辨推紙和翻紙。','實操選擇覆蓋初聽。聲音由接觸、傳動、殼響和收尾構成，放手和按住分開處理。','喜歡的是哪一瞬間？把印字拿掉，只留推紙，還是你要的感覺嗎？',
    near+'3','mobile','lab/sound/near/score.js lab/sound/near/contacts.js lab/sound/near/rig.js lab/sound/near/CREDITS.md'),
  item('impacts',3,'碰撞的四個聲部','試聽','impact',
    '按落盤、互撞、撞框與滾停聽孤立接觸，或連聽一顆 D6。','整段落骰錄音疊播會把細節糊掉。依實際接觸時間、力道和密度逐次發聲，換音色沿用同一擲。','這件東西撞哪裡？同樣材質慢慢放下，還要發出一樣的聲音嗎？',
    near+'4','near','lab/sound/near/impacts.js lab/sound/near/impact-fixtures.js lab/sound/near/impact-trace.js lab/sound/near/CREDITS.md'),
  item('load',4,'等待與快進','對照','gallery',
    '看三格線稿中的兩種骰型，再回到完成的封面。','載入只播線稿。把首次換景的渲染和解碼提早做。真正結果已定才可略過演出，拖動不能當輕點。','哪段等待正在做不可省略的工作？哪段只在第一次有驚喜？',
    cover+'&wire=1','web-app','art-source/cover/wire.mjs tools/mobile/player.mjs tools/mobile/test-entry.mjs lab/machine/desk/app.js',{百分骰:'finish/cathode-D100',二十面:'finish/cathode-D20',封面:'finish/cathode-ready'}),
  item('truth',4,'結果與演出分離','對照','gallery',
    '核對百分骰的兩顆讀值，再看拒絕重擲和長單。','骰點由落定姿態讀出。選擇機採用有效值才記一張。滾輪的中間數字只是演出，回看與照單不重抽。','哪一刻資料已確定？重播、返回、略過和失敗各能改哪些資料？',
    desk,'physics-contract-v0.1','src/dice/face-resolver.js src/choice/decision-engine.js lab/machine/desk/ledger.js lab/take.js',{百分骰:'desk/d100',拒絕重擲:'desk/rejection-slip',長單:'quiet/long'}),
  item('entry',4,'讓舊版繼續可玩','對照','gallery',
    '從早期整機、遠景到封面。想像每個版本重開一次時，手會先碰哪裡。','實驗與玩家分開出貨。下載完整才切換快取，版本狀態放在選單，正在操作時不強制更新。','使用者明天會怎麼再打開？沒有電腦、沒有網路或換版失敗還能做什麼？',
    'machine/home/','web-app','tools/web/build.mjs tools/web/register.js tools/web/sw.js tools/web/test-update.mjs tools/publish.mjs',{早期:'machine/tray',工作桌:'home/front',封面:'finish/cathode-ready'})
];
export const benches=[
  ['A、B 試作',''],['獨立元件','kit/'],['C 三款','machine/?view=all'],['2.1 液晶','machine/refine/?set=d'],['2.2 燈鍵','machine/controls/'],
  ['2.3 雙機',desk],['2.4 減法','machine/quiet/'],['2.5 懸字','machine/relief/'],['2.6 遠景','machine/home/'],
  ['2.7 字標','machine/cover/?preset=a&tools=1'],['2.8 混合','machine/cover/?preset=d2&tools=1'],['2.9 封面',cover],
  ['初代音效','sound/'],...['真機','送紙','機件','碰撞'].map((name,i)=>['近聽 '+(i+1)+' '+name,near+(i+1)])
];
