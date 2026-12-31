// iOS : un double appui ou un pincement agrandissait la page d'accueil, et le jeu restait agrandi. Ici tout zoom est refusé, et annulé s'il arrive.
const s=document.createElement('style');s.textContent=`*,*::before,*::after{touch-action:${document.documentElement.dataset.zoom||'none'}!important}`;document.head.append(s);
const non=e=>{if(e.cancelable)e.preventDefault()},o={passive:false,capture:true};
for(const n of['gesturestart','gesturechange','gestureend','dblclick'])document.addEventListener(n,non,o);
document.addEventListener('touchmove',e=>{if(e.touches.length>1)non(e)},o);
// deuxième appui rapproché dans le vide ou sur l'image du jeu (jamais sur un bouton, qui doit garder ses appuis rapides)
let t=0;document.addEventListener('touchend',e=>{const d=e.timeStamp-t;t=e.timeStamp;if(d<400&&(e.target===document.body||e.target===document.documentElement||e.target.closest?.('canvas,img,#pad')&&!e.target.closest('button,label,a')))non(e)},o);
const m=document.querySelector('meta[name=viewport]'),V='width=device-width,initial-scale=1,minimum-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover',v=window.visualViewport;
const remettre=()=>{if(!v||v.scale<1.01)return;m.content='width=device-width,initial-scale=1.001,minimum-scale=1.001,maximum-scale=1.001,user-scalable=no,viewport-fit=cover';setTimeout(()=>{m.content=V;scrollTo(0,0)},60)};
m.content=V;v?.addEventListener('resize',remettre);addEventListener('pageshow',remettre);remettre();
