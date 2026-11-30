// ── NOVITÀ ──
// Annuncio mostrato una volta dopo un aggiornamento, col testo di novita.txt.
// Il titolo (prima riga non commentata) fa da versione: se è diverso dall'ultimo visto, si mostra.
// A chi apre l'app per la prima volta non si mostra: si segna solo come già visto.
// Solo nel design classico.

function initNovita() {
    if (document.documentElement.getAttribute('data-design') === 'segreteria') return;
    fetch('novita.txt').then(r => r.ok ? r.text() : '').then(testo => {
        const righe = testo.split('\n').map(r => r.trim()).filter(r => r && !r.startsWith('#'));
        if (!righe.length) return;
        const titolo = righe[0];
        const voci = righe.slice(1).filter(r => r.startsWith('- ')).map(r => r.slice(2));
        if (localStorage.getItem(CHIAVI.novitaVista) === titolo) return;

        const giaUsata = localStorage.getItem(CHIAVI.esami) || localStorage.getItem(CHIAVI.settings);
        if (!giaUsata || !voci.length) {
            localStorage.setItem(CHIAVI.novitaVista, titolo);
            return;
        }
        document.getElementById('novita-title').textContent = titolo;
        const lista = document.getElementById('novita-lista');
        lista.innerHTML = '';
        voci.forEach(v => {
            const li = document.createElement('li');
            li.textContent = v;
            lista.appendChild(li);
        });
        lista.dataset.titolo = titolo;
        document.getElementById('novita-overlay').style.display = 'flex';
    }).catch(() => {});
}

function chiudiNovita() {
    document.getElementById('novita-overlay').style.display = 'none';
    localStorage.setItem(CHIAVI.novitaVista, document.getElementById('novita-lista').dataset.titolo || '');
}
