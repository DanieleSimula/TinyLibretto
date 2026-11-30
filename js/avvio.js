// ── AVVIO ──
// Ultimo file caricato: a questo punto tutte le funzioni degli altri file esistono.
// Qui e solo qui c'è il codice che parte da solo all'apertura dell'app.

initBloccoZoom();
buildVotoGrid();
buildCfuGrid();
initSessioneAnnoSelect();
document.getElementById('input-nome').addEventListener('input', validateSave);
initTema();
initLanding();
render();
initTabBar();
caricaPromptAI();
initNovita();
