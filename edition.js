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
// Keep native hash navigation, history, and keyboard focus together.
document.querySelectorAll('nav a[href^="#"],.jump,.years a,.to-top,.signature,.skip-main').forEach(a=>{
 const target=a.hash?document.getElementById(a.hash.slice(1)):document.querySelector('.nav-name');
 if(!target)return;
 if(target.tagName!=='A')target.tabIndex=-1;
 a.addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey||e.defaultPrevented)return;
  if(location.protocol==='file:')return;
  e.preventDefault();
  if(location.hash!==a.hash)history.pushState(null,'',a.hash||location.pathname+location.search);
  target.focus({preventScroll:true});
  const behavior=matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth';
  if(a.hash)target.scrollIntoView({behavior});else window.scrollTo({top:0,behavior});
 });
});
