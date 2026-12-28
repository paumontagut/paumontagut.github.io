// Keep the canonical links on GitHub Pages and allow opening the ZIP offline.
if (location.protocol === 'file:') {
    for (const link of document.querySelectorAll('a[href]')) {
        const path = link.getAttribute('href');
        if (path === 'news') link.href = 'news.html';
        if (path === './' || path.startsWith('./#')) link.href = 'index.html' + path.slice(2);
    }
}

// Theme toggle
const nav = document.querySelector('nav');
const menuButton = nav.querySelector('.nav-toggle');
const links = nav.querySelector('.nav-links');
const themeButton = nav.querySelector('.theme-toggle');
themeButton.setAttribute('aria-pressed', document.documentElement.classList.contains('dark'));

const mobileMenu=matchMedia('(max-width: 700px)');
const behindMenu=document.querySelectorAll('body>main,body>footer');
function setMenu(open) {
    if (open && !mobileMenu.matches) return;
    if (nav.classList.contains('nav-open')===open) return;
    document.documentElement.classList.toggle('menu-visible',open);
    nav.classList.toggle('nav-open',open);
    menuButton.setAttribute('aria-expanded',String(open));
    menuButton.setAttribute('aria-label',open?'Close menu':'Menu');
    behindMenu.forEach(el=>{el.inert=open});
    if (open) links.querySelector('a').focus({preventScroll:true});
    else if(links.contains(document.activeElement)) menuButton.focus({preventScroll:true});
}
menuButton.addEventListener('click',()=>setMenu(!nav.classList.contains('nav-open')));
document.addEventListener('click', event=>{
    if(!menuButton.contains(event.target)&&nav.classList.contains('nav-open'))setMenu(false);
},true);
document.addEventListener('keydown',event=>{
    if(!nav.classList.contains('nav-open'))return;
    if(event.key==='Escape'){
        setMenu(false);menuButton.focus({preventScroll:true});
    }else if(event.key==='Tab'){
        const first=nav.querySelector('.nav-name');
        if(event.shiftKey&&document.activeElement===first){event.preventDefault();menuButton.focus()}
        else if(!event.shiftKey&&document.activeElement===menuButton){event.preventDefault();first.focus()}
    }
});
mobileMenu.addEventListener?.('change',()=>setMenu(false));
window.addEventListener('pageshow',()=>setMenu(false));

themeButton.addEventListener('click', toggleTheme);
function toggleTheme() {
    document.documentElement.classList.add('theme-transition');
    document.documentElement.classList.toggle('dark');
    const dark = document.documentElement.classList.contains('dark');
    themeButton.setAttribute('aria-pressed', dark);
    try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch {}
    setTimeout(() => document.documentElement.classList.remove('theme-transition'), 450);
}

// The moving strip and native horizontal scrolling share a single position.
(() => {
    const strip = document.querySelector('.news-strip');
    if (!strip) return;
    const viewport = strip.querySelector('.news-strip-viewport');
    const track = strip.querySelector('.news-strip-track');
    const originals = [...track.children];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (!originals.length || motion.matches) return;

    originals.forEach(item => {
        const copy = item.cloneNode(true);
        copy.setAttribute('aria-hidden', 'true');
        copy.querySelectorAll('a').forEach(a => a.tabIndex = -1);
        track.appendChild(copy);
    });

    const cycle = () => track.children[originals.length].offsetLeft - track.children[0].offsetLeft;
    const speed = 35; // CSS pixels per second.
    const size = () => track.style.setProperty('--news-strip-duration', cycle() / speed + 's');
    size();
    window.addEventListener('resize', size);
    strip.classList.add('is-animated');
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            strip.classList.toggle('is-paused', !entry.isIntersecting);
        }).observe(strip);
    }

    let touching = false;
    let keyboard = false;
    let pinned = false;
    let timer;
    function enterManual() {
        clearTimeout(timer);
        if (strip.classList.contains('manual')) return;
        const x = viewport.getBoundingClientRect().left - track.getBoundingClientRect().left;
        strip.classList.add('manual');
        viewport.scrollLeft = Math.max(0, x) % cycle();
    }
    function resumeWhenIdle() {
        clearTimeout(timer);
        if (pinned || touching || keyboard || !strip.classList.contains('manual')) return;
        timer = setTimeout(() => {
            const x = viewport.scrollLeft % cycle();
            track.style.setProperty('--news-offset', -x / speed + 's');
            viewport.scrollLeft = 0;
            strip.classList.remove('manual');
        }, 400);
    }

    // Mouse hover is handled in CSS. On touch, keep links and native swipes working.
    viewport.addEventListener('pointerdown', event => {
        if (event.pointerType === 'mouse') return;
        touching = true;
        enterManual();
    }, {passive: true});
    function release(event) {
        if (event.pointerType === 'mouse' || event.touches?.length) return;
        touching = false;
        resumeWhenIdle();
    }
    viewport.addEventListener('pointerup', release, {passive: true});
    viewport.addEventListener('pointercancel', event => {
        if (event.pointerType !== 'touch') release(event);
    }, {passive: true});
    viewport.addEventListener('touchstart', () => {
        touching = true;
        enterManual();
    }, {passive: true});
    viewport.addEventListener('touchend', release, {passive: true});
    viewport.addEventListener('touchcancel', release, {passive: true});
    viewport.addEventListener('scroll', () => {
        if (!strip.classList.contains('manual')) {
            if (viewport.scrollLeft === 0) return;
            enterManual();
        }
        if (viewport.scrollLeft >= cycle()) viewport.scrollLeft %= cycle();
        resumeWhenIdle();
    }, {passive: true});

    // Space can hold the strip still even after focus moves to another section.
    const hint = document.createElement('span');
    hint.className = 'sr-only';
    hint.id = 'press-keys';
    hint.setAttribute('role', 'status');
    hint.textContent = 'Browse with the arrow keys. Press Space to keep the news still.';
    viewport.before(hint);
    viewport.setAttribute('aria-describedby', hint.id);
    viewport.setAttribute('aria-keyshortcuts', 'Space');
    viewport.addEventListener('focusin', event => {
        if (!event.target.matches(':focus-visible')) return;
        keyboard = true;
        enterManual();
        if (event.target !== viewport) {
            event.target.scrollIntoView({block:'nearest', inline:'center', behavior:'instant'});
        }
    });
    viewport.addEventListener('focusout', event => {
        if (viewport.contains(event.relatedTarget)) return;
        keyboard = false;
        resumeWhenIdle();
    });
    viewport.addEventListener('keydown', event => {
        if (event.key !== ' ' || event.ctrlKey || event.altKey || event.metaKey) return;
        event.preventDefault();
        if (event.repeat) return;
        pinned = !pinned;
        hint.textContent = pinned ? 'News paused. Press Space to resume.' : 'Automatic scrolling enabled.';
        if (pinned) enterManual();
        else {
            keyboard = false;
            resumeWhenIdle();
        }
    });
})();

// Scroll progress bar + nav compact
const progress = document.querySelector('.scroll-progress');
function updateScroll() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = 'scaleX(' + (h > 0 ? Math.max(0, Math.min(1, window.scrollY / h)) : 0) + ')';
    nav.classList.toggle('scrolled', window.scrollY > 60);
}
window.addEventListener('scroll', updateScroll, { passive: true });
window.addEventListener('resize', updateScroll);
window.addEventListener('pageshow', updateScroll);
updateScroll();

/* Keep the glass navigation light or dark to match the section behind it. */
(() => {
    const feature=document.querySelector('#toyota-hsr');
    const touch=document.querySelector('.otw');
    if (!feature) {
        const footer=document.querySelector('footer');
        if (footer && touch && 'IntersectionObserver' in window) {
            const floating=matchMedia('(min-width:1421px)');
            let atFooter=false;
            const update=()=>touch.classList.toggle('is-hidden', atFooter && floating.matches);
            floating.addEventListener?.('change',update);
            new IntersectionObserver(([entry])=>{
                atFooter=entry.isIntersecting;
                update();
            }, {rootMargin:'0px 0px 12px'}).observe(footer);
        }
        return;
    }
    const sectionLinks=[...links.querySelectorAll('a[href^="#"], a[data-section]')];
    const sections=sectionLinks.map(a=>document.getElementById(a.dataset.section || a.hash.slice(1)));
    let frame, lastActive;
    function redrawNav(){
        frame=0;
        const bounds=feature.getBoundingClientRect();

        touch.classList.toggle('is-hidden',bounds.top<window.innerHeight*.8 && !matchMedia('(max-width:1024px)').matches);
        let current=-1;
        sections.forEach((s,i)=>{ if(s.getBoundingClientRect().top<=Math.min(260,innerHeight*.38)) current=i; });
        if(lastActive===current)return;
        lastActive=current;
        sectionLinks.forEach((a,i)=>{
            if (i===current) a.setAttribute('aria-current','location');
            else a.removeAttribute('aria-current');
        });
    }
    function queue(){ if(!frame) frame=requestAnimationFrame(redrawNav); }
    ['scroll','resize','pageshow'].forEach(type=>window.addEventListener(type,queue,{passive:true}));
    redrawNav();
    const copy=document.querySelector('.copy');
    const message=document.querySelector('.copy-feedback');
    if(navigator.clipboard?.writeText){
        copy.hidden=false;
        let timer;
        copy.addEventListener('click',async()=>{
            const addr=document.querySelector('.email-link .contact-card-value');
            try {await navigator.clipboard.writeText(addr.textContent); message.textContent='Email copied';}
            catch {
                const r=document.createRange(); r.selectNodeContents(addr);
                const sel=window.getSelection();sel.removeAllRanges();sel.addRange(r);
                message.textContent='Email selected. Use Copy to save it.';
            }
            clearTimeout(timer);
            timer=setTimeout(()=>message.textContent='',2600);
        });
    }
})();
