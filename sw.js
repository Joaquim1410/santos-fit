const C='santosfit-v149';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','./index.html','./manifest.json','./icon-192.png','./icon-512.png'].map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!=='sf-icon').map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
  if(/\.mp4$/.test(new URL(q.url).pathname))return;
  const ic=new URL(q.url).pathname.match(/(apple-touch-icon|icon-192|icon-512)\.png$/);if(ic){e.respondWith(caches.open('sf-icon').then(c=>c.match(ic[0])).then(r=>r||fetch(q).catch(()=>caches.match(q,{ignoreSearch:true}))));return}
  e.respondWith(fetch(q.mode==='navigate'?q.url:q,{cache:'no-cache'}).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(q,cp))}return r}).catch(()=>caches.match(q,{ignoreSearch:true})))});
self.addEventListener('push',e=>{let d={};try{d=e.data?e.data.json():{}}catch(x){d={b:e.data?e.data.text():''}}
  try{self.navigator.setAppBadge&&self.navigator.setAppBadge(Math.max(1,+d.n||1)).catch(()=>{})}catch(x){}
  e.waitUntil(self.registration.showNotification(d.t||'Coach Los Santos',{body:d.b||'',icon:'./icon-192.png',badge:'./icon-192.png',tag:d.tag||'coach',renotify:true,data:{k:d.k||''}}))});
self.addEventListener('notificationclick',e=>{e.notification.close();
  const k=String(e.notification.data&&e.notification.data.k||''),m=k.match(/^(dm|post|story):([A-Za-z0-9_-]{1,120})$/),msg=m?{go:m[1],id:m[2]}:{coach:1},url=m?'./?go='+m[1]+'&id='+m[2]:'./?coach=1';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(L=>{for(const c of L){if('focus' in c){c.postMessage(msg);return c.focus()}}return self.clients.openWindow(url)}))});
