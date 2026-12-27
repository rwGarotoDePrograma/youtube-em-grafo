/* Liga e desliga o grafo na home. A escolha fica guardada no navegador. */
(() => {
  const naHome = () => location.pathname === '/';
  let ligado = true, grafo = null, casaBotao = null, olho = null, espera = 0, tentativas = 0, prazo = 0;
  const META = 60; // vídeos da home que ele tenta juntar antes de parar de puxar sozinho

  const pagina = () => document.querySelector('ytd-app');
  // ao atualizar a extensão com o YouTube aberto, sobram na página peças da versão antiga que já não respondem
  for (const e of [...document.documentElement.children]) if (e.localName === 'div' && e.style.position === 'fixed' && e.style.zIndex === '2147483000') e.remove();
  document.querySelector('ytd-app')?.removeAttribute('inert'); document.documentElement.style.scrollbarWidth = '';

  // o caminho de volta: aparece em qualquer página do YouTube sempre que o grafo não está na tela
  function botao(mostra) {
    if (!mostra) { casaBotao?.remove(); return; }
    if (!casaBotao) {
      casaBotao = document.createElement('div'); casaBotao.style.cssText = 'position:fixed;z-index:2147483000';
      const s = casaBotao.attachShadow({mode: 'closed'}), e = document.createElement('style'), b = document.createElement('button');
      e.textContent = ESTILO_BOTAO; b.textContent = 'Ver em grafo'; b.title = 'Atalho: Alt+Shift+G'; b.onclick = () => { Sons.toca('abre'); escolher(true); }; b.onpointerenter = () => Sons.passa('botao'); s.append(e, b); Letras.mono();
    }
    // o miniplayer do YouTube ocupa o canto direito
    casaBotao.toggleAttribute('esquerda', !!pagina()?.hasAttribute('miniplayer-is-active'));
    document.documentElement.append(casaBotao);
  }
  function escolher(v) {
    ligado = v; const salvo = browser.storage.local.set({grafo: v}).catch(() => {});
    if (v && !naHome()) return salvo.then(() => location.assign('/'));
    aplicar();
  }

  function puxarMais() { scrollTo(0, document.documentElement.scrollHeight); }
  function ler() {
    if (espera) return; // a página muda sem parar: ler de tempos em tempos, não esperar ela sossegar
    espera = setTimeout(() => {
      espera = 0;
      if (!grafo?.aberto) return;
      const v = YouTube.home(); if (v.length) grafo.receber(v);
      if (v.length && v.length < META && tentativas < 4) { tentativas++; puxarMais(); }
    }, 500);
  }
  function aplicar() {
    const mostra = ligado && naHome();
    botao(!mostra);
    if (mostra) {
      grafo ||= Grafo.criar({aoSair: () => escolher(false), maisDaHome: () => { puxarMais(); ler(); }});
      grafo.abrir(); document.documentElement.style.scrollbarWidth = 'none'; pagina()?.setAttribute('inert', '');
      if (!olho) { olho = new MutationObserver(ms => { if (ms.some(m => m.addedNodes.length)) { if (grafo?.aberto && naHome()) pagina()?.setAttribute('inert', ''); ler(); } }); olho.observe(document.documentElement, {childList: true, subtree: true}); }
      clearTimeout(prazo); prazo = setTimeout(() => grafo?.aberto && grafo.vazio(), 12000); ler();
    } else {
      olho?.disconnect(); olho = null; clearTimeout(prazo); clearTimeout(espera); espera = 0;
      if (grafo?.aberto) { grafo.fechar(); pagina()?.removeAttribute('inert'); document.documentElement.style.scrollbarWidth = ''; if (naHome()) scrollTo(0, 0); }
    }
  }
  browser.storage.local.get({grafo: true}).then(r => { ligado = r.grafo; aplicar(); });
  browser.runtime.onMessage.addListener(m => { if (m === 'alternar') { escolher(!(ligado && naHome())); return Promise.resolve(true); } });
  addEventListener('yt-navigate-finish', aplicar, true); addEventListener('popstate', () => setTimeout(aplicar));
})();
