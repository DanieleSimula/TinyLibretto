// ── SCHEDE (tab bar in basso) ──

const TAB_IDS = ['registro', 'statistiche', 'proiezione', 'pianificazione', 'impostazioni'];
let currentTab = 'registro';

function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.btab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.getElementById('header-settings-btn').classList.toggle('active', tab === 'impostazioni');
    TAB_IDS.forEach(id => {
        const el = document.getElementById('tab-' + id);
        el.style.display = id === tab ? 'block' : 'none';
        if (id === tab) {
            // Fa ripartire l'animazione d'entrata
            el.style.animation = 'none';
            el.offsetHeight;
            el.style.animation = '';
        }
    });
    if (tab === 'proiezione') { updateProiezione(); renderSimulatore(); }
    if (tab === 'statistiche') renderStatistiche();
    if (tab === 'pianificazione') renderPianificazione();
    if (tab === 'impostazioni') renderImpostazioni();
    document.getElementById('scroll-area').scrollTop = 0;
    moveTabBubble();
}

// ── Bolla della tab bar ──
// Come su iPhone: la bolla sta sotto la scheda attiva; tenendo premuto segue il dito
// e al rilascio si aggancia alla scheda più vicina.
let tabBar, tabBubble;

function initTabBar() {
    tabBar = document.getElementById('bottom-tabs');
    tabBubble = document.createElement('span');
    tabBubble.className = 'btab-bubble';
    tabBar.prepend(tabBubble);

    let dito = null; // pointerId del dito che sta trascinando
    tabBar.addEventListener('pointerdown', e => {
        dito = e.pointerId;
        tabBar.setPointerCapture(e.pointerId);
        tabBar.classList.add('dragging');
        seguiDito(e.clientX);
    });
    tabBar.addEventListener('pointermove', e => {
        if (e.pointerId === dito) seguiDito(e.clientX);
    });
    const fine = (e, scegli) => {
        if (e.pointerId !== dito) return;
        dito = null;
        tabBar.classList.remove('dragging');
        tabBar.querySelectorAll('.btab.hover').forEach(b => b.classList.remove('hover'));
        if (scegli) {
            const b = tabSottoDito(e.clientX);
            if (b.dataset.tab !== currentTab) switchTab(b.dataset.tab);
        }
        moveTabBubble();
    };
    tabBar.addEventListener('pointerup', e => fine(e, true));
    tabBar.addEventListener('pointercancel', e => fine(e, false));
    // Il tocco lo gestisce già pointerup: blocca il click dei bottoni, tranne da tastiera (detail 0)
    tabBar.addEventListener('click', e => { if (e.detail > 0) e.stopPropagation(); }, true);
    // Niente menu "Copia/Cerca" con la pressione lunga
    tabBar.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('resize', moveTabBubble);
    requestAnimationFrame(moveTabBubble);
}

function moveTabBubble() {
    const b = tabBar.querySelector('.btab.active');
    if (!b || tabBar.classList.contains('dragging')) return;
    tabBubble.style.left = b.offsetLeft + 'px';
    tabBubble.style.width = b.offsetWidth + 'px';
}

// La scheda col centro più vicino al dito
function tabSottoDito(x) {
    let migliore = null, dist = Infinity;
    tabBar.querySelectorAll('.btab').forEach(b => {
        const r = b.getBoundingClientRect();
        const d = Math.abs(x - (r.left + r.width / 2));
        if (d < dist) { dist = d; migliore = b; }
    });
    return migliore;
}

function seguiDito(x) {
    const bar = tabBar.getBoundingClientRect();
    const w = tabBar.querySelector('.btab').offsetWidth;
    tabBubble.style.left = Math.min(Math.max(x - bar.left - w / 2, 4), bar.width - w - 4) + 'px';
    tabBubble.style.width = w + 'px';
    const sotto = tabSottoDito(x);
    tabBar.querySelectorAll('.btab').forEach(b => b.classList.toggle('hover', b === sotto));
}
