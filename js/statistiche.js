// ── STATISTICHE ──
// Scheda fatta di card; l'utente sceglie quali vedere e in che ordine (settings.statCards).
// Per aggiungere una card: una voce in DEFAULT_STAT_CARDS (stato.js), il suo HTML in CARD_STAT
// e il codice che la riempie in renderStatistiche.

const CARD_STAT = {
    'quick-stats': '<div class="sim-card" id="stat-quick-stats" data-stat-card="quick-stats"></div>',
    'chart-voti': '<div class="sim-card" data-stat-card="chart-voti"><div class="stat-chart-heading"><span class="stat-chart-pip indigo"></span><h3>voti nel tempo</h3></div><canvas id="chart-voti"></canvas></div>',
    'chart-andamento': '<div class="sim-card" data-stat-card="chart-andamento"><div class="stat-chart-heading"><span class="stat-chart-pip indigo"></span><span class="stat-chart-pip gold"></span><h3>Media nel tempo</h3></div><canvas id="chart-andamento"></canvas></div>',
    'chart-distribuzione': '<div class="sim-card" data-stat-card="chart-distribuzione"><div class="stat-chart-heading"><span class="stat-chart-pip gold"></span><h3>Distribuzione voti</h3></div><canvas id="chart-distribuzione"></canvas></div>',
    'trend': '<div class="sim-card" id="stat-trend" data-stat-card="trend"></div>',
    'best-worst': '<div class="stat-cards-row" data-stat-card="best-worst"><div class="sim-card stat-card-half stat-card-best" id="stat-best"></div><div class="sim-card stat-card-half stat-card-worst" id="stat-worst"></div></div>',
    'cfu-summary': '<div class="sim-card" id="stat-cfu-summary" data-stat-card="cfu-summary"></div>',
    'completion': '<div class="sim-card" id="stat-completion" data-stat-card="completion"></div>'
};

function renderStatistiche() {
    const el = document.getElementById('tab-statistiche');
    const graded = esamiConVoto();
    if (graded.length < 3) {
        el.innerHTML = htmlVuoto(ICONE.vuotoGrafico, 'Dati insufficienti', 'Aggiungi almeno 3 esami con voto per vedere le statistiche',
            `<button class="btn-empty-cta" onclick="switchTab('registro')">Vai al registro</button>`);
        return;
    }

    let html = `<div class="stat-customize-bar"><button class="stat-customize-btn" onclick="openStatCustomize()">${ICONE.ingranaggio}Personalizza</button></div>`;
    const visibili = settings.statCards.filter(c => c.visible).map(c => c.id);
    visibili.forEach(id => html += CARD_STAT[id]);
    el.innerHTML = html;

    // In ordine di data; senza data in fondo, in ordine di inserimento
    const sorted = [...graded].sort((a, b) => {
        if (a.data && b.data) return a.data.localeCompare(b.data);
        if (a.data) return -1;
        if (b.data) return 1;
        return a.id - b.id;
    });
    const voti = sorted.map(e => getVotoNum(e));
    const col = getColoriGrafici();
    const sostenuti = esamiSostenuti();
    const cfu = sommaCfu(sostenuti);

    if (visibili.includes('chart-andamento')) disegnaMediaNelTempo(sorted, col);
    if (visibili.includes('chart-voti')) disegnaVotiNelTempo(sorted, col);
    if (visibili.includes('chart-distribuzione')) disegnaDistribuzione(graded, col);

    if (visibili.includes('best-worst')) {
        // A parità di voto vince la lode; il peggiore è il primo in ordine di data
        let best = sorted[0], worst = sorted[0];
        sorted.forEach(e => {
            if (getVotoNum(e) > getVotoNum(best) || (getVotoNum(e) === getVotoNum(best) && e.voto === '30L')) best = e;
            if (getVotoNum(e) < getVotoNum(worst)) worst = e;
        });
        document.getElementById('stat-best').innerHTML = `
            <h3>Esame migliore</h3>
            <span class="stat-highlight-label">Voto</span>
            <div class="stat-highlight" style="color:${col.green}">${best.voto}</div>
            <div class="stat-highlight-name">${escHtml(best.nome)}</div>`;
        document.getElementById('stat-worst').innerHTML = `
            <h3>Esame peggiore</h3>
            <span class="stat-highlight-label">Voto</span>
            <div class="stat-highlight" style="color:${col.red}">${worst.voto}</div>
            <div class="stat-highlight-name">${escHtml(worst.nome)}</div>`;
    }

    if (visibili.includes('cfu-summary')) {
        document.getElementById('stat-cfu-summary').innerHTML = `
            <h3>Riepilogo CFU</h3>
            <div class="stat-cfu-row">
                <div class="stat-cfu-item"><span class="stat-cfu-val">${cfu}</span><span class="stat-cfu-label">CFU totali</span></div>
                <div class="stat-cfu-item"><span class="stat-cfu-val">${sostenuti.length}</span><span class="stat-cfu-label">Esami superati</span></div>
                <div class="stat-cfu-item"><span class="stat-cfu-val">${(cfu / sostenuti.length).toFixedIt(1)}</span><span class="stat-cfu-label">CFU/esame</span></div>
            </div>`;
    }

    if (visibili.includes('quick-stats')) statAnalisiVoti(voti);
    if (visibili.includes('trend')) statAndamento(voti, col);
    if (visibili.includes('completion')) statCompletamento(cfu, col);
}

// Mediana, moda e deviazione standard
function statAnalisiVoti(voti) {
    const n = voti.length;
    const ord = [...voti].sort((a, b) => a - b);
    const mediana = n % 2 === 1 ? ord[Math.floor(n / 2)] : (ord[n / 2 - 1] + ord[n / 2]) / 2;

    const freq = {};
    voti.forEach(v => freq[v] = (freq[v] || 0) + 1);
    const maxFreq = Math.max(...Object.values(freq));
    const moda = Object.keys(freq).filter(k => freq[k] === maxFreq).map(Number).sort((a, b) => a - b);

    const media = voti.reduce((s, v) => s + v, 0) / n;
    const devStd = Math.sqrt(voti.reduce((s, v) => s + (v - media) ** 2, 0) / n);

    document.getElementById('stat-quick-stats').innerHTML = `
        <h3>Analisi voti</h3>
        <div class="stat-cfu-row">
            <div class="stat-cfu-item"><span class="stat-cfu-val">${Number.isInteger(mediana) ? mediana : mediana.toFixedIt(1)}</span><span class="stat-cfu-label">Mediana</span></div>
            <div class="stat-cfu-item"><span class="stat-cfu-val${moda.length > 2 ? ' val-sm' : ''}">${moda.map(v => v === settings.valoreLode ? '30L' : v).join(', ')}</span><span class="stat-cfu-label">Moda</span></div>
            <div class="stat-cfu-item">
                <span class="stat-cfu-val">${devStd.toFixedIt(2)}</span>
                <span class="stat-cfu-label">Dev. Std <button class="stat-info-btn" onclick="toggleDevStdInfo(this)" aria-label="Cos'è la deviazione standard">i</button></span>
                <span class="stat-info-box-content" style="display:none">
                    <strong>Quanto sei costante?</strong><br>
                    &lt; 1.5 → molto regolare<br>
                    1.5 – 3 → nella norma<br>
                    &gt; 3 → voti molto altalenanti
                </span>
            </div>
        </div>`;
}

// Media degli ultimi 5 esami (3 se sono meno di 5) contro la media di sempre
function statAndamento(voti, col) {
    const n = voti.length;
    const ultimi = n >= 5 ? 5 : 3;
    const recente = voti.slice(-ultimi).reduce((s, v) => s + v, 0) / ultimi;
    const storica = voti.reduce((s, v) => s + v, 0) / n;
    const delta = recente - storica;

    let colore, freccia, msg;
    if (delta > 0.3) {
        colore = col.green;
        msg = 'In miglioramento';
        freccia = `<path d="M20 32V10" stroke="${colore}" stroke-width="3" stroke-linecap="round"/><path d="M10 18L20 8L30 18" stroke="${colore}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (delta < -0.3) {
        colore = col.red;
        msg = 'In calo';
        freccia = `<path d="M20 8V30" stroke="${colore}" stroke-width="3" stroke-linecap="round"/><path d="M10 22L20 32L30 22" stroke="${colore}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else {
        colore = col.text3;
        msg = 'Stabile';
        freccia = `<path d="M8 20H32" stroke="${colore}" stroke-width="3" stroke-linecap="round"/><path d="M24 12L32 20L24 28" stroke="${colore}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    document.getElementById('stat-trend').innerHTML = `
        <h3>Andamento recente</h3>
        <div class="stat-trend-arrow"><svg viewBox="0 0 40 40" fill="none">${freccia}</svg></div>
        <div class="stat-trend-details">
            <div class="stat-trend-recent" style="color:${colore}">${recente.toFixedIt(2)}</div>
            <div class="stat-trend-msg"><span style="color:${colore}">${msg}</span></div>
            <div class="stat-trend-compare">
                <div class="stat-trend-compare-item">
                    <div class="stat-trend-compare-val">${recente.toFixedIt(2)}</div>
                    <div class="stat-trend-compare-label">Ultimi ${ultimi}</div>
                </div>
                <div class="stat-trend-compare-item">
                    <div class="stat-trend-compare-val">${storica.toFixedIt(2)}</div>
                    <div class="stat-trend-compare-label">Media storica</div>
                </div>
            </div>
            <div class="stat-trend-delta" style="color:${colore}">${delta >= 0 ? '+' : ''}${delta.toFixedIt(2)}</div>
        </div>`;
}

// Percentuale di CFU e stima di quando si finisce, al ritmo tenuto tra il primo e l'ultimo esame
function statCompletamento(cfu, col) {
    //modifica 30/11 , se si scende sotto i 3 o 4 cfu al mese allora si conta come se fossimo a 5
    const el = document.getElementById('stat-completion');
    const cfuTot = settings.cfuTotali;
    const mancanti = cfuTot - cfu;
    const percentuale = Math.min(100, Math.round(cfu / cfuTot * 100));
    
    if (mancanti <= 0) {
        el.innerHTML = `
            <h3>Completamento</h3>
            <div class="stat-completion-bar-wrap"><div class="stat-completion-bar-fill" style="width:100%"></div></div>
            <div class="stat-completion-congrats">
                <div class="stat-completion-congrats-icon"><svg viewBox="0 0 32 32" width="32" height="32" fill="none"><circle cx="16" cy="16" r="14" stroke="${col.green}" stroke-width="2"/><path d="M10 16l4 4 8-8" stroke="${col.green}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
                <div class="stat-completion-congrats-text">Hai completato tutti i CFU!</div>
            </div>`;
        return;
    }

    const date = esamiSostenuti().filter(e => e.data).map(e => e.data).sort();
    let ritmo = '', stima;
    if (date.length < 2) {
        stima = '<div class="stat-completion-estimate-label">Aggiungi date agli esami per vedere la stima</div>';
    } else {
        const mesiPassati = Math.max(1, (new Date(date[date.length - 1]) - new Date(date[0])) / (1000 * 60 * 60 * 24 * 30.44));
        const cfuMese = cfu / mesiPassati;
        const mesi = Math.ceil(mancanti / cfuMese);
        const anni = Math.floor(mesi / 12);
        const resto = mesi % 12;
        let tempo;
        if (mesi <= 12) tempo = `~${mesi} mes${mesi === 1 ? 'e' : 'i'}`;
        else if (resto === 0) tempo = `~${anni} ann${anni === 1 ? 'o' : 'i'}`;
        else tempo = `~${anni} ann${anni === 1 ? 'o' : 'i'} e ${resto} mes${resto === 1 ? 'e' : 'i'}`;

        const fine = new Date();
        fine.setMonth(fine.getMonth() + mesi);
        ritmo = `<div class="stat-completion-item"><span class="stat-completion-val">${cfuMese.toFixedIt(1)}</span><span class="stat-completion-label">CFU/mese</span></div>`;
        stima = `<div class="stat-completion-estimate-val">${tempo}</div>
                 <div class="stat-completion-estimate-label">Circa ${MESI_IT[fine.getMonth()]} ${fine.getFullYear()}</div>`;
    }

    el.innerHTML = `
        <h3>Completamento</h3>
        <div class="stat-completion-pct">${percentuale}%</div>
        <div class="stat-completion-subtitle">${cfu} / ${cfuTot} CFU</div>
        <div class="stat-completion-bar-wrap"><div class="stat-completion-bar-fill" style="width:${percentuale}%"></div></div>
        <div class="stat-completion-grid">
            <div class="stat-completion-item"><span class="stat-completion-val">${cfu}</span><span class="stat-completion-label">CFU ottenuti</span></div>
            <div class="stat-completion-item"><span class="stat-completion-val">${mancanti}</span><span class="stat-completion-label">CFU mancanti</span></div>
            ${ritmo}
        </div>
        <div class="stat-completion-estimate">${stima}</div>`;
}

// ── Fumetto "i" della deviazione standard ──
// Un solo fumetto attaccato al body, sopra il bottone; si chiude toccando altrove o scorrendo
let devStdBtn = null;

function chiudiDevStd() {
    const t = document.getElementById('devstd-tooltip');
    if (t) t.remove();
    devStdBtn = null;
}

function toggleDevStdInfo(btn) {
    if (devStdBtn === btn) { chiudiDevStd(); return; }
    chiudiDevStd();

    const tip = document.createElement('div');
    tip.id = 'devstd-tooltip';
    tip.className = 'stat-info-box';
    tip.innerHTML = btn.closest('.stat-cfu-item').querySelector('.stat-info-box-content').innerHTML;
    document.body.appendChild(tip);

    const r = btn.getBoundingClientRect();
    const w = tip.offsetWidth;
    const left = Math.min(Math.max(r.left + r.width / 2 - w / 2, 12), innerWidth - w - 12);
    tip.style.left = left + 'px';
    tip.style.top = (r.top - tip.offsetHeight - 8) + 'px';
    devStdBtn = btn;

    // Al prossimo giro, se no questo stesso tocco lo richiuderebbe subito
    setTimeout(() => {
        document.addEventListener('click', e => { if (e.target !== devStdBtn) chiudiDevStd(); }, { capture: true, once: true });
        document.getElementById('scroll-area').addEventListener('scroll', chiudiDevStd, { once: true });
    }, 0);
}

// ── Pannello "Personalizza" ──
function openStatCustomize() {
    const vecchio = document.getElementById('stat-customize-overlay');
    if (vecchio) vecchio.remove();

    const overlay = document.createElement('div');
    overlay.id = 'stat-customize-overlay';
    overlay.className = 'stat-customize-overlay';
    overlay.innerHTML = `
        <div class="stat-customize-panel">
            <div class="stat-customize-drag-handle"></div>
            <div class="stat-customize-panel-header">
                <h3>Personalizza</h3>
                <button class="stat-customize-done" onclick="closeStatCustomize()">Fatto</button>
            </div>
            <div class="stat-customize-list" id="stat-customize-list"></div>
        </div>`;
    document.body.appendChild(overlay);
    refreshCustomizeList();

    overlay.addEventListener('click', e => { if (e.target === overlay) closeStatCustomize(); });
    requestAnimationFrame(() => overlay.classList.add('open'));
}

function closeStatCustomize() {
    const overlay = document.getElementById('stat-customize-overlay');
    if (!overlay) return;
    overlay.classList.remove('open');
    setTimeout(() => {
        overlay.remove();
        renderStatistiche();
    }, 280);
}

function refreshCustomizeList() {
    const ultima = settings.statCards.length - 1;
    document.getElementById('stat-customize-list').innerHTML = settings.statCards.map((card, i) => `
        <div class="stat-customize-item${card.visible ? '' : ' disabled'}">
            <label class="stat-toggle">
                <input type="checkbox" ${card.visible ? 'checked' : ''} onchange="toggleStatCard('${card.id}', this.checked)">
                <span class="stat-toggle-track"></span>
            </label>
            <span class="stat-customize-item-label">${card.label}</span>
            <div class="stat-customize-arrows">
                <button class="stat-customize-arrow" ${i === 0 ? 'disabled' : ''} onclick="moveStatCard('${card.id}', -1)" aria-label="Sposta su">${ICONE.frecciaSu}</button>
                <button class="stat-customize-arrow" ${i === ultima ? 'disabled' : ''} onclick="moveStatCard('${card.id}', 1)" aria-label="Sposta giù">${ICONE.frecciaGiu}</button>
            </div>
        </div>`).join('');
}

function toggleStatCard(id, visible) {
    settings.statCards.find(c => c.id === id).visible = visible;
    saveSettings();
    refreshCustomizeList();
}

// direzione: -1 su, +1 giù
function moveStatCard(id, direzione) {
    const cards = settings.statCards;
    const i = cards.findIndex(c => c.id === id);
    const j = i + direzione;
    [cards[i], cards[j]] = [cards[j], cards[i]];
    saveSettings();
    refreshCustomizeList();
}
