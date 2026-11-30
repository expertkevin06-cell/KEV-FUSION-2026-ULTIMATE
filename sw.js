/* KEV FUSION 2026 v2.1 — Service Worker
   Coque applicative : cache + revalidation en arrière-plan (offline garanti)
   Bases des projets sources : RÉSEAU D'ABORD (toujours fraîches pour la MAJ manuelle) */
const CACHE="kev-fusion-v21-shell";
const SHELL=["./","./index.html","./admin.html","./styles.css","./app.js","./data.js","./updater.js","./manifest.json"];
const SHELL_SET=new Set(["","index.html","admin.html","styles.css","app.js","data.js","updater.js","manifest.json"]);
const SCOPE_PATH=new URL(self.registration.scope).pathname;

self.addEventListener("install",function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}));
  self.skipWaiting();
});
self.addEventListener("activate",function(e){
  e.waitUntil(caches.keys().then(function(ns){
    return Promise.all(ns.filter(function(n){return n!==CACHE;}).map(function(n){return caches.delete(n);}));
  }));
  self.clients.claim();
});
function isShell(url){
  if(url.origin!==self.location.origin)return false;
  if(url.pathname.indexOf(SCOPE_PATH)!==0)return false;
  return SHELL_SET.has(url.pathname.slice(SCOPE_PATH.length));
}
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET")return;
  const url=new URL(e.request.url);
  if(isShell(url)){
    e.respondWith(caches.match(e.request).then(function(cached){
      const net=fetch(e.request).then(function(r){
        if(r&&r.status===200){const cl=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,cl);});}
        return r;
      }).catch(function(){return cached||caches.match("./index.html");});
      return cached||net;
    }));
    return;
  }
  e.respondWith(fetch(e.request).then(function(r){
    if(r&&r.status===200){const cl=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,cl);});}
    return r;
  }).catch(function(){
    return caches.match(e.request).then(function(c){
      if(c)return c;
      if(e.request.mode==="navigate")return caches.match("./index.html");
      return Response.error();
    });
  }));
});
self.addEventListener("message",function(e){
  if(e.data&&e.data.type==="PURGE"){
    e.waitUntil(caches.delete(CACHE).then(function(){return caches.open(CACHE).then(function(c){return c.addAll(SHELL);});}));
  }
});
