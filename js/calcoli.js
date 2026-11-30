// ── CALCOLI ──
// Medie e voto di laurea. Solo conti, niente DOM: se cambia una formula, si cambia qui.

// Filtri sugli esami
function esamiSostenuti()  { return esami.filter(e => !e.planned); }
function esamiPianificati() { return esami.filter(e => e.planned); }
// Esami che contano nella media: sostenuti e con un voto (le idoneità "ID" non contano)
function esamiConVoto()    { return esami.filter(e => !e.planned && e.voto !== 'ID'); }

// Valore numerico del voto: il 30 e lode vale quanto scelto nelle Impostazioni
function getVotoNum(e) {
    return e.voto === '30L' ? settings.valoreLode : e.votoNum;
}

// Gli slider dei simulatori vanno da 18 a 31: 31 vuol dire 30 e lode
function valoreSimulato(v) {
    return v === 31 ? settings.valoreLode : v;
}
function etichettaSimulata(v) {
    return v === 31 ? '30L' : v;
}

function sommaCfu(lista) {
    return lista.reduce((s, e) => s + e.cfu, 0);
}

// Σ voto × CFU
function sommaPonderata(lista) {
    return lista.reduce((s, e) => s + getVotoNum(e) * e.cfu, 0);
}

function mediaAritmetica(lista) {
    return lista.reduce((s, e) => s + getVotoNum(e), 0) / lista.length;
}

function mediaPonderata(lista) {
    return sommaPonderata(lista) / sommaCfu(lista);
}

// Voto di laurea: media ponderata riportata in 110esimi, più il bonus, al massimo 110
function baseLaurea(pond) {
    return (pond / 30) * 110;
}
function votoLaurea(pond, bonus = settings.bonusTesi) {
    return Math.min(baseLaurea(pond) + bonus, 110);
}
