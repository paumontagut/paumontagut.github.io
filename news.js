// The news links are independent of this optional full-size photo viewer.
(() => {
    const viewer = document.querySelector('#photo-dialog');
    const photos = [...document.querySelectorAll('.photo-view')];
    if (!viewer?.showModal || !photos.length) return;

    const full = viewer.querySelector('#large-photo');
    const caption = viewer.querySelector('.photo-caption');
    const number = viewer.querySelector('.gallery-number');
    const controls = viewer.querySelector('.gallery-controls');
    let current = 0;
    let touchStart = null;

    function display(index) {
        current = (index + photos.length) % photos.length;
        const photo = photos[current];
        full.alt = photo.querySelector('img').alt;
        full.src = photo.href;
        caption.textContent = photo.dataset.caption;
        number.textContent = (current + 1) + ' / ' + photos.length;
    }

    photos.forEach((photo, index) => {
        photo.addEventListener('click', event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            display(index);
            viewer.showModal();
        });
    });
    controls.hidden = photos.length < 2;
    controls.querySelector('.prev').addEventListener('click', () => display(current - 1));
    controls.querySelector('.next').addEventListener('click', () => display(current + 1));
    viewer.addEventListener('keydown', event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
        event.preventDefault();
        display(current + (event.key === 'ArrowRight' ? 1 : -1));
    });
    viewer.addEventListener('click', event => {
        if (event.target === viewer) viewer.close();
    });
    full.addEventListener('touchstart', event => {
        touchStart = event.touches.length === 1 ? event.touches[0] : null;
    }, {passive:true});
    full.addEventListener('touchend', event => {
        if (!touchStart || event.touches.length) return;
        const x = event.changedTouches[0].clientX - touchStart.clientX;
        const y = event.changedTouches[0].clientY - touchStart.clientY;
        if (Math.abs(x) > 46 && Math.abs(x) > 1.5 * Math.abs(y)) display(current + (x < 0 ? 1 : -1));
        touchStart = null;
    }, {passive:true});
})();
