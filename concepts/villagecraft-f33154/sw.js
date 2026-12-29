// Village Craft app worker (built by build_shop.py): instant repeat loads, works on a weak signal, and shows order notifications.
// Pages: served from the cache straight away and refreshed in the background; every new deploy changes VERSION, so phones
// fetch the new pages once and use them from the next open. Product photos: cached on first view. Orders always go to the network.
const VERSION='4423cf44ef49', SHELL='vc-shell-'+VERSION, IMG='vc-img-1', FONTS='vc-fonts-1', MAX_IMG=600;
const PRE=['./','./manifest.webmanifest','./icon-192.png','./badge-96.png','./img/s/hero.webp','./img/s/hero-m.webp'];
const SCOPE=new URL(self.registration.scope);

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(SHELL).then(c=>c.addAll(PRE.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys()) if(k.startsWith('vc-shell-')&&k!==SHELL) await caches.delete(k);
    if(self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(()=>{});
    await self.clients.claim();
  })());
});

self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url);
  if(u.origin===location.origin){
    if(!u.pathname.startsWith(SCOPE.pathname)) return;
    if(r.mode==='navigate') return e.respondWith(page(e,u));
    if(/\.(webp|png|jpe?g|svg)$/.test(u.pathname)) return e.respondWith(image(e,r));
    if(/\.webmanifest$/.test(u.pathname)) return e.respondWith(fresh(e,r,SHELL));
    if(/\/details\.json$/.test(u.pathname)) return e.respondWith(fresh(e,r,SHELL));   // product details: work offline, refresh in background
    return;
  }
  if(u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com') return e.respondWith(fresh(e,r,FONTS));
});
// A page: the newest copy from the network when it answers within 2.5 s (so an update shows straight away),
// otherwise the saved copy (weak signal or offline). The saved copy is refreshed every time.
async function page(e,u){
  const key=u.origin+u.pathname, c=await caches.open(SHELL), hit=await c.match(key);
  const net=(async()=>{ const res=(await e.preloadResponse)||await fetch(e.request,{cache:'no-store'}); if(res.ok&&res.type==='basic') await c.put(key,res.clone()); return res; })();
  if(hit){ e.waitUntil(net.catch(()=>{})); const quick=await Promise.race([net.then(r=>r.ok?r:null).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),2500))]); return quick||hit; }
  try{ return await net; }catch(_){
    return new Response('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Offline</title><body style="font:17px system-ui;padding:40px 24px;color:#14221B"><h1 style="font-size:24px">You\'re offline</h1><p>Connect to the internet and try again.</p><button onclick="location.reload()" style="font:inherit;font-weight:700;padding:12px 20px;border-radius:999px;border:0;background:#1B4332;color:#fff">Try again</button>',{headers:{'Content-Type':'text/html; charset=utf-8'}});
  }
}
// Stale-while-revalidate (manifests, fonts).
async function fresh(e,r,name){
  const c=await caches.open(name), hit=await c.match(r);
  const net=fetch(r).then(res=>{ if(res.ok||res.type==='opaque') c.put(r,res.clone()); return res; });
  if(hit){ e.waitUntil(net.catch(()=>{})); return hit; }
  return net;
}
// Product photos rarely change: cache first, keep the newest MAX_IMG.
async function image(e,r){
  const c=await caches.open(IMG), hit=await c.match(r);
  if(hit) return hit;
  const res=await fetch(r);
  if(res.ok){ const copy=res.clone(); e.waitUntil(c.put(r,copy).then(async()=>{ if(Math.random()<.05){ const ks=await c.keys(); for(const k of ks.slice(0,Math.max(0,ks.length-MAX_IMG))) await c.delete(k); } })); }
  return res;
}

// ---- notifications (sent by the order relay, see shared/google-apps-script/DemoOrders.gs) ----
const STEPS=['Placed','Preparing','Ready','Picked up'];
self.addEventListener('push',e=>{
  let d; try{ d=e.data.json(); }catch(_){ d={t:'Village Craft',b:e.data?e.data.text():''}; }
  const tag=String(d.tag||'vc'), store=tag.startsWith('store'), tk=tag.replace(/^(order|store)-/,'');
  const url=store?SCOPE.href+'store/':(tag.startsWith('order-')&&tk?SCOPE.href+'#/order/'+encodeURIComponent(tk):SCOPE.href);
  let body=d.b||''; if(d.step) body+='\n'+STEPS.map((s,i)=>i<d.step?'●':'○').join(' ')+'  '+STEPS[d.step-1];
  const opts={body,tag,renotify:!d.quiet,silent:!!d.quiet,timestamp:d.ts||Date.now(),data:{url},
    icon:SCOPE.href+(store?'store/icon-192.png':'icon-192.png'),badge:SCOPE.href+'badge-96.png',
    requireInteraction:!!(d.urgent&&store)};
  if(!d.quiet) opts.vibrate=d.urgent?[250,120,250,120,250]:[120];   // a silent notification may not vibrate
  if(d.k!=='hello') opts.actions=[{action:'open',title:store?'Open orders':d.k==='sub'?'Answer now':'View order'}];
  e.waitUntil(Promise.all([
    self.registration.showNotification(d.t||'Village Craft',opts),
    self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>cs.forEach(c=>c.postMessage({type:'push',k:d.k,tag})))
  ]));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||SCOPE.href, toStore=new URL(url).pathname.endsWith('/store/');
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async cs=>{
    const c=cs.find(c=>new URL(c.url).pathname.includes('/store/')===toStore);
    if(c){ await c.focus().catch(()=>{}); c.postMessage({type:'open',url}); return; }
    return self.clients.openWindow(url);
  }));
});
