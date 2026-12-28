/* One light field in page coordinates. Scrolling moves the camera.
   All distances along the curve are continuous, including across section edges. */
(()=>{
'use strict';
const field=document.getElementById('atmosphere');
const wash=document.createElement('canvas'),light=wash.getContext('2d',{alpha:false});
if(!light)return;
field.append(wash);
const {sin,cos,min,max,hypot,floor,ceil,PI,abs}=Math;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const compact=matchMedia('(max-width:700px) and (max-aspect-ratio:3/2)');
const $=q=>document.querySelector(q),archive=document.body.classList.contains('archive');
const bound=(n,m=0,M=1)=>max(m,min(M,n)),lerp=(a,b,t)=>a+(b-a)*t;
let width,height,dpr,measure=true,raf=0,previous=0,time=0,px=0,py=0,dx=0,dy=0,offset=0;
let line=[],fog=[],phone=false,unit=1,length=0,upper=0,lower=0,docH=0,heroH=0;
const topOf=s=>$(s).getBoundingClientRect().top+scrollY;
const extent=s=>$(s).getBoundingClientRect().height;
const smooth=x=>bound(x)**2*(3-2*bound(x));
const noise=i=>{const f=sin(i*78.23+38.88)*8903.1233;return f-floor(f)};
function sample(knots){
 const samples=[];
 for(let k=0;k<knots.length-1;k++){
  const p0=knots[max(0,k-1)],p1=knots[k],p2=knots[k+1],p3=knots[min(k+2,knots.length-1)];
  const count=ceil(hypot(p2[0]-p1[0],p2[1]-p1[1])/3.25);
  for(let i=0;i<count;i++){
   const u=i/count,v=u*u,o=v*u;
   samples.push(p1.map((b,j)=>.5*((2*b)+(p2[j]-p0[j])*u+(2*p0[j]-5*b+4*p2[j]-p3[j])*v+(3*b-p0[j]-3*p2[j]+p3[j])*o)))
  }
 }
 length=0;
 line=samples.map(([x,y,a,b,c],i)=>{
  const P=samples[max(i-1,0)],N=samples[min(samples.length-1,i+1)];
  const vx=N[0]-P[0],vy=N[1]-P[1],s=hypot(vx,vy)||1;
  length+=hypot(x-P[0],y-P[1]);
  return {x,y,nx:-vy/s,ny:vx/s,p:bound(a,0,1.3),w:max(0,b),mesh:bound(c),d:length}
 });
}
let lastLayout='';
function layout(){
 phone=compact.matches;
 width=field.clientWidth;
 height=field.clientHeight;
 if(!width||!height)return;
 // Sizes follow the actual document, independent of the mobile address bar.
 dpr=min(devicePixelRatio||1,2,2080/width);
 upper=lower=height;
 unit=min(width,phone?620:1600);
 docH=document.body.scrollHeight;fog=[];
 let points=[];
 const add=(x,y,b,w,d=0)=>points.push([x*width,y,b,w*unit,d]);
 const cloud=(x,y,w,h,opacity,color='ember')=>fog.push({x:x*width,y,w:w*unit,h,opacity,color});
 if(archive){
  heroH=min(innerHeight,850);upper=960;
  add(1.24,-80,.84,.15);add(.94,150,.54,.105);add(.37,430,.19,.075);
  add(-.09,780,.08,.07);add(-.32,docH*.5,.04,.05);add(.55,docH,.02,.065);
  cloud(.82,170,.62,630,.22);cloud(.08,docH*.56,.39,1000,.065,'ash');
 }else{
  const face=topOf('.portrait-wrap')+.52*extent('.portrait-wrap');
  const film=topOf('#screening'),endFilm=topOf('.result'),bio=topOf('.about-pair');
  const career=topOf('.history'),projects=topOf('#projects-title'),model=topOf('#cloud');
  const papers=topOf('#papers .section-inner'),news=topOf('.news-strip-head');
  const contact=topOf('#contact'),first=topOf('#contact-title');
  const bottom=topOf('.contact-grid')+extent('.contact-grid'),mid=(first+bottom)*.5;
  heroH=extent('#intro');upper=bio+min(300,.32*(career-bio));lower=news-140;
  if(phone){
   add(1.45,face-.57*width,.12,.08);
   add(1.05,face-.24*width,.86,.12);
   add(.71,face+.012*width,1.2,.19);
   add(.16,face+.124*width,.91,.14);
   add(-.13,face+.32*width,.37,.09);
   add(.014,heroH*.86,.16,.29);
   cloud(.71,face,.98,.69*width,.4);
  }else{
   add(1.35,-heroH*.28,.14,.09);
   add(1.085,heroH*.18,.68,.094);
   add(.865,heroH*.486,1.19,.124);
   add(.604,heroH*.666,.98,.146);
   add(.363,heroH*.822,.47,.093);
   add(.174,heroH*.986,.19,.087);
   cloud(.8,heroH*.47,.49,.59*heroH,.32);
   cloud(.4,heroH*.94,.65,.31*heroH,.09,'ash')
  }
  // The light follows the portrait through About, then skirts the video
  // on the right before crossing back towards the research section.
  add(phone?.087:.054,bio+.18*(career-bio),.163,phone?.32:.12);
  add(phone?.68:.39,career-.29*(career-bio),.108,.216);
  add(.91,career+.4*(projects-career),.14,.21);
  add(.98,projects-.09*(projects-career),.216,.13);
  add(.94,film,.163,phone?.32:.14);
  add(1.02,endFilm,.138,phone?.29:.135);
  add(.865,model+extent('#cloud')*.6,.175,.185);
  add(.49,papers-.2*(papers-model),.085,.27);
  add(.13,papers+.25*(news-papers),.124,.195);
  add(.36,papers+.76*(news-papers),.061,.12);
  add(.84,news+50,.10,.197,.09);
  cloud(phone?0:.18,bio+.48*(career-bio),.58,.85*(career-bio),.125);
  cloud(.98,projects+220,.52,660,.155,'ash');
  cloud(.12,papers+160,.56,790,.085,'ember');
  cloud(.9,news+50,.56,600,.064,'ash');
  /* The final bend unfurls into individual points and continues underneath
     the quotation. Its opening follows the mailing links, not a viewport. */
  add(.985,news+.52*(contact-news),.22,.095,.24);
  if(phone){
   add(.923,contact-12,.39,.135,.55);
   add(.67,first-99,.58,.143,.86);
   add(.253,first-55,.92,.106,1);
   add(.027,first+43,.81,.083,1);
   add(.006,mid+23,.31,.16,1);
   add(.134,bottom+1,.49,.155,1);
   add(.736,bottom+111,.32,.151,.93);
   add(1.15,bottom+274,.09,.188,.73);
  }else{
   add(.96,contact+.025*(mid-contact),.44,.037,.66);
   add(.72,first-93,.79,.055,.9);
   add(.366,first-87,1.03,.038,1);
   add(.126,first+15,.93,.051,1);
   add(.046,mid+.06*(bottom-first),.73,.066,1);
   add(.15,bottom+27,.92,.039,1);
   add(.42,bottom+124,.83,.056,1);
   add(.83,bottom+65,.93,.047,1);
   add(.949,mid+28,1,.041,1);
   add(.876,first+50,.71,.039,.89);
   add(.744,first-10,.06,.017,.82)
  }
  cloud(.88,mid,.45,440,.17);cloud(.04,bottom,.46,420,.15);
  cloud(.7,docH-48,.8,570,.05,'ash')
 }
 const key=[width,height,dpr,docH,phone,upper,lower,...points.flat()].join(':');
 if(key===lastLayout){measure=false;return;}
 lastLayout=key;
 const step=max(6.5,height/2200,width/370);
 wash.width=ceil(width/step);wash.height=ceil(height/step);
 pixels=light.createImageData(wash.width,wash.height);
 heat=new Float32Array(wash.width*wash.height);shade=new Float32Array(heat.length);
 sample(points);
 paintField();
 setupMotion();
 measure=false;
}
// The wide colour field is sampled once per layout. There are no
// viewport-relative cuts, redraws or hard stops as a section comes into view.
const rgb={ember:'245,84,26',ash:'143,142,164',amber:'255,149,82'};
let pixels,heat,shade;
// Integrate exposure before converting to 8-bit colour. Rounding each
// contribution separately would make a pale grid in the darkest passages.
function bloom(x,y,rx,ry,c,p){
 if(ry<.01||y< -ry||y>height+ry||p<.001||x< -rx||x>width+rx)return;
 const W=wash.width,H=wash.height,b=c===rgb.ash?shade:heat;
 x*=W/width; y*=H/height; rx*=W/width;ry*=H/height;
 const l=max(0,floor(x-rx)),r=min(W,ceil(x+rx));
 const t=max(0,floor(y-ry)),end=min(H,ceil(y+ry)),sx=1/rx,sy=1/ry;
 for(let j=t;j<end;j++){
  const h=1-((j+.5-y)*sy)**2;
  for(let i=l,row=W*j;i<r;i++){
   const k=h-((i+.5-x)*sx)**2;
   if(k>0)b[row+i]+=p*k*k*k*k;
  }
 }
}
function resolveLight(){
 const bytes=pixels.data;
 for(let i=0,k=0;i<heat.length;i++,k+=4){
  const u=heat[i]/(1+.18*heat[i]),v=shade[i];
  bytes[k]=8+u*245+v*143;bytes[k+1]=8+u*84+v*142;bytes[k+2]=9+u*26+v*164;
  bytes[k+3]=255;
 }
 light.putImageData(pixels,0,0);
}
const colors=Array.from({length:80},(_,k)=>'rgb(255,'+floor(71+146*k/80)+','+floor(18+176*k/80)+')');
function paintField(){
 for(const f of fog){
  bloom(f.x,f.y,f.w*1.35,f.h*1.42,rgb[f.color],f.opacity*.79);
 }
 // Nested soft radii let the core dissolve over a much longer distance.
 // Weight by arc length so tighter bends don't flare as samples converge.
 for(let i=4;i<line.length;i+=10){
  const {x,y,w,p,nx,ny,mesh:m}=line[i];
  const ds=line[min(i+5,line.length-1)].d-line[max(0,i-5)].d;
  const energy=ds*p*(1-.5*m);
  const spread=max(w,phone?42:70);
  const narrow=max(30,w*.95);
  if(w<1||energy<.001)continue;
  bloom(x,y,spread*3.65,spread*3.65,rgb.ember,energy*.069/spread);
  bloom(x,y,spread*2.08,spread*2.08,rgb.ember,energy*.139/spread);
  bloom(x+.16*nx*w,y+.16*ny*w,narrow,narrow,rgb.ember,energy*.105*(1-m)/narrow);
 }
 resolveLight();
 heat=shade=pixels=null;
}

// Only the fine highlights move. Both are taken from the very same path
// and painted in document coordinates, so the browser scrolls them with text.
function detail(){
 const node=document.createElement('canvas'),ctx=node.getContext('2d');
 return {node,ctx,path:[],top:0,bottom:0};
}
const silk=detail(),dots=archive?null:detail();
function prepare(layer,top,bottom,ratio){
 top=max(floor(top),0);bottom=min(ceil(bottom),height);
 const {node,ctx}=layer;
 layer.top=top;layer.bottom=bottom;
 node.style.transform='translateY('+top+'px)';node.style.height=(bottom-top)+'px';
 node.width=ceil(width*ratio);node.height=ceil((bottom-top)*ratio);
 if(!node.isConnected)field.append(node);
 layer.sx=node.width/width;layer.sy=node.height/(bottom-top);
 ctx.setTransform(layer.sx,0,0,layer.sy,0,0);
 layer.path=line.filter(b=>b.y>top-b.w*2&&b.y<bottom+b.w*2&&b.x>-b.w*2&&b.x<width+b.w*2)
   .map(b=>({...b,y:b.y-top,a:b.d/unit,base:0}));
}
function setupMotion(){
 prepare(silk,0,upper,phone?min(dpr,1.5):dpr);
 silk.path=silk.path.filter((b,i)=>b.p>.15&&(!phone||i%2===0));
 if(!dots)return;
 // Build the contact mesh only as it approaches the viewport.
 dots.top=lower;dots.bottom=height;dots.pending=true;
 dots.node.hidden=true;
}
function prepareDots(){
 dots.pending=false;
 dots.node.hidden=false;
 const span=line.filter(b=>b.mesh>.04);
 const first=min(...span.map(b=>b.y-1.9*b.w)),last=max(...span.map(b=>b.y+1.9*b.w));
 prepare(dots,max(lower,first-24),last+24,min(dpr,1.75,Math.sqrt(1760000/(width*(last-first+48)))));
 dots.path=dots.path.filter(p=>p.mesh>.04);
 dots.frame=dots.ctx.createImageData(dots.node.width,dots.node.height);
 dots.ink=new Uint32Array(dots.frame.data.buffer);
 const N=phone?29:39;
 for(const b of dots.path){
  b.samples=Array.from({length:N},(_,j)=>{
   const v=j/(N-1),f=v*2*PI;
   return {k:v*2-1,cf:cos(f),sf:sin(f),s:sin(2.4*b.a+v*4.3),c:cos(2.4*b.a+v*4.3),l:.9+.1*noise(j*137+b.d)};
  });
 }
}
function drawThread(t,q){
 const {ctx:g,path,top,bottom}=silk;
 g.clearRect(0,0,width,bottom-top);
 g.globalCompositeOperation='lighter';g.lineJoin='round';
 for(const b of path){
  const {a,w,p,y}=b;
  b.base=w*(.045*sin(a*6.4+q)+.056*cos(a*3.23-t*.18)+px*.078+py*.095);
  const intensity=p*(.91+.09*cos(a*7-t*.34+px*1.7));
  b.lum=intensity*intensity*smooth((intensity-.155)/.59)*smooth((bottom-top-y)/max(100,w*1.6));
 }
 for(let j=0;j<21;j++){
  const v=j/20,z=v*v*(j%5===0?-1:1);
  let run=0,last=null;
  g.strokeStyle=colors[j===0?62:j<3?38:9];
  for(const b of path){
   const {x,y,w,a,nx,ny,lum}=b;
   if(lum<.0004){if(run)g.stroke();run=0;last=null;continue}
   const d=b.base+w*z*(.86+.37*sin(a*4.6-.61*q+v*1.62)+.068*cos(8*a+q));
   const u=x+nx*d,vv=y+ny*d;
   if(last&&b.d-last.d<10){
    if(!run){
     g.lineWidth=j===0?1.06:max(.82,w*(.011+v*.055));
     g.globalAlpha=bound((j===0?.65:j<3?.132:.062*(1-v))*lum);
     g.beginPath();g.moveTo(last.u,last.vv);
    }
    g.lineTo(u,vv);if(++run>=(phone?6:9)){g.stroke();run=0}
   }else if(run){g.stroke();run=0}
   last={u,vv,d:b.d};
  }
  if(run)g.stroke();
 }
}
// Bilinear subpixel weights prevent flicker on the dotted curve.
const palette=new Uint32Array(64*256);
const little=new Uint8Array(new Uint32Array([1]).buffer)[0]===1;
for(let i=0;i<64;i++){
 const green=floor(82+141*i/64),blue=floor(30+155*i/64);
 for(let a=0;a<256;a++)palette[i*256+a]=little?(a<<24|blue<<16|green<<8|255):(255<<24|green<<16|blue<<8|a);
}
function deposit(ink,i,level,c){
 const opacity=little?ink[i]>>>24:ink[i]&255;
 ink[i]=palette[c+min(255,opacity+floor(level+.5))];
}
function drawPoints(t,q){
 const {ink,node,ctx,frame,path,sx,sy}=dots;
 const W=node.width,H=node.height;
 ink.fill(0);
 const ct=cos(q*.66),st=sin(q*.66),cq=cos(q),sq=sin(q);
 for(const b of path){
  const {x,y,w,nx,ny,a,mesh,p}=b;
  const displace=w*(.047*sin(a*6.4+q)+.053*cos(a*3.23-t*.18)+px*.078+py*.095);
  const twist=sin(6*a-.74*q+px*.5),warp=cos(4.5*a+q*.55+py*.5);
  const power=mesh*p*(.88+.12*cos(a*7-t*.32+px*1.7))*smooth((mesh-.05)*2.6);
  if(power<.002)continue;
  const cf=cos(3.1*a+q*.66),sf=sin(3.1*a+q*.66);
  for(const v of b.samples){
   const wave=v.sf*ct+v.cf*st,z=v.cf*cf-v.sf*sf;
   const glow=.54+.46*(v.s*cq+v.c*sq);
   const shift=displace+w*(v.k*(.72+.38*twist)+wave*.37*warp+z*.13);
   const forward=wave*w*.12+v.k*5;
   const X=(x+nx*shift-ny*forward)*sx,Y=(y+ny*shift+nx*forward)*sy;
   const ix=floor(X),iy=floor(Y);
   if(ix<0||ix>=W-1||iy<0||iy>=H-1)continue;
   const u=X-ix,h=Y-iy,i=iy*W+ix;
   const level=power*(.35+.53*glow)*v.l*(.89+.44*glow+.26*z)*248*(phone?.93:1.04)*sx;
   const col=bound(floor(7+39*glow+10*z),0,63)*256;
   deposit(ink,i,level*(1-u)*(1-h),col);deposit(ink,i+1,level*u*(1-h),col);
   deposit(ink,i+W,level*(1-u)*h,col);deposit(ink,i+W+1,level*u*h,col);
  }
 }
 ctx.putImageData(frame,0,0);
}
function schedule(){if(!raf&&!document.hidden)raf=requestAnimationFrame(frame)}
function frame(ms){
 raf=0;
 const fresh=measure,still=reduce.matches;
 if(fresh)layout();
 if(!width||!height)return;
 if(!fresh&&!still&&phone&&previous&&ms-previous<31&&abs(scrollY-offset)<1){schedule();return;}
 const dt=previous?min(42,ms-previous):16;
 previous=ms;
 const target=max(0,scrollY),view=innerHeight;
 const near=layer=>target<layer.bottom+190&&target+view>layer.top-190;
 const head=near(silk),tail=dots&&near(dots);
 if(fresh||still||(!head&&!tail))offset=target;
 // Only deform the highlights with inertia. Keep the actual page native.
 const mix=1-Math.exp(-dt/215);
 offset+=bound((target-offset)*mix,-dt*2,dt*2);
 px=still?0:lerp(px,dx,mix);py=still?0:lerp(py,dy,mix);
 if(!still)time+=dt*.001;
 const t=still?0:time,q=still?0:t*.188+offset/max(width,view)*.225;
 if(fresh||(!still&&head))drawThread(t,q);
 if(tail&&(fresh||!still||dots.pending)){if(dots.pending)prepareDots();drawPoints(t,q);}
 if(!still&&(head||tail))schedule();
}
function reroute(){measure=true;schedule()}
if('ResizeObserver' in window){
const ro=new ResizeObserver(reroute);
document.querySelectorAll('main,main>section,.portrait-wrap,.contact-grid,.section-inner,footer').forEach(e=>ro.observe(e));
}
addEventListener('resize',()=>{if(width!==field.clientWidth||height!==field.clientHeight)reroute();else schedule()},{passive:true});
addEventListener('pageshow',reroute);
addEventListener('scroll',schedule,{passive:true});
addEventListener('pointermove',e=>{if(e.pointerType==='touch'||reduce.matches)return;dx=2*e.clientX/innerWidth-1;dy=2*e.clientY/innerHeight-1},{passive:true});
document.addEventListener('pointerleave',()=>dx=dy=0);
document.addEventListener('visibilitychange',schedule);
reduce.addEventListener?.('change',reroute);document.fonts.ready.then(reroute);schedule();
})();
