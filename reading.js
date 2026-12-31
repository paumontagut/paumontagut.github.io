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

    const rank = document.getElementById('rank');
    if (rank) {
        const verdict = document.querySelector('.verdict');
        const body = rank.tBodies[0];
        const buttons = [...document.querySelectorAll('[data-rank]')];
        function orderBy(column) {
            const higher = column === 3;
            const values = row => Number(row.cells[column].textContent);
            const rows = [...body.rows].sort((a,b) => (values(a) - values(b)) * (higher ? -1 : 1));
            buttons.forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.rank) === column));
            for (const cell of rank.tHead.rows[0].cells) cell.removeAttribute('aria-sort');
            rank.tHead.rows[0].cells[column].setAttribute('aria-sort', higher ? 'descending' : 'ascending');
            body.append(...rows);
            for (const row of rank.rows) {
                for (const cell of row.cells) cell.classList.toggle('chosen',cell.cellIndex === column);
            }
            verdict.textContent = [
                '', 'Total error favours the fine-tuned policy. Its robot score was 3.75 out of 4.',
                'Arm error puts the baseline first. The other two policies also fall into the order seen on the robot.',
                'The baseline scored highest over 20 trials. Compare this order with each error metric.'
            ][column];
        }
        buttons.forEach(b => b.addEventListener('click', () => orderBy(Number(b.dataset.rank))));
        document.querySelector('.criterion').hidden = verdict.hidden = false;
        orderBy(1);
    }

    const speed = document.getElementById('speed');
    if (speed) {
        const update = () => {
            const v = Number(speed.value);
            const distance = Number((v * 0.05 * 100).toFixed(1)) + ' cm';
            document.getElementById('distance').textContent = distance;
            document.getElementById('ruler').style.setProperty('--travel', (100 * v / 4) + '%');
            document.getElementById('velocity').value = v.toFixed(1) + ' m/s';
            speed.setAttribute('aria-valuetext', v.toFixed(1) + ' metres per second, travel ' + distance);
        };
        speed.addEventListener('input', update);
        speed.parentElement.hidden = false;
        update();
    }
})();
