// ── TEMA (chiaro/scuro) e DESIGN (classico/beta) ──

function applyTheme() {
    let tema = settings.tema || 'auto';
    if (tema === 'auto') tema = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', tema);
    // La barra di stato del telefono prende il colore di sfondo
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
    document.querySelector('meta[name="theme-color"]').setAttribute('content', bg);
}

function initTema() {
    applyTheme();
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
        if (settings.tema === 'auto') applyTheme();
    });
}

function setTheme(tema) {
    settings.tema = tema;
    saveSettings();
    applyTheme();
    renderImpostazioni();
}

// Design Beta (disattivato, vedi BETA_ATTIVO in index.html).
// Cambia foglio di stile e favicon; i colori dei grafici si leggono dal CSS, quindi si ridisegna a CSS caricato.
function setDesign(design) {
    settings.design = design;
    saveSettings();
    const seg = design === 'segreteria';
    if (seg) document.documentElement.setAttribute('data-design', 'segreteria');
    else document.documentElement.removeAttribute('data-design');
    document.getElementById('favicon').href = seg ? 'favicon.svg?v=5' : 'icon.svg';
    const css = document.getElementById('css-design');
    css.onload = () => { applyTheme(); render(); renderImpostazioni(); };
    css.href = seg ? 'segreteria.css' : 'style.css';
}
