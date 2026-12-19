// Inputs are pinned. The new print spool is separate from the legacy subsets.
import {writeFile,mkdir} from 'node:fs/promises';
const dest=new URL('../lab/machine/type/',import.meta.url);
const inputs=[
  ['press','yzdnn/ChangBanDianSong-16/d5c59dbdbe43003a2639516f17c7c016c04c3660/','Sources/ChangBanDianSong-TC-16.bdf'],
  ['terminal','yzdnn/ZhengGeDianHei-16/ac81e4b58c34fd38ad1ab7ffe3cae9e0cd3ccd5f/','Sources/ZhengGeDianHei-16.bdf'],
  ['micro','ACh-K/Cubic-11/4c566f7d6cc5c05ee360fe9cff56b5da1fcafd4d/','fonts/ttf/Cubic_11.ttf']
];
const words='擲骰與選擇障礙輔助裝置吉成電機社新北市台灣製造電話修理服務保固逾期失效檢查合格年月日開關聲音啟動準備就緒運作中請稍候系統測試版記憶體設定轉動旋鈕換型顆數量加減調整值按下確認開始再一次結果小計總共明細點讀取完畢列印中出紙重來錯誤重新啟動無法連線網路載入等待投料中勿觸摸指示張領收本存根單據感謝惠顧恕不退費吉凶自負注意危險高壓內有零件老闆休息維修通過合計上限空白取消選定現場用於專抽籤使用轉向退回開票影像顯示器規格品名決策號碼操作變更已滿搖獎本次最多個實際體組種簡易命令返回條清除檔案完成維護送出卡住無紙補充列印機筆記詳細目錄抽選模式待命';
const alphabet=new Set([...words,...'源別池少增看排改紅鍵可盤每的正在翻頁螢幕或斷播繼續暫停時先子到物這款前是修廠責任售後輸入完裝設正負扭扳壞打退元內外條發有票電力自動號燈勿移空滿壓開始準備出貨輪模申異常裝備請按',...Array.from({length:95},(_,i)=>String.fromCodePoint(32+i))]);
const bdfOnly=process.argv.includes('--bdf');
const spool=process.argv.includes('--spool');
const opentype=bdfOnly||spool?null:(await import('opentype.js')).default;
const pinned=async url=>{
  const response=await fetch('https://raw.githubusercontent.com/'+url);
  if(!response.ok)throw new Error(url+' HTTP '+response.status);
  return response;
};
function fromBDF(text,letters){
  const glyphs={};
  for(const block of text.split('STARTCHAR ').slice(1)){
    const code=Number(block.match(/^ENCODING (\d+)/m)?.[1]);
    if(!Number.isInteger(code)||code>0x10ffff)continue;
    const letter=String.fromCodePoint(code);
    if(letters&&!letters.has(letter))continue;
    const [w,h,x,y]=block.match(/^BBX (.*)/m)[1].trim().split(' ').map(Number);
    const adv=Number(block.match(/DWIDTH (\d+)/)[1]);
    const rows=block.split('BITMAP')[1].split('ENDCHAR')[0].trim().split(/\r?\n/);
    const bits=Array(16).fill(0);
    for(let j=0;j<h;j++){
      const top=Math.max(0,Math.min(16-h,14-h-y));
      const shift=16-rows[j].length*4-x;
      bits[top+j]=shift>=0?parseInt(rows[j],16)<<shift:parseInt(rows[j],16)>>-shift;
    }
    glyphs[letter]=[adv,...bits.map(n=>n&65535)];
  }
  return glyphs;
}
function fromTTF(data){
  const font=opentype.parse(data);
  const glyphs={};
  for(const ch of alphabet){
    const g=font.charToGlyph(ch);
    if(!g.index)continue;
    const k=12/font.unitsPerEm;
    const path=g.getPath(0,Math.round(font.ascender*k),12).commands;
    const bits=[];
    for(let r=0;r<12;r++){
      const scan=r+.5, hits=[];
      let a,start;
      for(const v of path){
        if(v.type==='M'){a=start=v;continue;}
        const b=v.type==='Z'?start:v;
        if((a.y>scan)!==(b.y>scan))hits.push(a.x+(b.x-a.x)*(scan-a.y)/(b.y-a.y));
        a=b;
      }
      let row=0;
      for(let x=0;x<12;x++)if(hits.filter(n=>n>x+.5).length%2)row|=1<<(15-x);
      bits.push(row);
    }
    glyphs[ch]=[Math.round(k*g.advanceWidth),...bits];
  }
  return glyphs;
}
await mkdir(dest,{recursive:true});
for(const [name,repo,path] of inputs){
  if(spool){
    if(name!=='terminal')continue;
    const source=await (await pinned(repo+path)).text();
    const rows=Object.entries(fromBDF(source));
    // Unicode scalar, advance in pixels and sixteen big-endian scan lines.
    const bytes=Buffer.alloc(rows.length*37);
    rows.forEach(([letter,[advance,...bits]],i)=>{
      const start=i*37;
      bytes.writeUInt32BE(letter.codePointAt(0),start);
      bytes[start+4]=advance;
      bits.forEach((v,n)=>bytes.writeUInt16BE(v,start+5+2*n));
    });
    if(rows.length<13000)throw Error('點陣字庫不完整');
    console.log(rows.length,'glyphs',bytes.length,'bytes');
    await writeFile(new URL('terminal-spool.bin',dest),bytes);
    continue;
  }
  if(name==='micro'&&bdfOnly)continue;
  const letters=name==='micro'?alphabet:new Set([...alphabet,...'混詢滾填寫項名單抽選幾選一票存根夾歷史登記查看明細照單設定收回計不採用中選結果次拉到底放開拉桿方法進行中請再試作業直接啟動準備運轉新舊筆張熱感機構轉鈕顯示器開獎進入抽取查詢轉動捲筒電腦叫號複合式捲動樣本裝填按鍵投籤工作臺停止綠燈第種備查抽籤盤後取牌目搖桿數據配對表頭傳送收執聯建議印製拉動']);
  const license=await (await pinned(repo+'OFL.txt')).text();
  const face=await pinned(repo+path);
  const glyphs=name==='micro'?fromTTF(await face.arrayBuffer()):fromBDF(await face.text(),letters);
  const absent=[...letters].filter(key=>key!==' '&&!glyphs[key]?.slice(1).some(Boolean));
  console.log(name,Object.keys(glyphs).length,'missing',absent.join(''),glyphs['骰']);
  await writeFile(new URL(name+'.json',dest),JSON.stringify(glyphs)+'\n');
  await writeFile(new URL(name+'-OFL.txt',dest),license.replace(/[ \t\r]+$/gm,'').trim()+'\n');
}
