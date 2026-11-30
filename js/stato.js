// ── STATO DELL'APP ──
// Dati salvati in localStorage e loro valori predefiniti.
// ATTENZIONE: nomi e formato delle chiavi non si cambiano senza una migrazione, gli utenti hanno dati salvati.

const CHIAVI = {
    esami: 'libretto_esami',          // elenco esami
    settings: 'libretto_settings',    // impostazioni
    demo: 'libretto_demo',            // '1' se è attiva la modalità demo
    novitaVista: 'libretto_novita_vista' // titolo dell'ultimo annuncio Novità già visto
};

// Card della scheda Statistiche: ordine e visibilità predefiniti (l'utente li cambia da "Personalizza")
const DEFAULT_STAT_CARDS = [
    { id: 'quick-stats', label: 'Analisi voti', visible: true },
    { id: 'chart-voti', label: 'Voti nel tempo', visible: true },
    { id: 'chart-andamento', label: 'Media nel tempo', visible: true },
    { id: 'chart-distribuzione', label: 'Distribuzione voti', visible: true },
    { id: 'trend', label: 'Andamento recente', visible: true },
    { id: 'best-worst', label: 'Migliore e peggiore', visible: true },
    { id: 'cfu-summary', label: 'Riepilogo CFU', visible: true },
    { id: 'completion', label: 'Stima completamento', visible: true }
];

const DEFAULT_SETTINGS = {
    corso: '', universita: '', cfuTotali: 180, anniPrevisti: 3, annoInizio: 2024,
    bonusTesi: 4, bonusLode: 0, bonusInCorso: 0, puntiPerLode: 0.5, votoObiettivo: 105,
    tema: 'auto', design: 'classico', valoreLode: 31,
    statCards: copiaCardPredefinite()
};

function copiaCardPredefinite() {
    return JSON.parse(JSON.stringify(DEFAULT_STAT_CARDS));
}

// ── Dati in memoria ──
let esami = JSON.parse(localStorage.getItem(CHIAVI.esami) || '[]');
let settings = caricaSettings();

function caricaSettings() {
    const s = Object.assign({}, DEFAULT_SETTINGS, JSON.parse(localStorage.getItem(CHIAVI.settings) || '{}'));

    // Design Beta disattivato (vedi BETA_ATTIVO in index.html): chi l'aveva scelto torna al classico
    if (!window.BETA_ATTIVO) s.design = 'classico';

    // Migrazione card statistiche: aggiunge quelle nuove, toglie quelle che non esistono più
    if (!Array.isArray(s.statCards)) {
        s.statCards = copiaCardPredefinite();
    } else {
        const presenti = s.statCards.map(c => c.id);
        DEFAULT_STAT_CARDS.forEach(dc => {
            if (!presenti.includes(dc.id)) s.statCards.push(Object.assign({}, dc));
        });
        const valide = DEFAULT_STAT_CARDS.map(c => c.id);
        s.statCards = s.statCards.filter(c => valide.includes(c.id));
    }
    return s;
}

function save() {
    localStorage.setItem(CHIAVI.esami, JSON.stringify(esami));
}

function saveSettings() {
    localStorage.setItem(CHIAVI.settings, JSON.stringify(settings));
}

function isDemo() {
    return localStorage.getItem(CHIAVI.demo) === '1';
}
