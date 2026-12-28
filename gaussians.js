/* A compact orthographic Gaussian splat viewer for the Gazebo scene.
   Project each trained ellipsoid to a screen-space ellipse, depth sort and
   composite the projected Gaussians. The DC colour is view-independent. */
'use strict';
let data, bucket, next, n;
const bins = 4096;
function unpack(bytes) {
  const pos = new Int16Array(bytes), rgba = new Uint8Array(bytes);
  const half = new Uint16Array(bytes);
  const lut = new Float32Array(65536);
  for (let b=0;b<65536;b++) {
    const exponent=(b>>10)&31, mantissa=b&1023;
    lut[b]=(b&32768?-1:1)*(exponent ? (1+mantissa/1024)*2**(exponent-15) : mantissa*2**-24);
  }
  n=bytes.byteLength/24;
  if (!Number.isInteger(n) || !n) throw Error('Invalid scene');
  data=new Float32Array(13*n);
  for (let i=0;i<n;i++) {
    const j=i*13;
    for (let k=0;k<3;k++) data[j+k]=pos[i*12+k]/2048;
    for (let k=0;k<6;k++) data[j+3+k]=lut[half[i*12+3+k]];
    for (let k=0;k<3;k++) data[j+9+k]=rgba[i*24+18+k];
    data[j+12]=rgba[i*24+21]/255;
  }
  bucket=new Int32Array(bins);
  next=new Int32Array(n);
}
const kernel=Float32Array.from({length:1025},(_,k)=>Math.exp(-k/256));
function draw({w,h,yaw,tilt,zoom=1,fast=false,points=false}) {
  const p=data, r=yaw*Math.PI/180, t=tilt*Math.PI/180;
  const c=Math.cos(r), s=Math.sin(r), v=Math.sin(t), u=Math.cos(t);
  const k=Math.min(w/22,h/17)*zoom, a=k*c,b=k*s,d=s*v*k,e=-c*v*k,f=-u*k;
  const out=new Uint8ClampedArray(w*h*4);
  new Uint32Array(out.buffer).fill(0xfff7f5f5);
  bucket.fill(-1);
  // Depth increases towards the camera.
  for(let i=0,j=0;i<n;i++,j+=13){
    const val=Math.min(4095,Math.max(0,((s*p[j]-c*p[j+1])*u+v*p[j+2])*95+2048))|0;
    next[i]=bucket[val];bucket[val]=i;
  }
  const cutoff=fast?4.6:7.95;
  for(let slot=0;slot<bins;slot++)for(let i=bucket[slot];i!==-1;i=next[i]) {
    const j=13*i, x=p[j],y=p[j+1],z=p[j+2];
    const mx=w*.5+a*x+b*y,my=h*.5+d*x+e*y+f*(z-3.55);
    if(points) {
      const px=Math.round(mx), py=Math.round(my);
      if(px<1||px>=w-2||py<1||py>=h-2)continue;
      const v0=(py*w+px)*4;
      for(const delta of [0,4,w*4,w*4+4]){
        const idx=v0+delta;
        out[idx]=p[j+9];out[idx+1]=p[j+10];out[idx+2]=p[j+11];
      }
      continue;
    }
    const xx=p[j+3],xy=p[j+4],xz=p[j+5],yy=p[j+6],yz=p[j+7],zz=p[j+8];
    const A=a*(a*xx+b*xy)+b*(a*xy+b*yy)+.35;
    const B=a*(d*xx+e*xy+f*xz)+b*(d*xy+e*yy+f*yz);
    const C=d*d*xx+e*e*yy+f*f*zz+2*(d*e*xy+d*f*xz+e*f*yz)+.35;
    const inv=C-B*B/A;
    if (inv<=0) continue;
    const xxVar=A-B*B/C, yExtent=Math.sqrt(cutoff*C), grad=B/C;
    const y0=Math.max(0,Math.ceil(my-yExtent)),y1=Math.min(h-1,Math.floor(my+yExtent));
    const red=p[j+9],green=p[j+10],blue=p[j+11],alpha=p[j+12];
    const hInv=128/xxVar;
    for(let py=y0;py<=y1;py++) {
      const dy=py-my, l=dy*dy/C;
      const ex=Math.sqrt((cutoff-l)*xxVar),cx=mx+grad*dy;
      const x0=Math.max(0,Math.ceil(cx-ex)),x1=Math.min(w-1,Math.floor(cx+ex));
      let q=(py*w+x0)*4;
      for(let px=x0;px<=x1;px++,q+=4){
        const dx=px-cx, m=alpha*kernel[(l*128+dx*dx*hInv)|0];
        if(m<.0039) continue;
        out[q]+=(red-out[q])*m;out[q+1]+=(green-out[q+1])*m;out[q+2]+=(blue-out[q+2])*m;
      }
    }
  }
  return out;
}
if(typeof self!=='undefined') self.onmessage=({data:payload})=>{
  try {
    if(payload.bytes){unpack(payload.bytes); self.postMessage({ready:true}); return;}
    const {w,h}=payload,pixels=draw(payload);
    self.postMessage({w,h,pixels},[pixels.buffer]);
  } catch { self.postMessage({error:true}); }
};
