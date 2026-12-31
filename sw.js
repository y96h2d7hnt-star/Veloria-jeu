// Sert le jeu depuis le téléphone. La liste active (« actif ») dit quelle version de chaque fichier est complète.
const C='veloria',base=new URL('./',self.location).href,ACTIF=base+'__actif';let liste=null;
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',e=>{if(e.data==='relire')liste=null});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||!u.href.startsWith(base)||u.searchParams.has('h')||u.searchParams.has('neuf'))return;e.respondWith(servir(e.request,u))});
async function servir(q,u){const c=await caches.open(C);
  if(!liste){const a=await c.match(ACTIF);if(a)liste=(await a.json()).fichiers}
  const p=decodeURIComponent(u.href.split(/[?#]/)[0].slice(base.length))||'index.html',f=liste?.[p];
  // La page d'accueil préfère la version en ligne, pour pouvoir recevoir les mises à jour.
  if((p==='index.html'||p==='installer.js'||p==='zoom.js')&&self.navigator.onLine!==false)try{const r=await Promise.race([fetch(q),new Promise((_,n)=>setTimeout(n,4000))]);if(r.ok)return r}catch{}
  return(f&&await c.match(base+p+'?h='+f[0]))||fetch(q)}
