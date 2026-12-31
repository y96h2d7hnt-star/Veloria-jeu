// Télécharge le jeu dans le téléphone, reprend où il s'était arrêté, ne remplace l'ancienne version qu'une fois la nouvelle complète.
const $=q=>document.querySelector(q),C='veloria',base=new URL('./',location).href,ACTIF=base+'__actif',CLE='veloria3d.partie.v1';
const dit=t=>$('#dit').textContent=t,mo=o=>Math.max(1,Math.round(o/1e6))+' Mo',cle=(p,h)=>base+p+'?h='+h;
$('#ajout').hidden=navigator.standalone===true||matchMedia('(display-mode:standalone)').matches;
let cache=null,actif=null,neuf=null;
const manque=async()=>{const la=new Set((await cache.keys()).map(r=>r.url));return Object.entries(neuf.fichiers).filter(([p,f])=>!la.has(new URL(cle(p,f[0])).href))};
const T={js:'text/javascript',json:'application/json',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png',jpg:'image/jpeg',woff2:'font/woff2',glb:'model/gltf-binary',webmanifest:'application/manifest+json'};
// Fichiers chiffrés (AES-GCM, 12 octets de départ) ; le code secret ouvre coffre.json, qui contient la clé, gardée ensuite dans ce téléphone.
const CLEF='veloria.cle',de64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));let clef=null;
const importer=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['decrypt']),ouvrir=async(k,b)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},k,b.slice(12)));
const net=async u=>{const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw Error(u+' '+r.status);return new Uint8Array(await r.arrayBuffer())};
async function entrer(code){const c=JSON.parse(new TextDecoder().decode(await net('coffre.json?neuf='+Date.now()))),b=await crypto.subtle.importKey('raw',new TextEncoder().encode(code.toLowerCase().replace(/[^a-z0-9]/g,'')),'PBKDF2',false,['deriveKey']);
  const k=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:de64(c.sel),iterations:c.tours},b,{name:'AES-GCM',length:256},false,['decrypt']);
  try{return await ouvrir(k,de64(c.cle))}catch{return null}}
async function un([p,[h,,n,gz]]){for(let i=0;;i++)try{
  let b=await ouvrir(clef,await net('f/'+n+'?h=1'));if(gz)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
  const s=[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');if(!s.startsWith(h))throw Error('Fichier abîmé : '+p);
  await cache.put(cle(p,h),new Response(b,{headers:{'Content-Type':T[p.split('.').pop()]||'application/octet-stream'}}));return
}catch(e){if(i>2||e.name==='QuotaExceededError')throw e;await new Promise(o=>setTimeout(o,800*(i+1)))}}
async function telecharger(){$('#tel').hidden=$('#jouer').hidden=true;$('#barre').hidden=false;navigator.storage?.persist?.();
  let veille=null;try{veille=await navigator.wakeLock?.request('screen')}catch{}
  try{const file=await manque(),tot=Object.values(neuf.fichiers).reduce((s,f)=>s+f[1],0);let fait=tot-file.reduce((s,[,f])=>s+f[1],0);
    const voir=()=>{const n=Math.floor(fait/tot*100);$('#barre i').style.width=n+'%';$('#barre').setAttribute('aria-valuenow',n);dit(`Téléchargement ${n} % (${mo(fait)} sur ${mo(tot)}). Garde cette page ouverte.`)};voir();
    let erreur=null;await Promise.all(Array.from({length:6},async()=>{while(file.length&&!erreur){const f=file.shift();try{await un(f);fait+=f[1][1];voir()}catch(e){erreur=e}}}));if(erreur)throw erreur;
    await cache.put(ACTIF,new Response(JSON.stringify(neuf)));actif=neuf;navigator.serviceWorker.controller?.postMessage('relire');
    const bon=new Set(Object.entries(neuf.fichiers).map(([p,f])=>new URL(cle(p,f[0])).href));for(const r of await cache.keys())if(r.url!==ACTIF&&!bon.has(r.url))await cache.delete(r);
    pret()
  }catch(e){console.error(e);dit(e.name==='QuotaExceededError'?'Plus assez de place sur le téléphone. Libère environ 500 Mo puis reprends.':'Téléchargement interrompu. Ce qui est déjà reçu est gardé.');bouton('Reprendre le téléchargement');$('#jouer').hidden=!actif}
  finally{$('#barre').hidden=true;veille?.release?.()}}
const bouton=t=>{$('#tel').textContent=t;$('#tel').hidden=false},pret=()=>{dit(`${actif.version}, jouable sans connexion.`);$('#jouer').hidden=false};
$('#tel').onclick=telecharger;$('#jouer').onclick=()=>location.href='jeu.html';
// Partie : elle vit dans ce téléphone ; un fichier permet de la garder ou de la déplacer.
const partie=()=>{try{return localStorage.getItem(CLE)}catch{return null}},maj=()=>$('#exp').hidden=!partie();maj();
$('#exp').onclick=async()=>{const f=new File([partie()],`veloria-partie-${new Date().toISOString().slice(0,10)}.json`,{type:'application/json'});
  if(navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()};
$('#imp').onclick=()=>$('#fic').click();
$('#fic').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;let s=null;try{s=JSON.parse(await f.text())}catch{}
  if(!s||s.v!==1||typeof s.x!=='number'||!Array.isArray(s.equipe))return dit('Ce fichier n’est pas une partie de Veloria.');
  const av=partie();if(av&&av!==JSON.stringify(s)&&$('#imp').dataset.sur!==f.name){$('#imp').dataset.sur=f.name;$('#imp').textContent='Remplacer ma partie : choisis encore le fichier';return dit('Une partie existe déjà ici et sera remplacée.')}
  localStorage.setItem(CLE,JSON.stringify(s));delete $('#imp').dataset.sur;$('#imp').textContent='Reprendre une partie depuis un fichier';maj();dit('Partie reprise. Tu peux jouer.')};
(async()=>{try{if(!('serviceWorker'in navigator)||!self.caches)throw Error('non pris en charge');
  await navigator.serviceWorker.register('sw.js');await navigator.serviceWorker.ready;cache=await caches.open(C);const a=await cache.match(ACTIF);actif=a?await a.json():null;if(actif)pret();
  const g=localStorage.getItem(CLEF);if(!g){$('#porte').hidden=false;if(!actif)dit('Entre le code pour ouvrir le jeu.');return}
  clef=await importer(de64(g));await voirListe()
}catch(e){console.error(e);dit('Ce navigateur ne peut pas garder le jeu. Ouvre cette page dans Safari.')}})();
$('#porte').onsubmit=async e=>{e.preventDefault();const b=$('#porte button');b.disabled=true;dit('Vérification…');
  try{const k=await entrer($('#code').value);if(!k)dit('Ce code n’est pas le bon.');else{localStorage.setItem(CLEF,btoa(String.fromCharCode(...k)));clef=await importer(k);$('#porte').hidden=true;await voirListe()}}
  catch(x){console.error(x);dit('Connecte-toi à Internet, puis réessaie.')}b.disabled=false};
async function voirListe(){let b;try{b=await net('liste.bin?neuf='+Date.now())}catch{if(!actif){dit('Connecte-toi à Internet pour télécharger le jeu.');bouton('Réessayer');$('#tel').onclick=()=>location.reload()}return}
  try{neuf=JSON.parse(new TextDecoder().decode(await ouvrir(clef,b)))}catch{localStorage.removeItem(CLEF);$('#porte').hidden=false;dit('Le code a changé. Entre le nouveau.');return}
  if(actif?.version===neuf.version&&actif.empreinte===neuf.empreinte)return;
  const o=(await manque()).reduce((s,[,f])=>s+f[1],0);if(actif){dit(actif.version===neuf.version?`Une correction de la ${actif.version} est disponible.`:`${actif.version} installée. ${neuf.version} disponible.`);bouton(`Mettre à jour (${mo(o)})`)}else{dit('Le jeu se télécharge une fois, puis se joue sans connexion.');bouton(`Télécharger (${mo(o)})`)}
}
