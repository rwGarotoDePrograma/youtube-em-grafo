/* Sons curtos de passar o mouse e clicar, feitos na hora com osciladores: não há arquivo de áudio.
   Cada assunto tem a sua nota, numa escala em que qualquer uma combina com a outra. */
var Sons = (() => {
  const ESCALA = [0, 3, 5, 7, 10, 12, 15, 17], RAIZ = 440, nota = n => RAIZ * 2 ** (n / 12);
  // [forma, frequência, para onde ela cai, duração, volume, atraso]
  const FEITIO = {
    botao: () => [['triangle', 1480, 1240, .028, .05, 0]],
    video: n => [['triangle', nota(ESCALA[n % ESCALA.length] + 12), 0, .11, .055, 0], ['sine', nota(ESCALA[n % ESCALA.length] + 24), 0, .05, .018, 0]],
    assunto: n => [['triangle', nota(ESCALA[n % ESCALA.length]), 0, .17, .07, 0]],
    clique: () => [['sine', 340, 130, .055, .22, 0], ['triangle', 2100, 1500, .014, .06, 0]],
    abre: () => [['sine', 340, 150, .05, .16, 0], ['triangle', nota(3), 0, .1, .085, .02], ['triangle', nota(10), 0, .2, .085, .085]],
    fecha: () => [['triangle', nota(10), 0, .09, .075, 0], ['triangle', nota(3), 0, .17, .075, .065]],
    liga: () => [['triangle', nota(7), 0, .06, .08, 0], ['triangle', nota(14), 0, .12, .08, .055]],
    desliga: () => [['triangle', nota(14), 0, .06, .07, 0], ['triangle', nota(7), 0, .12, .07, .055]]
  };
  function montar(c, saida, qual, n = 0, forca = 1) {
    for (const [forma, de, ate, dura, vol, atraso] of FEITIO[qual](n)) {
      const t = c.currentTime + .004 + atraso, o = c.createOscillator(), g = c.createGain(); o.type = forma; o.frequency.setValueAtTime(de, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dura);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * forca, t + .003); g.gain.exponentialRampToValueAtTime(.0001, t + dura); g.gain.setValueAtTime(0, t + dura); o.connect(g); g.connect(saida); o.start(t); o.stop(t + dura + .01);
    }
  }
  let ligado = true, c = null, fim = null, sono = 0, antes = 0, ocupado = () => false;
  if (typeof browser !== 'undefined') browser.storage.local.get({sons: true}).then(r => { ligado = r.sons; }, () => {});
  function toca(qual, n) {
    // antes do primeiro clique na página o navegador não deixa sair som, e insistir só acende o aviso de bloqueio
    if (!ligado || document.hidden || !c && navigator.userActivation && !navigator.userActivation.hasBeenActive) return false;
    try {
      if (!c) { c = new AudioContext({latencyHint: 'interactive'}); fim = c.createDynamicsCompressor(); fim.connect(c.destination); }
      if (c.state === 'suspended') c.resume().catch(() => {}); clearTimeout(sono); sono = setTimeout(() => c.suspend().catch(() => {}), 3000); // parado, não gasta nada
      montar(c, fim, qual, n, ocupado() ? .45 : 1); return true;
    } catch (e) { console.warn('[YouTube em grafo] som', e); return false; }
  }
  // com um vídeo tocando, passar o mouse fica mudo e o clique sai mais baixo
  const passa = (qual, n) => { const agora = performance.now(); if (ocupado() || agora - antes < 45) return false; antes = agora; return toca(qual, n); };
  const numero = txt => { let h = 7; for (const l of txt || '') h = (h * 31 + l.codePointAt(0)) >>> 0; return ((h ^ h >>> 11) >>> 0) % ESCALA.length; };
  return {toca, passa, numero, montar, tipos: Object.keys(FEITIO), get ligado() { return ligado; }, ligar(sim) { if (!sim) toca('desliga'); ligado = sim; if (sim) toca('liga'); }, quando(f) { ocupado = f; }};
})();
