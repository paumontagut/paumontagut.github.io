/* Load and render the cropped 3DGS data off the main thread. */
(() => {
    const card=document.querySelector('#cloud');
    if (!card) return;
    const canvas=card.querySelector('canvas'), cover=card.querySelector('img');
    const commands=card.querySelector('.cloud-actions'), help=card.querySelector('#drag-help');
    const modes=card.querySelectorAll('[data-cloud]');
    const context=canvas.getContext('2d',{alpha:false});
    if(!context||!window.Worker||!window.fetch||location.protocol==='file:') {help.textContent='Still view';return;}
    let worker, busy=false, awaiting=null, dragging=null, settle;
    let yaw=58, tilt=38, points=false;
    const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
    const wrap=n=>(n%360+360)%360;
    function frame(fast) {
        const w=fast ? 344 : 4*Math.round(clamp(cover.parentElement.clientWidth*(devicePixelRatio||1.25),640,1080)/4);
        const view={w,h:w*.75,yaw,tilt,zoom:1,fast,points};
        canvas.setAttribute('aria-valuenow',Math.round(yaw)%360);
        canvas.setAttribute('aria-valuetext', Math.round(yaw)%360+' degrees, elevation '+Math.round(tilt)+' degrees');
        if(busy){awaiting=view;return;}
        busy=true;
        worker.postMessage(view);
    }
    if ('ResizeObserver' in window) {
        new ResizeObserver(()=>{
            if(worker && !canvas.hidden && !dragging)frame(false);
        }).observe(cover.parentElement);
    }
    function rerender() {
        clearTimeout(settle);
        frame(true);
        settle=setTimeout(()=>frame(false),140);
    }
    function release() {
        if(!dragging)return;
        dragging=null;
        clearTimeout(settle);
        frame(false);
    }
    function fail(){
        clearTimeout(settle);
        worker?.terminate();
        cover.hidden=false;
        canvas.hidden=commands.hidden=true;
        help.textContent='Still view';
    }
    async function begin(){
        try{
            const res=await fetch('/scene.bin');
            if(!res.ok) throw Error();
            const bytes=await res.arrayBuffer();
            worker=new Worker('/gaussians.js');
            worker.onerror=fail;
            worker.onmessage=({data})=>{
                if(data.error) return fail();
                if(data.ready) {frame(false);return;}
                canvas.width=data.w;
                canvas.height=data.h;
                context.putImageData(new ImageData(data.pixels, data.w, data.h),0,0);
                if (canvas.hidden){
                    cover.hidden=true;
                    canvas.hidden=commands.hidden=false;
                    help.textContent='Drag to rotate';
                    canvas.title='Drag to rotate, or use the arrow keys to orbit';
                }
                if(awaiting) {const next=awaiting;awaiting=null;worker.postMessage(next);}
                else busy=false;
            };
            worker.postMessage({bytes},[bytes]);
        } catch {fail();}
    }
    canvas.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary)return;
        dragging={x:e.clientX,y:e.clientY,yaw,tilt};
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove',e=>{
        if(!dragging||!e.isPrimary)return;
        yaw=wrap(dragging.yaw-(e.clientX-dragging.x)*245/canvas.clientWidth);
        tilt=clamp(dragging.tilt+(e.clientY-dragging.y)*85/canvas.clientHeight,10,82);
        rerender();
    });
    for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,release);
    canvas.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
        e.preventDefault();
        move(e.key);
    });
    card.querySelectorAll('[data-orbit]').forEach(button=>{
        button.addEventListener('click',()=>move(button.dataset.orbit));
    });
    function move(key){
        if(key==='Home') yaw=0;
        if(key==='End') yaw=359;
        if(key==='ArrowRight')yaw=wrap(yaw+10);
        if(key==='ArrowLeft')yaw=wrap(yaw-10);
        if(key==='ArrowUp')tilt=clamp(tilt+5,10,82);
        if(key==='ArrowDown')tilt=clamp(tilt-5,10,82);
        rerender();
    }
    function mode(asPoints) {
        points=asPoints;
        modes.forEach(b=>b.setAttribute('aria-pressed', (b.dataset.cloud==='points')===points));
        frame(false);
    }
    modes.forEach(b=>b.addEventListener('click',()=>mode(b.dataset.cloud==='points')));
    commands.querySelector('.reset').addEventListener('click',()=>{yaw=58;tilt=38;mode(false)});
    if('IntersectionObserver' in window) {
        const io=new IntersectionObserver(([entry])=>{
            if(entry.isIntersecting) {io.disconnect();begin();}
        },{rootMargin:'500px 0px'});
        io.observe(card);
    } else begin();
})();

/* This is an illustrative transcript. It never requests microphone access. */
(() => {
    const wave=document.querySelector('#wave'), btn=document.querySelector('.voice-play');
    if(!btn||!wave)return;
    const caption=document.querySelector('#sample'), label=btn.querySelector('span');
    const words=caption.textContent.trim().split(' '), path=btn.querySelector('path');
    const stops=[.047,.118,.24,.315,.40,.48,.68,.78,.9];
    const duration=4420;
    const play='M3 1v14l11-7z',pause='M2 1h4v14H2zm8 0h4v14h-4z';
    const calm=matchMedia('(prefers-reduced-motion: reduce)');
    let progress=0,active=false,origin=0,raf,started=false;
    caption.setAttribute('aria-label',caption.textContent);
    caption.textContent='';
    const parts=words.map(w=>{
        const span=document.createElement('span');
        span.textContent=w;
        caption.append(span,' ');
        return span;
    });
    const bars=Array.from({length:78},(_,i)=>{
        const x=i/78;
        const line=document.createElementNS('http://www.w3.org/2000/svg','line');
        let strength=0;
        stops.forEach((start,j)=>{strength+=Math.exp(-((x-start)**2)/(j===5?.002:.00085))*(j%3===2?23:16)});
        const h=1+strength*(.2+.8*Math.abs(Math.sin(i*9.08+5)))*(.45+.65*Math.sin(i/9)**2);
        line.setAttribute('x1',3+i*4.6);line.setAttribute('x2',3+i*4.6);
        line.setAttribute('y1',34-h);line.setAttribute('y2',34+h);
        wave.append(line);
        return line;
    });
    function show(t){
        bars.forEach((el,i)=>el.classList.toggle('lit',i/bars.length<=t));
        parts.forEach((el,i)=>el.classList.toggle('future',t<stops[i]));
    }
    function stop(){
        active=false;cancelAnimationFrame(raf);
        path.setAttribute('d',play);
        label.textContent=progress===1?'Replay example':'Resume example';
    }
    function tick(now){
        progress=Math.max(0,Math.min(1,(now-origin)/duration));
        show(progress);
        if(progress===1) stop(); else raf=requestAnimationFrame(tick);
    }
    function run(){
        if(progress===1) progress=0;
        started=true;active=true;origin=performance.now()-progress*duration;
        label.textContent='Pause example';
        path.setAttribute('d',pause);
        raf=requestAnimationFrame(tick);
    }
    show(1);btn.hidden=false;
    calm.addEventListener?.('change',()=>{
        if (calm.matches && active) {progress=1; show(1); stop();}
    });
    btn.addEventListener('click',()=>active?stop():run());
    if ('IntersectionObserver' in window){
        const io=new IntersectionObserver(([e])=>{
            if(e.intersectionRatio>=.75&&!started&&!calm.matches)run();
            else if(!e.isIntersecting&&active) {progress=1;show(1);stop();}
        },{threshold:[0,.75]});
        io.observe(caption.closest('.voice'));
    }
})();
