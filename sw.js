const CACHE="kev-fusion-v2-shell";
const SHELL=["./","./index.html","./admin.html","./styles.css","./app.js","./data.js","./updater.js","./manifest.json"];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)));
  self.skipWaiting();
});
self.addEventListener("activate",e=>{
  e.waitUntil(caches.keys().then(ns=>Promise.all(ns.filter(n=>n!==CACHE).map(n=>caches.delete(n)))));
  self.clients.claim();
});
self.addEventListener("fetch",e=>{
  if(e.request.method!=="GET")return;
  const url=new URL(e.request.url);
  /* Bases distantes : réseau d'abord (toujours fraîches), cache en secours */
  if(url.hostname==="expertkevin06-cell.github.io"&&!url.pathname.includes(self.registration.scope.replace(self.location.origin,""))){
    e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));
    return;
  }
  /* Shell : cache d'abord, réseau en arrière-plan */
  e.respondWith(caches.match(e.request).then(cached=>{
    const net=fetch(e.request).then(r=>{
      if(r&&r.status===200){const cl=r.clone();caches.open(CACHE).then(c=>c.put(e.request,cl));}
      return r;
    }).catch(()=>cached||caches.match("./index.html"));
    return cached||net;
  }));
});
self.addEventListener("message",e=>{
  if(e.data&&e.data.type==="PURGE"){
    e.waitUntil(caches.delete(CACHE).then(()=>caches.open(CACHE).then(c=>c.addAll(SHELL))));
  }
});
