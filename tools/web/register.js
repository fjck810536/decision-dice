// The Home Screen app can have a different storage partition from Safari.
// Report readiness here only after an active worker confirms its own files.
const status=document.querySelector('#offline');
function report(state,text){
  status.dataset.state=state;
  status.textContent=text;
}
async function offline(){
  if(!('serviceWorker' in navigator))throw Error();
  const service=navigator.serviceWorker;
  service.addEventListener('message',event=>{
    if(event.source===service.controller&&event.data==='dice-cached'){
      report('ready','已可離線使用');
    }
  });
  const check=()=>service.controller?.postMessage('dice-check');
  service.addEventListener('controllerchange',check);
  addEventListener('pageshow',check);
  const registration=await service.register('./sw.js',{scope:'./',updateViaCache:'none'});
  const worker=registration.installing;
  worker?.addEventListener('statechange',()=>{
    if(worker.state==='redundant'&&!service.controller)report('retry','離線未備妥，請連網重開');
  });
  await service.ready;
  check();
}
offline().catch(()=>report('retry','離線未備妥，請連網重開'));
