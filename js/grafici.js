// ── GRAFICI della scheda Statistiche ──
// Disegnati a mano su <canvas>, niente librerie. Ricevono gli esami già ordinati per data e i colori del tema.

// Colori presi dalle variabili CSS, così i grafici seguono tema chiaro/scuro
function getColoriGrafici() {
    const cs = getComputedStyle(document.documentElement);
    const v = nome => cs.getPropertyValue(nome).trim();
    // Design Beta: grafici in inchiostro, col solo arancio per la lode
    const seg = settings.design === 'segreteria';
    return {
        seg,
        accent: v('--accent'), accent2: v('--accent2'), green: v('--green'), red: v('--red'),
        text: v('--text'), text2: v('--text2'), text3: v('--text3'), border: v('--border'), surface: v('--surface'),
        yellow: seg ? v('--segnale') : '#d4a843',
        pond: seg ? v('--accent') : v('--accent2')
    };
}

// Canvas nitido sugli schermi retina: w×h in pixel CSS
function preparaCanvas(id, w, h) {
    const canvas = document.getElementById(id);
    const dpr = window.devicePixelRatio || 1;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return ctx;
}

// "#rrggbb" → "rgba(r,g,b,alpha)"; altri formati restano come sono
function alpha(hex, a) {
    const h = hex.replace('#', '');
    if (h.length !== 6) return hex;
    return `rgba(${parseInt(h.slice(0, 2), 16)},${parseInt(h.slice(2, 4), 16)},${parseInt(h.slice(4, 6), 16)},${a})`;
}

function cerchio(ctx, x, y, r, colore) {
    ctx.fillStyle = colore;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
}

// Etichetta inclinata sotto l'asse x
function etichettaX(ctx, testo, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.4);
    ctx.fillText(testo, 0, 0);
    ctx.restore();
}

// Indici delle etichette dell'asse x: una ogni `passo`, più sempre l'ultima
function indiciEtichette(n, passo) {
    const idx = [];
    for (let i = 0; i < n; i += passo) idx.push(i);
    if ((n - 1) % passo !== 0) idx.push(n - 1);
    return idx;
}

// ── Media aritmetica e ponderata nel tempo (linee) ──
function disegnaMediaNelTempo(sorted, col) {
    const canvas = document.getElementById('chart-andamento');
    const w = canvas.parentElement.clientWidth - 40; // meno il padding della card
    const h = 240;
    const ctx = preparaCanvas('chart-andamento', w, h);
    const padL = 36, padR = 14, padT = 14, padB = 58;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;
    const fondo = padT + plotH;

    // Medie progressive dopo ogni esame
    const aritm = [], pond = [];
    let sumVoti = 0, sumProd = 0, sumCfu = 0;
    sorted.forEach((e, i) => {
        const v = getVotoNum(e);
        sumVoti += v;
        sumProd += v * e.cfu;
        sumCfu += e.cfu;
        aritm.push(sumVoti / (i + 1));
        pond.push(sumProd / sumCfu);
    });

    const n = sorted.length;
    const toX = i => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const toY = v => padT + plotH - ((v - 18) / 12) * plotH;

    // Fascia dei voti buoni (27-30)
    ctx.fillStyle = alpha(col.accent, 0.04);
    ctx.fillRect(padL, toY(30), plotW, toY(27) - toY(30));

    // Righe orizzontali: 24, 28 e 30 più marcate
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let v = 18; v <= 30; v += 2) {
        const y = toY(v);
        const marcata = v === 24 || v === 28 || v === 30;
        ctx.strokeStyle = alpha(col.border, marcata ? 0.9 : 0.45);
        ctx.lineWidth = marcata ? 0.75 : 0.4;
        ctx.setLineDash(marcata ? [] : [2, 4]);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = (marcata ? '500 ' : '') + '9.5px "Archivo", sans-serif';
        ctx.fillStyle = marcata ? col.text2 : col.text3;
        ctx.fillText(v, padL - 6, y);
    }

    // Asse x: "Feb 22" oppure l'inizio del nome se manca la data
    const MESI = ['Gen', 'Feb', 'Mar', 'Apr', 'Mag', 'Giu', 'Lug', 'Ago', 'Set', 'Ott', 'Nov', 'Dic'];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = col.text3;
    ctx.font = '9px "Archivo", sans-serif';
    indiciEtichette(n, Math.max(1, Math.ceil(n / 6))).forEach(i => {
        const e = sorted[i];
        let testo;
        if (e.data) testo = MESI[parseInt(e.data.split('-')[1]) - 1] + ' ' + e.data.slice(2, 4);
        else testo = e.nome.length > 8 ? e.nome.slice(0, 8) + '…' : e.nome;
        etichettaX(ctx, testo, toX(i), fondo + 7);
    });

    // Aree sfumate sotto le due linee
    const area = (valori, c, aAlto, aMezzo) => {
        const grad = ctx.createLinearGradient(0, padT, 0, fondo);
        grad.addColorStop(0, alpha(c, aAlto));
        if (aMezzo) grad.addColorStop(0.6, alpha(c, aMezzo));
        grad.addColorStop(1, alpha(c, 0.0));
        ctx.fillStyle = grad;
        ctx.beginPath();
        valori.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
        ctx.lineTo(toX(n - 1), fondo);
        ctx.lineTo(toX(0), fondo);
        ctx.closePath();
        ctx.fill();
    };
    area(pond, col.pond, col.seg ? 0.08 : 0.28, col.seg ? 0.03 : 0.08);
    area(aritm, col.accent, 0.10);

    const linea = (valori, colore, dash, spessore) => {
        ctx.strokeStyle = colore;
        ctx.lineWidth = spessore;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.setLineDash(dash);
        ctx.beginPath();
        valori.forEach((v, i) => i === 0 ? ctx.moveTo(toX(i), toY(v)) : ctx.lineTo(toX(i), toY(v)));
        ctx.stroke();
        ctx.setLineDash([]);
    };
    linea(aritm, col.seg ? col.text3 : alpha(col.accent, 0.7), [5, 4], 1.5);
    linea(pond, col.pond, [], 2.5);

    // Punti: ponderata con alone e centro chiaro, aritmetica pieni e piccoli
    pond.forEach((v, i) => {
        cerchio(ctx, toX(i), toY(v), 7, alpha(col.pond, col.seg ? 0.15 : 0.25));
        cerchio(ctx, toX(i), toY(v), 4, col.pond);
        cerchio(ctx, toX(i), toY(v), 1.8, alpha(col.surface, 0.6));
    });
    aritm.forEach((v, i) => cerchio(ctx, toX(i), toY(v), 3, col.accent));

    // Legenda in alto a destra
    const legX = w - padR - 2;
    const legY1 = padT + 8;
    const legY2 = legY1 + 18;
    ctx.font = '9px "Archivo", sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    ctx.strokeStyle = col.pond;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(legX - 80, legY1 - 1);
    ctx.lineTo(legX - 68, legY1 - 1);
    ctx.stroke();
    ctx.fillStyle = col.text2;
    ctx.fillText('Ponderata', legX - 64, legY1);

    ctx.strokeStyle = alpha(col.accent, 0.8);
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(legX - 80, legY2 - 1);
    ctx.lineTo(legX - 68, legY2 - 1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillText('Aritmetica', legX - 64, legY2);
}

// ── Voti nel tempo (punti colorati) ──
function disegnaVotiNelTempo(sorted, col) {
    const canvas = document.getElementById('chart-voti');
    const w = canvas.parentElement.clientWidth - 40;
    const h = 200;
    const ctx = preparaCanvas('chart-voti', w, h);
    const padL = 36, padR = 12, padT = 16, padB = 44;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const n = sorted.length;
    const toX = i => padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
    const toY = v => padT + plotH - ((v - 17) / 14) * plotH;

    // Righe orizzontali
    ctx.font = '10px "Archivo", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let v = 18; v <= 30; v += 2) {
        const y = toY(v);
        const marcata = v === 24 || v === 28;
        ctx.strokeStyle = v === 18 ? alpha(col.red, 0.2) : col.border;
        ctx.lineWidth = marcata ? 0.75 : 0.4;
        ctx.setLineDash(marcata ? [] : [3, 3]);
        ctx.beginPath();
        ctx.moveTo(padL, y);
        ctx.lineTo(w - padR, y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = col.text3;
        ctx.fillText(v, padL - 6, y);
    }

    ctx.fillStyle = alpha(col.accent, 0.04);
    ctx.fillRect(padL, toY(30), plotW, toY(27) - toY(30));

    // Linea tratteggiata che unisce i voti
    ctx.strokeStyle = alpha(col.accent, 0.3);
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    sorted.forEach((e, i) => i === 0 ? ctx.moveTo(toX(i), toY(getVotoNum(e))) : ctx.lineTo(toX(i), toY(getVotoNum(e))));
    ctx.stroke();
    ctx.setLineDash([]);

    // Punti: verde ≥27 e lode, accento 24-26, rosso sotto
    sorted.forEach((e, i) => {
        const v = getVotoNum(e);
        let c;
        if (col.seg) c = e.voto === '30L' ? col.yellow : col.text;
        else if (e.voto === '30L' || v >= 27) c = col.green;
        else if (v >= 24) c = col.accent;
        else c = col.red;
        cerchio(ctx, toX(i), toY(v), 7, alpha(c, 0.2));
        cerchio(ctx, toX(i), toY(v), 4, c);
        cerchio(ctx, toX(i), toY(v), 1.5, alpha(col.text, 0.15));
    });

    ctx.font = '9px "Archivo", sans-serif';
    ctx.fillStyle = col.text3;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    indiciEtichette(n, Math.max(1, Math.ceil(n / 7))).forEach(i => {
        const e = sorted[i];
        const testo = e.data
            ? new Date(e.data + 'T00:00:00').toLocaleDateString('it-IT', { month: 'short', year: '2-digit' })
            : e.nome.substring(0, 8);
        etichettaX(ctx, testo, toX(i), h - padB + 6);
    });
}

// ── Distribuzione voti (barre orizzontali, solo i voti presi almeno una volta) ──
function disegnaDistribuzione(graded, col) {
    const conta = {};
    graded.forEach(e => {
        const k = e.voto === '30L' ? '30L' : String(e.votoNum);
        conta[k] = (conta[k] || 0) + 1;
    });
    const tutti = [];
    for (let v = 18; v <= 30; v++) tutti.push(String(v));
    tutti.push('30L');
    const voti = tutti.filter(k => conta[k]);

    const max = Math.max(...voti.map(k => conta[k]));
    const barH = 24, gap = 8;
    const canvas = document.getElementById('chart-distribuzione');
    const w = canvas.parentElement.clientWidth - 40;
    const ctx = preparaCanvas('chart-distribuzione', w, voti.length * (barH + gap) + 16);
    const padL = 34, padR = 34;
    const larg = w - padL - padR;

    const colore = k => {
        if (col.seg) return k === '30L' ? col.yellow : col.accent;
        const v = k === '30L' ? 31 : parseInt(k);
        if (v <= 22) return col.red;
        if (v <= 25) return col.yellow;
        if (v <= 28) return col.accent;
        return col.green;
    };

    // Rettangolo arrotondato (ctx.roundRect manca sui Safari vecchi)
    const rett = (x, y, bw, bh, r) => {
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(x, y, bw, bh, [r]);
        } else {
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + bw - r, y);
            ctx.quadraticCurveTo(x + bw, y, x + bw, y + r);
            ctx.lineTo(x + bw, y + bh - r);
            ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh);
            ctx.lineTo(x + r, y + bh);
            ctx.quadraticCurveTo(x, y + bh, x, y + bh - r);
            ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.closePath();
        }
    };

    voti.forEach((k, i) => {
        const y = i * (barH + gap) + 8;
        const n = conta[k];
        const bw = Math.max(barH, (n / max) * larg); // larghezza minima = altezza, resta leggibile
        const top = n === max;
        const c = colore(k);
        const lode = k === '30L';

        // Voto a sinistra
        ctx.font = (lode ? '500 ' : '') + '10.5px "Archivo", sans-serif';
        ctx.fillStyle = lode ? (col.seg ? col.text : col.green) : col.text2;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(k, padL - 7, y + barH / 2);

        // Binario chiaro a tutta larghezza, poi la barra sfumata
        rett(padL, y, larg, barH, 5);
        ctx.fillStyle = alpha(c, 0.07);
        ctx.fill();
        const grad = ctx.createLinearGradient(padL, 0, padL + bw, 0);
        grad.addColorStop(0, alpha(c, top ? 1.0 : 0.75));
        grad.addColorStop(1, alpha(c, top ? 0.72 : 0.5));
        rett(padL, y, bw, barH, 5);
        ctx.fillStyle = grad;
        ctx.fill();

        // Quante volte, a destra della barra
        ctx.font = top ? '500 10.5px "Archivo", sans-serif' : '10px "Archivo", sans-serif';
        ctx.fillStyle = top ? col.text : col.text2;
        ctx.textAlign = 'left';
        ctx.fillText(n, padL + bw + 7, y + barH / 2);
    });
}
