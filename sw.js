/* KEV FUSION 2026 v2.3 — Service Worker RÉSEAU-D'ABORD
   En ligne : toujours les fichiers frais de GitHub.
   Hors ligne : secours cache. Fini le bouton qui execute du vieux code. */
const CACHE="kev-fusion-v23-shell";
const SHELL=["./","./index.html","./admin.html","./styles.css","./boot-guard.js","./storage.js","./app.js","./data.js","./updater.js","./manifest.json"];
const SHELL_SET=new Set(["","index.html","admin.html","styles.css","boot-guard.js","storage.js","app.js","data.js","updater.js","manifest.json"]);
let SCOPE="/";
self.addEventListener("install",function(e){
  SCOPE=new URL(self.registration.scope).pathname;
  e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(SHELL);}));
  self.skipWaiting();
});
self.addEventListener("activate",function(e){
  SCOPE=new URL(self.registration.scope).pathname;
  e.waitUntil(caches.keys().then(function(ns){
    return Promise.all(ns.filter(function(n){return n!==CACHE;}).map(function(n){return caches.delete(n);}));
  }));
  self.clients.claim();
});
function isShell(url){
  return url.origin===self.location.origin&&
    url.pathname.indexOf(SCOPE)===0&&
    SHELL_SET.has(url.pathname.slice(SCOPE.length));
}
self.addEventListener("fetch",function(e){
  if(e.request.method!=="GET")return;
  const url=new URL(e.request.url);
  if(isShell(url)){
    /* RÉSEAU D'ABORD avec cache-busting, secours cache hors ligne */
    e.respondWith(
      fetch(url.href,{cache:"no-store"}).then(function(r){
        if(r&&r.status===200){const cl=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,cl);});}
        return r;
      }).catch(function(){
        return caches.match(e.request).then(function(c){
          return c||(e.request.mode==="navigate"?caches.match("./index.html"):Response.error());
        });
      })
    );
    return;
  }
  /* Ressources distantes (bases des 3 projets) : réseau pur, cache en secours */
  e.respondWith(
    fetch(e.request).then(function(r){
      if(r&&r.status===200){const cl=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,cl);});}
      return r;
    }).catch(function(){return caches.match(e.request)||Response.error();})
  );
});
self.addEventListener("message",function(e){
  if(!e.data)return;
  if(e.data.type==="PURGE"){
    e.waitUntil(caches.delete(CACHE).then(function(){return caches.open(CACHE).then(function(c){return c.addAll(SHELL);});}));
  }
  if(e.data.type==="RELOAD_ALL"){
    self.clients.matchAll().then(function(cs){cs.forEach(function(c){c.navigate(c.url);});});
  }
});
