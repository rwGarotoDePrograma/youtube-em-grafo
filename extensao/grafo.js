/* O mapa: física, desenho, painel, busca. Não sabe nada da página além do que recebe. */
var Grafo = (() => {
function criar({aoSair, maisDaHome}) {
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const BROTOS = 8, FONTE = "'grafo serifa',Georgia,serif", MONO = "11px 'grafo mono',ui-monospace,monospace", PAPEL = '#0d0d0e', TINTA = '#e6e1d5', FRACA = '#948f85', TENUE = '#343330', SINAL = '#ff4a2b';
  const el = (tag, props = {}, ...f) => { const e = document.createElement(tag); for (const k in props) k in e ? e[k] = props[k] : e.setAttribute(k, props[k]); e.append(...f); return e; };

  /* ---------- esqueleto ---------- */
  const casa = el('div'); casa.style.cssText = 'position:fixed;inset:-2px;z-index:2147483000;background:#0d0d0e';
  const sombra = casa.attachShadow({mode: 'closed'});
  const tela = el('canvas', {role: 'img', 'aria-label': 'Mapa de vídeos ligados por assunto. Pelo teclado, use a busca ou volte para o YouTube.'}), ctx = tela.getContext('2d');
  // halo = onde há vídeos, numa tela pequena; a névoa de pontos é desenhada a partir dela
  const BORRAO = 8, PONTO = 3, halo = el('canvas', {ariaHidden: 'true'}), hc = halo.getContext('2d', {willReadFrequently: true}), ceu = el('canvas', {id: 'nevoa', ariaHidden: 'true'}), nevoa = Nevoa(ceu);
  const q = el('input', {type: 'search', placeholder: 'Buscar no mapa ou no YouTube', autocomplete: 'off', spellcheck: false, 'aria-label': 'Buscar no mapa ou no YouTube'});
  q.id = 'q'; const achados = el('div', {id: 'achados', hidden: true});
  const bMais = el('button', {textContent: 'Mais da home'});
  const dica = el('p', {id: 'dica', hidden: true, textContent: 'Clique num vídeo para puxar os parecidos. O botão direito mostra o resto: fila, comparar, ponte. Clique no nome de um assunto para ficar só com ele.'});
  const aviso = el('div', {id: 'aviso', role: 'status'}, el('p', {textContent: 'Lendo a sua home…'}));
  const painel = el('aside', {id: 'painel', hidden: true, 'aria-label': 'Vídeo aberto'});
  const bFiltros = el('button', {id: 'bfiltros', textContent: 'Filtros', 'aria-expanded': 'false', 'aria-controls': 'filtros', onclick: () => abrirGaveta(gaveta === 'filtros' ? '' : 'filtros')});
  const filtros = Filtros.montar({el, mudou: F => { guardarNoNavegador({filtros: F}); aplicarFiltros(); }, liberar: c => { escondidos = escondidos.filter(x => x !== c); guardarNoNavegador({escondidos}); aplicarFiltros(); }, desvotar: id => { const x = votos.get(id); if (x) votar(conhecidos.get(id) || x.v, x.n); }, avisarYT: sim => guardarNoNavegador({avisaYT: avisaYT = sim}), puxar: () => bMais.click()});
  // o player mora fora do painel: mudar um iframe de lugar recarrega o vídeo, então só o tamanho e a posição mudam
  const bTitulo = el('button', {className: 'titulo', title: 'Mostrar os parecidos deste vídeo', onclick: () => { foco = false; tocando && abrirVideo(tocando); }}), bAmplia = el('button', {className: 'acao', onclick: () => ampliar(!foco)}), linkGuia = el('a', {className: 'acao', target: '_blank', rel: 'noopener', textContent: 'Outra guia'});
  const lugar = el('div', {className: 'lugar'}), toca = el('section', {id: 'toca', hidden: true, 'aria-label': 'Tocando agora'}, lugar, el('div', {className: 'barra'}, bTitulo, el('div', {}, bAmplia, linkGuia, el('button', {className: 'acao', textContent: 'Fechar', onclick: () => parar()})))), modoMapa = el('div', {id: 'faixa', hidden: true}), recado = el('p', {id: 'recado', role: 'status', hidden: true});
  const abas = el('div', {className: 'abas'}, bFiltros); filtros.caixa.classList.add('gaveta');
  const rodape = el('p', {id: 'rodape', hidden: true}), bCor = el('button', {className: 'cor', role: 'switch', textContent: 'Capas em cor', 'aria-checked': 'false', onclick: () => { emCor(!cores); guardarNoNavegador({cores}); }});
  const raiz = el('div', {id: 'raiz'}, nevoa ? ceu : halo, tela, aviso,
    el('header', {}, el('div', {className: 'esq'}, el('div', {className: 'busca'}, q, achados), abas),
      el('div', {className: 'modo', role: 'group', 'aria-label': 'Visão'}, el('button', {textContent: 'Grafo', 'aria-pressed': 'true'}), el('button', {textContent: 'YouTube', 'aria-pressed': 'false', onclick: () => aoSair()}))),
    dica, rodape, modoMapa, recado, filtros.caixa,
    el('div', {className: 'zoom'}, bCor, bMais, el('button', {textContent: '+', 'aria-label': 'Aproximar', onclick: () => zoomEm(area().w / 2, alt / 2, 1.4)}), el('button', {textContent: '−', 'aria-label': 'Afastar', onclick: () => zoomEm(area().w / 2, alt / 2, 1 / 1.4)}), el('button', {textContent: 'Ver tudo', onclick: () => { fecharVideo(); sairDoTrilho(); voar(() => enquadrar(vis)); }})),
    painel, toca);
  sombra.append(el('style', {textContent: ESTILO}), raiz);

  /* ---------- estado ---------- */
  const cam = {x: 0, y: 0, k: .5}, conhecidos = new Map(); let voo = null;
  // tudo = o que já entrou no mapa; vis = o que passa nos filtros. Só o visível tem física, desenho e clique
  let tudo = [], todosFios = [], escondidos = [], salvos = new Map(), passa = () => true, puxando = 0;
  let V = [], grupos = [], vis = [], fios = [], calor = 0, larg = 1, alt = 1, dpr = 1;
  let tocando = null, foco = false, idAgora = ''; // o que está no player, que pode não ser o vídeo aberto no painel
  let video = null, sobre = null, filtro = null, pedido = 0, mexeu = false, ativo = false, modelo = null, montado = false;
  let geracao = 0, canais = null, isolado = '', trilho = null, rotulos = []; // canais: guarda o mapa de vídeos enquanto o de canais está na tela
  let cores = false; const emCor = sim => { cores = sim; bCor.setAttribute('aria-checked', sim); raiz.classList.toggle('comCor', sim); pintar(); };
  const temaDe = v => v.g?.mae || v.g?.nome || '', rolou = (v, x = .9) => v.prog >= x;
  const capa = (v, g) => v.canal ? v.foto || capa(v.videos[0]) : `https://i.ytimg.com/vi/${v.id}/${g || 'mqdefault'}.jpg`;
  const estreito = () => larg <= 900;

  function carregarModelo() {
    return modelo ||= Promise.all(['modelo/palavras.txt', 'modelo/pesos.bin'].map(a => fetch(browser.runtime.getURL(a))))
      .then(([a, b]) => Promise.all([a.text(), b.arrayBuffer()])).then(([a, b]) => Sentido.carregar(a, b)).then(() => { V.forEach(v => v.cru = null); })
      .catch(e => console.warn('[YouTube em grafo] modelo não carregou, comparando só por palavras:', e)).then(() => Sentido.prepararTemas(ASSUNTOS, AMPLOS, FAMILIAS));
  }

  /* ---------- vídeos e ligações ---------- */
  function conhecer(lista) {
    const novos = [];
    for (const d of lista) if (!conhecidos.has(d.id)) { const v = {...d, viz: new Map(), a: 1, k: [150, 143, 134], g: null, pub: d.pub || Filtros.publicado(d.quando)}; if (progresso[v.id]) { v.visto = true; v.prog = Math.max(v.prog || 0, progresso[v.id]); } if (detalhes[v.id]) usarDetalhes(v, detalhes[v.id]); conhecidos.set(v.id, v); V.push(v); novos.push(v); } else { const v = conhecidos.get(d.id); if (d.visto) v.visto = true; v.prog = Math.max(v.prog || 0, d.prog || 0); v.foto ||= d.foto; v.casa ||= d.casa; v.meta ||= d.meta; }
    if (novos.length) { Sentido.preparar(V); Filtros.idiomas(V); }
    return novos;
  }
  function novoGrupo(membros, nome = '') { const g = {nome, fixo: true, x: 0, y: 0, n: 0}; membros.forEach(v => v.g = g); grupos.push(g); return g; }
  const temMais = () => { bMais.hidden = filtros.bPuxa.hidden = origem !== 'home' || !!canais || !!isolado; };
  const contar = () => { grupos = [...new Set(vis.map(v => v.g))]; for (const g of grupos) g.membros = vis.filter(v => v.g === g); const n = new Set(grupos.map(g => g.mae || g.nome).filter(Boolean)).size, par = (x, um, mais) => [el('b', {textContent: x}), ' ' + (x === 1 ? um : mais)]; rodape.hidden = !vis.length; rodape.replaceChildren(el('span', {}, ...(canais ? par(vis.length, 'canal', 'canais') : par(vis.length, 'vídeo', 'vídeos'))), ...(n > 1 ? [el('span', {}, ...par(n, 'assunto', 'assuntos'))] : [])); mostrarFiltros(); temMais(); extras.mudou(); };
  const mostrarFiltros = () => { if (!filtros.caixa.hidden) { const m = canais || {tudo, vis}; filtros.atualizar({tudo: m.tudo, vis: m.vis, esconde: escondidos, votos: [...votos.values()].reverse(), avisaYT, barrados: m.tudo.filter(barrado).length}); } };
  // divide em assuntos, reaproveitando os grupos que já estão no mapa
  function arrumar(lista) {
    const antes = new Map(grupos.filter(g => !g.fixo).map(g => [g.nome, g])); grupos = grupos.filter(g => g.fixo);
    for (const {nome, membros} of Sentido.organizar(lista)) { const g = antes.get(nome) || {nome, x: 0, y: 0, n: 0}; g.membros = membros; membros.forEach(v => v.g = g); grupos.push(g); }
  }
  // só existe fio onde Sentido.laco encontra prova de que os dois vídeos têm a ver; o motivo fica guardado e aparece no painel
  function ligar(a, b, l, auto = false) {
    if (a === b || a.viz.has(b)) return;
    a.viz.set(b, l); b.viz.set(a, l); const f = {a, b, auto, s: Math.min(1, .35 + .6 * l.f)}; todosFios.push(f); if (a.vis && b.vis) fios.push(f);
  }
  const provados = (v, lista, prova = Sentido.laco) => lista.filter(u => u !== v && !v.viz.has(u)).map(u => [u, prova(v, u)]).filter(p => p[1]).sort((a, b) => b[1].f - a[1].f);
  const temProva = (a, b, pares) => { if (a.viz.has(b)) return; const l = Sentido.laco(a, b); if (l) for (const [x, y] of [[a, b], [b, a]]) (pares.get(x) || pares.set(x, []).get(x)).push([y, l]); };
  const amarrar = (pares, max) => { for (const v of vis) (pares.get(v) || []).filter(([u]) => u.vis && !v.viz.has(u)).sort((a, b) => b[1].f - a[1].f).slice(0, max).forEach(([u, l]) => ligar(v, u, l, true)); };
  function tecer(max) { const pares = new Map(); for (let i = 0; i < vis.length; i++) for (let j = i + 1; j < vis.length; j++) temProva(vis[i], vis[j], pares); amarrar(pares, max); }
  const ligarAoMapa = (v, max) => provados(v, vis).slice(0, max).forEach(([u, l]) => ligar(v, u, l, true));
  function mostrar(v, x, y) {
    if (v.on) return; v.on = true; v.x = x; v.y = y; v.vx = v.vy = 0; v.nasc = calmo ? 1 : 0;
    v.w = 54 + 11 * Math.min(5, Math.max(0, Math.log10(v.v + 1) - 3)); v.h = v.w * 9 / 16;
    tudo.push(v); conferir(v); detalhar(v); v.vis = passa(v); if (v.vis) vis.push(v); carregarCapa(v);
  }
  // baixar como arquivo e só depois desenhar: assim o navegador deixa ler as cores
  async function carregarCapa(v) {
    try { v.img = await createImageBitmap(await (await fetch(capa(v))).blob()); } catch { const i = new Image(); i.onload = () => { v.img = i; pintar(); }; i.src = capa(v); }
    pintar();
  }
  /* chegada de vídeos da home, em levas */
  let ultima = Promise.resolve();
  function receber(lista) { for (const v of lista) daHome.set(v.id, v); if (origem !== 'home') return ultima; ultima = ultima.then(() => Promise.all([carregarModelo(), lembrado])).then(() => origem === 'home' && chegar(lista)).catch(e => console.error('[YouTube em grafo]', e)); return ultima; }
  const daHome = new Map(); let origem = 'home';
  function chegar(lista) {
    if (canais) return void canais.chegaram.push(...lista);
    conhecer(lista); const novos = lista.map(d => conhecidos.get(d.id)).filter(v => !v.on);
    if (!novos.length) return;
    if (!montado) {
      montado = true; arrumar(novos);
      // assuntos parecidos começam lado a lado
      const perto = (a, b) => { let s = 0; for (const v of a) for (const u of b) s += Sentido.semelhanca(v, u); return s / a.length / b.length; };
      const fila = [grupos[0]], resto = new Set(grupos.slice(1));
      while (resto.size) { const u = fila.at(-1), p = [...resto].map(g => [g, perto(u.membros, g.membros)]).sort((a, b) => b[1] - a[1])[0][0]; fila.push(p); resto.delete(p); }
      fila.forEach((g, i) => { const an = i / fila.length * Math.PI * 2, r = i % 2 ? 560 : 340; g.membros.forEach((v, k) => mostrar(v, Math.cos(an) * r * 1.5 + Math.cos(k * 2.4) * 80, Math.sin(an) * r * .8 + Math.sin(k * 2.4) * 60)); });
      if (F().guardados) trazerGuardados(); refazerVisiveis(); contar(); tecer(3);
      calor = 1; for (let i = 0; i < 300; i++) passo();
      aviso.hidden = true; dica.hidden = false;
    } else {
      const antigos = new Set(grupos); arrumar([...tudo.filter(v => !v.g.fixo), ...novos]);
      for (const g of grupos) {
        const an = Math.random() * 7, [x, y] = antigos.has(g) ? [g.x, g.y] : [Math.cos(an) * 700, Math.sin(an) * 400];
        g.membros.filter(v => !v.on).forEach((v, k) => mostrar(v, x + Math.cos(k * 2.4) * 50, y + Math.sin(k * 2.4) * 40));
      }
      refazerVisiveis(); // os grupos podem ter mudado de nome e os novos podem repetir uma notícia que já está no mapa
      novos.filter(v => v.vis).forEach(v => ligarAoMapa(v, 3));
      calor = Math.max(calor, .8); if (!mexeu && !video) voar(() => enquadrar(vis), 900);
    }
    contar(); if (!mexeu && !video && !voo) Object.assign(cam, enquadrar(vis)); semNada(); pintar();
  }

  /* ---------- em que idioma cada vídeo foi feito ---------- */
  let origens = {}, abertos = 0, relogio = 0, pausa = 0, pesada = Promise.resolve(); const pedidos = [], nome = v => v.orig || v.t;
  const conferir = (v, ja) => v.sabe ||= new Promise(ok => {
    const o = origens[v.id]; if (o) { Filtros.saber(v, ...o); if (v.lingua === '?') relogio ||= setTimeout(conferidos, 700); return ok(); }
    pedidos[ja ? 'unshift' : 'push']([v, ok]); pedir();
  });
  function pedir() { while (ativo && !pausa && abertos < 4 && pedidos.length) { const [v, ok] = pedidos.shift(); abertos++; descobrir(v).finally(() => { abertos--; ok(); pedir(); relogio ||= setTimeout(conferidos, 700); }); } }
  async function descobrir(v) {
    let t = '', fala = '', certo = true; const deu = e => { certo = false; if (e.status === 429 && !pausa) pausa = setTimeout(() => { pausa = 0; pedir(); }, 30000); }; // pediu demais: espera
    try { t = await YouTube.original(v.id); } catch (e) { deu(e); }
    // título sem pista ("Vídeo #12") ou escondido: aí vale abrir a página, uma por vez
    if (!t || Filtros.idioma(t) === '?') try { fala = await (pesada = pesada.catch(() => {}).then(() => YouTube.fala(v.id))); certo ||= !!fala; } catch (e) { deu(e); }
    if (v.fala) return; Filtros.saber(v, t, fala); if (certo) origens[v.id] = [t, fala]; else v.sabe = null; // sem resposta, tenta de novo quando os filtros forem usados
  }
  function conferidos() {
    relogio = 0; const l = Object.entries(origens); if (l.length > 4000) origens = Object.fromEntries(l.slice(-3000)); guardarNoNavegador({origens});
    Filtros.idiomas(V); if (F().idiomas.length) aplicarFiltros(true); else { contar(); pintar(); } if (video) dados(video);
  }

  /* ---------- o que cada vídeo conta de si ----------
     O mapa abre só com os títulos. As descrições chegam logo depois, e aí os fios e os grupos são refeitos uma vez com elas. Ficam guardadas, então na próxima visita já valem desde o começo. */
  let detalhes = {}, porLer = 0, refazer = 0, salvar = 0, avisou = false, chegou = false;
  function usarDetalhes(v, [txt, tags, partes, cat, data]) { v.det = {txt, tags, partes, cat}; v.lido = null; if (data) v.pub = [data, data]; }
  function guardarDetalhes(v, d) {
    delete detalhes[v.id]; detalhes[v.id] = [d.txt, d.tags, d.partes, d.cat, d.data || (v.pub && v.pub[0] === v.pub[1] ? v.pub[0] : 0)]; usarDetalhes(v, detalhes[v.id]);
    clearTimeout(salvar); salvar = setTimeout(() => { const l = Object.entries(detalhes); if (l.length > 2500) detalhes = Object.fromEntries(l.slice(-2000)); guardarNoNavegador({detalhes}); }, 1500);
  }
  function detalhar(v, ja) {
    if (v.canal || v.det) return Promise.resolve(); if (v.lendoDet) return v.lendoDet; porLer++;
    return v.lendoDet = YouTube.detalhes(v.id, ja).then(d => { chegou = true; if (!v.det) guardarDetalhes(v, d); }, e => { v.lendoDet = null; if (!e.pausa) console.warn('[YouTube em grafo] detalhes', v.id, e); }).finally(() => { porLer--; if (v.on && chegou) { clearTimeout(refazer); refazer = setTimeout(religar, porLer ? 6000 : 400); } });
  }
  // devolve a vez para a tela a cada fatia de trabalho, para o mapa não congelar
  const respira = () => new Promise(r => setTimeout(r)); let religando = false;
  async function religar() {
    const depois = ms => { clearTimeout(refazer); refazer = setTimeout(religar, ms); }; clearTimeout(refazer); if (!tudo.length || religando) return; if (!ativo || canais || isolado || crescendo()) return depois(3000);
    religando = true; const era = geracao, n = tudo.length, pares = new Map(); let t = performance.now(); chegou = false; const vale = () => era === geracao && ativo && !canais && !isolado && !crescendo() && tudo.length === n;
    try {
      Sentido.preparar(V); const l = [...tudo];
      for (const v of l) { Sentido.assunto(v); if (performance.now() - t > 6) { await respira(); if (!vale()) return depois(1500); t = performance.now(); } }
      for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const p = Sentido.laco(l[i], l[j]); if (p) for (const [x, y] of [[l[i], l[j]], [l[j], l[i]]]) (pares.get(x) || pares.set(x, []).get(x)).push([y, p]); if (!(j & 15) && performance.now() - t > 6) { await respira(); if (!vale()) return depois(1500); t = performance.now(); } }
      await respira(); if (!vale()) return depois(1500);
    } finally { religando = false; }
    epoca++; versao++; const eram = new Set(todosFios.filter(f => f.auto)), chave = f => f.a.id < f.b.id ? f.a.id + f.b.id : f.b.id + f.a.id, antes = new Set([...eram].map(chave));
    for (const f of eram) { f.a.viz.delete(f.b); f.b.viz.delete(f.a); } todosFios = todosFios.filter(f => !f.auto); fios = fios.filter(f => !f.auto);
    arrumar(tudo.filter(v => !v.g?.fixo)); refazerVisiveis(); amarrar(pares, 3); contar();
    const agora = todosFios.filter(f => f.auto).map(chave), mudou = agora.filter(k => !antes.has(k)).length + (eles => [...antes].filter(k => !eles.has(k)).length)(new Set(agora));
    if (mudou) { calor = Math.max(calor, calmo ? .2 : .55); if (mudou > 9 && !avisou && recado.hidden) { avisou = true; dizer('Li as descrições e refiz as ligações.'); } } if (video && !video.canal && video.fila) { const c = painel.querySelector('.itens'); if (c && !c.matches(':hover, :focus-within')) listarLigados(video, c); } pintar();
  }
  const crescendo = () => tudo.some(v => v.crescendo || v.pedindo);

  /* ---------- o seu gosto ----------
     votos: id → {o vídeo, n: 1 (gostei) ou -1 (menos como este)}. O peso de cada vídeo só é refeito quando muda um voto ou chega uma descrição. */
  let voltou = null; // o último voto desfeito volta à frente, e não atrás de outro com a mesma notícia
  let votos = new Map(), listaVotos = null, versao = 0, avisaYT = true;
  const voto = v => votos.get(v.id)?.n || 0;
  function pesoDe(v) {
    if (!votos.size || v.canal) return 0; if (v.gv === versao) return v.gp;
    if (!listaVotos) { conhecer([...votos.values()].map(x => x.v)); listaVotos = [...votos.values()].map(x => ({v: conhecidos.get(x.v.id), n: x.n})); }
    if (v.gd !== v.det || v.ge !== epoca) { v.gs = new Map(); v.gd = v.det; v.ge = epoca; } v.gv = versao; return v.gp = Gosto.peso(v, listaVotos, v.gs);
  }
  let epoca = 0; // muda quando as descrições refazem as ligações
  // o que você buscou, guardou, pôs na fila ou está vendo fica, a não ser que tenha marcado o próprio vídeo
  const barrado = v => { const p = pesoDe(v); return Gosto.barra(p) && (p >= 9 || !(v.buscado || v === tocando || salvos.has(v.id) || extras.naFila(v))); };
  const gravarVotos = () => { if (votos.size > Gosto.MAXIMO) votos = new Map([...votos].slice(-Gosto.MAXIMO)); listaVotos = null; versao++; guardarNoNavegador({gosto: [...votos.values()]}); };
  const RESPOSTA = {ok: 'Avisei o YouTube também.', conta: 'Para o YouTube aprender também, entre na sua conta.', fora: 'O YouTube só aceita esse aviso para vídeos que estão na home dele agora.', falhou: 'O YouTube não confirmou o aviso.'};
  async function contarAoYouTube(que, v, txt, acao) { const n = dizer(txt, acao); if (!avisaYT) return; const r = await YouTube.votar(que, v.id); if (n === falas && !recado.hidden) dizer(txt + ' ' + RESPOSTA[r], acao); }
  function votar(v, n) {
    const era = voto(v), tira = era === n, vid = {...retrato(v)}; votos.delete(v.id); if (!tira) votos.set(v.id, {v: vid, n, q: Date.now()}); gravarVotos();
    if (tira) { voltou = v; aplicarFiltros(); if (video === v) pintarVoto(); return void contarAoYouTube(n > 0 ? 'tirar gostei' : 'tirar menos', v, n > 0 ? 'Tirei o seu “Gostei”.' : 'Desfeito. Ele pode voltar a aparecer.'); }
    if (n > 0) { aplicarFiltros(true); pintarVoto(); return void contarAoYouTube('gostei', v, 'Anotado: mais vídeos como este.', ['Desfazer', () => votar(v, 1)]); }
    const antes = vis.length; if (tocando === v) parar(); if (video) fecharVideo(); aplicarFiltros(); const foram = antes - vis.length - 1;
    contarAoYouTube('menos', v, 'Anotado: menos vídeos como este.' + (foram > 0 ? ` Tirei mais ${foram} parecido${foram > 1 ? 's' : ''} do mapa.` : ''), ['Desfazer', () => votar(v, -1)]);
  }
  let pintarVoto = () => {};

  /* ---------- filtros, canais escondidos e guardados ---------- */
  const F = () => filtros.F, guardarNoNavegador = o => browser.storage.local.set(o).catch(e => console.warn('[YouTube em grafo] não consegui salvar:', e));
  let progresso = {};
  const lembrado = browser.storage.local.get({filtros: null, escondidos: [], guardados: [], origens: {}, progresso: {}, fila: [], meses: {}, bolha: [], detalhes: {}, gosto: [], avisaYT: true, cores: false}).then(r => { if (r.cores) emCor(true); detalhes = r.detalhes; votos = new Map(r.gosto.map(x => [x.v.id, x])); avisaYT = r.avisaYT;
    progresso = r.progresso; extras.lembrar(r); origens = r.origens; for (const v of r.guardados) delete v.fala;
    escondidos = r.escondidos; salvos = new Map(r.guardados.map(v => [v.id, v])); filtros.usar({...Filtros.VAZIO, ...r.filtros}, true); regra();
  }).catch(e => console.warn('[YouTube em grafo] não consegui ler o que estava salvo:', e));
  function regra() {
    const p = Filtros.compilar(F(), escondidos, salvos), n = Filtros.ativos(F()); passa = v => v.canal || v === video || passa.sem(v); passa.sem = v => p(v) && !barrado(v) && !v.pilha && (!isolado || !v.on || temaDe(v) === isolado); passa.filtro = v => p(v) && !barrado(v);
    bFiltros.textContent = n ? `Filtros: ${n}` : 'Filtros'; bFiltros.toggleAttribute('ligado', !!n);
  }
  // a mesma notícia em vários canais vira um vídeo só, com o número de cópias. Fica à frente o mais visto
  const soltos = new Set();
  function dobrar() {
    if (canais) return; const frente = new Set(tudo.filter(v => v.copias)); for (const v of tudo) v.pilha = v.copias = null; if (F().separados) return;
    for (const g of Ideias.repetidos(tudo.filter(v => !soltos.has(v) && passa.filtro(v)), Sentido)) { const f = g.find(v => v === video || v === tocando) || g.find(v => v === voltou) || g.find(v => frente.has(v)) || g[0]; f.copias = g.filter(v => v !== f); f.copias.forEach(v => v.pilha = f); }
  }
  function refazerVisiveis() {
    dobrar();
    vis = tudo.filter(v => { const antes = v.vis; v.vis = passa(v); if (v.vis && !antes) v.nasc = calmo ? 1 : 0; return v.vis; }); fios = todosFios.filter(f => f.a.vis && f.b.vis); if (sobre && !sobre.vis) sobre = null;
  }
  function aplicarFiltros(sozinho) {
    if (canais) { regra(); if (!sozinho || !video) verCanais(true); return; }
    if (!sozinho) tudo.forEach(v => conferir(v)); regra(); if (F().guardados) trazerGuardados(); const antes = vis.length, eram = new Set(vis); refazerVisiveis(); contar(); semNada();
    if (antes === vis.length && vis.every(v => eram.has(v))) return pintar();
    vis.forEach(v => { if (fios.filter(f => f.a === v || f.b === v).length < 2) ligarAoMapa(v, 2); }); // quem perdeu os vizinhos ganha outros, se houver prova
    calor = Math.max(calor, .8); if (!video && !(sozinho && mexeu)) voar(() => enquadrar(vis), 700); pintar();
  }
  function semNada() {
    if (!montado) return; aviso.hidden = !!vis.length; if (vis.length) return;
    aviso.replaceChildren(el('p', {textContent: F().guardados && !salvos.size ? 'Você ainda não guardou nenhum vídeo. Abra um vídeo e clique em Guardar.' : F().idiomas.length && tudo.some(v => !v.lang) ? 'Conferindo em que idioma os vídeos foram feitos…' : `Nenhum dos ${tudo.length} vídeos passa nos filtros.`}),
      el('div', {className: 'acoes'}, el('button', {className: 'acao', textContent: 'Limpar filtros', onclick: () => filtros.usar({...Filtros.VAZIO})}), ...(bMais.hidden ? [] : [el('button', {className: 'acao', textContent: 'Procurar mais na home', onclick: () => bMais.click()})])));
  }
  // uma gaveta por vez no lado esquerdo: filtros, explorar, fila ou resultado
  let gaveta = ''; const gavetas = {filtros: [filtros.caixa, bFiltros]};
  function abrirGaveta(qual) {
    gaveta = qual; for (const k in gavetas) { const [caixa, b] = gavetas[k]; caixa.hidden = k !== qual; b?.setAttribute('aria-expanded', k === qual); } raiz.classList.toggle('filtrando', !!qual); if (qual) limparBusca(); if (qual === 'filtros') mostrarFiltros(); extras.mudou();
    dica.style.opacity = qual || video ? 0 : ''; if (!video && !trilho && vis.length) voar(() => enquadrar(vis), 400);
  }
  function lembrarProgresso(v) { delete progresso[v.id]; progresso[v.id] = Math.round(v.prog * 1000) / 1000; const l = Object.entries(progresso); if (l.length > 2500) progresso = Object.fromEntries(l.slice(-2000)); guardarNoNavegador({progresso}); }
  function separar(v) { [v, ...v.copias || []].forEach(u => soltos.add(u)); refazerVisiveis(); contar(); vis.forEach(u => { if (soltos.has(u) && !u.viz.size) ligarAoMapa(u, 2); }); calor = Math.max(calor, .5); pintar(); }
  function trazerGuardados() {
    if (canais) return; const l = [...salvos.values()]; conhecer(l); const novos = l.map(d => conhecidos.get(d.id)).filter(v => !v.on); if (!novos.length) return;
    novoGrupo(novos, 'Guardados'); novos.forEach((v, k) => mostrar(v, Math.cos(k * 2.4) * 90, Math.sin(k * 2.4) * 60)); montado = true;
  }
  const retrato = v => ({id: v.id, t: v.t, c: v.c, meta: v.meta, dur: v.dur, d: v.d, v: v.v, pub: v.pub, foto: v.foto, casa: v.casa});
  function guardar(v) {
    if (!salvos.delete(v.id)) salvos.set(v.id, retrato(v));
    guardarNoNavegador({guardados: [...salvos.values()]}); if (F().guardados) aplicarFiltros();
  }
  function esconderCanal(v) {
    if (!v.c || escondidos.includes(v.c)) return; escondidos = [...escondidos, v.c]; guardarNoNavegador({escondidos}); if (tocando?.c === v.c) parar(); fecharVideo(); aplicarFiltros();
    // qualquer vídeo dele que esteja na home serve para avisar
    const u = [v, ...tudo].find(x => x.id && !x.canal && x.c === v.c && daHome.has(x.id)) || {id: v.id || ''}; contarAoYouTube('canal', u, `${v.c} não aparece mais aqui.`, ['Desfazer', () => { escondidos = escondidos.filter(x => x !== v.c); guardarNoNavegador({escondidos}); aplicarFiltros(); contarAoYouTube('tirar canal', u, `${v.c} voltou.`); }]);
  }
  function avisar(txt, sair) {
    aviso.replaceChildren(el('p', {textContent: txt}), ...(sair ? [el('button', {className: 'acao', textContent: 'Voltar para o YouTube', onclick: () => aoSair()})] : [])); aviso.hidden = false;
  }

  /* Parecidos de um vídeo. As recomendações do YouTube misturam o assunto com o que está em alta e com o seu histórico,
     então elas são só candidatas. A busca pelo título mostra do que o vídeo trata; se ela render pouco, uma segunda busca vai só no assunto. */
  const POUCOS = 14, MINIMO = 10;
  // a página do vídeo serve ao resumo, à espiada, à comparação e aos parecidos: é lida uma vez só
  function lerPagina(v) {
    return v.lida ||= YouTube.relacionados(v.id).then(l => { v.resumo = l.extra.resumo || {}; if (l.extra.data) v.pub = [l.extra.data, l.extra.data]; const d = v.resumo.det; if (d && (d.txt || d.tags.length)) guardarDetalhes(v, d); return l; }, e => { v.lida = null; v.resumo ||= video === v ? {} : null; throw e; }).finally(() => { if (video === v) { resumir(v); dados(v); } });
  }
  async function candidatos(v) {
    // o resumo vem na mesma página dos recomendados e aparece antes de a procura terminar
    const pagina = lerPagina(v);
    const [rec, bus] = await Promise.allSettled([pagina, YouTube.buscar((v.orig || v.t).replace(/#\S+/g, '').trim() || v.t)]); if (!rec.value && !bus.value) throw rec.reason;
    const x = rec.value?.extra; if (x?.fala) { Filtros.saber(v, v.orig || '', x.fala); origens[v.id] = [v.orig || '', x.fala]; }
    v.veio = new Map(); const juntar = (l, k) => { l = (l || []).filter(d => d.id !== v.id); conhecer(l); l.forEach((d, i) => { const u = conhecidos.get(d.id), o = v.veio.get(u) || {}; o[k] ??= k === 'rec' ? true : i; v.veio.set(u, o); }); v.fila = [...v.veio.keys()]; };
    juntar(bus.value, 'b1'); Sentido.nucleo(v, v.fila); juntar(rec.value, 'rec');
    const q = Sentido.consulta(v); if (q && faltam(v, POUCOS).filter(p => !p[1].fraco).length < POUCOS) try { juntar(await YouTube.buscar(q), 'b2'); } catch (e) { console.warn('[YouTube em grafo]', e); }
    return v.fila;
  }
  const parente = (v, u) => Sentido.parente(v, u, v.veio?.get(u));
  const copia = (a, b) => Sentido.semelhanca(a, b) - (a.c === b.c ? .22 : 0);
  // primeiro os diferentes entre si; títulos bem parecidos (episódios, por exemplo) e os achados sem outra prova só completam a lista
  function faltam(v, minimo = MINIMO) {
    const ja = [...v.viz.keys()].filter(u => u.vis), r = [], resto = [];
    for (const [u, l] of provados(v, (v.fila || []).filter(u => !u.on && passa(u)), parente).map(p => [...p, p[1].f + Gosto.ajuste(pesoDe(p[0]))]).sort((a, b) => b[2] - a[2])) {
      if (copia(v, u) >= .85) continue; const m = Math.max(0, ...ja.concat(r.map(p => p[0])).map(w => copia(w, u))); if (m <= .55 && !l.fraco) r.push([u, l]); else if (m < .8) resto.push([u, l]);
    }
    for (const p of resto.sort((a, b) => !!a[1].fraco - !!b[1].fraco || b[1].f - a[1].f)) if (ja.length + r.length < minimo && !r.some(w => copia(w[0], p[0]) >= .8)) r.push(p);
    return r;
  }
  async function buscarParecidos(v) {
    const era = geracao; v.fila ||= await (v.pedindo ||= candidatos(v).finally(() => v.pedindo = null)); if (era !== geracao || !v.on) return 0;
    if (F().idiomas.length) { await Promise.all(provados(v, v.fila.filter(u => !u.on), parente).slice(0, 24).map(([u]) => conferir(u, true))); Filtros.idiomas(V); if (era !== geracao || !v.on) return 0; }
    // antes de escolher, lê o que os melhores candidatos contam de si: o título engana
    await Promise.race([Promise.all([v, ...provados(v, v.fila.filter(u => !u.on && passa(u)), parente).slice(0, 14).map(p => p[0])].map(u => detalhar(u, true))), new Promise(r => setTimeout(r, 7000))]); Sentido.preparar(V); if (era !== geracao || !v.on) return 0;
    provados(v, v.fila.filter(u => u.vis), parente).filter(p => !p[1].fraco).slice(0, 6).forEach(([u, l]) => ligar(v, u, l));
    const novos = faltam(v).slice(0, BROTOS), base = Math.atan2(v.y - (v.pai?.y || 0), v.x - (v.pai?.x || 0));
    // quem já nasceu de outro vídeo abre um galho próprio, em vez de engordar o mesmo grupo
    if (novos.length > 2 && v.pai && v.g?.ramo !== v) { const antes = v.g; v.g = {nome: '', mae: temaDe(v), ramo: v, fixo: true, x: v.x, y: v.y, n: 0}; grupos.push(v.g); if (!antes.membros?.some(u => u !== v)) grupos = grupos.filter(g => g !== antes); }
    novos.forEach(([u]) => { u.g = v.g; u.pai = v; }); v.cresceu = true; novos.forEach(([u, l], i) => { const an = base + (i - (novos.length - 1) / 2) * .7; u.g = v.g; mostrar(u, v.x + Math.cos(an) * 40, v.y + Math.sin(an) * 40); ligar(v, u, l); ligarAoMapa(u, 2); });
    if (novos.length) { cresceram.push(v); podar(v); refazerVisiveis(); calor = Math.max(calor, .5); contar(); }
    return novos.length;
  }

  // o mapa cresce até um limite; passou dele, some o que brotou há mais tempo e ficou sem uso
  const LIMITE = 240; let cresceram = [];
  function podar(v) { const linhagem = new Set(); for (let p = v; p; p = p.pai) linhagem.add(p); for (const u of [...cresceram]) { if (tudo.length <= LIMITE) break; if (!linhagem.has(u)) { cresceram = cresceram.filter(x => x !== u); recolher(u); } } }
  async function crescer(v) {
    if (v.crescendo || canais) return; v.crescendo = true; pintar(); let n = 0;
    try { n = await buscarParecidos(v); if (!n) dizer(YouTube.cansado() ? PAUSADO : 'Não achei mais nada do assunto deste vídeo.'); else if (!video) voar(() => enquadrar([v, ...[...v.viz.keys()].filter(u => u.vis)], 1.8, 110), 700); } catch (e) { console.warn('[YouTube em grafo]', e); dizer(e.pausa ? PAUSADO : 'Não consegui buscar os parecidos agora.'); } v.crescendo = false; pintar();
  }
  // tira do mapa o que brotou deste vídeo, menos o que você abriu, guardou ou pôs na fila
  const brotos = v => tudo.filter(u => u.pai === v && u !== video && u !== tocando && !salvos.has(u.id) && !extras.usa(u));
  function recolher(v) {
    const sai = new Set(); (function desce(x) { for (const u of brotos(x)) if (!sai.has(u)) { sai.add(u); desce(u); } })(v); if (!sai.size) return 0;
    for (const u of sai) for (const w of u.viz.keys()) if (!sai.has(w)) w.viz.delete(u); const fora = f => sai.has(f.a) || sai.has(f.b); todosFios = todosFios.filter(f => !fora(f)); fios = fios.filter(f => !fora(f));
    for (const u of sai) { u.on = u.vis = false; u.viz.clear(); u.g = u.pai = u.pilha = u.copias = null; u.cresceu = false; } tudo = tudo.filter(u => !sai.has(u)); v.cresceu = false; if (sobre && sai.has(sobre)) sobre = null; refazerVisiveis(); contar(); calor = Math.max(calor, .4); pintar(); return sai.size;
  }
  const PAUSADO = 'O YouTube pediu uma pausa por excesso de buscas. Espere um minuto e tente de novo.'; let some = 0;
  let falas = 0; // cada voto só completa o próprio recado
  function dizer(txt, acao) {
    recado.replaceChildren(el('span', {textContent: txt}), ...(acao ? [el('button', {textContent: acao[0], onclick: () => { recado.hidden = true; acao[1](); }})] : [])); recado.hidden = false; clearTimeout(some); some = setTimeout(() => recado.hidden = true, acao ? 9000 : 5000); return ++falas;
  }

  /* ---------- trocar o que está no mapa ---------- */
  function limparMapa() {
    geracao++; fecharVideo(); isolado = ''; trilho = null; sobre = null; extras.largar(); for (const v of tudo) { v.on = v.vis = false; v.viz.clear(); v.g = v.pai = v.pilha = v.copias = null; v.cresceu = false; }
    tudo = []; vis = []; fios = []; todosFios = []; grupos = []; montado = false; mexeu = false; calor = 0; regra(); pintar();
  }
  // lista vazia = volta para a home
  async function usarOrigem(nomeDela, lista) {
    if (canais) verCanais(false); await Promise.all([carregarModelo(), lembrado]); await ultima; limparMapa(); origem = nomeDela; const l = nomeDela === 'home' ? [...daHome.values()] : lista; if (l.length) chegar(l); else avisar('Lendo a sua home…'); extras.mudou();
  }
  function isolar(nome) {
    if (canais && nome) verCanais(false); isolado = nome; trilho = null; fecharVideo(); noRotulo = null; regra(); refazerVisiveis(); contar(); semNada(); calor = 1; voar(() => enquadrar(vis, 1.6, 90), 800); pintar(); extras.mudou();
  }
  function verCanais(sim) {
    if (!sim) {
      if (!canais) return; const m = canais; canais = null; geracao++; fecharVideo(); trilho = null; sobre = null; ({tudo, vis, fios, todosFios, grupos} = m); Object.assign(cam, m.cam); mexeu = m.mexeu; regra(); refazerVisiveis(); contar(); semNada(); if (m.chegaram.length) chegar(m.chegaram); pintar(); return extras.mudou();
    }
    const m = canais || {tudo, vis, fios, todosFios, grupos, cam: {...cam}, mexeu, chegaram: []}, posto = new Map(tudo.filter(k => k.canal).map(k => [k.t, k])), primeira = !canais; geracao++; fecharVideo(); isolado = ''; trilho = null; sobre = null; extras.largar();
    canais = m; regra(); const entram = m.tudo.filter(v => passa.filtro(v)), r = Ideias.canais(entram, Sentido, v => v.g?.mae || v.g?.nome), por = new Map(); tudo = []; vis = []; fios = []; todosFios = []; grupos = [];
    const casas = new Map(); for (const k of r.canais) { const t = k.assuntos[0] || 'Variados'; (casas.get(t) || casas.set(t, []).get(t)).push(k); }
    let i = 0; for (const [t, l] of casas) {
      const an = i++ / casas.size * Math.PI * 2, raio = i % 2 ? 460 : 300, g = {nome: t, x: 0, y: 0, n: 0}; grupos.push(g);
      l.forEach((k, j) => { const a = posto.get(k.nome), n = {canal: true, id: 'canal:' + k.nome, t: k.nome, c: '', meta: '', videos: k.videos, foto: k.foto, casa: k.casa, assuntos: k.assuntos, viz: new Map(), a: 1, k: a?.k || [150, 143, 134], luz: a?.luz, img: a?.img, g, on: true, vis: true, vx: 0, vy: 0, nasc: a || calmo ? 1 : 0, x: a?.x ?? Math.cos(an) * raio * 1.5 + Math.cos(j * 2.4) * 70, y: a?.y ?? Math.sin(an) * raio * .8 + Math.sin(j * 2.4) * 60};
        n.w = n.h = 40 + 13 * Math.min(4, k.videos.length - 1); por.set(k, n); tudo.push(n); vis.push(n); if (!n.img) carregarCapa(n); });
    }
    for (const [a, b, l] of r.liga) ligar(por.get(a), por.get(b), l); contar(); semNada(); calor = 1; if (primeira) { for (let k = 0; k < 250; k++) passo(); mexeu = false; } if (!mexeu) Object.assign(cam, enquadrar(vis)); pintar(); extras.mudou();
  }
  function soVideos(tema) { if (canais) verCanais(false); if (isolado && !tema) isolar(''); }
  // põe vídeos novos no mapa: num grupo com nome próprio, em volta de um vídeo ou onde a conta mandar
  function trazer(vs, nome, angulo = Math.random() * 7, pai = null, onde = null) {
    const novos = vs.filter(v => !v.on); if (novos.length) {
      const g = pai ? {nome: '', mae: temaDe(pai), ramo: pai, fixo: true, x: 0, y: 0, n: 0} : {nome, fixo: true, x: 0, y: 0, n: 0}, d = vis.length ? 1 : 0; grupos.push(g);
      novos.forEach((v, k) => { v.g = g; v.pai = pai; const [x, y] = onde ? onde(k) : pai ? [pai.x + Math.cos(k * 2.4) * 60, pai.y + Math.sin(k * 2.4) * 60] : [d * Math.cos(angulo) * 900 + Math.cos(k * 2.4) * 70, d * Math.sin(angulo) * 520 + Math.sin(k * 2.4) * 50]; mostrar(v, x, y); });
      novos.forEach(v => ligarAoMapa(v, 3)); montado = true;
    }
    refazerVisiveis(); contar(); calor = Math.max(calor, .7); semNada(); return novos;
  }
  function sairDoTrilho() { if (trilho) { trilho = null; extras.mudou(); pintar(); } }

  /* ---------- física ---------- */
  let N = new Float64Array(0), ultimoPasso = 0;
  function passo() {
    const n = vis.length; for (const g of grupos) g.x = g.y = g.n = 0;
    for (const v of vis) { v.g.x += v.x; v.g.y += v.y; v.g.n++; }
    for (const g of grupos) { if (g.n) { g.x /= g.n; g.y /= g.n; } g.px = g.py = 0; g.r = (isolado ? 80 : 48) * Math.sqrt(g.n) + 26; }
    // cada assunto precisa do seu espaço, senão vira uma massa só
    for (let i = 0; i < grupos.length; i++) for (let j = i + 1; j < grupos.length; j++) {
      const a = grupos[i], b = grupos[j]; if (!a.n || !b.n) continue;
      const dx = b.x - a.x || .1, dy = (b.y - a.y || .1) * 1.15, d = Math.hypot(dx, dy), f = a.r + b.r - d; if (f <= 0) continue;
      const w = f / d * .16 / (a.n + b.n); a.px -= dx * w * b.n; a.py -= dy * w * b.n; b.px += dx * w * a.n; b.py += dy * w * a.n;
    }
    if (N.length < n * 7) N = new Float64Array(n * 14); const k = new Map(grupos.map((g, i) => [g, i])), fx = isolado ? 46 : 16, fy = isolado ? 62 : 0;
    for (let i = 0; i < n; i++) { const v = vis[i], o = i * 7; N[o] = v.x; N[o + 1] = v.y; N[o + 2] = v.w / 2; N[o + 3] = v.h / 2; N[o + 4] = N[o + 5] = 0; N[o + 6] = k.get(v.g) ?? -1; }
    for (let i = 0; i < n * 7; i += 7) {
      const x = N[i], y = N[i + 1], w = N[i + 2] + fx, h = N[i + 3], g = N[i + 6]; let ax = 0, ay = 0;
      for (let j = i + 7; j < n * 7; j += 7) {
        const junto = N[j + 6] === g, dy = N[j + 1] - y; let dx = N[j] - x; if (!dx && !dy) dx = Math.random() - .5;
        const d2 = dx * dx + dy * dy + 60; if (d2 >= 500000) continue;
        const f = (junto ? 120 : 215) * calor / d2; let px = dx * f, py = dy * f;
        const ox = w + N[j + 2] - Math.abs(dx); if (ox > 0) { const oy = h + N[j + 3] + (fy || (junto ? 30 : 48)) - Math.abs(dy); if (oy > 0) { if (ox < oy) px += (dx < 0 ? -.4 : .4) * ox; else py += (dy < 0 ? -.4 : .4) * oy; } }
        ax -= px; ay -= py; N[j + 4] += px; N[j + 5] += py;
      }
      N[i + 4] += ax; N[i + 5] += ay;
    }
    for (let i = 0; i < n; i++) { const a = vis[i], o = i * 7; a.vx += N[o + 4] + ((a.g.x - a.x) * .08 - a.x * .011 + a.g.px) * calor; a.vy += N[o + 5] + ((a.g.y - a.y) * .08 - a.y * .024 + a.g.py) * calor; }
    for (const {a, b, s} of fios) {
      const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, junto = a.g === b.g, f = (d - (junto ? 115 : 190)) / d * .11 * s * calor * (junto ? 1 : .35);
      a.vx += dx * f; a.vy += dy * f; b.vx -= dx * f; b.vy -= dy * f;
    }
    for (const v of vis) {
      if (v.preso) { v.vx = v.vy = 0; continue; }
      v.vx *= .62; v.vy *= .62; const m = Math.hypot(v.vx, v.vy), l = m > 40 ? 40 / m : 1; v.x += v.vx * l; v.y += v.vy * l;
    }
    calor *= .985;
  }

  /* ---------- câmera ---------- */
  const esq = () => !gaveta || estreito() ? 0 : 376;
  const topo = () => modoMapa.hidden ? 64 : 122;
  const area = () => video ? (estreito() ? {x: 0, y: topo(), w: larg, h: alt * .44 - topo()} : {x: esq(), y: topo(), w: larg - esq() - painel.offsetWidth - 32, h: alt - topo() - 44}) : {x: esq(), y: topo(), w: larg - esq(), h: alt - topo() - 44};
  const px = (x, y) => [(x - cam.x) * cam.k + larg / 2, (y - cam.y) * cam.k + alt / 2];
  const mundo = (x, y) => [(x - larg / 2) / cam.k + cam.x, (y - alt / 2) / cam.k + cam.y];
  function enquadrar(lista, kMax = 1.6, folga = 60) {
    if (!lista.length) return {...cam};
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const v of lista) { x0 = Math.min(x0, v.x - v.w / 2); x1 = Math.max(x1, v.x + v.w / 2); y0 = Math.min(y0, v.y - v.h / 2); y1 = Math.max(y1, v.y + v.h / 2); }
    const r = area(), f = estreito() ? 16 : folga, k = Math.max(.08, Math.min(kMax, (r.w - 2 * f) / (x1 - x0), (r.h - 2 * f) / (y1 - y0)));
    return {k, x: (x0 + x1) / 2 - (r.x + r.w / 2 - larg / 2) / k, y: (y0 + y1) / 2 - (r.y + r.h / 2 - alt / 2) / k};
  }
  function voar(fn, ms = 550) { if (calmo) { Object.assign(cam, fn()); voo = null; } else voo = {de: {...cam}, fn, t0: performance.now(), ms}; pintar(); }
  function zoomEm(x, y, f) {
    mexeu = true; const [mx, my] = mundo(x, y); cam.k = Math.min(5, Math.max(.08, cam.k * f));
    cam.x = mx - (x - larg / 2) / cam.k; cam.y = my - (y - alt / 2) / cam.k; voo = null; pintar();
  }

  /* ---------- desenho ---------- */
  /* O que não muda de um quadro para o outro (capa recortada, título, nome do assunto, brilho) é desenhado uma vez e depois só copiado.
     Cada quadro prepara poucas peças novas; as que faltam entram nos seguintes, em vez de travar um quadro só. */
  let vagas = 0, falta = false, letras = 0; const forma = new OffscreenCanvas(1, 1), fc = forma.getContext('2d');
  function peca(dono, qual, chave, w, h, faz) {
    const tem = dono[qual]; if (tem?.chave === chave) return tem.img; if (vagas <= 0) { falta = true; return tem?.img || null; }
    vagas--; forma.width = Math.max(1, Math.ceil(w * dpr)); forma.height = Math.max(1, Math.ceil(h * dpr)); fc.setTransform(dpr, 0, 0, dpr, 0, 0); faz(fc); tem?.img.close(); const img = forma.transferToImageBitmap(); dono[qual] = {chave, img}; return img;
  }
  const degrau = w => 2 ** (Math.ceil(Math.log2(Math.min(320, Math.max(24, w))) * 2) / 2); // a capa em cor é refeita só quando o tamanho muda bastante
  const capaPronta = (v, w) => { const l = degrau(w), a = v.canal ? l : l * 9 / 16; return peca(v, 'pronta', v.img.width + '|' + l + '|' + dpr, l, a, c => { c.imageSmoothingQuality = 'high'; if (v.canal) { c.beginPath(); c.arc(l / 2, l / 2, l / 2, 0, 7); c.clip(); } recorte(c, v, l, a); }); };
  const recorte = (c, v, l, a) => { const i = v.img; if (!v.canal) return c.drawImage(i, 0, 0, l, a); const m = Math.min(i.width, i.height); c.drawImage(i, (i.width - m) / 2, (i.height - m) / 2, m, m, 0, 0, l, a); };
  /* A capa em pontos: cada um é tinta ou papel, e o que é bem vermelho vira o vermelho do mapa. Miúda, ganha dois tons no meio,
     senão vira ruído. Só fica nítida no tamanho exato,
     então enquanto o zoom anda vale a última e ela é refeita quando ele para. */
  const chapa = document.createElement('canvas'), pc = chapa.getContext('2d', {willReadFrequently: true}); let andando = false;
  function pontilhada(v, w) {
    const passo = Math.max(1, Math.round(dpr * (w < 260 ? 1 : 2))), l = Math.max(8, Math.round(w * dpr / passo)), a = v.canal ? l : Math.round(l * 9 / 16), chave = v.img.width + '|' + l + '|' + passo, tem = v.pontos;
    if (tem?.chave === chave) return tem; if (tem && andando || vagas <= 0) { falta = true; return tem || null; } vagas--;
    chapa.width = l; chapa.height = a; pc.imageSmoothingQuality = 'high'; recorte(pc, v, l, a); let im; try { im = pc.getImageData(0, 0, l, a); } catch { v.soCor = true; return null; /* imagem de outro site: sem leitura, fica em cor */ } const d = im.data, n = l * a, luz = new Uint8Array(n), h = new Uint32Array(256);
    for (let i = 0, j = 0; i < n; i++, j += 4) h[luz[i] = (d[j] * 54 + d[j + 1] * 183 + d[j + 2] * 19) >> 8]++;
    let ini = 0, fim = 255; for (let s = 0; ini < 254 && (s += h[ini]) < n * .04;) ini++; for (let s = 0; fim > ini + 1 && (s += h[fim]) < n * .04;) fim--;
    const vao = Math.max(40, fim - ini), r2 = (l / 2) ** 2, tons = w < 130 ? 3 : 1;
    for (let y = 0, i = 0, j = 0; y < a; y++) for (let x = 0; x < l; x++, i++, j += 4) {
      const c = Math.max(0, Math.min(1, (luz[i] - ini) / vao)), tom = (c * c * (3 - 2 * c) * .55 + c * .4) * tons, lim = (x * .7548776662 + y * .569840291) % 1, dentro = !v.canal || (x + .5 - l / 2) ** 2 + (y + .5 - a / 2) ** 2 < r2;
      const rubro = tons < 2 && d[j] > 150 && d[j] - d[j + 1] > 100 && d[j] - d[j + 2] > 90, nivel = Math.min(tons, Math.floor(rubro ? Math.max(tom, .5) : tom) + ((rubro ? Math.max(tom, .5) : tom) % 1 > lim ? 1 : 0)) / tons; d[j + 3] = dentro ? 255 : 0;
      if (rubro && nivel) { d[j] = 255; d[j + 1] = 74; d[j + 2] = 43; } else { d[j] = 13 + 217 * nivel; d[j + 1] = 13 + 212 * nivel; d[j + 2] = 14 + 199 * nivel; }
    }
    forma.width = l; forma.height = a; fc.putImageData(im, 0, 0); tem?.img.close(); return v.pontos = {chave, img: forma.transferToImageBitmap(), w: l * passo / dpr, h: a * passo / dpr};
  }
  function letreiro(dono, qual, chave, linhas, fonte, passo, contorno, sombra) {
    if (dono[qual]?.chave === chave) return dono[qual]; if (vagas <= 0) { falta = true; return dono[qual] || null; }
    const ls = linhas(); ctx.font = fonte; const w = Math.max(...ls.map(l => ctx.measureText(l).width)) + 12, h = ls.length * passo + 14;
    peca(dono, qual, chave, w, h, c => { c.font = fonte; c.textAlign = 'center'; c.textBaseline = 'top'; c.lineJoin = 'round'; c.lineWidth = contorno; c.strokeStyle = sombra; c.fillStyle = TINTA; ls.forEach((l, i) => { c.strokeText(l, w / 2, 5 + i * passo); c.fillText(l, w / 2, 5 + i * passo); }); });
    return Object.assign(dono[qual], {w, h});
  }
  document.fonts?.addEventListener?.('loadingdone', () => { letras++; pintar(); });
  const redondo = x => Math.round(x * dpr) / dpr;
  const clarao = document.createElement('canvas'); { clarao.width = clarao.height = 64; const g = clarao.getContext('2d', {willReadFrequently: true}), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [p, a] of [[0, 1], [.3, .62], [.6, .22], [1, 0]]) r.addColorStop(p, `rgba(230,225,213,${a})`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  // o nome do assunto, com quantos vídeos ele tem no expoente
  function nomeDoGrupo(g, chave, fonte, corpo, n) {
    if (g.letra?.chave === chave) return g.letra; if (vagas <= 0) { falta = true; return g.letra || null; } const w = g.larg + 60, h = corpo * 1.3 + 12;
    peca(g, 'letra', chave, w, h, c => { c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.fillStyle = TINTA; c.strokeStyle = PAPEL; const y = 5 + corpo * .93; c.font = fonte; const meio = c.measureText(g.nome).width / 2; for (const pinta of ['strokeText', 'fillText']) { c.lineWidth = 9; c.font = fonte; c.fillStyle = TINTA; c[pinta](g.nome, w / 2, y); c.textAlign = 'left'; c.font = MONO; c.fillStyle = FRACA; c.lineWidth = 6; c[pinta](n, Math.round(w / 2 + meio + 4), Math.round(y - corpo * .5)); c.textAlign = 'center'; } });
    return Object.assign(g.letra, {w, h});
  }
  function quebrar(txt, max, linhas) {
    const out = []; let l = '';
    for (const p of txt.split(' ')) {
      if (l && ctx.measureText(l + ' ' + p).width > max) { out.push(l); l = p; if (out.length === linhas) { out[linhas - 1] += '…'; return out; } } else l = l ? l + ' ' + p : p;
    }
    out.push(l); return out;
  }
  // etiqueta pequena no canto da capa: posição na fila, ordem no caminho, quantos canais
  function selo(x, y, txt, claro) {
    txt = txt.toUpperCase(); ctx.font = MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; const l = Math.max(18, Math.ceil(ctx.measureText(txt).width) + 10), x0 = redondo(x - l / 2), y0 = redondo(y - 9); ctx.globalAlpha = 1; ctx.fillStyle = TINTA; ctx.fillRect(x0, y0, l, 18); if (!claro) { ctx.fillStyle = PAPEL; ctx.fillRect(x0 + 1, y0 + 1, l - 2, 16); } ctx.fillStyle = claro ? PAPEL : TINTA; ctx.fillText(txt, redondo(x0 + l / 2), y0 + 13);
  }
  // moldura de 1 px, sempre em cima do pixel certo para não borrar
  function moldura(x, y, w, h, folga, cor, traco = 1) { ctx.strokeStyle = cor; ctx.lineWidth = traco; const m = traco * dpr % 2 / 2 / dpr; ctx.strokeRect(redondo(x - w / 2 - folga) + m, redondo(y - h / 2 - folga) + m, redondo(w + folga * 2) - traco, redondo(h + folga * 2) - traco); }
  // a capa parada é de pontos; a cor entra por cima quando ela interessa
  function figura(v, x, y, w, h, forca) {
    if (!v.img) return false; const p = v.cor < .98 && !v.soCor && pontilhada(v, w), c = (v.cor > .02 || v.soCor) && capaPronta(v, w); if (!p && !c) return false;
    if (p) { ctx.globalAlpha = forca; const certo = Math.abs(p.w - w) < 3; ctx.imageSmoothingEnabled = !certo; certo ? ctx.drawImage(p.img, redondo(x - p.w / 2), redondo(y - p.h / 2), p.w, p.h) : ctx.drawImage(p.img, x - w / 2, y - h / 2, w, h); ctx.imageSmoothingEnabled = true; }
    if (c) { ctx.globalAlpha = forca * (p ? v.cor : 1); ctx.drawImage(c, x - w / 2, y - h / 2, w, h); } return true;
  }
  function bola(v, x, y, r, perto) {
    ctx.fillStyle = PAPEL; ctx.beginPath(); ctx.arc(x, y, r + 5, 0, 7); ctx.fill(); if (!figura(v, x, y, r * 2, r * 2, v.a)) { ctx.globalAlpha = v.a; ctx.fillStyle = TENUE; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = v.a; ctx.strokeStyle = perto ? TINTA : FRACA; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r + 4, 0, 7); ctx.stroke(); ctx.globalAlpha = 1;
  }
  let kAntes = 0, mudando = false;
  function desenhar() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, larg, alt);
    const foco = sobre || video, nos = trilho && !filtro && new Set(trilho.nos), acesa = v => filtro ? filtro.has(v) : nos && !sobre && !video ? nos.has(v) : !foco || v === foco || foco.viz.has(v);
    mudando = false; andando = Math.abs(cam.k - kAntes) > cam.k * 1e-4; kAntes = cam.k; const colorida = v => cores || v === foco || v === tocando || foco?.viz.has(v) || nos?.has(v);
    for (const v of vis) { const a = (acesa(v) ? 1 : .16) - v.a, c = (colorida(v) ? 1 : 0) - (v.cor ||= 0); if (Math.abs(a) > .004 || Math.abs(c) > .004) mudando = true; v.a += a * (calmo ? 1 : .22); v.cor += c * (calmo ? 1 : .2); }
    // onde há vídeos a névoa junta: vai numa tela pequena, que a névoa lê
    const e = 1 / BORRAO; hc.setTransform(1, 0, 0, 1, 0, 0); hc.globalCompositeOperation = 'source-over'; hc.clearRect(0, 0, halo.width, halo.height); hc.globalCompositeOperation = 'lighter';
    for (const v of vis) {
      const [x, y] = px(v.x, v.y), r = v.w * cam.k * (v === foco ? 2.6 : 1.9) + 12; if (x + r < 0 || x - r > larg || y + r < 0 || y - r > alt) continue;
      hc.globalAlpha = (v === foco ? .6 : .3) * v.a * v.nasc; hc.drawImage(clarao, (x - r) * e, (y - r) * e, r * 2 * e, r * 2 * e);
    }
    nevoa?.(halo, FORCA); ctx.globalAlpha = 1; ctx.lineWidth = 1;
    for (const f of fios) {
      const {a, b, s} = f, [x1, y1] = px(a.x, a.y), [x2, y2] = px(b.x, b.y); if (Math.max(x1, x2) < 0 || Math.min(x1, x2) > larg || Math.max(y1, y2) < 0 || Math.min(y1, y2) > alt) continue;
      const vivo = foco && (a === foco || b === foco); ctx.strokeStyle = TINTA; ctx.globalAlpha = vivo ? 1 : (.34 + .4 * s) * Math.min(a.a, b.a) * Math.min(a.nasc, b.nasc);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (nos) { // o caminho da ponte, da sequência ou do passeio
      ctx.lineWidth = 1.5; ctx.strokeStyle = SINAL; ctx.beginPath(); let antes = null; for (const v of trilho.nos) { if (!v.vis) continue; const p = px(v.x, v.y); antes ? ctx.lineTo(...p) : ctx.moveTo(...p); antes = v; } ctx.stroke();
    }
    const ordem = foco ? [...vis].sort((a, b) => (a === foco) - (b === foco) || a.a - b.a) : vis;
    for (const v of ordem) {
      const z = v.nasc * (v === foco ? 1.18 : 1), w = v.w * cam.k * z, h = v.h * cam.k * z, [x, y] = px(v.x, v.y); if (x + w < 0 || x - w > larg || y + h < -60 || y - h - 60 > alt) continue;
      if (v.canal) { bola(v, x, y, w / 2, v === foco); continue; }
      if (w < 15) { ctx.globalAlpha = v.a; ctx.fillStyle = TINTA; const e = redondo(Math.max(3, w * .5)); ctx.fillRect(redondo(x - e / 2), redondo(y - e / 2), e, e); ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = PAPEL; ctx.fillRect(x - w / 2 - 4, y - h / 2 - 4, w + 8, h + 8); // o respiro entre a capa e a névoa
      if (v.copias) for (const n of [2, 1]) { ctx.globalAlpha = v.a * (n === 2 ? .45 : .8); const f = Math.max(3, w * .035) * n; ctx.fillStyle = PAPEL; ctx.fillRect(x - w / 2 + f, y - h / 2 - f, w, h); moldura(x + f, y - f, w, h, 0, TINTA); }
      const claro = v.a * (v === foco || v === tocando || nos?.has(v) ? 1 : rolou(v) || v.visto && !v.prog ? .38 : v.prog > .02 ? .75 : 1); if (v.copias) { ctx.globalAlpha = 1; ctx.fillStyle = PAPEL; ctx.fillRect(x - w / 2, y - h / 2, w, h); }
      if (!figura(v, x, y, w, h, claro)) { ctx.globalAlpha = v.a; moldura(x, y, w, h, 0, TENUE); }
      if (v.prog > .02 && !rolou(v)) { ctx.globalAlpha = v.a; const e = w > 90 ? 3 : 2, y0 = redondo(y + h / 2 - e); ctx.fillStyle = PAPEL; ctx.fillRect(x - w / 2, y0 - 1, w, e + 1); ctx.fillStyle = SINAL; ctx.fillRect(x - w / 2, y0, w * v.prog, e); }
      ctx.globalAlpha = 1;
      if (v.crescendo) { ctx.setLineDash([2, 4]); moldura(x, y, w, h, 7, TINTA); ctx.setLineDash([]); }
      if (w > 30 && v.a > .4) { const n = extras.marca(v), t = nos ? trilho.livre ? 0 : trilho.nos.indexOf(v) + 1 : 0, f = extras.posicao(v); if (n) moldura(x, y, w, h, 5, TINTA, 2);
        if (n || t) selo(x - w / 2, y - h / 2, String(n || t), true); else if (f) selo(x - w / 2, y - h / 2, w > 90 ? `Fila ${f}` : String(f)); if (v.copias) selo(x + w / 2, y - h / 2, w > 90 ? `${v.copias.length + 1} canais` : `+${v.copias.length}`); }
      if (v === foco) moldura(x, y, w, h, 5, TINTA); if (v === tocando) { ctx.fillStyle = PAPEL; ctx.beginPath(); ctx.arc(x + w / 2, y - h / 2, 8, 0, 7); ctx.fill(); ctx.fillStyle = SINAL; ctx.beginPath(); ctx.arc(x + w / 2, y - h / 2, 4, 0, 7); ctx.fill(); }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.lineJoin = 'round';
    for (const v of ordem) {
      const w = v.w * cam.k * (v === foco ? 1.18 : 1); if (v === extras.espiado || v !== sobre && (w < (v.canal ? 30 : 104) || v.a < .5)) continue;
      const [x, y] = px(v.x, v.y); if (x < -200 || x > larg + 200 || y < -200 || y > alt + 50) continue;
      if (v !== sobre) {
        const max = Math.max(100, w - w % 24), fonte = `400 15px ${FONTE}`, l = letreiro(v, 'letra', max + '|' + letras + '|' + dpr + '|' + nome(v), () => { ctx.font = fonte; return quebrar(nome(v), max, 2); }, fonte, 16, 5, PAPEL);
        if (l) { ctx.globalAlpha = Math.min(1, v.a); ctx.drawImage(l.img, redondo(x - l.w / 2), redondo(y + v.h * cam.k * (v === foco ? .59 : .5) + (v === foco ? 7 : 2)), l.w, l.h); ctx.globalAlpha = 1; } continue;
      }
      ctx.font = `400 15px ${FONTE}`; const ls = quebrar(nome(v), Math.max(v === sobre ? 190 : 100, w), 2), y0 = y + v.h * cam.k * (v === foco ? .59 : .5) + (v === foco ? 13 : 7);
      if (v === sobre) { const m = Math.max(...ls.map(l => ctx.measureText(l).width)); ctx.fillStyle = PAPEL; ctx.fillRect(x - m / 2 - 8, y0 - 3, m + 16, ls.length * 16 + 8); }
      ctx.fillStyle = TINTA; ctx.globalAlpha = Math.min(1, v.a); ls.forEach((l, i) => ctx.fillText(l, x, y0 + i * 16)); ctx.globalAlpha = 1;
    }
    rotulos = []; const o = Math.max(0, Math.min(1, ((isolado ? 9 : 1.5) - cam.k) / .5)) * (foco || filtro || nos ? .38 : 1);
    if (o > 0) {
      ctx.textBaseline = 'alphabetic'; const corpo = estreito() ? 19 : Math.round(Math.max(20, Math.min(42, 34 * cam.k))), fonte = `400 ${corpo}px ${FONTE}`; ctx.font = fonte;
      const postos = [];
      for (const g of [...grupos].sort((a, b) => b.membros.length - a.membros.length)) {
        const m = g.nome ? g.membros : []; if (!m.length) continue;
        const cx = m.reduce((s, v) => s + v.x, 0) / m.length, topo = Math.min(...m.map(v => v.y - v.h / 2)), pe = Math.max(...m.map(v => v.y + v.h / 2));
        const som = g.nome + corpo + letras; if (g.som !== som) { ctx.font = fonte; g.som = som; g.larg = ctx.measureText(g.nome).width; } const lg = g.larg / 2 / cam.k, at = (corpo + 6) / cam.k, cobre = (y0, y1) => vis.filter(v => Math.abs(v.x - cx) < lg + v.w / 2 && v.y + v.h / 2 > y0 && v.y - v.h / 2 < y1).length;
        const meia = lg * cam.k + 6, bate = y => postos.some(p => Math.abs(p[0] - x) < p[2] + meia && Math.abs(p[1] - y) < corpo + 6), x = px(cx, 0)[0], cima = px(0, topo)[1], pes = px(0, pe)[1] + corpo + 26;
        let y = cobre(topo - at, topo - 1) > cobre(pe + 1, pe + at) ? pes : cima; if (bate(y)) y = y === cima ? pes : cima; if (bate(y)) continue; postos.push([x, y, meia]); if (o > .2) rotulos.push([x, y - 9 - corpo * .35, meia, g, corpo * .6]);
        const n = String(m.length), l = nomeDoGrupo(g, som + '|' + dpr + '|' + n, fonte, corpo, n); ctx.globalAlpha = o; if (l) ctx.drawImage(l.img, redondo(x - l.w / 2), redondo(y - 9 - corpo * .93 - 5), l.w, l.h); ctx.fillStyle = TINTA; if (g === noRotulo) ctx.fillRect(redondo(x - meia + 6), redondo(y - 5), redondo(meia * 2 - 12), 1);
      }
      ctx.globalAlpha = 1;
    }
  }
  function quadro(t) {
    pedido = 0; if (!ativo) return; let mais = false;
    // num monitor de 200 Hz o mapa não precisa de 200 contas por segundo
    if (calor > .02) { mais = true; if (t - ultimoPasso >= 7) { ultimoPasso = t; passo(); } }
    vagas = 14; falta = false;
    for (const v of vis) if (v.nasc < 1) { v.nasc = Math.min(1, v.nasc + .06); mais = true; }
    if (voo) {
      const p = Math.min(1, Math.max(0, t - voo.t0) / voo.ms), e = 1 - (1 - p) ** 3, d = voo.fn();
      cam.k = voo.de.k * (d.k / voo.de.k) ** e; cam.x = voo.de.x + (d.x - voo.de.x) * e; cam.y = voo.de.y + (d.y - voo.de.y) * e;
      if (p >= 1 && calor < .06) voo = null; mais = true;
    }
    desenhar(); if (mais || falta || mudando) pintar();
  }
  function pintar() { if (ativo) pedido ||= requestAnimationFrame(quadro); }
  // com o mapa parado, só a névoa anda, a 10 quadros por segundo. Com vídeo tocando ou a guia escondida, nem ela
  const FORCA = .4; let brisa = 0; const ventar = () => { clearInterval(brisa); brisa = ativo && nevoa && !calmo ? setInterval(() => { if (!pedido && !document.hidden && !tocando) nevoa(null, FORCA); }, 100) : 0; };

  /* ---------- painel ---------- */
  const endereco = id => 'https://www.youtube.com/watch?v=' + id;
  function item(v, txt, clique, semFila) {
    const a = el('a', {className: 'item' + (v.canal ? ' redondo' : ''), href: v.canal ? 'https://www.youtube.com' + v.casa : endereco(v.id), onclick: e => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (extras.escolheu(v)) limparBusca(); else clique(); }}, el('img', {src: capa(v), alt: '', loading: 'lazy'}), el('span', {}, el('b', {textContent: nome(v)}), el('small', {textContent: txt})));
    if (v.canal) return a; a.oncontextmenu = e => { e.preventDefault(); extras.abrirMenu(v, e.clientX, e.clientY, a); }; if (semFila) return a;
    const b = el('button', {className: 'mais1'}), pinta = () => { const n = extras.naFila(v); b.textContent = n ? '✓' : '+'; b.title = n ? 'Tirar da fila' : 'Pôr na fila'; b.setAttribute('aria-label', `${b.title}: ${nome(v)}`); }; b.onclick = () => { extras.alternarFila(v); pinta(); }; pinta(); return el('div', {className: 'par'}, a, b);
  }
  function listarLigados(v, caixa, estado) {
    const viz = [...v.viz].filter(([u]) => u.vis).sort((a, b) => b[1].f - a[1].f), resta = v.fila && faltam(v).length; if (!estado && !viz.length && v.fila) estado = (Filtros.ativos(F()) || escondidos.length) && provados(v, v.fila.filter(u => !passa(u)), parente).length ? 'Achei vídeos do mesmo assunto, mas os seus filtros escondem todos.' : 'Não achei nenhum vídeo que seja mesmo do assunto deste.';
    caixa.replaceChildren(...viz.map(([u, l]) => item(u, `${l.por} · ${u.c}`, () => abrirVideo(u))),
      ...(estado ? [el('p', {className: 'fora', textContent: estado})] : resta ? [el('button', {className: 'acao', textContent: 'Puxar mais', onclick: () => expandir(v, caixa)})] : []));
  }
  async function expandir(v, caixa) {
    listarLigados(v, caixa, v.fila ? '' : 'Procurando parecidos…'); let estado = '';
    try { await buscarParecidos(v); } catch (e) { console.warn('[YouTube em grafo]', e); estado = 'Não consegui buscar os parecidos agora. Feche e abra o vídeo para tentar de novo.'; }
    if (video === v) { dados(v); listarLigados(v, caixa, estado); if (!mexeuDepois) voar(() => enquadrar([v, ...[...v.viz.keys()].filter(u => u.vis)], 2.2, 90), 700); } pintar();
  }
  let mexeuDepois = false;
  /* O player incorporado não funciona dentro do próprio YouTube. Aqui abre a página real do vídeo e deixa só o player à vista. */
  // Só o player pode aparecer e receber clique. Esconder peça por peça não basta: enquanto a página monta, o esqueleto
  // de carregamento e a gaveta do menu ficam numa camada acima da do player e cobrem o vídeo ampliado.
  const SO_O_PLAYER = `html,body{overflow:hidden!important;background:#000!important}
    body :not(#movie_player,#movie_player *){visibility:hidden!important;pointer-events:none!important}
    #movie_player{visibility:visible!important;pointer-events:auto!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:99999!important;border-radius:0!important;background:#000}
    #movie_player .html5-video-container{width:100%!important;height:100%!important}#movie_player video{left:0!important;top:0!important;width:100%!important;height:100%!important;object-fit:contain!important}
    ytd-watch-flexy #below,ytd-watch-flexy #secondary{display:none!important}`; // comentários e recomendados nem chegam a carregar
  function tocador(v) {
    const f = el('iframe', {src: endereco(v.id), allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowFullscreen: true, title: nome(v)}); f.style.opacity = 0;
    // a página refaz a si mesma ao carregar e apaga o estilo, então ele é conferido enquanto o player existir
    // o player só refaz a conta dos botões e menus se o tamanho mudar de fato: tira 1 px e devolve na hora, sem chegar a aparecer
    let tamanho = ''; const remedir = () => { const w = f.contentWindow, p = f.contentDocument?.querySelector('#movie_player'); if (!p) return;
      p.style.setProperty('height', 'calc(100vh - 1px)', 'important'); w.dispatchEvent(new Event('resize')); p.style.removeProperty('height'); w.dispatchEvent(new Event('resize')); };
    let fim = '', batida = Date.now(); const t0 = Date.now(), relogio = setInterval(() => {
      if (!f.isConnected && Date.now() - t0 > 1000) return clearInterval(relogio);
      const d = f.contentDocument; if (d?.location?.pathname !== '/watch' || !d.body) return;
      let novo = false; if (!d.getElementById('grafo-so-player')) { const e = d.createElement('style'); e.id = 'grafo-so-player'; e.textContent = SO_O_PLAYER; d.documentElement.append(e); novo = true;
        d.addEventListener('keydown', e => { if (e.key === 'Escape' && foco && !d.fullscreenElement) ampliar(false); }, true); }
      // no fim, o YouTube pode passar sozinho para o próximo
      // o endereço só vale enquanto o vídeo não foi trocado por dentro (em tela cheia)
      const p = d.querySelector('#movie_player'), anuncio = !!p?.classList.contains('ad-showing'); let id = '', acabou = false; try { if (!anuncio) { id = p?.wrappedJSObject.getVideoData?.().video_id || ''; acabou = p?.wrappedJSObject.getPlayerState?.() === 0; } } catch { /* player ainda montando */ } if (!id && !anuncio && !f.dataset.trocado) id = new URLSearchParams(d.location.search).get('v'); if (f.dataset.trocado && id !== f.dataset.trocado && !f.dataset.pegou) id = ''; else if (id) f.dataset.pegou = 1; if (id && id !== idAgora) { idAgora = id; const c = conhecidos.get(id); bTitulo.textContent = c ? nome(c) : d.title.replace(/^\(\d+\) | - YouTube$/g, ''); if (!c) idAgora = d.title.includes(' - YouTube') ? id : ''; }
      const pronto = d.querySelector('#movie_player video'); if (pronto && (novo || f.style.opacity === '0')) remedir();
      // ao entrar em tela cheia ele às vezes se mede no meio da troca, fica se achando miniatura e espreme o menu da engrenagem
      const agora = `${f.contentWindow.innerWidth}x${f.contentWindow.innerHeight}${!!d.fullscreenElement}${d.querySelector('#movie_player')?.classList.contains('ytp-large-width-mode')}`;
      if (pronto && agora !== tamanho) { tamanho = agora; [0, 400, 1000].forEach(ms => setTimeout(remedir, ms)); }
      if (pronto || Date.now() - t0 > 12000) f.style.opacity = 1;
      const v0 = conhecidos.get(idAgora), passou = (Date.now() - batida) / 1000; batida = Date.now(); if (!pronto || anuncio || !v0) return;
      // depois do fim o YouTube pode esvaziar o vídeo; aí só o estado do player conta que acabou
      if (acabou && v0.prog > .9 && fim !== idAgora && Date.now() - t0 > 3000) { fim = idAgora; return extras.acabou(v0); }
      if (!(pronto.duration > 1) || !isFinite(pronto.duration) || v0.d && Math.abs(pronto.duration - v0.d) > 6) return;
      // havendo próximo, troca um instante antes do fim: depois dele o YouTube começa a contagem para o vídeo que ele escolheu e as duas trocas brigam
      if (pronto.ended || extras.temProximo && !pronto.paused && pronto.duration - pronto.currentTime < .4) { if (fim !== idAgora) { fim = idAgora; extras.acabou(v0); } } else if (!acabou) { fim = ''; if (!pronto.paused) extras.andou(v0, pronto.currentTime / pronto.duration, Math.min(2, passou)); }
    }, 120);
    return f;
  }
  const filme = () => lugar.firstChild?.contentDocument?.querySelector('#movie_player video');
  function tocar(v, porque = '') {
    if (tocando !== v || idAgora !== v.id) {
      const era = tocando, f = lugar.firstChild, d = f?.contentDocument; tocando = v; idAgora = v.id; bTitulo.textContent = nome(v); if (era && era !== v && video === era) painel.querySelector('.tela')?.replaceWith(cartaz(era));
      // com o player já aberto, troca o vídeo por dentro dele: abre bem mais rápido, e em tela cheia recarregar a página sairia dela
      let trocou = false; const p = d?.querySelector('#movie_player'); if (p && (d.fullscreenElement || era && d.querySelector('#movie_player video')?.readyState > 1 && !p.classList.contains('ad-showing'))) try {
        p.wrappedJSObject.loadVideoById(v.id); f.dataset.trocado = v.id; delete f.dataset.pegou; trocou = true;
        // se em 4 s ele não pegou o vídeo novo, abre a página dele como antes
        if (!d.fullscreenElement) setTimeout(() => { if (tocando === v && f.isConnected && f.dataset.trocado === v.id && !f.dataset.pegou && !p.classList.contains('ad-showing')) lugar.replaceChildren(tocador(v)); }, 4000);
      } catch (e) { console.warn('[YouTube em grafo]', e); }
      if (!trocou) lugar.replaceChildren(tocador(v)); prepararLink(); extras.comecou(v, porque);
    }
    if (video === v) painel.querySelector('.tela')?.replaceWith(el('div', {className: 'tela presa'})); player(); pintar();
  }
  function parar() {
    const era = tocando; tocando = null; foco = false; lugar.replaceChildren(); player(); if (era && video === era) painel.querySelector('.tela').replaceWith(cartaz(era)); if (era) extras.parou();
  }
  function player() {
    toca.hidden = !tocando; toca.dataset.modo = foco ? 'foco' : video === tocando ? 'painel' : 'mini'; bAmplia.textContent = foco ? 'Voltar ao mapa' : 'Ampliar'; for (const e of raiz.children) e.inert = extras.folhaAberta ? e !== extras.folha : foco && e !== toca;
    raiz.classList.toggle('comMini', !!tocando && toca.dataset.modo === 'mini'); const b = painel.querySelector('#fechar'); if (b) b.textContent = tocando && video === tocando ? 'Minimizar' : 'Fechar';
  }
  function ampliar(sim) { foco = sim && !!tocando; player(); if (foco) bAmplia.focus({preventScroll: true}); }
  // em outra guia o vídeo continua de onde estava, e o daqui pausa para não tocar em dobro
  function paraOutraGuia(a, id) {
    const meu = () => tocando && (id ? tocando.id === id && idAgora === id : true), por = () => { const f = meu() && filme(), s = f && !f.closest('.ad-showing') ? Math.floor(f.currentTime) : 0; /* no anúncio o tempo é o do anúncio */ a.href = endereco(id || idAgora || tocando.id) + (s > 5 ? `&t=${s}s` : ''); };
    a.onpointerdown = a.onfocus = por; a.onclick = a.onauxclick = e => { if (e.button < 2 && meu()) filme()?.pause(); }; por(); return a;
  }
  const cartaz = v => {
    const tv = el('button', {className: 'tela', 'aria-label': 'Assistir ' + nome(v), onclick: () => tocar(v)}, el('span', {textContent: v.dur ? 'Assistir ' + v.dur : 'Assistir'})); tv.style.backgroundImage = `url(${capa(v, 'hqdefault')})`; return tv;
  };
  const prepararLink = () => paraOutraGuia(linkGuia);
  const VISTAS = 5;
  function resumir(v, tudo = false) {
    const c = painel.querySelector('#resumo'), r = v.resumo; if (!c) return; c.setAttribute('aria-busy', !r);
    if (!r) { c.replaceChildren(el('p', {className: 'espera', textContent: 'Lendo do que se trata…'})); return; }
    const partes = r.partes || [], resta = partes.length - VISTAS, mostra = tudo || resta < 2 ? partes : partes.slice(0, VISTAS), foco = tudo && raiz.contains(c);
    c.replaceChildren(...(r.texto ? [el('p', {textContent: r.texto}), el('small', {textContent: r.fonte})] : partes.length ? [] : [el('p', {className: 'espera', textContent: 'O autor não descreveu este vídeo.'})]),
      ...(partes.length ? [el('h3', {textContent: 'Passa por'}), el('ul', {tabIndex: -1}, ...mostra.map(p => el('li', {textContent: p}))), ...(mostra.length < partes.length ? [el('button', {className: 'mais', textContent: `Ver mais ${resta} partes`, onclick: () => resumir(v, true)})] : [])] : []));
    if (foco) c.querySelector('ul')?.focus({preventScroll: true});
  }
  function abrirVideo(v) {
    if (canais && !v.canal) verCanais(false); extras.espiar(null); if (video && video !== v) fecharVideo(); if (larg < 1200 && gaveta) abrirGaveta('');
    if (v.canal) { video = v; sobre = null; filtro = null; mexeuDepois = false; raiz.classList.add('aberto'); dica.style.opacity = 0; painel.hidden = false; painel.scrollTop = 0; painel.replaceChildren(...extras.painelDoCanal(v)); player(); return voar(() => enquadrar([v, ...v.viz.keys()], 1.8, 90), 700); }
    if (!v.on) { const pai = vis.find(u => u.viz.has(v)) || vis[0]; v.g ||= pai?.g || novoGrupo([v]); mostrar(v, (pai?.x || 0) + 40, (pai?.y || 0) + 40); ligarAoMapa(v, 3); contar(); calor = Math.max(calor, .4); }
    video = v; sobre = null; filtro = null; mexeuDepois = false; if (!v.vis) { refazerVisiveis(); contar(); } raiz.classList.add('aberto'); dica.style.opacity = 0; painel.hidden = false; painel.scrollTop = 0;
    const tv = tocando === v ? el('div', {className: 'tela presa'}) : cartaz(v);
    const bGostei = el('button', {className: 'acao', textContent: 'Gostei', title: 'Mais vídeos como este, aqui e no YouTube', onclick: () => votar(v, 1)}), bMenos = el('button', {className: 'acao', textContent: 'Menos como este', title: 'Tira este e os quase iguais, e avisa o YouTube', onclick: () => votar(v, -1)}); pintarVoto = () => { bGostei.setAttribute('aria-pressed', voto(v) > 0); bMenos.setAttribute('aria-pressed', voto(v) < 0); }; pintarVoto();
    const caixa = el('div', {className: 'itens'}), bGuarda = el('button', {className: 'acao', onclick: () => { guardar(v); pintaGuarda(); }}), bEspera = el('button', {className: 'acao', textContent: extras.naFila(v) ? 'Na fila' : 'Pôr na fila', onclick: () => { extras.alternarFila(v); bEspera.textContent = extras.naFila(v) ? 'Na fila' : 'Pôr na fila'; }}), bOutras = el('button', {className: 'acao', textContent: 'Mais', 'aria-haspopup': 'menu', onclick: () => { const r = bOutras.getBoundingClientRect(); extras.abrirMenu(v, r.left, r.bottom + 6, bOutras); }}), pintaGuarda = () => { const s = salvos.has(v.id); bGuarda.textContent = s ? 'Guardado' : 'Guardar'; bGuarda.setAttribute('aria-pressed', s); }; pintaGuarda();
    painel.replaceChildren(tv, el('div', {className: 'info'}, el('h1', {textContent: nome(v)}), el('p', {id: 'dados'}),
      el('div', {className: 'acoes'}, el('button', {className: 'acao', textContent: 'Ampliar', onclick: () => { tocar(v); ampliar(true); }}), paraOutraGuia(el('a', {className: 'acao', target: '_blank', rel: 'noopener', textContent: 'Abrir em outra guia'}), v.id), bGuarda, bEspera, bOutras, el('button', {id: 'fechar', className: 'acao', textContent: 'Fechar', onclick: fecharVideo})),
      el('div', {className: 'acoes voto', role: 'group', 'aria-label': 'O seu gosto'}, bGostei, bMenos),
      el('section', {id: 'resumo', 'aria-label': 'Resumo do vídeo'}), ...(v.copias ? [el('h2', {textContent: 'A mesma notícia em outros canais'}), el('div', {className: 'copias'}, ...v.copias.map(u => item(u, u.c, () => abrirVideo(u))))] : []), el('h2', {textContent: 'Ligado a'})), caixa); dados(v); resumir(v); player();
    voar(() => enquadrar([v, ...[...v.viz.keys()].filter(u => u.vis)], 2.2, 90), 700);
    if (v.fila) listarLigados(v, caixa); else expandir(v, caixa);
  }
  const HA = /,?[^,]*(?<!\p{L})(há|ago|hace|atrás)(?!\p{L}).*$/iu; // “há 2 anos”: \b não enxerga letra com acento
  const quando = v => { const exata = v.pub && v.pub[0] === v.pub[1]; return exata ? new Date(v.pub[0]).toLocaleDateString('pt-BR', {day: 'numeric', month: 'long', year: 'numeric'}) : v.quando || HA.exec(v.meta || '')?.[0].replace(/^,/, '').trim() || ''; };
  function dados(v) {
    const h = painel.querySelector('h1'), p = painel.querySelector('#dados'), exata = v.pub && v.pub[0] === v.pub[1]; if (h) h.textContent = nome(v); if (p) p.textContent = [v.c, exata ? v.meta.replace(HA, '') : v.meta, exata && new Date(v.pub[0]).toLocaleDateString('pt-BR', {day: 'numeric', month: 'long', year: 'numeric'})].filter(Boolean).join(', ');
  }
  function fecharVideo() { const era = video; video = null; if (era) { Filtros.idiomas(V); if (!passa(era)) { refazerVisiveis(); contar(); semNada(); } } painel.hidden = true; painel.replaceChildren(); raiz.classList.remove('aberto'); player(); pintar(); }

  /* ---------- busca ---------- */
  function filtrar() {
    const s = Sentido.semAcento(q.value.trim()); if (!s) { filtro = null; achados.hidden = true; return pintar(); }
    const r = vis.filter(v => s.split(/\s+/).every(p => Sentido.semAcento(v.t + ' ' + (v.orig || '') + ' ' + v.c + ' ' + v.g.nome + ' ' + (v.det?.tags.join(' ') || '')).includes(p))); filtro = new Set(r); achados.hidden = false;
    achados.replaceChildren(el('button', {className: 'fora', textContent: `Buscar “${q.value.trim()}” no YouTube`, onclick: () => buscarFora(q.value.trim())}), ...r.slice(0, 6).map(v => item(v, v.c, () => { limparBusca(); abrirVideo(v); }))); pintar();
  }
  function limparBusca() { q.value = ''; q.blur(); filtro = null; achados.hidden = true; pintar(); }
  async function buscarFora(s) {
    if (!s) return; achados.hidden = false; achados.replaceChildren(el('p', {className: 'fora', textContent: 'Buscando no YouTube…'}));
    try {
      await carregarModelo(); const l = (await YouTube.buscar(s)).slice(0, 10);
      if (!l.length) { achados.replaceChildren(el('p', {className: 'fora', textContent: 'O YouTube não achou vídeos para isso.'})); return; }
      soVideos(); conhecer(l); const r = l.map(d => conhecidos.get(d.id)); r.forEach(v => v.buscado = true); trazer(r, s);
      limparBusca(); fecharVideo(); semNada(); const r2 = r.filter(v => v.vis); mexeu = true; if (r2.length) voar(() => enquadrar(r2, 1.6, 110), 800);
      else { achados.hidden = false; achados.replaceChildren(el('p', {className: 'fora', textContent: `Achei ${r.length} vídeos, mas os seus filtros escondem todos.`})); }
    } catch (e) { console.warn('[YouTube em grafo]', e); achados.replaceChildren(el('p', {className: 'fora', textContent: 'A busca falhou. Confira a internet e tente de novo.'})); }
  }
  q.oninput = q.onfocus = filtrar;
  // com filtro ligado, uma puxada quase não rende: insiste até entrarem uns vídeos que passem
  bMais.onclick = async () => {
    const vez = ++puxando, meta = vis.length + (Filtros.ativos(F()) ? 8 : 1), texto = (b, t, d) => { b.textContent = t; b.disabled = d; }; let parado = 0, tinha = tudo.length;
    texto(bMais, 'Puxando…', true); texto(filtros.bPuxa, 'Procurando…', true);
    for (let i = 0; i < 6 && vis.length < meta && parado < 2 && ativo && vez === puxando; i++) { maisDaHome(); await new Promise(k => setTimeout(k, 1800)); parado = tudo.length === tinha ? parado + 1 : 0; tinha = tudo.length; }
    if (vez === puxando) { texto(bMais, 'Mais da home', false); texto(filtros.bPuxa, parado > 1 ? 'A home não tem mais vídeos' : 'Procurar mais na home', false); }
  };

  /* As teclas não podem vazar para os atalhos do YouTube. Digitar continua funcionando. */
  const teclas = e => {
    if (!ativo) return; e.stopImmediatePropagation(); if (e.type !== 'keydown') return; const naBusca = sombra.activeElement === q, escrevendo = sombra.activeElement?.localName === 'input';
    if (extras.tecla(e, sombra.activeElement)) return;
    if (e.key === 'Escape') { e.preventDefault(); if (foco) ampliar(false); else if (extras.escapar()) return; else if (naBusca || !achados.hidden) limparBusca(); else if (gaveta) { const b = gavetas[gaveta][1]; if (gaveta === 'achado') sairDoTrilho(); abrirGaveta(''); b?.focus(); } else if (video) fecharVideo(); else if (trilho) sairDoTrilho(); else if (isolado) isolar(''); }
    else if (e.key === 'Enter' && naBusca && !e.isComposing) { e.preventDefault(); buscarFora(q.value.trim()); }
    else if (e.key === '/' && !escrevendo) { e.preventDefault(); q.focus(); }
  };
  for (const t of ['keydown', 'keyup', 'keypress']) addEventListener(t, teclas, true);

  /* ---------- mouse e toque ---------- */
  const dedos = new Map(); let pega = null, andou = 0, pinca = 0;
  function alvo(x, y) { const [mx, my] = mundo(x, y), f = 5 / cam.k; for (let i = vis.length - 1; i >= 0; i--) { const v = vis[i]; if (Math.abs(mx - v.x) < v.w / 2 + f && Math.abs(my - v.y) < v.h / 2 + f) return v; } return null; }
  let noRotulo = null; const noNome = (x, y) => !canais && !isolado && rotulos.find(r => r[3].nome && Math.abs(x - r[0]) < r[2] && Math.abs(y - r[1]) < r[4])?.[3] || null;
  tela.onpointerdown = e => {
    extras.espiar(null); if (e.button) return; mexeu = true; tela.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (q.value || !achados.hidden) limparBusca(); q.blur();
    if (dedos.size === 1) { pega = alvo(e.clientX, e.clientY); andou = 0; } else { if (pega) pega.preso = false; pega = null; andou = 99; pinca = 0; }
  };
  tela.onpointermove = e => {
    const d = dedos.get(e.pointerId);
    if (!d) { if (e.pointerType !== 'mouse') return; const s = alvo(e.clientX, e.clientY), r = s ? null : noNome(e.clientX, e.clientY); if (s !== sobre || r !== noRotulo) { if (s !== sobre) extras.espiar(s); sobre = s; noRotulo = r; tela.classList.toggle('mao', !!(s || r)); pintar(); } return; }
    const dx = e.clientX - d[0], dy = e.clientY - d[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (dedos.size === 2) { const [a, b] = [...dedos.values()], z = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinca) zoomEm((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z / pinca); pinca = z; return; }
    andou += Math.hypot(dx, dy); if (andou < 5) return; tela.classList.add('puxa'); voo = null; mexeuDepois = true;
    if (pega) { pega.preso = true; [pega.x, pega.y] = mundo(e.clientX, e.clientY); calor = Math.max(calor, .25); } else { cam.x -= dx / cam.k; cam.y -= dy / cam.k; } pintar();
  };
  tela.onpointerup = tela.onpointercancel = e => {
    if (!dedos.delete(e.pointerId)) return; tela.classList.remove('puxa'); pinca = 0; if (pega) pega.preso = false;
    if (andou < 5 && e.type === 'pointerup') { const r = !pega && noNome(e.clientX, e.clientY); if (pega) { if (extras.escolheu(pega)) { /* escolhendo para a ponte ou comparar */ } else if ((e.ctrlKey || e.metaKey) && !pega.canal) emOutraGuia(pega); else if (e.shiftKey && !pega.canal) extras.alternarFila(pega); else abrirVideo(pega); } else if (video) fecharVideo(); else if (r) isolar(r.mae || r.nome); else if (estreito() && gaveta) abrirGaveta(''); } pega = null;
  };
  const emOutraGuia = v => browser.runtime.sendMessage({guia: v.id}).catch(e => console.warn('[YouTube em grafo]', e));
  tela.onmousedown = e => { if (e.button === 1) e.preventDefault(); }; // sem a rolagem automática do botão do meio
  tela.onauxclick = e => { const v = e.button === 1 && alvo(e.clientX, e.clientY); if (v && !v.canal) { e.preventDefault(); emOutraGuia(v); } };
  tela.oncontextmenu = e => { const v = alvo(e.clientX, e.clientY); if (v && !v.canal) { e.preventDefault(); extras.abrirMenu(v, e.clientX, e.clientY); } };
  tela.onpointerleave = () => { extras.espiar(null); if (sobre) { sobre = null; pintar(); } };
  tela.addEventListener('wheel', e => { e.preventDefault(); extras.espiar(null); mexeuDepois = true; zoomEm(e.clientX, e.clientY, Math.exp(-e.deltaY * (e.ctrlKey ? .01 : e.deltaMode ? .05 : .0014))); }, {passive: false});
  function medir() { dpr = Math.min(2, devicePixelRatio || 1); larg = innerWidth; alt = innerHeight; tela.width = larg * dpr; tela.height = alt * dpr; halo.width = Math.ceil(larg / BORRAO); halo.height = Math.ceil(alt / BORRAO); ceu.width = Math.ceil(larg / PONTO); ceu.height = Math.ceil(alt / PONTO); if (vis.length && !mexeu) Object.assign(cam, enquadrar(vis)); pintar(); }
  addEventListener('resize', () => ativo && medir());

  const extras = Extras.criar({el, item, nome, raiz, sombra, painel, abas, faixa: modoMapa, gavetas, calmo, dizer, PAUSADO, conhecidos, conhecer, conferir, cam, px, area, capa, quando, retrato, temaDe, copia, brotos, daHome, F, guardarNoNavegador, carregarModelo, lerPagina, buscarParecidos, candidatosDe: async v => v.fila ||= await candidatos(v), passaFiltro: v => passa.filtro(v), salvo: v => salvos.has(v.id),
    ligar, trazer, soVideos, separar, guardar, votar, voto, parente, detalhar, preparar: () => Sentido.preparar(V), guardados: () => [...salvos.values()], visto: id => progresso[id] || 0, gostados: () => [...votos.values()].filter(x => x.n > 0).map(x => conhecidos.get(x.v.id) || (conhecer([x.v]), conhecidos.get(x.v.id))), esconderCanal, emOutraGuia, crescer, recolher, lembrarProgresso, isolar, verCanais, usarOrigem, abrirGaveta, abrirVideo, fecharVideo, tocar, player, voar, enquadrar, pintar,
    get vis() { return vis; }, get videos() { return (canais || {tudo}).tudo; }, get video() { return video; }, get tocando() { return tocando; }, get gaveta() { return gaveta; }, get isolado() { return isolado; }, get origem() { return origem; }, get canais() { return !!canais; }, get trilho() { return trilho; }, set trilho(t) { trilho = t; extras.mudou(); }, set mexeu(m) { mexeu = m; }});
  return {
    get aberto() { return ativo; }, receber,
    abrir() { if (ativo) return; ativo = true; pedir(); document.documentElement.append(casa); medir(); ventar(); Letras.carregar().then(() => { letras++; pintar(); }); carregarModelo(); },
    fechar() { ativo = false; ventar(); extras.espiar(null); parar(); fecharVideo(); limparBusca(); casa.remove(); },
    vazio() { if (!montado) avisar('Sua home não mostrou nenhum vídeo. Se você não entrou na conta, entre pelo YouTube normal. Também dá para buscar um assunto aqui em cima.', true); },
    _estado: () => ({vis, grupos, fios, video, cam, px, sombra, abrirVideo, buscarFora, conhecidos})
  };
}
return {criar};
})();
