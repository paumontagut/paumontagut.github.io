(()=>{
const idle=matchMedia('(prefers-reduced-motion: reduce)').matches;
const all=s=>Array.from(document.querySelectorAll(s));
const top=document.querySelector('nav');
const update=()=>top.classList.toggle('at-top',scrollY<30);
addEventListener('scroll',update,{passive:true});update();
if(!idle)all('.project-photo img, .photo-view img, .portrait img').forEach(img=>{
 img.addEventListener('pointermove',e=>{if(e.pointerType!='mouse')return;
 const b=img.getBoundingClientRect();img.style.transformOrigin=((e.clientX-b.left)/b.width*100)+'% '+((e.clientY-b.top)/b.height*100)+'%';});
});
})();
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
 document.querySelectorAll('nav a[href^="#"],.jump,.years a').forEach(a=>a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return;
  const target=a.hash?document.getElementById(a.hash.slice(1)):document.body;
  if(!target)return;
  e.preventDefault();history.pushState(null,'',a.hash||'#');
  target.scrollIntoView({behavior:'smooth'});
 }));
}
