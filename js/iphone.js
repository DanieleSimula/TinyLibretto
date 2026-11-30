// ── IPHONE: niente zoom ──
// Safari su iPhone ignora user-scalable=no: i gesti di zoom vanno bloccati a mano.

function initBloccoZoom() {
    // Doppio tocco: touch-action: manipulation da solo non basta sempre.
    // Il secondo tocco rapido viene bloccato prima che Safari zoomi e il clic viene rimandato a mano,
    // così due tocchi veloci su un bottone contano ancora come due. I campi di testo restano liberi.
    let ultimoTocco = 0;
    document.addEventListener('touchend', e => {
        const ora = Date.now();
        const veloce = ora - ultimoTocco < 300;
        ultimoTocco = ora;
        if (!veloce || e.touches.length > 0) return;
        if (e.target.closest('input, textarea, select, [contenteditable]')) return;
        e.preventDefault();
        e.target.click();
    }, { passive: false });

    // Pizzico con due dita
    document.addEventListener('gesturestart', e => e.preventDefault());
    document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}
