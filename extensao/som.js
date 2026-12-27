/* Sons de passar o mouse e clicar, feitos na hora com osciladores: não há arquivo de áudio.
   Tudo grave e redondo, como baqueta de feltro na madeira: começo macio, cauda que some devagar e nada agudo.
   Cada assunto tem a sua nota, numa escala em que qualquer uma combina com a outra. */
var Sons = (() => {
  const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16], RAIZ = 174.61, nota = n => RAIZ * 2 ** (n / 12), grau = n => nota(ESCALA[n % ESCALA.length]);
  // [frequência, para onde ela cai, ataque, duração, volume, atraso]
  const batida = (f, vol, dura, atraso = 0) => [[f, 0, .009, dura, vol, atraso], [f * 2, 0, .006, dura * .4, vol * .16, atraso]];
  const toque = (vol, atraso = 0) => [[170, 92, .005, .085, vol, atraso]];
  const FEITIO = {
    botao: () => [[196, 165, .008, .075, .07, 0]],
    video: n => batida(grau(n), .12, .34),
    assunto: n => [...batida(grau(n), .1, .5), ...batida(grau(n) * 1.5, .05, .42, .03)],
    clique: () => toque(.24),
    abre: () => [...toque(.16), ...batida(nota(0), .12, .32, .015), ...batida(nota(7), .12, .5, .1)],
    fecha: () => [...batida(nota(7), .11, .24), ...batida(nota(0), .12, .42, .09)],
    liga: () => [...batida(nota(4), .11, .2), ...batida(nota(9), .11, .36, .08)],
    desliga: () => [...batida(nota(9), .1, .2), ...batida(nota(4), .11, .36, .08)]
  };
  function montar(c, saida, qual, n = 0) {
    for (const [de, ate, ataque, dura, vol, atraso] of FEITIO[qual](n)) {
      const t = c.currentTime + .004 + atraso, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(de, t); if (ate) o.frequency.exponentialRampToValueAtTime(ate, t + dura);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + ataque); g.gain.setTargetAtTime(0, t + ataque, dura / 5); o.connect(g); g.connect(saida); o.start(t); o.stop(t + ataque + dura * 1.4);
    }
  }
  // um filtro tira o que sobrar de agudo e um eco curto e baixo dá corpo, para não soar seco
  function mesa(c) {
    const filtro = c.createBiquadFilter(), eco = c.createDelay(.5), volta = c.createGain(), mistura = c.createGain(); filtro.type = 'lowpass'; filtro.frequency.value = 900; filtro.Q.value = .4;
    eco.delayTime.value = .11; volta.gain.value = .22; mistura.gain.value = .16; filtro.connect(c.destination); filtro.connect(eco); eco.connect(volta); volta.connect(eco); eco.connect(mistura); mistura.connect(c.destination); return filtro;
  }
  let ligado = true, c = null, fim = null, sono = 0, antes = 0;
  if (typeof browser !== 'undefined') browser.storage.local.get({sons: true}).then(r => { ligado = r.sons; }, () => {});
  function soar(qual, n) {
    try {
      if (!c) { c = new AudioContext({latencyHint: 'interactive'}); fim = mesa(c); }
      if (c.state === 'suspended') c.resume().catch(() => {}); clearTimeout(sono); sono = setTimeout(() => c.suspend().catch(() => {}), 3000); // parado, não gasta nada
      montar(c, fim, qual, n); return true;
    } catch (e) { console.warn('[YouTube em grafo] som', e); return false; }
  }
  /* Antes do primeiro clique o navegador não deixa a página do YouTube fazer som. A página de fundo da extensão pode,
     então até lá é ela que toca; depois do clique o som sai daqui mesmo, sem o caminho a mais. */
  const livre = () => navigator.userActivation?.hasBeenActive || navigator.getAutoplayPolicy?.('audiocontext') === 'allowed';
  const pedirAoFundo = (som, n) => { browser.runtime.sendMessage({som, n, t: Date.now()}).catch(() => {}); return true; };
  const toca = (qual, n) => !ligado || document.hidden ? false : livre() ? soar(qual, n) : pedirAoFundo(qual, n);
  const acordar = () => { if (ligado && !livre()) pedirAoFundo('acorda'); }; // a página de fundo dorme sozinha; acordada antes, o primeiro som não atrasa
  const passa = (qual, n) => { const agora = performance.now(); if (agora - antes < 60) return false; antes = agora; return toca(qual, n); };
  const numero = txt => { let h = 7; for (const l of txt || '') h = (h * 31 + l.codePointAt(0)) >>> 0; return ((h ^ h >>> 11) >>> 0) % ESCALA.length; };
  return {toca, passa, soar, acordar, numero, montar, mesa, tipos: Object.keys(FEITIO), get ligado() { return ligado; }, ligar(sim) { if (!sim) toca('desliga'); ligado = sim; if (sim) toca('liga'); }};
})();
