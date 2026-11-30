// ── REGISTRO ──
// Scheda principale: card riassuntiva in alto (hero) e lista degli esami.

// Ridisegna tutto quello che dipende dagli esami. Da chiamare dopo ogni modifica di `esami`.
function render() {
    renderList();
    updateStats();
    updateCfuProgress();
    if (currentTab === 'pianificazione') renderPianificazione();
    if (currentTab === 'proiezione') renderSimulatore();
}

// ── Lista esami ──
function renderList() {
    const list = document.getElementById('esami-list');

    if (esami.length === 0) {
        list.innerHTML = `
            <div class="empty">
                <div class="empty-icon">${ICONE.vuotoLibretto}</div>
                <h3>Nessun esame</h3>
                <p>Aggiungi il tuo primo esame per iniziare a tracciare la media</p>
                <button class="btn-empty-cta" onclick="openModal()">Aggiungi esame</button>
                <div class="empty-ai">
                    <p>Hai già il libretto in PDF, uno screenshot o il piano di studi? Copia il prompt, dallo a un'AI (ChatGPT, Claude, Gemini…) insieme ai tuoi file e incolla qui il CSV che ti restituisce.</p>
                    <div class="empty-ai-row">
                        <button class="empty-ai-btn" onclick="copiaPromptAI(this)">Copia prompt per l'AI</button>
                        <button class="empty-ai-btn" onclick="apriIncollaCSV()">Incolla il CSV</button>
                    </div>
                    <p class="empty-ai-altra">Usi già un'altra app per gestire il libretto? Esporta i tuoi dati in CSV e importali qui.</p>
                    <button class="empty-ai-btn" onclick="triggerImport()">Importa file CSV</button>
                </div>
            </div>`;
        return;
    }

    // Sostenuti dal più recente; senza data in base a quando sono stati inseriti
    const sostenuti = esamiSostenuti().sort((a, b) => (a.data && b.data) ? b.data.localeCompare(a.data) : b.id - a.id);
    const pianificati = esamiPianificati().sort((a, b) => a.nome.localeCompare(b.nome, 'it'));

    let html = sostenuti.map(cardEsame).join('');
    if (pianificati.length > 0) html += '<div class="planned-separator">Da sostenere</div>';
    html += pianificati.map(cardEsame).join('');
    list.innerHTML = html;
}

function cardEsame(e) {
    const data = e.data
        ? ' · ' + new Date(e.data + 'T00:00:00').toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: 'numeric' })
        : '';

    let voto, badge = '';
    if (e.planned) {
        voto = '<div class="esame-voto ipotesi">—</div>';
        badge = '<div class="badge-planned">da sostenere</div>';
    } else if (e.voto === '30L') {
        voto = '<div class="esame-voto lode">30<span class="lode-l">L</span></div>';
    } else if (e.voto === 'ID') {
        voto = '<div class="esame-voto idoneita">ID</div>';
    } else {
        voto = `<div class="esame-voto ${e.votoNum < 24 ? 'basso' : ''}">${e.voto}</div>`;
    }

    return `
        <div class="esame-card${e.planned ? ' planned' : ''}" data-id="${e.id}">
            ${voto}
            <div class="esame-info">
                <div class="esame-nome">${escHtml(e.nome)}</div>
                <div class="esame-meta">${e.cfu} CFU${data}</div>
                ${badge}
            </div>
            <div class="esame-actions">
                <button class="btn-icon" onclick="openModal(${e.id})"${e.planned ? ' title="Aggiungi voto"' : ''}>${ICONE.matita}</button>
                <button class="btn-icon danger" onclick="confirmDelete(${e.id})">${ICONE.cestino}</button>
            </div>
        </div>`;
}

// ── Hero: medie, voto di laurea, CFU e barra di avanzamento ──
function updateStats() {
    const sostenuti = esamiSostenuti();
    const pianificati = esamiPianificati();
    const n = sostenuti.length;
    const cfu = sommaCfu(sostenuti);
    const cfuPian = sommaCfu(pianificati);
    const cfuTot = settings.cfuTotali || 180;
    const daCoprire = Math.max(cfuTot - cfu - cfuPian, 0);
    const nessunEsame = n === 0 && pianificati.length === 0;

    document.getElementById('hero-welcome').textContent =
        nessunEsame ? 'Aggiungi il tuo primo esame'
        : n === 0 ? 'Nessun esame sostenuto'
        : `Hai superato ${n} esam${n === 1 ? 'e' : 'i'}`;

    document.getElementById('header-sub').textContent =
        settings.corso && settings.universita ? `${settings.corso} · ${settings.universita}`
        : nessunEsame ? 'nessun esame ancora'
        : `${n} esam${n > 1 ? 'i' : 'e'} · ${cfu} CFU`;

    // CFU e dettaglio della pill CFU
    document.getElementById('hero-cfu').textContent = cfu;
    document.getElementById('detail-cfu-number').textContent = `${cfu} / ${cfuTot}`;
    let passi = `${Math.round(cfu / cfuTot * 100)}% completato · ${Math.max(cfuTot - cfu, 0)} CFU mancanti`;
    if (cfuPian > 0) passi += `\nCon ${cfuPian} pianificati → ${daCoprire} da pianificare`;
    document.getElementById('detail-cfu-steps').textContent = passi;

    // Barra: segmento sostenuti + segmento pianificati
    const percFatti = Math.min(cfu / cfuTot * 100, 100);
    document.getElementById('hero-progress-fill').style.width = percFatti + '%';
    document.getElementById('hero-progress-planned').style.width = Math.min(cfuPian / cfuTot * 100, Math.max(100 - percFatti, 0)) + '%';
    document.getElementById('hero-legend-done').textContent = `${cfu} sostenuti`;
    document.getElementById('hero-legend-planned').textContent = `${cfuPian} pianificati`;
    document.getElementById('hero-legend-remaining').textContent = daCoprire > 0 ? `${daCoprire} da coprire` : 'copertura completa';

    const graded = esamiConVoto();
    if (graded.length === 0) {
        document.getElementById('hero-aritm').textContent = '—';
        document.getElementById('hero-pond').textContent = '—';
        document.getElementById('hero-laurea').textContent = '—';
        updateProiezione();
        return;
    }

    const aritm = mediaAritmetica(graded);
    const pond = mediaPonderata(graded);
    const bonus = settings.bonusTesi;
    const laurea = Math.round(votoLaurea(pond) * 10) / 10;
    document.getElementById('hero-aritm').textContent = aritm.toFixedIt(2);
    document.getElementById('hero-pond').textContent = pond.toFixedIt(2);
    document.getElementById('hero-laurea').textContent = votoLaurea(pond).toFixedIt(1);

    // Pannelli "come si calcola" che si aprono toccando le pill
    const voti = graded.map(e => `<span class="highlight">${getVotoNum(e)}</span>`);
    document.getElementById('detail-aritm-reg').textContent = aritm.toFixedIt(2);
    document.getElementById('detail-aritm-steps').innerHTML =
        `(${voti.join(' + ')}) ÷ ${graded.length}<br>` +
        `= ${graded.reduce((s, e) => s + getVotoNum(e), 0)} ÷ ${graded.length} = <strong>${aritm.toFixedIt(2)}</strong>`;

    document.getElementById('detail-pond-reg').textContent = pond.toFixedIt(2);
    document.getElementById('detail-pond-steps').innerHTML =
        `(${graded.map((e, i) => `${voti[i]}×${e.cfu}`).join(' + ')}) ÷ (${graded.map(e => e.cfu).join('+')})<br>` +
        `= <strong>${pond.toFixedIt(2)}</strong>`;

    document.getElementById('detail-proj-reg').textContent = laurea.toFixedIt(1);
    document.getElementById('detail-proj-formula-reg').innerHTML =
        `(${pond.toFixedIt(2)} ÷ 30) × 110 + ${bonus}<br>` +
        `= ${baseLaurea(pond).toFixedIt(2)} + ${bonus} = <strong>${laurea}</strong> / 110`;

    updateProiezione();
}

// Tocco su una pill della hero: apre il suo pannello, ritoccandola si chiude
function toggleHeroStat(key) {
    const attiva = document.querySelector('.hero-stat.active-detail');
    const apri = !(attiva && attiva.dataset.key === key);
    ['aritm', 'pond', 'laurea', 'cfu'].forEach(k => {
        document.querySelector(`.hero-stat[data-key=${k}]`).classList.toggle('active-detail', apri && k === key);
        document.getElementById('hero-pane-' + k).classList.toggle('visible', apri && k === key);
    });
    document.getElementById('hero-detail-panel').classList.toggle('open', apri);
    vibra(4);
}
