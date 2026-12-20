const version="3.0.2",revision="2a41c74e8769ac99",assets=["./","player.js?v=2a41c74e8769ac99","manifest.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png"];
// build.mjs supplies a release number, a revision and a closed list of relative paths.
// Other GitHub Pages projects on the same origin have independent caches.
const root=self.registration.scope;
const prefix='decision-dice:'+new URL(root).pathname+':';
const key=prefix+revision;
const files=assets.map(file=>new URL(file,root).href);
const game=files.find(url=>url.includes('/player.js?'));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(key);
  // Only a first install can reuse the player that the document just loaded.
  // During an upgrade never reuse a failed or stale HTTP response from a prior attempt.
  const reusePlayer=!self.registration.active;
  const requests=files.map(url=>new Request(url,{cache:reusePlayer&&url===game?'default':'reload'}));
  try{
    await cache.addAll(requests);
    for(const url of [root,game]){
      const response=await cache.match(url);
      if(!response||(await response.text()).indexOf(revision)<0)throw Error('Incomplete release');
    }
    await self.skipWaiting();
  }catch(error){
    await caches.delete(key);
    throw error;
  }
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await self.clients.claim();
  const old=(await caches.keys()).filter(k=>k.startsWith(prefix)&&k!==key);
  await Promise.all(old.map(k=>caches.delete(k)));
})()));
self.addEventListener('message',event=>{
  const legacy=event.data==='dice-check'; // Already installed 3.0.1 pages.
  if(!legacy&&event.data!=='dice-release')return;
  event.waitUntil((async()=>{
    const cache=await caches.open(key);
    const saved=new Set((await cache.keys()).map(request=>request.url));
    if(files.every(url=>saved.has(url))){
      event.source?.postMessage(legacy?'dice-cached':{type:'dice-cached',version,revision});
    }
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  if(url.href!==game)url.search='';
  url.hash='';
  const path=url.href===root+'index.html'?root:url.href;
  if(!files.includes(path))return;
  event.respondWith((async()=>{
    const cache=await caches.open(key);
    return (await cache.match(path))||fetch(event.request);
  })());
});
