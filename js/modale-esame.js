// ── MODALE ESAME ──
// Finestra per aggiungere/modificare un esame: griglia voti, stepper CFU, scelta "sostenuto / da sostenere".

// Stato del modulo aperto
let selectedVoto = null;   // 18..30, '30L', 'ID'
let selectedCfu = null;
let editingId = null;      // id dell'esame in modifica, null se nuovo
let isPlannedMode = false; // true = esame da sostenere (niente voto, c'è la sessione)

// ── Griglia voti ──
function buildVotoGrid() {
    let btns = '';
    for (let i = 18; i <= 30; i++) btns += `<button type="button" class="voto-grid-btn" data-v="${i}">${i}</button>`;

    const area = document.getElementById('voto-input-area');
    area.innerHTML = `
        <div class="voto-display" id="voto-display"><span class="voto-display-num" id="voto-display-num">—</span></div>
        <div class="voto-grid">${btns}</div>
        <div class="voto-special-row">
            <button type="button" class="voto-grid-btn pill-lode" id="pill-30l" data-v="30L">30L</button>
            <button type="button" class="voto-grid-btn pill-id" id="pill-id" data-v="ID">Idoneità</button>
        </div>`;

    area.querySelectorAll('.voto-grid-btn').forEach(b => {
        b.onclick = () => {
            const v = b.dataset.v;
            selectVoto(v === 'ID' || v === '30L' ? v : parseInt(v, 10));
        };
    });

    selectedVoto = 18;
    mostraVoto(18);
}

// Numero grande colorato sopra la griglia
function mostraVoto(v) {
    const num = document.getElementById('voto-display-num');
    num.textContent = v;
    if (v === '30L') num.className = 'voto-display-num grade-green';
    else if (v === 'ID') num.className = 'voto-display-num grade-purple';
    else if (v >= 27) num.className = 'voto-display-num grade-green';
    else if (v >= 24) num.className = 'voto-display-num grade-yellow';
    else num.className = 'voto-display-num grade-red';
}

function selectVoto(v) {
    selectedVoto = v;
    mostraVoto(v);
    document.querySelectorAll('.voto-grid-btn').forEach(b => b.classList.toggle('active', b.dataset.v === String(v)));
    validateSave();
}

// ── Stepper CFU: [−] [numero] [+] e sotto le scelte rapide ──
function buildCfuGrid() {
    const area = document.getElementById('cfu-input-area');
    area.innerHTML = `
        <div class="cfu-stepper-row">
            <button type="button" class="cfu-stepper-btn" id="cfu-meno" aria-label="Diminuisci CFU">−</button>
            <input type="number" id="cfu-num-input" class="cfu-stepper-input" min="0" max="30" step="any" value="6" aria-label="Valore CFU" inputmode="decimal">
            <button type="button" class="cfu-stepper-btn" id="cfu-piu" aria-label="Aumenta CFU">+</button>
        </div>
        <div class="cfu-quick-pills">
            ${[3, 6, 9, 12].map(v => `<button type="button" class="cfu-quick-pill" data-val="${v}" aria-label="${v} CFU">${v}</button>`).join('')}
        </div>`;

    const input = document.getElementById('cfu-num-input');
    // I CFU stanno tra 0,5 e 30
    const limita = v => Math.max(0.5, Math.min(30, v));

    document.getElementById('cfu-meno').onclick = () => selectCfu(limita((parseFloat(input.value) || 1) - 1));
    document.getElementById('cfu-piu').onclick = () => selectCfu(limita((parseFloat(input.value) || 0) + 1));
    area.querySelectorAll('.cfu-quick-pill').forEach(p => p.onclick = () => selectCfu(parseFloat(p.dataset.val)));

    // Mentre si scrive non si corregge il numero, solo all'uscita dal campo
    input.oninput = () => {
        const v = parseFloat(input.value);
        selectedCfu = isNaN(v) ? null : v;
        evidenziaPillCfu(v);
        updateCfuProgress();
        validateSave();
    };
    input.onblur = () => {
        const v = parseFloat(input.value);
        if (isNaN(v) || v <= 0) selectCfu(0.5);
        else if (v > 30) selectCfu(30);
    };

    selectCfu(6);
}

function evidenziaPillCfu(v) {
    document.querySelectorAll('.cfu-quick-pill').forEach(p => p.classList.toggle('active', parseFloat(p.dataset.val) === v));
}

function selectCfu(c) {
    selectedCfu = c;
    const v = Math.max(0.5, Math.min(30, c));
    document.getElementById('cfu-num-input').value = v;
    evidenziaPillCfu(v);
    updateCfuProgress();
    validateSave();
}

// Barretta "CFU dopo questo esame" nel modale
function updateCfuProgress() {
    const cfuTot = settings.cfuTotali || 180;
    const cfu = sommaCfu(esamiSostenuti()) + (selectedCfu || 0);
    document.getElementById('cfu-progress-fill').style.width = Math.min(cfu / cfuTot * 100, 100) + '%';
    document.getElementById('cfu-info').textContent = `${cfu} / ${cfuTot} CFU`;
}

// Abilita "Salva" solo se il modulo è completo, altrimenti spiega cosa manca
function validateSave() {
    const nome = document.getElementById('input-nome').value.trim();
    const cfuOk = selectedCfu !== null && selectedCfu > 0;
    const votoOk = isPlannedMode || selectedVoto !== null;
    const ok = !!(nome && cfuOk && votoOk);
    document.getElementById('btn-save').disabled = !ok;

    const mancano = [];
    if (!nome) mancano.push('il nome');
    if (!cfuOk) mancano.push('i CFU');
    if (!votoOk) mancano.push('il voto');
    const hint = document.getElementById('save-hint');
    hint.textContent = ok ? '' : `Inserisci ${mancano.join(' e ')} per salvare`;
    hint.style.display = ok ? 'none' : 'block';
}

// Interruttore "Già sostenuto / Da sostenere"
function setPlannedMode(val) {
    isPlannedMode = val;
    document.getElementById('voto-field').style.display = val ? 'none' : '';
    document.getElementById('data-field').style.display = val ? 'none' : '';
    document.getElementById('sessione-field').style.display = val ? '' : 'none';
    document.getElementById('ptog-sostenuto').classList.toggle('active', !val);
    document.getElementById('ptog-pianificato').classList.toggle('active', val);
    validateSave();
}

// ── Selettore sessione (mese + anno) ──
function initSessioneAnnoSelect() {
    const anno = new Date().getFullYear();
    let html = '<option value="">Anno</option>';
    for (let y = anno - 1; y <= anno + 3; y++) html += `<option value="${y}">${y}</option>`;
    document.getElementById('sel-sessione-anno').innerHTML = html;
}

function getSelectedSessione() {
    const m = document.getElementById('sel-sessione-mese').value;
    const y = document.getElementById('sel-sessione-anno').value;
    return (m && y) ? `${y}-${m.padStart(2, '0')}` : null;
}

function setSessioneSelect(sessione) {
    const [y, m] = /^\d{4}-\d{2}$/.test(sessione || '') ? sessione.split('-') : ['', ''];
    document.getElementById('sel-sessione-mese').value = m;
    document.getElementById('sel-sessione-anno').value = y;
}

// ── Apertura / chiusura ──

// id = null → nuovo esame; altrimenti modifica
function openModal(id = null) {
    preparaModale(id);
    const e = esami.find(x => x.id === id);
    if (e) {
        document.getElementById('modal-title').textContent = 'Modifica esame';
        document.getElementById('input-nome').value = e.nome;
        if (e.data) document.getElementById('input-data').value = e.data;
        if (e.planned && e.sessione) setSessioneSelect(e.sessione);
        // Un esame da sostenere si apre come tale, per cambiare sessione o CFU
        if (e.planned && e.voto === null) {
            setPlannedMode(true);
        } else {
            setPlannedMode(false);
            selectVoto(e.voto);
        }
        selectCfu(e.cfu);
    } else {
        document.getElementById('modal-title').textContent = 'Nuovo esame';
        selectVoto(18);
        selectCfu(6);
    }
    mostraModale();
}

// Dal tab Pianificazione: si aggiunge il voto a un esame da sostenere
function openModalAddVoto(id) {
    const e = esami.find(x => x.id === id);
    preparaModale(id);
    document.getElementById('modal-title').textContent = 'Aggiungi voto';
    document.getElementById('input-nome').value = e.nome;
    document.getElementById('input-data').value = e.data || '';
    setSessioneSelect(e.sessione);
    selectVoto(18);
    selectCfu(e.cfu);
    mostraModale();
}

// Svuota il modulo
function preparaModale(id) {
    editingId = id;
    selectedVoto = null;
    selectedCfu = null;
    document.getElementById('input-nome').value = '';
    document.getElementById('input-data').value = '';
    setSessioneSelect(null);
    document.getElementById('pill-30l').classList.remove('active');
    document.getElementById('pill-id').classList.remove('active');
    setPlannedMode(false);
}

function mostraModale() {
    document.getElementById('modal').style.display = 'flex';
    document.body.classList.add('modal-open');
    setTimeout(() => document.getElementById('input-nome').focus(), 100);
}

function closeModal() {
    document.querySelector('.modal').style.transform = '';
    document.getElementById('modal').style.display = 'none';
    document.body.classList.remove('modal-open');
}

function handleOverlayClick(e) {
    if (e.target === document.getElementById('modal')) closeModal();
}

function saveEsame() {
    const nome = document.getElementById('input-nome').value.trim();
    const data = document.getElementById('input-data').value;

    let nuovo;
    if (isPlannedMode) {
        nuovo = { nome, voto: null, votoNum: null, cfu: selectedCfu, data, sessione: getSelectedSessione(), planned: true };
    } else {
        // Il 30L ha votoNum 30: il valore della lode nella media lo decide getVotoNum
        const votoNum = selectedVoto === '30L' ? 30 : selectedVoto === 'ID' ? null : selectedVoto;
        nuovo = { nome, voto: selectedVoto, votoNum, cfu: selectedCfu, data, sessione: null, planned: false };
    }

    const i = esami.findIndex(x => x.id === editingId);
    if (i !== -1) esami[i] = { ...esami[i], ...nuovo };
    else esami.push({ id: Date.now(), ...nuovo });

    save();
    render();
    vibra(40);
    closeModal();
}

function confirmDelete(id) {
    const e = esami.find(x => x.id === id);
    if (confirm(`Eliminare "${e.nome}"?`)) deleteEsame(id);
}

function deleteEsame(id) {
    // Piccola animazione di uscita della card prima di toglierla
    document.querySelector(`.esame-card[data-id="${id}"]`).classList.add('removing');
    setTimeout(() => {
        esami = esami.filter(x => x.id !== id);
        save();
        render();
    }, 210);
}
