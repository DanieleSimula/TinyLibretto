// ── PIANIFICAZIONE ──
// Esami da sostenere raggruppati per sessione. Ogni sessione ha un simulatore con uno slider per esame.
// Le sessioni future sono "a catena": il simulatore di una sessione parte dai voti simulati
// nelle sessioni precedenti, finché l'utente non spezza la catena col bottone tra le due.
// Questo stato vive solo in memoria: si azzera quando si riapre l'app.

let mostraPassate = false;
let sessioneCollapsed = {};    // { sessione: true se chiusa } — all'inizio tutte chiuse
let simSessioni = {};          // { sessione: { linked: bool, voti: { idEsame: 18..31 } } }
let sessioniFutureOrdinate = []; // le future in ordine cronologico, serve alla catena

function getSimState(key) {
    if (!simSessioni[key]) simSessioni[key] = { linked: true, voti: {} };
    return simSessioni[key];
}

function esamiDellaSessione(key) {
    return esami.filter(e => e.planned && (e.sessione || SENZA_SESSIONE) === key);
}

function renderPianificazione() {
    const el = document.getElementById('tab-pianificazione');
    const pianificati = esamiPianificati();

    if (pianificati.length === 0) {
        el.innerHTML = htmlVuoto(ICONE.vuotoCalendario, 'Nessun piano', 'Aggiungi esami da sostenere per pianificare le sessioni future',
            '<button class="btn-empty-cta" onclick="openModal();setPlannedMode(true)">Pianifica esame</button>');
        return;
    }

    const gruppi = {};
    pianificati.forEach(e => {
        const key = e.sessione || SENZA_SESSIONE;
        if (!gruppi[key]) gruppi[key] = [];
        gruppi[key].push(e);
    });

    // Future in ordine cronologico, poi "senza sessione", poi le passate (più recenti prima)
    const oggi = new Date();
    const meseOggi = `${oggi.getFullYear()}-${String(oggi.getMonth() + 1).padStart(2, '0')}`;
    const chiavi = Object.keys(gruppi).filter(k => k !== SENZA_SESSIONE);
    const future = chiavi.filter(k => k >= meseOggi).sort();
    const passate = chiavi.filter(k => k < meseOggi).sort().reverse();
    sessioniFutureOrdinate = future;

    Object.keys(gruppi).forEach(k => {
        if (sessioneCollapsed[k] === undefined) sessioneCollapsed[k] = true;
    });

    let html = '';
    future.forEach((key, i) => {
        if (i > 0) html += htmlConnettore(key);
        html += htmlSessione(key, gruppi[key]);
    });
    if (gruppi[SENZA_SESSIONE]) html += htmlSessione(SENZA_SESSIONE, gruppi[SENZA_SESSIONE]);

    if (passate.length > 0) {
        html += `<button class="piano-session-past-toggle" onclick="togglePianificazionePassate()">
                ${mostraPassate ? ICONE.chevronSuPiccolo : ICONE.chevronGiuPiccolo}
                ${mostraPassate ? 'Nascondi' : 'Mostra'} sessioni passate (${passate.length})
            </button>`;
        if (mostraPassate) passate.forEach(key => html += htmlSessione(key, gruppi[key]));
    }

    el.innerHTML = html;
}

function htmlSessione(key, lista) {
    const cfu = sommaCfu(lista);
    let carico = 'leggero';
    if (cfu > 30) carico = 'alto';
    else if (cfu >= 20) carico = 'medio';
    else if (cfu >= 10) carico = 'buono';

    const chiusa = sessioneCollapsed[key];
    const righe = lista.map(e => `
        <div class="piano-esame-row" onclick="openModalAddVoto(${e.id})">
            <div class="piano-esame-dot"></div>
            <div class="piano-esame-nome">${escHtml(e.nome)}</div>
            <div class="piano-esame-cfu">${e.cfu} CFU</div>
        </div>`).join('');

    return `
        <div class="piano-session-group" data-sessione="${escHtml(key)}">
            <button class="piano-session-header${chiusa ? ' is-collapsed' : ''}" onclick="toggleSessioneCollapsed('${escHtml(key)}')" aria-expanded="${!chiusa}" type="button">
                <div class="piano-session-header-left">
                    ${carico === 'alto' ? `<span class="piano-session-warn" title="Carico elevato (>30 CFU)">${ICONE.attenzione}</span>` : ''}
                    <span class="piano-session-name">${escHtml(nomeSessione(key))}</span>
                    <span class="piano-session-badge badge-carico-${carico}">carico ${carico}</span>
                </div>
                <div class="piano-session-header-right">
                    <span class="piano-session-cfu">${cfu} CFU</span>
                    <svg class="piano-session-chevron${chiusa ? ' is-collapsed' : ''}" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
                </div>
            </button>
            <div class="piano-session-collapse-target" style="${chiusa ? 'max-height:0;opacity:0;' : 'max-height:none;opacity:1;'}">
                <div class="piano-session-body">${righe}</div>
                ${htmlSimSessione(key, lista)}
            </div>
        </div>`;
}

function togglePianificazionePassate() {
    mostraPassate = !mostraPassate;
    renderPianificazione();
}

// Apre/chiude una sessione animando l'altezza, senza ridisegnare la scheda
function toggleSessioneCollapsed(key) {
    const group = document.querySelector(`.piano-session-group[data-sessione="${key}"]`);
    const header = group.querySelector('.piano-session-header');
    const target = group.querySelector('.piano-session-collapse-target');
    const chiudi = !sessioneCollapsed[key];
    sessioneCollapsed[key] = chiudi;

    header.setAttribute('aria-expanded', String(!chiudi));
    header.classList.toggle('is-collapsed', chiudi);
    group.querySelector('.piano-session-chevron').classList.toggle('is-collapsed', chiudi);

    // La transizione parte da un'altezza in pixel, non da "none"
    target.style.maxHeight = target.scrollHeight + 'px';
    if (chiudi) {
        target.getBoundingClientRect(); // forza il reflow prima di azzerare
        target.style.maxHeight = '0';
        target.style.opacity = '0';
    } else {
        target.style.opacity = '1';
        // A transizione finita si toglie il limite, così il contenuto può cambiare altezza
        target.addEventListener('transitionend', () => {
            if (!sessioneCollapsed[key]) target.style.maxHeight = 'none';
        }, { once: true });
    }
    vibra(4);
}

// ── Simulatore per sessione ──

// Da dove parte il conto di una sessione: esami sostenuti + voti simulati delle sessioni
// precedenti collegate (si risale la catena finché non trova un collegamento spezzato)
function getBaseSessione(key) {
    const graded = esamiConVoto();
    let cfu = sommaCfu(graded);
    let somma = sommaPonderata(graded);

    const ord = sessioniFutureOrdinate;
    for (let j = ord.indexOf(key) - 1; j >= 0; j--) {
        if (!getSimState(ord[j + 1]).linked) break;
        const voti = getSimState(ord[j]).voti;
        esamiDellaSessione(ord[j]).forEach(e => {
            cfu += e.cfu;
            somma += valoreSimulato(voti[e.id] !== undefined ? voti[e.id] : 25) * e.cfu;
        });
    }
    return { cfu, somma };
}

// Media con i voti degli slider, e i casi limite "tutti 18" / "tutti 30L"
function calcolaSimSessione(key, lista) {
    const base = getBaseSessione(key);
    const cfuTot = base.cfu + sommaCfu(lista);
    if (cfuTot === 0) return null;

    const voti = getSimState(key).voti;
    let sim = 0, min = 0, max = 0;
    lista.forEach(e => {
        sim += valoreSimulato(voti[e.id]) * e.cfu;
        min += 18 * e.cfu;
        max += settings.valoreLode * e.cfu;
    });
    return {
        corrente: (base.somma + sim) / cfuTot,
        min: (base.somma + min) / cfuTot,
        max: (base.somma + max) / cfuTot
    };
}

// "Base: include Giugno 2027 e sessioni precedenti" (vuoto se la sessione non è collegata)
function testoCatena(key) {
    const i = sessioniFutureOrdinate.indexOf(key);
    if (i <= 0 || !getSimState(key).linked) return '';
    return `Base: include ${nomeSessione(sessioniFutureOrdinate[i - 1])}${i > 1 ? ' e sessioni precedenti' : ''}`;
}

function htmlSimSessione(key, lista) {
    const voti = getSimState(key).voti;
    lista.forEach(e => {
        if (voti[e.id] === undefined) voti[e.id] = 25;
    });

    const graded = esamiConVoto();
    const mediaAttuale = graded.length > 0 ? mediaPonderata(graded).toFixedIt(2) : 'nessun esame';
    const r = calcolaSimSessione(key, lista);
    const fmt = v => r ? v.toFixedIt(2) : '—';
    const id = idSicuro(key);
    const catena = testoCatena(key);

    const sliders = lista.map(e => `
        <div class="piano-sim-row">
            <div class="piano-sim-nome">${escHtml(e.nome)}</div>
            <div class="piano-sim-slider-wrap">
                <input type="range" class="piano-sim-slider" min="18" max="31" step="1" value="${voti[e.id]}"
                    oninput="onSessioneSimSliderChange('${escHtml(key)}', ${e.id}, this.value)"
                    aria-label="Voto simulato per ${escHtml(e.nome)}">
                <span class="piano-sim-val" id="piano-sim-val-${e.id}">${etichettaSimulata(voti[e.id])}</span>
            </div>
        </div>`).join('');

    return `
        <div class="piano-sim-card">
            <div class="piano-sim-title">Simulazione — ${escHtml(nomeSessione(key))}</div>
            <div class="piano-sim-chain-info" id="piano-sim-chaininfo-${id}"${catena ? '' : ' style="display:none"'}>${catena}</div>
            ${sliders}
            <div class="piano-sim-results">
                <div class="piano-sim-current">Media attuale: <strong>${escHtml(mediaAttuale)}</strong></div>
                <div class="piano-sim-range">
                    <div class="piano-sim-range-item">
                        <div class="piano-sim-range-label">Scenario</div>
                        <div class="piano-sim-range-val current" id="piano-sim-corrente-${id}">${fmt(r && r.corrente)}</div>
                        <div class="piano-sim-range-sub">con questi voti</div>
                    </div>
                    <div class="piano-sim-range-item">
                        <div class="piano-sim-range-label">Peggiore</div>
                        <div class="piano-sim-range-val worst" id="piano-sim-min-${id}">${fmt(r && r.min)}</div>
                        <div class="piano-sim-range-sub">tutti 18</div>
                    </div>
                    <div class="piano-sim-range-item">
                        <div class="piano-sim-range-label">Migliore</div>
                        <div class="piano-sim-range-val best" id="piano-sim-max-${id}">${fmt(r && r.max)}</div>
                        <div class="piano-sim-range-sub">tutti 30L</div>
                    </div>
                </div>
            </div>
        </div>`;
}

function onSessioneSimSliderChange(key, idEsame, val) {
    val = parseInt(val, 10);
    getSimState(key).voti[idEsame] = val;
    document.getElementById(`piano-sim-val-${idEsame}`).textContent = etichettaSimulata(val);
    aggiornaSimDa(key);
    vibra(5);
}

// Aggiorna i numeri della sessione e di tutte quelle dopo nella catena
function aggiornaSimDa(key) {
    const i = sessioniFutureOrdinate.indexOf(key);
    const daAggiornare = i >= 0 ? sessioniFutureOrdinate.slice(i) : [key];
    daAggiornare.forEach(k => {
        const id = idSicuro(k);
        const r = calcolaSimSessione(k, esamiDellaSessione(k));
        if (r) {
            document.getElementById(`piano-sim-corrente-${id}`).textContent = r.corrente.toFixedIt(2);
            document.getElementById(`piano-sim-min-${id}`).textContent = r.min.toFixedIt(2);
            document.getElementById(`piano-sim-max-${id}`).textContent = r.max.toFixedIt(2);
        }
        const info = document.getElementById(`piano-sim-chaininfo-${id}`);
        info.textContent = testoCatena(k);
        info.style.display = info.textContent ? '' : 'none';
    });
}

// Bottone tra due sessioni: collega/scollega la sessione dalla precedente
function toggleSessioneLink(key) {
    const s = getSimState(key);
    s.linked = !s.linked;
    document.getElementById(`piano-chain-connector-${idSicuro(key)}`).outerHTML = htmlConnettore(key);
    aggiornaSimDa(key);
    vibra(8);
}

function htmlConnettore(key) {
    const i = sessioniFutureOrdinate.indexOf(key);
    const linked = getSimState(key).linked;
    const rotto = linked ? '' : ' broken';
    return `<div class="piano-chain-connector" id="piano-chain-connector-${idSicuro(key)}">
            <div class="piano-chain-line${rotto}"></div>
            <button class="piano-chain-link${rotto}" onclick="toggleSessioneLink('${escHtml(key)}')" title="${linked ? 'Scollega sessione' : 'Collega alla precedente'}">${linked ? ICONE.collegato : ICONE.scollegato}</button>
            <div class="piano-chain-line${rotto}"></div>
            <span class="piano-chain-label${rotto}">${linked ? `include ${escHtml(nomeSessione(sessioniFutureOrdinate[i - 1]))}` : 'calcolo indipendente'}</span>
        </div>`;
}
