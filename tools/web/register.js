// The Home Screen app can have a different storage partition from Safari.
// The document keeps its running version until the player reopens the game.
const status=document.querySelector('#offline');
function report(state,text){
  if(status.dataset.state===state&&status.textContent===text)return;
  status.dataset.state=state;
  status.textContent=text;
}
function retry(){
  report('retry','離線未備妥，請連網重開');
}
async function offline(){
  if(!('serviceWorker' in navigator))return retry();
  const service=navigator.serviceWorker;
  service.addEventListener('message',event=>{
    if(event.source!==service.controller||event.data?.type!=='dice-cached')return;
    const {version,revision}=event.data;
    if(revision===status.dataset.revision)report('ready','已可離線使用');
    else report('update','VER '+version+' 已備妥\n重新啟動以更新');
  });
  // Only a controller with a complete cache may announce an update.
  const check=()=>service.controller?.postMessage('dice-release');
  service.addEventListener('controllerchange',check);
  const registration=await service.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const worker=registration.installing;
  worker?.addEventListener('statechange',()=>{
    if(worker.state==='redundant'&&!service.controller)retry();
  });
  // A Home Screen session may resume without a new navigation. A failed
  // background check must not invalidate the existing offline installation.
  let checking=false;
  async function resume(){
    if(document.hidden)return;
    check();
    if(checking||registration.installing||!navigator.onLine)return;
    checking=true;
    try{await registration.update();}catch{/* Keep the last complete release. */}
    finally{checking=false;}
  }
  addEventListener('online',resume);
  addEventListener('pageshow',event=>{if(event.persisted)resume();});
  document.addEventListener('visibilitychange',resume);
  await service.ready;
  check();
}
offline().catch(retry);
