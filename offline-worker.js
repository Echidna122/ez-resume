// Cache only the release manifest. No user documents or arbitrary requests.
const root=new URL('./',self.location.href)
const known=new Set(FILES.map(path=>new URL(path,root).href))
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE)
 await cache.addAll(FILES.map(f=>new Request(new URL(f,root),{cache:'reload'})))
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('ezresume-')&&key!==CACHE)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET')return
 const url=new URL(req.url)
 if(url.origin!==root.origin)return
 const home=url.pathname===root.pathname||url.pathname===root.pathname+'index.html'
 if(!home&&!known.has(url.href))return
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE)
  return await cache.match(home?root.href:url.href)||fetch(req)
 })())
})
