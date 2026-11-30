// ── PROIEZIONE ──
// Scheda "Proiezione": voto di laurea previsto, formula, e simulatore "se prendo X in un esame da Y CFU".

function updateProiezione() {
    const graded = esamiConVoto();
    const num = document.getElementById('proj-number');

    if (graded.length === 0) {
        num.className = 'big-number na';
        num.textContent = '—';
        document.getElementById('proj-label').textContent = 'aggiungi esami per calcolare';
        document.getElementById('formula-box').textContent = 'Inserisci esami per vedere la formula';
        return;
    }

    const bonus = settings.bonusTesi;
    const pond = mediaPonderata(graded);
    const base = baseLaurea(pond);
    const laurea = Math.round(votoLaurea(pond) * 10) / 10;

    num.className = 'big-number';
    num.textContent = laurea.toFixedIt(1);
    document.getElementById('proj-label').textContent = votoLaurea(pond) >= 105 ? 'zona lode' : 'con bonus stimato ' + bonus + ' pt';

    // Forbice: senza bonus → bonus massimo (12)
    document.getElementById('proj-range-min').textContent = Math.min(base, 110).toFixedIt(1);
    document.getElementById('proj-range-max').textContent = Math.min(base + 12, 110).toFixedIt(1);

    document.getElementById('formula-box').innerHTML =
        `(<span class="highlight">${pond.toFixedIt(3)}</span> / 30) × 110 = <span class="highlight">${base.toFixedIt(2)}</span><br>` +
        `+ bonus stimato <span class="highlight">${bonus}</span> = <span class="highlight">${laurea}</span> / 110`;
}

// ── Simulatore ──
let simVoto = 25; // 18..31, 31 = 30 e lode
let simCfu = 6;

function renderSimulatore() {
    const el = document.getElementById('sim-inline');

    if (esamiConVoto().length === 0) {
        el.innerHTML = htmlVuoto(ICONE.vuotoCalcolatrice, 'Nessun dato', 'Aggiungi il primo esame per iniziare a simulare',
            `<button class="btn-empty-cta" onclick="switchTab('registro');openModal()">Aggiungi esame</button>`);
        return;
    }

    el.innerHTML = `
        <div class="sim-card sim-card--unified">
            <div class="sim-controls">
                <div class="field">
                    <label>Voto simulato</label>
                    <div class="sim-voto-display" id="sim-voto-display">${etichettaSimulata(simVoto)}</div>
                    <input type="range" class="sim-slider" id="sim-voto-slider" min="18" max="31" value="${simVoto}" step="1" oninput="onSimVotoChange(this.value)">
                    <div class="sim-info-badge" id="sim-lode-info" style="display:${simVoto === 31 ? 'flex' : 'none'}">
                        ${ICONE.info}
                        <span>30 e Lode vale <strong>${settings.valoreLode}</strong> nel calcolo della media. Puoi modificarlo nelle Impostazioni.</span>
                    </div>
                </div>
                <div class="field">
                    <label>CFU</label>
                    <div class="cfu-grid" id="sim-cfu-grid"></div>
                </div>
            </div>
            <div class="sim-divider"></div>
            <div id="sim-result-card"></div>
        </div>`;

    buildSimCfuGrid();
    updateSimResult();
}

function buildSimCfuGrid() {
    const g = document.getElementById('sim-cfu-grid');
    g.innerHTML = '';
    [1, 2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 18].forEach(c => {
        const b = document.createElement('button');
        b.className = 'cfu-btn' + (c === simCfu ? ' selected' : '');
        b.textContent = c;
        b.onclick = () => { simCfu = c; buildSimCfuGrid(); updateSimResult(); };
        g.appendChild(b);
    });
}

function onSimVotoChange(val) {
    simVoto = parseInt(val);
    document.getElementById('sim-voto-display').textContent = etichettaSimulata(simVoto);
    document.getElementById('sim-lode-info').style.display = simVoto === 31 ? 'flex' : 'none';
    vibra(10);
    updateSimResult();
}

// Media e voto di laurea prima e dopo l'esame simulato
function updateSimResult() {
    const graded = esamiConVoto();
    const pond = mediaPonderata(graded);
    const nuovaPond = (sommaPonderata(graded) + valoreSimulato(simVoto) * simCfu) / (sommaCfu(graded) + simCfu);
    const nuovaLaurea = votoLaurea(nuovaPond);
    const dPond = nuovaPond - pond;
    const dLaurea = nuovaLaurea - votoLaurea(pond);

    // Freccia e colore della differenza (sotto mezzo centesimo conta come zero)
    const classe = d => d > 0.005 ? 'positive' : d < -0.005 ? 'negative' : 'zero';
    const segno = d => d > 0.005 ? '▲ +' : d < -0.005 ? '▼ ' : '= ';

    document.getElementById('sim-result-card').innerHTML = `
        <div class="sim-result">
            <div class="sim-result-item">
                <div class="sim-result-label">Nuova media pond.</div>
                <div class="sim-result-value" style="color:var(--accent2)">${nuovaPond.toFixedIt(2)}</div>
                <div class="sim-delta ${classe(dPond)}">${segno(dPond)}${Math.abs(dPond).toFixedIt(2)}</div>
            </div>
            <div class="sim-result-divider"></div>
            <div class="sim-result-item">
                <div class="sim-result-label">Proiezione laurea</div>
                <div class="sim-result-value" style="color:var(--green)">${nuovaLaurea.toFixedIt(1)}</div>
                <div class="sim-delta ${classe(dLaurea)}">${segno(dLaurea)}${Math.abs(dLaurea).toFixedIt(1)}</div>
            </div>
        </div>`;
}
