// ── IMPOSTAZIONI ──

// Usata dai campi qui sotto; chi chiama ridisegna quello che serve
function salvaImpostazione(chiave, valore) {
    settings[chiave] = valore;
    saveSettings();
}

function renderImpostazioni() {
    // In demo le impostazioni sono coperte da un avviso
    const demo = !isDemo() ? '' : `
        <div class="demo-settings-overlay">
            <div class="demo-settings-msg">
                <div class="demo-settings-msg-header">
                    <div class="demo-settings-msg-icon">${ICONE.lucchetto}</div>
                    <span class="demo-settings-msg-title">Impostazioni non disponibili in demo</span>
                </div>
                <p class="demo-settings-msg-sub">Stai esplorando l'app con dati di esempio. Inizia da zero per personalizzare il tuo corso e la formula di laurea.</p>
                <button class="demo-settings-msg-btn" onclick="exitDemo()">Inizia da zero ${ICONE.frecciaDestra}</button>
            </div>
            <div class="demo-settings-below-blur"></div>
        </div>`;

    // Scelta del design solo se il Beta è attivo (vedi BETA_ATTIVO in index.html)
    const design = !window.BETA_ATTIVO ? '' : `
        <div class="sim-card"><h3>Design</h3>
            <div class="theme-toggle">
                <button class="theme-opt ${settings.design !== 'segreteria' ? 'active' : ''}" onclick="setDesign('classico')">Classico</button>
                <button class="theme-opt ${settings.design === 'segreteria' ? 'active' : ''}" onclick="setDesign('segreteria')">Beta</button>
            </div>
            <p class="settings-export-warn">Beta è il nuovo design in prova: bianco e nero, numeri grandi, un solo colore. Puoi tornare al classico quando vuoi.</p>
        </div>`;

    const tema = (valore, nome) => `<button class="theme-opt ${settings.tema === valore ? 'active' : ''}" onclick="setTheme('${valore}')">${nome}</button>`;

    document.getElementById('tab-impostazioni').innerHTML = `${demo}
        <div class="sim-card"><h3>Il tuo corso</h3>
            <div class="settings-row"><span class="settings-label">Corso di laurea</span>
                <input type="text" class="settings-input" value="${escHtml(settings.corso)}" placeholder="es. Ing. Informatica"
                    onchange="salvaImpostazione('corso', this.value); updateStats()"></div>
            <div class="settings-row"><span class="settings-label">Università</span>
                <input type="text" class="settings-input" value="${escHtml(settings.universita)}" placeholder="es. UNISS"
                    onchange="salvaImpostazione('universita', this.value); updateStats()"></div>
            <div class="settings-row"><span class="settings-label">CFU totali</span>
                <input type="number" class="settings-input" value="${settings.cfuTotali}" min="60" max="300"
                    onchange="salvaImpostazione('cfuTotali', parseInt(this.value) || 180); render()"></div>
        </div>
        <div class="sim-card"><h3>Formula laurea</h3>
            <div class="slider-group"><div class="slider-label"><span>Bonus totale stimato (0–12)</span><span id="set-bonus-val">${settings.bonusTesi}</span></div>
                <input type="range" min="0" max="12" value="${settings.bonusTesi}"
                    oninput="salvaImpostazione('bonusTesi', parseInt(this.value)); document.getElementById('set-bonus-val').textContent = this.value; updateStats()"></div>
            <div class="settings-row"><span class="settings-label">Valore 30 e Lode</span>
                <input type="number" class="settings-input" value="${settings.valoreLode}" min="30" max="33"
                    onchange="salvaImpostazione('valoreLode', parseInt(this.value) || 30); render()"></div>
        </div>
        <div class="sim-card"><h3>Aspetto</h3>
            <div class="theme-toggle">${tema('auto', 'Auto')}${tema('light', 'Chiaro')}${tema('dark', 'Scuro')}</div>
        </div>
        ${design}
        <div class="sim-card"><h3>Dati</h3>
            <div class="settings-export-group">
                <button class="settings-btn" onclick="exportCSV(false)">${ICONE.esporta}Esporta CSV (sostenuti)</button>
                <button class="settings-btn" onclick="exportCSV(true)">${ICONE.esporta}Esporta CSV (con pianificati)</button>
                <p class="settings-export-warn">Il CSV con pianificati include righe senza voto &mdash; potrebbe non essere compatibile con altri programmi.</p>
            </div>
            <button class="settings-btn" onclick="triggerImport()">${ICONE.importa}Importa dati</button>
            <button class="settings-btn" onclick="apriIncollaCSV()">${ICONE.importa}Incolla CSV</button>
            <button class="settings-btn" onclick="copiaPromptAI(this)">${ICONE.copia}Copia prompt per l'AI</button>
            <hr class="settings-danger-divider">
            <button class="settings-btn danger" onclick="deleteAllData()">${ICONE.cestino}<span class="settings-danger-label"><span>Elimina tutti i dati</span><span class="danger-sublabel">Irreversibile</span></span></button>
        </div>
        <div class="version-footer">
            TinyLibretto v${APP_VERSION}<br>
            <span class="version-credits">© 2026 Daniele Simula</span>
        </div>`;
}

// ── Finestra di conferma in-app (per ora la usa solo "Elimina tutti i dati") ──
function showConfirmDialog(onConfirm) {
    document.getElementById('confirm-overlay').style.display = 'flex';
    document.getElementById('confirm-btn-ok').onclick = () => {
        hideConfirmDialog();
        onConfirm();
    };
}

function hideConfirmDialog() {
    document.getElementById('confirm-overlay').style.display = 'none';
}

function deleteAllData() {
    showConfirmDialog(() => {
        esami = [];
        save();
        settings = Object.assign({}, DEFAULT_SETTINGS, { statCards: copiaCardPredefinite() });
        saveSettings();
        applyTheme();
        render();
        switchTab('registro');
    });
}
