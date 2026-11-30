// ── UTILITÀ ──
// Piccole funzioni usate da più file.

// Decimali all'italiana (27,58) per tutto ciò che va a schermo; l'export CSV usa toFixed.
Number.prototype.toFixedIt = function (d) { return this.toFixed(d).replace('.', ','); };

// Testo sicuro da mettere dentro innerHTML
function escHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function vibra(ms) {
    if (navigator.vibrate) navigator.vibrate(ms);
}

// ── SESSIONI ──
// Una sessione è una stringa "AAAA-MM" (es. "2027-06"). Gli esami pianificati senza sessione
// stanno sotto la chiave speciale SENZA_SESSIONE.
const SENZA_SESSIONE = '__nosessione__';

const MESI_IT = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno',
                 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];

// "2027-06" → "Giugno 2027"
function nomeSessione(key) {
    if (key === SENZA_SESSIONE) return 'Senza sessione';
    if (!/^\d{4}-\d{2}$/.test(key)) return key;
    const [y, m] = key.split('-');
    return `${MESI_IT[parseInt(m, 10) - 1]} ${y}`;
}

// Chiave usabile dentro un id HTML ("2027-06" → "2027_06")
function idSicuro(key) {
    return key.replace(/[^a-zA-Z0-9]/g, '_');
}
