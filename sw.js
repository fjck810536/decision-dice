const revision="49e09cbf59bf9d4b",assets=["./","player.js?v=49e09cbf59bf9d4b","manifest.webmanifest","apple-touch-icon.png","icon-192.png","icon-512.png"];
// build.mjs supplies a revision and a closed list of relative paths.
// Other GitHub Pages projects on the same origin have independent caches.
const root=self.registration.scope;
const prefix='decision-dice:'+new URL(root).pathname+':';
const key=prefix+revision;
const files=assets.map(file=>new URL(file,root).href);
const game=files.find(url=>url.includes('/player.js?'));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(key);
  const requests=files.map(url=>new Request(url,{cache:url===game?'force-cache':'reload'}));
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
  if(event.data!=='dice-check')return;
  event.waitUntil((async()=>{
    const cache=await caches.open(key);
    const saved=new Set((await cache.keys()).map(request=>request.url));
    if(files.every(url=>saved.has(url)))event.source?.postMessage('dice-cached');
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
