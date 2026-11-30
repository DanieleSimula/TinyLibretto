// ── LANDING e MODALITÀ DEMO ──
// La landing si vede solo nel browser, con app non installata e senza dati.
// La demo carica esami di esempio in memoria (CHIAVI.demo = '1').

// 3 sessioni future dal mese prossimo, tra i mesi d'esame tipici (giugno, luglio, settembre, gennaio, febbraio)
const sessioniDemo = [];
{
    const mesiUniv = [6, 7, 9, 1, 2];
    const oggi = new Date();
    let y = oggi.getFullYear();
    let m = oggi.getMonth() + 2;
    if (m > 12) { m = 1; y++; }
    while (sessioniDemo.length < 3) {
        if (mesiUniv.includes(m)) sessioniDemo.push(`${y}-${String(m).padStart(2, '0')}`);
        m++;
        if (m > 12) { m = 1; y++; }
    }
}

const DEMO_DATA = [
    { id: 1, nome: 'Analisi Matematica I', voto: 28, votoNum: 28, cfu: 9, data: '2022-02-14', planned: false, sessione: '' },
    { id: 2, nome: 'Fondamenti di Informatica', voto: 30, votoNum: 30, cfu: 9, data: '2022-02-25', planned: false, sessione: '' },
    { id: 3, nome: 'Fisica I', voto: 24, votoNum: 24, cfu: 9, data: '2022-07-08', planned: false, sessione: '' },
    { id: 4, nome: 'Algebra Lineare', voto: 27, votoNum: 27, cfu: 6, data: '2022-07-15', planned: false, sessione: '' },
    { id: 5, nome: 'Programmazione I', voto: '30L', votoNum: 31, cfu: 9, data: '2022-09-12', planned: false, sessione: '' },
    { id: 6, nome: 'Analisi Matematica II', voto: 26, votoNum: 26, cfu: 9, data: '2023-01-20', planned: false, sessione: '' },
    { id: 7, nome: 'Architettura degli Elaboratori', voto: 25, votoNum: 25, cfu: 9, data: '2023-02-10', planned: false, sessione: '' },
    { id: 8, nome: 'Sistemi Operativi', voto: 29, votoNum: 29, cfu: 9, data: '2023-06-22', planned: false, sessione: '' },
    { id: 9, nome: 'Basi di Dati', voto: 28, votoNum: 28, cfu: 9, data: '2023-07-07', planned: false, sessione: '' },
    { id: 10, nome: 'Reti di Calcolatori', voto: 27, votoNum: 27, cfu: 9, data: '2023-09-05', planned: false, sessione: '' },
    { id: 11, nome: 'Algoritmi e Strutture Dati', voto: 30, votoNum: 30, cfu: 12, data: '2024-01-18', planned: false, sessione: '' },
    { id: 12, nome: 'Ingegneria del Software', voto: 26, votoNum: 26, cfu: 9, data: '2024-02-09', planned: false, sessione: '' },
    // Sessione 1 — 2 esami
    { id: 13, nome: 'Intelligenza Artificiale', voto: null, votoNum: null, cfu: 9, data: '', planned: true, sessione: sessioniDemo[0] },
    { id: 14, nome: 'Sicurezza Informatica', voto: null, votoNum: null, cfu: 6, data: '', planned: true, sessione: sessioniDemo[0] },
    // Sessione 2 — 3 esami
    { id: 15, nome: 'Visione Artificiale', voto: null, votoNum: null, cfu: 6, data: '', planned: true, sessione: sessioniDemo[1] },
    { id: 16, nome: 'Sistemi Distribuiti', voto: null, votoNum: null, cfu: 9, data: '', planned: true, sessione: sessioniDemo[1] },
    { id: 17, nome: 'Calcolo Numerico', voto: null, votoNum: null, cfu: 6, data: '', planned: true, sessione: sessioniDemo[1] },
    // Sessione 3 — 2 esami (inclusa tesi)
    { id: 18, nome: 'Elaborazione del Linguaggio', voto: null, votoNum: null, cfu: 6, data: '', planned: true, sessione: sessioniDemo[2] },
    { id: 19, nome: 'Tesi di Laurea', voto: null, votoNum: null, cfu: 6, data: '', planned: true, sessione: sessioniDemo[2] }
];

function initLanding() {
    const installata = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    if (isDemo()) {
        mostraDemo();
    } else if (installata || esami.length > 0) {
        showApp();
    } else {
        document.getElementById('landing').style.display = '';
        document.getElementById('app').style.display = 'none';
        switchInstallTab(/iPad|iPhone|iPod/.test(navigator.userAgent) ? 'ios' : 'android');
    }
}

function showApp() {
    document.getElementById('landing').style.display = 'none';
    document.getElementById('app').style.display = '';
}

// Istruzioni di installazione della landing: scheda iPhone o Android
function switchInstallTab(tab) {
    document.getElementById('litab-ios').style.display = tab === 'ios' ? '' : 'none';
    document.getElementById('litab-android').style.display = tab === 'android' ? '' : 'none';
    document.getElementById('litab-btn-ios').classList.toggle('active', tab === 'ios');
    document.getElementById('litab-btn-android').classList.toggle('active', tab === 'android');
}

function mostraDemo() {
    esami = DEMO_DATA.map(e => Object.assign({}, e));
    showApp();
    document.getElementById('demo-banner').style.display = 'flex';
    document.body.classList.add('demo-active');
}

function startDemo() {
    localStorage.setItem(CHIAVI.demo, '1');
    mostraDemo();
    render();
}

function exitDemo() {
    localStorage.removeItem(CHIAVI.demo);
    esami = [];
    save();
    location.reload();
}
