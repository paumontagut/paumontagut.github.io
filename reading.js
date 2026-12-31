// The text, route diagram and comparison are readable without JavaScript.
(() => {
    const height = document.getElementById('height');
    if (height) {
        const select = () => {
            const metres = Number(height.value);
            document.querySelectorAll('.orbit-plan .ring').forEach(ring =>
                ring.classList.toggle('selected', Number(ring.dataset.alt) === metres));
            document.getElementById('flight-height').value = metres + ' m';
            height.setAttribute('aria-valuetext', metres + ' metres');
            document.querySelector('#flight-radius b').textContent = metres < 8 ? '14 m' : '8 m';
        };
        height.addEventListener('input', select);
        height.parentElement.hidden = false;
        select();
    }
})();
