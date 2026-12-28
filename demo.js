/* One 39-second trial, three camera crops, one shared playback clock. */
(() => {
    const group = document.getElementById('screening');
    const movie = document.getElementById('hsr-video');
    const faces = group.querySelector('.feeds');
    const screen = group.querySelector('.viewfinder');
    const toggle = group.querySelector('.film-toggle');
    const playback = group.querySelector('.playback');
    const lensButtons = [...playback.querySelectorAll('[data-camera]')];
    const chapters = [...playback.querySelectorAll('[data-time]')];
    const scrub = document.getElementById('scrub');
    const timeLabel = document.getElementById('elapsed');
    const small = matchMedia('(max-width: 700px)');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    const feeds = [...faces.querySelectorAll('canvas')].map((canvas,i) => ({
        canvas, context: canvas.getContext('2d',{alpha:false}), left:[10,288,566][i]
    }));
    if (!feeds.every(feed => feed.context) || !movie.canPlayType('video/mp4')) return;

    const fullSource = movie.src;
    const duration = Number(scrub.max);
    const startFrame = new Image();
    const clock = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
    let chosen = false, began = false, visible = false, resume = false;
    let frame = 0, last = -1, painted = -1;
    let source = 'idle', sourceStart = 0, objectURL, ready = false;
    let pending = null, wantsPlay = false, revision = 0;

    // The fallback files start partway through the same recording.
    const current = () => Math.min(duration, sourceStart + movie.currentTime);
    const position = () => pending ?? current();
    function paint(image) {
        for (const {context,canvas,left} of feeds) {
            if (group.dataset.camera === 'all' || group.dataset.camera === canvas.dataset.feed)
                context.drawImage(image,left,8,canvas.width,canvas.height,0,0,canvas.width,canvas.height);
        }
    }
    function redraw() {
        if (pending === null && ready && movie.readyState >= 2 && !movie.seeking) paint(movie);
        else if (startFrame.naturalWidth && position() < .15) paint(startFrame);
    }
    function setCamera(view) {
        group.dataset.camera = view;
        lensButtons.forEach(b => b.setAttribute('aria-pressed', b.dataset.camera === view));
        redraw();
    }
    function defaultCamera() { if (!chosen) setCamera(small.matches ? 'room' : 'all'); }
    function display(t) {
        scrub.value = t;
        timeLabel.textContent = clock(t);
        scrub.style.setProperty('--at', 100 * t / duration + '%');
        let index = 0;
        for (let i=1;i<chapters.length;i++) if(t+.0001 >= Number(chapters[i].dataset.time)) index=i;
        if(last!==index) {
            chapters.forEach((b,i)=> i===index ? b.setAttribute('aria-current','step') : b.removeAttribute('aria-current'));
            last=index;
        }
        scrub.setAttribute('aria-valuetext',clock(t)+' of '+clock(duration)+', '+chapters[index].textContent);
    }
    function state() {
        const ended = !wantsPlay && position() >= duration-.001;
        group.classList.toggle('playing', wantsPlay);
        group.classList.toggle('ended', ended);
        group.setAttribute('aria-busy',String((!ready && wantsPlay) || pending !== null));
        toggle.setAttribute('aria-label',(ended?'Replay':wantsPlay?'Pause':'Play')+' demonstration');
        toggle.title=toggle.getAttribute('aria-label');
    }
    function tick() {
        const at = Math.floor(current()*10);
        if (pending===null && !movie.seeking && at!==painted) {
            display(current());
            redraw();
            painted=at;
        }
        if (!movie.paused && !movie.ended) frame=requestAnimationFrame(tick);
    }
    function install(kind,url,start=0) {
        revision++;
        ready=false;
        source=kind;
        sourceStart=start;
        painted=-1;
        movie.pause();
        movie.preload='auto';
        movie.src=url;
        movie.load();
    }
    // Buffer the short MP4 once. Frame-accurate seeking then needs no HTTP
    // Range requests, even if the private host only serves complete files.
    async function prepare() {
        if (source !== 'idle') return;
        if (location.protocol==='file:') {install('direct',fullSource);return;}
        source='loading';
        try {
            const response=await fetch(fullSource);
            if (!response.ok) throw Error();
            const bytes=await response.arrayBuffer();
            if (!bytes.byteLength) throw Error();
            objectURL=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}));
            install('local',objectURL);
        } catch { install('direct',fullSource); }
    }
    // If blob playback is unavailable, the three alternative files start on
    // exact keyframes. Each continues through all subsequent steps.
    function openAtStep(time) {
        const step=chapters.find(b=>Number(b.dataset.time)===time);
        if (!step) return false;
        install('direct',step.dataset.startSrc || fullSource,time);
        return true;
    }
    function run() {
        if (!ready || pending!==null || !wantsPlay || !movie.paused) return;
        const id=revision;
        movie.play().catch(()=>{
            if (id!==revision || !movie.paused) return;
            wantsPlay=false;
            state();
        });
    }
    function finishSeek() {
        if (!ready || movie.seeking) return;
        if (pending!==null && Math.abs(current()-pending)>.12 && pending!==sourceStart) {
            if (openAtStep(pending)) return;
        }
        pending=null;
        display(current());
        redraw();
        state();
        run();
    }
    function applyTarget() {
        if (!ready) return;
        if (pending===null) {run();return;}
        const t=pending;
        if (source==='direct' && (t!==sourceStart || current()-t>.05) && openAtStep(t)) return;
        if (t<sourceStart) {install('direct',fullSource);return;}
        if (Math.abs(current()-t)>.01 || movie.seeking) {
            movie.currentTime=t-sourceStart;
            if (movie.seeking) return;
        }
        finishSeek();
    }
    // Keep the latest request during load. Never reset a step on replay.
    function seekTo(time,continuePlaying=wantsPlay) {
        revision++;
        pending=Math.min(duration,Math.max(0,time));
        wantsPlay=continuePlaying && pending<duration;
        if (!movie.paused) movie.pause();
        display(pending);
        state();
        prepare();
        applyTarget();
    }
    function pause() {
        revision++;
        wantsPlay=false;
        movie.pause();
        state();
    }
    function play() {
        wantsPlay=true;
        state();
        prepare();
        run();
    }
    function changePlay() {
        began=true;
        resume=false;
        if (wantsPlay) pause();
        else if (position()>=duration-.001) seekTo(0,true);
        else play();
    }
    function visibility() {
        if (source==='native') return;
        if (visible && !document.hidden && !document.documentElement.classList.contains('menu-visible')) {
            if (((!began && !navigator.connection?.saveData) || resume) && !calm.matches) {
                began=true; resume=false; play();
            }
        } else if (wantsPlay) {
            resume=true;
            pause();
        }
    }
    movie.addEventListener('loadedmetadata',()=>{
        if (source!=='local' && source!=='direct') return;
        ready=true;
        applyTarget();
        state();
    });
    movie.addEventListener('loadeddata',redraw);
    movie.addEventListener('play',()=>{
        if (source==='native') return;
        if (!wantsPlay || pending!==null) {movie.pause();return;}
        cancelAnimationFrame(frame);
        state();
        tick();
    });
    movie.addEventListener('pause',()=>{
        if(!movie.paused || source==='native') return;
        cancelAnimationFrame(frame);
        if (ready && pending===null && !movie.ended) wantsPlay=false;
        state();
        redraw();
    });
    movie.addEventListener('seeked',finishSeek);
    movie.addEventListener('ended',()=>{
        if (pending!==null || !movie.ended) return;
        resume=wantsPlay=false;
        display(duration);
        state();
        redraw();
    });
    movie.addEventListener('error',()=>{
        if (source==='local') {
            if (pending===null) pending=current();
            if (!openAtStep(pending)) install('direct',fullSource);
        } else if (source==='direct') {
            source='native';
            ready=wantsPlay=false;
            group.classList.remove('is-live');
            movie.controls=true;
            screen.hidden=playback.hidden=true;
            movie.src=fullSource;
        }
    });
    screen.addEventListener('click',changePlay);
    toggle.addEventListener('keydown',e => {
        if (e.key==='ArrowLeft'||e.key==='ArrowRight') {
            e.preventDefault();
            seekTo(position()+(e.key==='ArrowRight'?2:-2));
        }
    });
    lensButtons.forEach(b=>b.addEventListener('click',()=> {chosen=true;setCamera(b.dataset.camera)}));
    chapters.forEach(btn=>btn.addEventListener('click',()=>{
        began=true;
        resume=false;
        seekTo(Number(btn.dataset.time),true);
    }));
    scrub.addEventListener('input',()=>{
        began=true;
        resume=false;
        seekTo(Number(scrub.value));
    });
    small.addEventListener?.('change',defaultCamera);
    calm.addEventListener?.('change',()=> {if(calm.matches){resume=false;pause()}});
    document.addEventListener('visibilitychange',visibility);
    new MutationObserver(visibility).observe(document.querySelector('.nav-toggle'),{attributes:true,attributeFilter:['aria-expanded']});
    window.addEventListener('pagehide',e=>{
        if (!e.persisted && objectURL) URL.revokeObjectURL(objectURL);
    });
    startFrame.onload=redraw;
    if ('IntersectionObserver' in window) {
        const posterObserver=new IntersectionObserver(([entry])=>{
            if(entry.isIntersecting) {posterObserver.disconnect();startFrame.src=movie.poster;}
        },{rootMargin:'650px 0px'});
        posterObserver.observe(group);
    } else startFrame.src=movie.poster;
    defaultCamera();
    display(0);
    state();
    movie.controls=false;
    group.classList.add('is-live');
    screen.hidden=playback.hidden=false;
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry])=>{
            visible=entry.isIntersecting&&entry.intersectionRatio>=.56;
            visibility();
        },{threshold:[0,.56]}).observe(faces);
    }
})();
