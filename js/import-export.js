// ── IMPORT / EXPORT CSV ──
// Formato: Esame,Voto,CFU,Data,Sessione,Stato
//   Voto: 18..30, 30L, ID (vuoto se pianificato) · CFU col punto · Data GG/MM/AAAA · Sessione AAAA-MM
// Si importa da file, da testo incollato o dal CSV che restituisce un'AI col prompt di prompt-ai.txt.

function exportCSV(conPianificati = false) {
    const lista = conPianificati ? esami : esamiSostenuti();
    if (lista.length === 0) {
        alert(conPianificati ? 'Nessun esame da esportare.' : 'Nessun esame sostenuto da esportare.');
        return;
    }

    const righe = ['Esame,Voto,CFU,Data,Sessione,Stato'];
    [...lista].sort((a, b) => (a.data && b.data) ? a.data.localeCompare(b.data) : a.id - b.id).forEach(e => {
        const nome = '"' + e.nome.replace(/"/g, '""') + '"';
        const cfu = e.cfu.toFixed(1);
        if (e.planned) {
            righe.push([nome, '', cfu, '', e.sessione || '', 'pianificato'].join(','));
        } else {
            const voto = e.voto === '30L' || e.voto === 'ID' ? e.voto : e.votoNum;
            const data = '"' + (e.data ? e.data.split('-').reverse().join('/') : '') + '"';
            righe.push([nome, voto, cfu, data, '', 'sostenuto'].join(','));
        }
    });

    // Nome file con data e ora: tinylibretto_20261130_183000.csv
    const p = n => String(n).padStart(2, '0');
    const d = new Date();
    const ora = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;

    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([righe.join('\n')], { type: 'text/csv;charset=utf-8;' }));
    a.download = `tinylibretto_${ora}${conPianificati ? '_completo' : ''}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
}

// ── Import da file ──
function triggerImport() {
    document.getElementById('import-input').click();
}

function importCSV(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        event.target.value = ''; // così si può reimportare lo stesso file
        importaTestoCSV(reader.result);
    };
    reader.readAsText(file, 'UTF-8');
}

// Legge il testo CSV e chiede come importarlo
function importaTestoCSV(testo) {
    const righe = testo.replace(/^﻿/, '').replace(/\r/g, '').trim().split('\n');

    // Formato nuovo: 6 colonne con Sessione. Vecchio: Esame,Voto,CFU,Data[,Stato]
    const header = righe[0].toLowerCase().split(',').map(c => c.trim());
    const seiColonne = header.length >= 6;
    const iSessione = seiColonne ? 4 : -1;
    const iStato = seiColonne ? 5 : (header.includes('stato') ? 4 : -1);

    const nuovi = [];
    let scartate = 0;
    righe.slice(1).forEach(riga => {
        if (!riga.trim()) return;
        const f = parseCSVLine(riga);
        if (f.length < 3) return;

        const nome = f[0].trim();
        const voto = (f[1] || '').trim();
        const cfu = parseFloat(f[2]) || 0;
        const data = (f[3] || '').trim();
        const sessione = iSessione >= 0 && f[iSessione] ? f[iSessione].trim() : '';
        const stato = iStato >= 0 && f[iStato] ? f[iStato].trim().toLowerCase() : '';
        if (!nome) return;
        if (cfu <= 0) { scartate++; return; }
        const id = Date.now() + nuovi.length;

        // Pianificato: dichiarato, oppure senza stato e senza voto
        if (stato === 'pianificato' || (!stato && voto === '')) {
            // Sessione AAAA-MM oppure MM/AAAA
            let s = null;
            if (/^\d{4}-\d{2}$/.test(sessione)) s = sessione;
            else if (sessione.split('/').length === 2) s = `${sessione.split('/')[1]}-${sessione.split('/')[0].padStart(2, '0')}`;
            nuovi.push({ id, nome, voto: null, votoNum: null, cfu, sessione: s, planned: true });
            return;
        }

        let v, votoNum;
        if (voto === '30L') { v = '30L'; votoNum = 30; }
        else if (voto === 'ID') { v = 'ID'; votoNum = null; }
        else {
            v = votoNum = parseInt(voto);
            if (isNaN(v) || v < 18 || v > 30) { scartate++; return; }
        }

        // Data GG/MM/AAAA → AAAA-MM-GG
        const p = data.split('/');
        const iso = p.length === 3 ? `${p[2]}-${p[1].padStart(2, '0')}-${p[0].padStart(2, '0')}` : '';
        nuovi.push({ id, nome, voto: v, votoNum, cfu, data: iso });
    });

    if (nuovi.length === 0) {
        alert('Nessun esame valido trovato. Controlla che la prima riga sia: Esame,Voto,CFU,Data,Sessione,Stato');
        return;
    }
    mostraSceltaImport(nuovi, scartate);
}

// Divide una riga CSV sulle virgole, rispettando i campi tra virgolette ("" = virgoletta)
function parseCSVLine(riga) {
    const campi = [];
    let cur = '', tra = false;
    for (let i = 0; i < riga.length; i++) {
        const ch = riga[i];
        if (ch === '"' && tra && riga[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') tra = !tra;
        else if (ch === ',' && !tra) { campi.push(cur); cur = ''; }
        else cur += ch;
    }
    campi.push(cur);
    return campi;
}

// ── Scelta: aggiungi ai miei esami o sostituisci tutto ──
let daImportare = [];

function mostraSceltaImport(nuovi, scartate) {
    daImportare = nuovi;
    const n = nuovi.length;
    const nomi = esami.map(e => e.nome.trim().toLowerCase());
    let diversi = 0;
    nuovi.forEach(e => { if (!nomi.includes(e.nome.trim().toLowerCase())) diversi++; });
    const avviso = scartate > 0 ? ` ${scartate} ${scartate > 1 ? 'righe non valide ignorate' : 'riga non valida ignorata'}.` : '';
    const haDati = esami.length > 0;

    document.getElementById('import-choice-title').textContent = `Importare ${n} ${n > 1 ? 'esami' : 'esame'}?`;
    document.getElementById('import-choice-body').textContent = haDati
        ? `Puoi aggiungerli ai tuoi ${esami.length} esami (${diversi} ${diversi === 1 ? 'nuovo' : 'nuovi'}: quelli con lo stesso nome vengono saltati) oppure sostituire tutto.${avviso}`
        : `Verranno aggiunti al libretto.${avviso}`;
    document.getElementById('import-btn-aggiungi').textContent = haDati ? 'Aggiungi ai miei' : 'Importa';
    document.getElementById('import-btn-sostituisci').style.display = haDati ? '' : 'none';
    document.getElementById('import-choice-overlay').style.display = 'flex';
}

function chiudiSceltaImport() {
    document.getElementById('import-choice-overlay').style.display = 'none';
    daImportare = [];
}

// modo: 'aggiungi' (salta gli esami con lo stesso nome) o 'sostituisci'
function confermaImport(modo) {
    if (modo === 'sostituisci') {
        esami = daImportare;
    } else {
        const nomi = esami.map(e => e.nome.trim().toLowerCase());
        esami = esami.concat(daImportare.filter(e => !nomi.includes(e.nome.trim().toLowerCase())));
    }
    chiudiSceltaImport();
    chiudiIncollaCSV();
    save();
    render();
}

// ── Incolla CSV: per il testo restituito da un'AI, senza passare da un file ──
function apriIncollaCSV() {
    const area = document.getElementById('paste-csv-text');
    area.value = '';
    document.getElementById('paste-csv-overlay').style.display = 'flex';
    setTimeout(() => area.focus(), 50);
}

function chiudiIncollaCSV() {
    document.getElementById('paste-csv-overlay').style.display = 'none';
}

function importaIncollato() {
    // L'AI di solito mette il CSV in un blocco ``` : le righe dei backtick vanno tolte
    const testo = document.getElementById('paste-csv-text').value.replace(/```[a-z]*\n?/gi, '').trim();
    if (testo) importaTestoCSV(testo);
}

// ── Prompt per l'AI: trasforma PDF, screenshot o testo nel CSV importabile ──
// Il testo sta in prompt-ai.txt e si carica all'avvio: su iPhone la copia negli appunti funziona
// solo se avviene subito dopo il tocco, senza attese di rete in mezzo.
let PROMPT_AI = '';

function caricaPromptAI() {
    fetch('prompt-ai.txt').then(r => r.ok ? r.text() : '').then(t => PROMPT_AI = t.trim()).catch(() => {});
}

function copiaPromptAI(btn) {
    if (!PROMPT_AI) { alert('Prompt non ancora caricato: controlla la connessione e riprova.'); return; }
    const fatto = () => {
        const prima = btn.innerHTML;
        btn.textContent = 'Prompt copiato';
        setTimeout(() => btn.innerHTML = prima, 2000);
    };
    // navigator.clipboard funziona solo in https: altrimenti si copia da un campo nascosto
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(PROMPT_AI).then(fatto, () => { if (copiaVecchioModo(PROMPT_AI)) fatto(); });
    } else if (copiaVecchioModo(PROMPT_AI)) {
        fatto();
    }
}

function copiaVecchioModo(testo) {
    const area = document.createElement('textarea');
    area.value = testo;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, testo.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    area.remove();
    if (!ok) alert('Copia non riuscita, riprova.');
    return ok;
}
