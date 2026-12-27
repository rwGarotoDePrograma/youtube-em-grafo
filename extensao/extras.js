/* O que dá para fazer com o mapa: fila, passeio, ponte, comparar, tempo livre, por onde começar, outro lado, fora da bolha, origens e o mês.
   Recebe do grafo o que precisa (g) e cuida das próprias caixas. As contas ficam em ideias.js. */
var Extras = (() => {
function criar(g) {
  const {el, nome, raiz, dizer} = g, MINUTO = 60, agora = () => Date.now(), curto = (s, n = 48) => s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s;
  const FALHA = e => { console.warn('[YouTube em grafo]', e); return e?.pausa ? g.PAUSADO : 'O YouTube não respondeu. Confira a internet e tente de novo.'; };
  const botao = (txt, faz, extra = {}) => el('button', {className: 'acao', textContent: txt, onclick: faz, ...extra});
  const bloco = (t, ...f) => el('fieldset', {}, el('legend', {textContent: t}), ...f), linha = (...f) => el('div', {className: 'fichas'}, ...f), nota = t => el('p', {className: 'nota', textContent: t});
  const gaveta = (id, rotulo) => el('section', {id, className: 'gaveta', hidden: true, 'aria-label': rotulo});
  // fichas reaproveitadas pelo valor: recriar no meio de um clique faria o clique sumir
  function fichas(onde, opcoes) {
    const tem = new Map([...onde.children].map(b => [b.valor, b]));
    const novas = opcoes.map(o => { let b = tem.get(o.valor); if (!b) { b = el('button', {className: 'ficha'}, o.txt, el('small')); b.valor = o.valor; } b.onclick = o.faz; b.lastChild.textContent = o.n ?? ''; b.lastChild.hidden = o.n === undefined; b.setAttribute('aria-pressed', !!o.ligado); return b; });
    for (const b of [...onde.children]) if (!novas.includes(b)) b.remove(); novas.forEach((b, i) => { if (onde.children[i] !== b) onde.insertBefore(b, onde.children[i] || null); });
  }

  /* ---------- fila ---------- */
  let fila = [], ordem = new Map();
  const bFila = el('button', {className: 'aba', textContent: 'Fila', 'aria-expanded': 'false', onclick: () => g.abrirGaveta(g.gaveta === 'fila' ? '' : 'fila')}), cFila = gaveta('fila', 'Fila');
  const naFila = v => ordem.has(v.id), vivo = d => g.conhecidos.get(d.id) || (g.conhecer([d]), g.conhecidos.get(d.id));
  function gravarFila() { ordem = new Map(fila.map((d, i) => [d.id, i + 1])); g.guardarNoNavegador({fila}); mudou(); g.pintar(); }
  function porNaFila(vs, frente = false) { const l = [vs].flat().filter(v => !v.canal && !naFila(v) || frente), ids = new Set(l.map(v => v.id)); fila = frente ? [...l.map(g.retrato), ...fila.filter(d => !ids.has(d.id))] : [...fila, ...l.map(g.retrato)]; gravarFila(); return l.length; }
  function tirarDaFila(v) { fila = fila.filter(d => d.id !== v.id); gravarFila(); }
  const alternarFila = v => { if (naFila(v)) { tirarDaFila(v); dizer('Tirei da fila.'); } else { porNaFila(v); dizer(fila.length === 1 ? 'Na fila. É o primeiro.' : `Na fila, na posição ${fila.length}.`); } };
  function tocarFila(i = 0) { const d = fila[i]; if (!d) return; if (passeio) pararPasseio(); g.tocar(vivo(d), 'fila'); }
  function desenharFila() {
    const soma = fila.reduce((s, d) => s + (d.d || 0), 0), t = g.tocando, move = (i, n) => { const [d] = fila.splice(i, 1); fila.splice(i + n, 0, d); gravarFila(); cFila.querySelectorAll('.passo')[i + n]?.querySelector(n < 0 ? '.sobe' : '.desce')?.focus(); };
    cFila.replaceChildren(topo('Fila', fila.length ? `${fila.length} ${fila.length > 1 ? 'vídeos' : 'vídeo'}, ${Ideias.relogio(soma)}` : ''),
      ...(t ? [el('p', {className: 'nota', textContent: 'Tocando agora: ' + nome(t)})] : []),
      ...(fila.length ? [el('div', {className: 'acoes'}, botao(t ? 'Ir para o próximo' : 'Tocar', () => tocarFila(0)), botao('Esvaziar', () => { fila = []; gravarFila(); })),
        el('ol', {className: 'passos'}, ...fila.map((d, i) => { const v = vivo(d); return el('li', {className: 'passo'}, g.item(v, [v.dur, v.c].filter(Boolean).join(' · '), () => g.abrirVideo(v), true), el('div', {className: 'mexe'}, el('button', {className: 'sobe', textContent: '↑', disabled: !i, 'aria-label': 'Subir ' + nome(v), onclick: () => move(i, -1)}), el('button', {className: 'desce', textContent: '↓', disabled: i === fila.length - 1, 'aria-label': 'Descer ' + nome(v), onclick: () => move(i, 1)}), el('button', {textContent: '×', 'aria-label': 'Tirar da fila: ' + nome(v), onclick: () => tirarDaFila(v)}))); }))]
        : [nota('Vazia. Para jogar um vídeo aqui, use o + das listas ou o botão direito em cima dele no mapa. Quando um acaba, o próximo começa sozinho.')]));
  }
  const topo = (t, sub, fecha = () => g.abrirGaveta('')) => el('div', {className: 'topo'}, el('div', {}, el('h2', {textContent: t}), ...(sub ? [el('small', {textContent: sub})] : [])), el('button', {className: 'fecha', textContent: '×', 'aria-label': 'Fechar ' + t, onclick: fecha}));

  /* ---------- resultado: a lista que explica o que apareceu no mapa ---------- */
  const cAchado = gaveta('achado', 'Resultado'); let vez = 0;
  const sairDoResultado = () => { vez++; g.trilho = null; g.abrirGaveta(''); };
  function resultado({titulo, sub, notas = [], blocos = [], acoes = []}) {
    cAchado.replaceChildren(topo(titulo, sub, sairDoResultado), ...notas.map(nota), ...(acoes.length ? [el('div', {className: 'acoes'}, ...acoes)] : []),
      ...blocos.filter(b => b.videos.length).flatMap(b => [...(b.nome ? [el('h3', {textContent: b.nome})] : []), ...(b.nota ? [nota(b.nota)] : []), ...b.videos.map(([v, txt]) => g.item(v, txt, () => g.abrirVideo(v)))])); cAchado.scrollTop = 0; g.abrirGaveta('achado');
  }
  // cada busca demorada mostra que começou e desiste em silêncio se outra começar no lugar
  async function procurar(titulo, txt, faz) {
    const meu = ++vez, valeAinda = () => meu === vez; g.trilho = null; resultado({titulo, notas: [txt]});
    try { await g.carregarModelo(); await faz(valeAinda); } catch (e) { if (valeAinda()) resultado({titulo, notas: [FALHA(e)]}); }
  }
  const trilhar = (titulo, nos, folga = 110) => { g.trilho = {titulo, nos}; g.fecharVideo(); g.voar(() => g.enquadrar(nos.filter(v => v.vis), 1.5, folga), 800); g.pintar(); };

  /* ---------- tenho X minutos ---------- */
  const evitar = new Set();
  function tenho(min) {
    min = Math.round(min); if (!(min >= 3)) return dizer('Digite quantos minutos você tem, a partir de 3.'); g.soVideos(true);
    const afins = (a, b) => a.viz.get(b)?.f || Sentido.laco(a, b)?.f || 0, seq = Ideias.sequencia(g.vis, min, afins, evitar), soma = seq.reduce((s, v) => s + v.d, 0), t = `${min} minutos`;
    if (!seq.length) return resultado({titulo: t, notas: [`Nenhum vídeo do mapa cabe em ${min} minutos. Puxe mais da home ou limpe os filtros.`]});
    evitar.add(seq.map(v => v.id).sort().join()); if (evitar.size > 40) evitar.clear();
    resultado({titulo: t, sub: `${seq.length} ${seq.length > 1 ? 'vídeos' : 'vídeo'}, ${Ideias.relogio(soma)}`, notas: soma < min * MINUTO * .75 ? ['Não deu para encher o tempo com o que está no mapa agora.'] : [], acoes: [botao('Tocar em sequência', () => { porNaFila(seq, true); tocarFila(0); }), botao('Outra combinação', () => tenho(min))], blocos: [{videos: seq.map((v, i) => [v, `${i + 1}. ${v.dur} · ${v.c}`])}]});
    trilhar(t, seq);
  }

  /* ---------- buscas que trazem vídeos novos ---------- */
  const ingles = v => v ? v.lang === 'en' : g.F().idiomas.length === 1 && g.F().idiomas[0] === 'en';
  async function passam(lista, n) { // conhece os vídeos e, se houver filtro de idioma, confere os primeiros antes de mostrar
    g.conhecer(lista); let l = [...new Set(lista.map(d => g.conhecidos.get(d.id)))]; if (g.F().idiomas.length) { await Promise.all(l.slice(0, n).map(v => g.conferir(v, true))); Filtros.idiomas(l); } return l.filter(v => g.passaFiltro(v));
  }
  const buscas = async qs => { const r = await Promise.allSettled(qs.map(q => YouTube.buscar(q))); if (r.every(x => !x.value)) throw r[0].reason; return r.map(x => x.value || []); };
  const intercala = ls => { const r = [], ja = new Set(); for (let i = 0; i < Math.max(...ls.map(l => l.length)); i++) for (const l of ls) if (l[i] && !ja.has(l[i].id)) { ja.add(l[i].id); r.push(l[i]); } return r; };

  /* O que diz do seu gosto, do sinal mais forte para o mais fraco: o que você marcou, guardou, assistiu, os canais que segue e, só como apoio, a home.
     canais = os que você já conhece e por isso não são descoberta. */
  let trouxe = new Set(), segue = null; const partiu = new Set();
  // descobre em que idioma cada um foi feito de verdade: título traduzido engana. Quem demora demais fica sem idioma
  const sabeLingua = async (l, ms = 9000) => { await Promise.race([Promise.all(l.map(v => g.conferir(v, true))), new Promise(r => setTimeout(r, ms))]); Filtros.idiomas([...new Set(l)]); };
  async function perfil() {
    if (YouTube.logado()) await Promise.all([agora() - leu > 30 * MINUTO * 1000 && lerHistorico(), segue || YouTube.inscricoes().then(l => segue = l)].map(p => Promise.resolve(p).catch(e => console.warn('[YouTube em grafo] gosto', e))));
    /* Os votos e os guardados são do navegador, não do canal aberto. Quem diz o idioma é o que esse canal assiste, segue e recebe;
       sem conta, vale o que foi marcado e assistido por aqui. */
    const daConta = [], junta = (l, w) => { l = l.filter(d => d?.t && d.id).slice(0, 24); g.conhecer(l); for (const d of l) daConta.push([g.conhecidos.get(d.id), w]); };
    junta(noHistorico, 1); junta(segue || [], .5); if (noHistorico.length < 5 && !YouTube.logado()) { junta(g.gostados(), 1.5); junta(g.guardados(), 1); junta(Object.values(meses[Ideias.chaveMes(agora())] || {}).sort((a, b) => b.dia - a.dia), 1); } if (daConta.length < 6) junta([...g.daHome.values()], .2);
    const m = new Map(), canais = new Set(), poe = (d, w, de) => { if (!d?.t || d.canal) return; g.conhecer([d]); const v = g.conhecidos.get(d.id), x = m.get(v); canais.add(v.c); if (g.voto(v) >= 0 && (!x || x.w < w)) m.set(v, {v, w, de}); };
    for (const v of g.gostados()) poe(v, 3, 'você gostou de');
    for (const d of g.guardados()) poe(d, 2, 'você guardou');
    // aberto e largado no começo não é gosto
    const vistos = Object.keys(meses).sort().slice(-3).flatMap(k => Object.values(meses[k])).sort((a, b) => b.dia - a.dia), parte = d => Math.max(g.visto(d.id), d.prog || 0, d.d ? (d.seg || 0) / d.d : 0);
    for (const d of vistos) { canais.add(d.c); if (m.size < 90) { const p = parte(d); if (p >= .3) poe(d, 1 + Math.min(1, p) * .6, 'você viu'); } }
    for (const d of (segue || []).slice(0, 30)) poe(d, .7, 'você segue o canal de');
    const fortes = m.size; for (const d of g.daHome.values()) { canais.add(d.c); if (m.size < 130 && !d.pilha) poe(d, .3, 'a sua home tem'); }
    const marcados = g.F().idiomas, so = marcados.length ? [] : daConta; let gosto = [...m.values()];
    await sabeLingua([...so.map(x => x[0]), ...gosto.filter(x => x.w >= .7).slice(0, 40).map(x => x.v)]); const linguas = marcados.length ? new Set(marcados) : Ideias.linguasDe(so.map(([v, w]) => ({lang: v.lang, w})));
    if (linguas.size) gosto = gosto.filter(x => linguas.has(x.v.lang)); // o que é de outro idioma também não serve de ponto de partida
    return {gosto, canais, fortes, linguas};
  }
  const doGosto = () => procurar('Do seu gosto', 'Vendo do que você gosta e procurando canais que combinam…', async vale => {
    g.soVideos(); const {gosto, canais, fortes, linguas} = await perfil(); if (!vale()) return; g.preparar(); const de = Ideias.sementes(gosto, Sentido, partiu);
    if (!de.length) return resultado({titulo: 'Do seu gosto', notas: ['Ainda não sei do que você gosta. Marque “Gostei” em alguns vídeos e tente de novo.']});
    const vieram = await Promise.allSettled(de.map(x => g.candidatosDe(x.v))); if (vieram.every(r => r.reason)) throw vieram[0].reason; if (!vale()) return;
    const ligados = async (x, l) => { const r = (await passam(l || [], 20)).filter(u => u !== x.v && !u.on && !u.visto && !canais.has(u.c)).map(u => [u, g.parente(x.v, u)]).filter(p => p[1]).sort((a, b) => b[1].f - a[1].f); return r; };
    // o título engana: antes de escolher, lê o que os melhores contam de si
    const antes = await Promise.all(de.map((x, i) => ligados(x, vieram[i].value))); if (linguas.size) { await sabeLingua(antes.flatMap(l => l.slice(0, 14).map(p => p[0]))); antes.forEach((l, i) => antes[i] = l.filter(p => linguas.has(p[0].lang))); if (!vale()) return; }
    await Promise.race([Promise.all(de.flatMap((x, i) => [x.v, ...antes[i].slice(0, 7).map(p => p[0])]).map(v => g.detalhar(v, true))), new Promise(r => setTimeout(r, 7000))]); if (!vale()) return; g.preparar();
    const achados = await Promise.all(de.map(async (x, i) => [x, await ligados(x, vieram[i].value)])); if (!vale()) return; const r = Ideias.descobertas(achados, gosto, Sentido, {canais, linguas, copia: g.copia, por: de.length > 2 ? 4 : 6}), blocos = [];
    de.forEach(x => partiu.add(x.v.id));
    for (const [i, {semente: x, videos}] of r.entries()) {
      const l = videos.map(o => o.v); if (x.v.on && x.v.vis) { g.trazer(l, '', null, x.v); videos.forEach(o => g.ligar(x.v, o.v, o.k)); } else g.trazer(l, curto(nome(x.v), 26), i / r.length * Math.PI * 2 + .5);
      blocos.push({nome: `Porque ${x.de} “${curto(nome(x.v), 44)}”`, videos: videos.filter(o => o.v.vis).map(o => [o.v, `${o.outros.length > 1 ? `Combina com mais ${o.outros.length} do seu gosto` : o.k.por} · ${o.v.c}`])});
    }
    const todos = blocos.flatMap(b => b.videos.map(x => x[0])); if (!todos.length) return resultado({titulo: 'Do seu gosto', notas: ['Desta vez não achei nada que combinasse de verdade com você, então não partiu nada. Tente de novo: ele parte de outros vídeos.' + (linguas.size ? ` Procurei só em ${[...linguas].map(x => (Filtros.NOMES[x] || x).toLowerCase()).join(' e ')}, o idioma do que você assiste.` : '')], acoes: [botao('Tentar de novo', doGosto)]});
    resultado({titulo: 'Do seu gosto', sub: `${todos.length} canais novos sobre o que você já gosta${linguas.size ? `, em ${[...linguas].map(x => (Filtros.NOMES[x] || x).toLowerCase()).join(' e ')}` : ''}`, notas: fortes < 5 ? ['Ainda sei pouco do seu gosto, então usei a sua home. Quanto mais “Gostei” você marcar, mais certo fica.'] : [], acoes: [botao('Trazer outros', doGosto)], blocos}); g.mexeu = true; g.voar(() => g.enquadrar(todos, 1.4, 90), 900);
  });

  // Fora da bolha é outro assunto, e não mais do mesmo: um vizinho do que você curte, que você ainda não assiste (vizinhos.js)
  const foraDaBolha = () => procurar('Fora da bolha', 'Procurando assuntos novos que têm a ver com você…', async vale => {
    g.soVideos(); const {gosto, canais, fortes, linguas} = await perfil(); if (!vale()) return; g.preparar(); const js = Vizinhos.jeitos(gosto, Sentido.assunto), viz = Vizinhos.escolher(js, gosto.map(x => x.v), trouxe, 4), en = linguas.size ? [...linguas][0] !== 'pt' : ingles(), blocos = [];
    if (!viz.length) return resultado({titulo: 'Fora da bolha', notas: ['Ainda não sei do que você gosta. Marque “Gostei” em alguns vídeos e tente de novo.']});
    const ls = await buscas(viz.map(n => en ? n.en : n.pt)), boas = await Promise.all(ls.map((l, i) => passam(l, 14).then(r => r.filter(u => !u.on && !u.visto && u.c && !canais.has(u.c) && u.d > 180 && u.d < 2 * 3600 && !(u.v !== null && u.v < (en ? 15000 : 4000)) && !Ideias.empurrado(u)).sort((a, b) => viz[i].tem(b) - viz[i].tem(a)).slice(0, 9)))); if (!vale()) return;
    if (linguas.size) await sabeLingua(boas.flat()); if (!vale()) return; const donos = new Set();
    for (const [i, n] of viz.entries()) {
      const l = []; for (const u of boas[i]) if (l.length < 3 && (!linguas.size || linguas.has(u.lang)) && !donos.has(u.c) && !l.some(w => g.copia(w, u) > .7)) { donos.add(u.c); l.push(u); } if (!l.length) continue; trouxe.add(n.nome);
      g.trazer(l, n.nome, i / viz.length * Math.PI * 2 + .5); blocos.push({nome: n.nome, nota: `Porque você curte ${n.por.join(' e ')}, como em ${n.de.map(v => `“${curto(nome(v), 34)}”`).join(' e ')}`, videos: l.filter(v => v.vis).map(v => [v, v.c])});
    }
    trouxe = new Set([...trouxe].slice(-45)); g.guardarNoNavegador({bolha: [...trouxe]}); const todos = blocos.flatMap(b => b.videos.map(x => x[0]));
    if (!todos.length) return resultado({titulo: 'Fora da bolha', notas: ['Desta vez não achei nada novo que passe nos seus filtros e no seu idioma.'], acoes: [botao('Tentar de novo', foraDaBolha)]});
    resultado({titulo: 'Fora da bolha', sub: `${todos.length} vídeos de assuntos novos para você`, notas: fortes < 5 ? ['Ainda sei pouco do seu gosto, então usei a sua home. Quanto mais “Gostei” você marcar, mais certo fica.'] : [], acoes: [botao('Trazer outros', foraDaBolha)], blocos}); g.mexeu = true; g.voar(() => g.enquadrar(todos, 1.4, 90), 900);
  });

  // do que o vídeo trata, tirado do que a busca pelo título devolve (a mesma conta dos parecidos); o título sozinho engana
  const assuntoDe = async (v, max = 3) => { await g.candidatosDe(v); const forte = [...v.nucleo || []].sort((a, b) => b[1][1] - a[1][1]).slice(0, max); return (max < 3 && forte.length ? forte.map(x => x[1][0]).join(' ') : Sentido.consulta(v)) || g.temaDe(v).replace('?', '').replace('Variados', '') || curto(nome(v).replace(/#\S+/g, ''), 60); };
  const comecar = (oque, en = ingles()) => procurar('Por onde começar', typeof oque === 'string' ? `Procurando vídeos de ${oque}…` : 'Vendo do que ele trata…', async vale => {
    g.soVideos(); const tema = typeof oque === 'string' ? oque : await assuntoDe(oque, 2); const [a, b, c] = await buscas(en ? [tema + ' for beginners', tema, tema + ' advanced'] : [tema + ' para iniciantes', tema, tema + ' avançado']), l = await passam(intercala([a, b, c]), 40); if (!vale()) return;
    const r = Ideias.comeco(l.filter(v => v.d < 4 * 3600)), nos = [...r.base, ...r.depois, ...r.fundo]; if (!nos.length) return resultado({titulo: 'Por onde começar', sub: tema, notas: ['Não achei vídeos disso que passem nos seus filtros.']});
    g.trazer(nos, 'Começar: ' + curto(tema, 26)); const v = x => x.filter(v => v.vis).map(v => [v, [v.dur, v.c].filter(Boolean).join(' · ')]), vistos = nos.filter(v => v.vis);
    resultado({titulo: 'Por onde começar', sub: tema, notas: ['A ordem é um palpite pelo título e pela duração. Pode errar.'], acoes: [botao('Pôr tudo na fila', () => { const n = porNaFila(vistos); dizer(n ? `${n} vídeos na fila.` : 'Todos já estavam na fila.'); })], blocos: [{nome: 'Comece por aqui', videos: v(r.base)}, {nome: 'Depois', videos: v(r.depois)}, {nome: 'Para ir a fundo', videos: v(r.fundo)}]}); trilhar('Por onde começar: ' + tema, vistos);
  });

  const outroLado = v => procurar('Outro lado', `Procurando quem fala disso de outro jeito…`, async vale => {
    g.soVideos(); const t = await assuntoDe(v), ls = await buscas(ingles(v) ? [t + ' criticism', t + ' debate', t] : [t + ' crítica', t + ' debate', t]), l = await passam(intercala(ls), 24); if (!vale()) return;
    const perto = l.filter(u => u !== v && Sentido.parente(v, u)), r = Ideias.outroLado(v, perto, g.copia, 7); if (!r.length) return resultado({titulo: 'Outro lado', sub: nome(v), notas: ['Não achei outro canal falando do mesmo assunto.']});
    g.trazer(r, '', null, v); for (const u of r) g.ligar(v, u, {f: .6, por: 'Outro lado do assunto'}); const sinal = u => Ideias.contraponto(u), linhaDe = u => [u, u.c], vis = r.filter(u => u.vis);
    resultado({titulo: 'Outro lado', sub: 'Assunto: ' + t, notas: ['Separei pelo título. Quem parece discordar pode estar só fazendo uma pergunta.'], blocos: [{nome: 'Parece discordar ou questionar', videos: vis.filter(sinal).map(u => [u, `“${sinal(u)}” · ${u.c}`])}, {nome: 'Outros canais no assunto', videos: vis.filter(u => !sinal(u)).map(linhaDe)}]});
    g.trilho = null; g.fecharVideo(); g.voar(() => g.enquadrar([v, ...vis], 1.5, 100), 800);
  });

  /* ---------- ponte ---------- */
  const ponte = (a, b) => procurar('Ponte', 'Procurando o que liga um ao outro…', async vale => {
    const [ta, tb] = await Promise.all([assuntoDe(a), assuntoDe(b)]), arestas = new Map(); let pool = new Set(g.vis);
    // laço com prova entre quaisquer dois; nas pontas aceita também um parentesco mais fraco, na última tentativa
    const viz = folga => v => { const k = v.id + folga + pool.size; if (!arestas.has(k)) { const r = []; for (const u of pool) if (u !== v && !u.canal) { const l = v.viz.get(u) || Sentido.laco(v, u) || folga && (v === a || v === b || u === a || u === b) && Sentido.parente(v === a || v === b ? v : u, v === a || v === b ? u : v); if (l) r.push([u, l.por, l.f || 0]); } arestas.set(k, r.sort((x, y) => y[2] - x[2])); } return arestas.get(k); };
    const acha = folga => { pool.add(a).add(b); return Ideias.caminho(a, b, viz(folga), 5); };
    const junto = (await buscas([`${ta} ${tb}`]))[0]; for (const v of await passam(junto, 16)) pool.add(v); for (const v of [a, b]) for (const u of v.fila) if (g.passaFiltro(u)) pool.add(u); const r = acha(false) || acha(true); if (!vale()) return;
    if (!r) { g.trilho = {titulo: 'Ponte', nos: [a, b]}; g.voar(() => g.enquadrar([a, b], 1.4, 120)); return resultado({titulo: 'Ponte', sub: `${curto(nome(a), 40)} e ${curto(nome(b), 40)}`, notas: ['Não achei uma ligação honesta entre os dois. Assuntos muito distantes costumam dar nisso.'], acoes: [botao('Tentar com outros dois', () => escolher('ponte'))]}); }
    const nos = r.map(x => x.v), novos = nos.filter(v => !v.on); if (novos.length) g.trazer(novos, '', null, null, i => { const p = (nos.indexOf(novos[i])) / (nos.length - 1); return [a.x + (b.x - a.x) * p, a.y + (b.y - a.y) * p + 30]; });
    for (let i = 1; i < r.length; i++) g.ligar(nos[i - 1], nos[i], {f: .7, por: r[i].por || 'Mesmo assunto'});
    resultado({titulo: 'Ponte', sub: `${nos.length - 2} ${nos.length > 3 ? 'vídeos' : 'vídeo'} no meio`, acoes: [botao('Pôr tudo na fila', () => { porNaFila(nos); dizer('Ponte na fila.'); }), botao('Outros dois', () => escolher('ponte'))], blocos: [{videos: r.map((x, i) => [x.v, `${i + 1}. ${x.por || x.v.c}`])}]}); trilhar('Ponte', nos);
  });

  /* ---------- escolher vídeos no mapa, para a ponte e para comparar ---------- */
  let mao = null; // {tipo, nos}
  function escolher(tipo, v) { g.soVideos(); g.trilho = null; vez++; mao = {tipo, nos: v ? [v] : []}; g.fecharVideo(); g.abrirGaveta(''); mudou(); g.pintar(); }
  const largar = () => { if (mao) { mao = null; mudou(); g.pintar(); } };
  function escolheu(v) {
    if (!mao || v.canal) return false; const {tipo, nos} = mao; if (nos.includes(v)) nos.splice(nos.indexOf(v), 1); else nos.push(v);
    if (tipo === 'ponte' && nos.length === 2) { mao = null; ponte(...nos); } else if (tipo === 'passeio' && nos.length) { mao = null; passear(v); } else if (tipo === 'comparar' && nos.length === 3) comparar(); mudou(); g.pintar(); return true;
  }
  const marca = v => mao ? mao.nos.indexOf(v) + 1 : 0;

  /* ---------- folha: comparar e o mês ---------- */
  const folha = el('section', {id: 'folha', role: 'dialog', 'aria-modal': 'true', hidden: true, tabIndex: -1}); let voltaFoco = null;
  function abrirFolha(titulo, ...f) { if (folha.hidden) voltaFoco = g.sombra.activeElement; folha.setAttribute('aria-label', titulo); folha.replaceChildren(topo(titulo, '', fecharFolha), ...f); folha.hidden = false; g.player(); folha.focus({preventScroll: true}); }
  function fecharFolha() { folha.hidden = true; folha.replaceChildren(); g.player(); voltaFoco?.isConnected && voltaFoco.focus({preventScroll: true}); }

  function comparar() {
    const vs = mao.nos; mao = null; mudou(); const cols = vs.map(v => {
      const corpo = el('div', {className: 'corpo'}, el('p', {className: 'espera', textContent: 'Lendo do que se trata…'})), dado = el('dl'), pinta = () => dado.replaceChildren(...[['Canal', v.c], ['Duração', v.dur || 'Ao vivo'], ['Publicado', g.quando(v)], ['Visualizações', v.v ? Filtros.bonito(v.v) : ''], ['Você viu', v.prog >= .9 ? 'Tudo' : v.prog ? Math.round(v.prog * 100) + '%' : v.visto ? 'Sim' : 'Ainda não']].filter(x => x[1]).flatMap(([a, b]) => [el('dt', {textContent: a}), el('dd', {textContent: b})]));
      const bf = botao(naFila(v) ? 'Na fila' : 'Pôr na fila', () => { alternarFila(v); bf.textContent = naFila(v) ? 'Na fila' : 'Pôr na fila'; }); pinta();
      g.lerPagina(v).then(() => { const r = v.resumo || {}; pinta(); corpo.replaceChildren(...(r.texto ? [el('p', {textContent: r.texto}), el('small', {textContent: r.fonte})] : [el('p', {className: 'espera', textContent: 'O autor não descreveu este vídeo.'})]), ...(r.partes?.length ? [el('h3', {textContent: 'Passa por'}), el('ul', {}, ...r.partes.slice(0, 12).map(p => el('li', {textContent: p}))), ...(r.partes.length > 12 ? [el('small', {textContent: `e mais ${r.partes.length - 12} partes`})] : [])] : [])); }, e => corpo.replaceChildren(el('p', {className: 'espera', textContent: FALHA(e)})));
      return el('article', {}, el('img', {src: g.capa(v, 'hqdefault'), alt: ''}), el('h2', {textContent: nome(v)}), el('div', {className: 'acoes'}, botao('Assistir', () => { fecharFolha(); g.abrirVideo(v); g.tocar(v); }), bf), dado, corpo);
    }); abrirFolha('Comparar', el('div', {className: 'colunas'}, ...cols));
  }

  /* ---------- o mês: fica só neste navegador ---------- */
  let meses = {}, leu = 0, noHistorico = [];
  function anotar(v, dia, seg = 0) { if (!v?.t || v.canal) return; const k = Ideias.chaveMes(dia), m = meses[k] ||= {}, e = m[v.id] ||= {...g.retrato(v), dia, seg: 0}; e.dia = Math.max(e.dia, dia); e.seg = (e.seg || 0) + seg; return e; }
  const gravarMes = () => { const ks = Object.keys(meses).sort(); for (const k of ks.slice(0, -13)) delete meses[k]; g.guardarNoNavegador({meses}); };
  async function lerHistorico() {
    const dias = await YouTube.historico(); leu = agora(); noHistorico = dias.flatMap(x => x.videos); for (const {dia, videos} of dias) { const t = Ideias.dataDe(dia); if (t) for (const v of videos) { const e = anotar(v, t); if (e) e.seg = Math.max(e.seg, Math.round((v.prog || 0) * (v.d || 0))); } } if (dias.length) gravarMes(); return dias.extra.logado;
  }
  const nomeMes = (k, ano) => { const [a, m] = k.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString('pt-BR', ano ? {month: 'long', year: 'numeric'} : {month: 'long'}); };
  async function abrirMes(k = Ideias.chaveMes(agora())) {
    const T = 'Seu mês'; let recado = ''; if (agora() - leu > 5 * MINUTO * 1000) { abrirFolha(T, el('p', {className: 'espera', textContent: 'Lendo o seu histórico do YouTube…'})); try { await g.carregarModelo(); if (!await lerHistorico()) recado = 'Você não está na sua conta, então aqui só entra o que assistiu pelo mapa.'; } catch (e) { recado = 'Não consegui ler o histórico agora. Mostro só o que já estava anotado.'; console.warn('[YouTube em grafo]', e); } if (folha.hidden) return; }
    const lista = k => { const l = Object.values(meses[k] || {}); g.conhecer(l); return l; }, ant = Ideias.vizinho(k, -1), pro = Ideias.vizinho(k, 1), este = lista(k), antes = lista(ant), nomeDe = new Map(), temAntes = !!meses[ant];
    // os dois meses são divididos juntos, com a mesma conta do mapa, para os nomes baterem
    const todos = [...new Set([...este, ...antes].map(v => g.conhecidos.get(v.id)))]; if (todos.length) for (const x of Sentido.organizar(todos)) if (x.nome !== 'Variados') for (const v of x.membros) nomeDe.set(v.id, x.nome);
    const r = Ideias.mes(este, antes, v => nomeDe.get(v.id)), maior = Math.max(1, ...r.temas.map(t => t.n)), nomes = l => l.map(x => x.replace('?', '')).join(', '), vira = (kk, txt) => botao(txt, () => abrirMes(kk), {disabled: !meses[kk] && kk !== Ideias.chaveMes(agora())});
    abrirFolha(T, el('div', {className: 'vira'}, vira(ant, '‹ ' + nomeMes(ant)), el('strong', {textContent: nomeMes(k, true)}), vira(pro, nomeMes(pro) + ' ›')), ...(recado ? [nota(recado)] : []),
      ...(este.length ? [el('p', {className: 'conta', textContent: `${r.total} ${r.total > 1 ? 'vídeos' : 'vídeo'}${r.seg > 90 ? `, perto de ${Ideias.relogio(r.seg)}` : ''}`}), el('h3', {textContent: 'Assuntos'}),
        el('ul', {className: 'barras'}, ...r.temas.slice(0, 14).map(t => { const b = el('i'); b.style.width = `${t.n / maior * 100}%`; const dif = t.n - t.antes; return el('li', {title: t.seg > 60 ? `${Ideias.relogio(t.seg)} assistidos` : ''}, el('span', {textContent: t.nome.replace('?', '')}), el('div', {}, b), el('b', {textContent: t.n}), el('small', {textContent: !temAntes ? '' : !t.antes ? 'novo' : dif ? `${Math.abs(dif)} a ${dif > 0 ? 'mais' : 'menos'}` : 'igual'})); })),
        ...(temAntes ? [nota(`A última coluna compara com ${nomeMes(ant)}.`)] : []), ...(r.sumiram.length ? [el('h3', {textContent: 'Sumiram desde ' + nomeMes(ant)}), el('p', {textContent: nomes(r.sumiram)})] : []), ...(r.canais.length ? [el('h3', {textContent: 'Canais que você mais viu'}), el('p', {textContent: r.canais.map(([c, n]) => `${c} (${n})`).join(', ')})] : []),
        el('div', {className: 'acoes'}, botao('Ver como mapa', () => { fecharFolha(); origem('mes', 'O que você viu em ' + nomeMes(k), async () => este); }), botao('Apagar anotações', e => { const b = e.currentTarget; if (b.dataset.certo) { meses = {}; g.guardarNoNavegador({meses}); leu = agora(); fecharFolha(); dizer('Apaguei as anotações dos meses.'); } else { b.dataset.certo = 1; b.textContent = 'Apagar mesmo?'; } }))]
      : [el('p', {textContent: 'Nada anotado neste mês. Assista pelo mapa ou entre na sua conta para ele ler o histórico.'})]), nota('Fica guardado só neste navegador. O YouTube entrega os dias mais recentes do histórico, então os meses se completam com o uso.'));
  }

  /* ---------- origens ---------- */
  let titulo = '', listas = null, naLista = false;
  async function origem(tipo, tit, ler) {
    const meu = ++vez; dizer(tipo === 'home' ? 'Voltando para a home…' : 'Montando o mapa…');
    try { const l = await ler(); if (meu !== vez) return; if (tipo !== 'home' && !l.length) return dizer(l.extra && !l.extra.logado ? 'Entre na sua conta do YouTube para usar isso.' : 'Não veio nenhum vídeo daí.'); titulo = tit || l.titulo || 'Playlist'; pararPasseio(); await g.usarOrigem(tipo, l); g.abrirGaveta(''); dizer(tipo === 'home' ? 'Mapa da home.' : `${l.length} vídeos no mapa.`); } catch (e) { dizer(FALHA(e)); }
  }
  const daPlaylist = (id, n) => origem('playlist:' + id, n, () => YouTube.playlist(id));
  async function abrirPlaylists() {
    naLista = !naLista; mudou(); if (!naLista || listas) return; try { const l = await YouTube.minhasPlaylists(); listas = l.extra.logado ? [{id: 'WL', nome: 'Assistir mais tarde'}, {id: 'LL', nome: 'Gostei'}, ...l.filter(x => !/^(WL|LL)$/.test(x.id))] : []; } catch (e) { dizer(FALHA(e)); } mudou();
  }

  /* ---------- passeio ---------- */
  let passeio = null; // {foram, depois, espera}
  function passear(v) { g.soVideos(); vez++; passeio = {foram: [v], depois: null}; g.abrirGaveta(''); g.fecharVideo(); g.tocar(v, 'passeio'); seguir(); }
  const vizinhoNovo = (v, p) => [...v.viz].filter(([u]) => u.vis && !u.canal && !p.foram.includes(u) && !(u.prog >= .9) && u.d > 0 && g.copia(v, u) < .8).sort((a, b) => b[1].f - a[1].f)[0]?.[0];
  async function seguir() {
    const p = passeio, v = p.foram.at(-1), mostra = () => { g.trilho = {titulo: 'Passeio', nos: [...p.foram.slice(-5), ...(p.depois ? [p.depois] : [])], livre: true}; if (!g.video) g.voar(() => g.enquadrar([v, ...(p.depois ? [p.depois] : [])].filter(u => u.vis), 1.5, 150), 1200); mudou(); g.pintar(); };
    p.depois = vizinhoNovo(v, p) || null; mostra(); if (p.depois) return;
    try { await g.buscarParecidos(v); } catch (e) { console.warn('[YouTube em grafo]', e); } if (passeio !== p || p.foram.at(-1) !== v) return;
    p.depois = vizinhoNovo(v, p) || null; if (p.depois) { mostra(); if (p.espera) avancar(); } else { p.fim = true; mudou(); if (p.espera) { pararPasseio(); dizer('O passeio terminou: não achei outro vizinho novo.'); } }
  }
  function avancar() { const p = passeio; if (!p.depois) { p.espera = true; if (p.fim) { pararPasseio(); dizer('O passeio terminou: não achei outro vizinho novo.'); } return; } p.espera = false; const v = p.depois; p.foram.push(v); g.tocar(v, 'passeio'); seguir(); }
  function pararPasseio() { if (!passeio) return; passeio = null; if (g.trilho?.livre) g.trilho = null; mudou(); g.pintar(); }

  /* ---------- o que o player avisa ---------- */
  let anotado = 0;
  function comecou(v, porque) { if (passeio && porque !== 'passeio') pararPasseio(); if (naFila(v)) { fila = fila.filter(d => d.id !== v.id); gravarFila(); } mudou(); }
  function acabou(v) { andou(v, 1, 0, true); const noPainel = v && g.video === v; if (passeio) avancar(); else if (fila.length) tocarFila(0); else return; if (noPainel && g.tocando !== v) g.abrirVideo(g.tocando); }
  function andou(v, parte, seg, ja) { // chamado várias vezes por segundo: grava de 5 em 5 segundos
    if (!v) return; v.visto = true; v.prog = ja ? 1 : parte; if (seg) anotar(v, agora(), seg); if (!ja && agora() - anotado < 5000) return; anotado = agora(); g.lembrarProgresso(v); if (meses[Ideias.chaveMes(agora())]?.[v.id]) gravarMes(); g.pintar();
  }

  /* ---------- espiar ---------- */
  const cartao = el('div', {id: 'espia', hidden: true, 'aria-hidden': 'true'}); let espiado = null, relogios = [];
  /* A prévia toca trechos do vídeo. Enquanto tocam, os quadros ficam guardados em tamanho pequeno; depois o cartão repete deles, sem baixar nada de novo. */
  let rolo = [], repete = 0; const minutos = s => { const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = String(Math.floor(s % 60)).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${x}` : `${m}:${x}`; };
  function soltarRolo() { if (rolo.length || repete) { clearInterval(repete); repete = 0; rolo.forEach(r => r.img.close()); rolo = []; } YouTube.pararTrechos(); }
  async function rodar(v, caixa) {
    const c = el('canvas', {width: 300, height: 169}), x = c.getContext('2d'), hora = el('span', {className: 'hora'}), barras = el('div', {className: 'pedacos'}); let n = 0;
    const legenda = (i, de, t, forte) => { if (!n) { n = de; barras.replaceChildren(...Array.from({length: de > 1 ? de : 0}, () => el('i'))); caixa.append(c, hora, barras); } hora.textContent = (forte ? 'Mais visto · ' : '') + minutos(t); [...barras.children].forEach((b, k) => b.toggleAttribute('aceso', k === i)); };
    const vale = () => espiado === v && caixa.isConnected; let ultimo = 0;
    await YouTube.trechos(v.id, v.d, (filme, i, de, t, forte) => {
      const w = filme.videoWidth, h = filme.videoHeight; if (!vale() || !w) return; const r = Math.min(300 / w, 169 / h), L = w * r, A = h * r; // vídeo em pé fica inteiro, com as laterais pretas
      x.fillStyle = '#000'; x.fillRect(0, 0, 300, 169); x.drawImage(filme, (300 - L) / 2, (169 - A) / 2, L, A); legenda(i, de, t, forte);
      const agora = Date.now(); if (agora - ultimo > 90 && rolo.length < 110) { ultimo = agora; createImageBitmap(c).then(img => vale() ? rolo.push({img, i, de, t, forte}) : img.close()); }
    });
    if (!vale() || rolo.length < 8) return; let k = 0; repete = setInterval(() => { const q = rolo[k++ % rolo.length]; if (q) { x.drawImage(q.img, 0, 0); legenda(q.i, q.de, q.t, q.forte); } }, 100);
  }
  const primeira = s => { const f = /^.{30,220}?[.!?…](?=\s|$)/s.exec(s)?.[0] || s; return f.length > 220 ? f.slice(0, 210).replace(/\s+\S*$/, '') + '…' : f; };
  function espiar(v) {
    relogios.forEach(clearTimeout); relogios = []; if (espiado && espiado !== v) { espiado = null; cartao.hidden = true; soltarRolo(); } if (!v || v.canal || mao && mao.nos.length > 2) return; relogios.push(setTimeout(() => mostrarEspia(v), 380));
  }
  function mostrarEspia(v) {
    espiado = v; const fotos = el('div', {className: 'fotos'}, el('img', {src: g.capa(v), alt: ''})), txt = el('p', {className: 'frase'}), por = () => { const r = v.resumo || v.det && {texto: v.det.txt}; txt.textContent = r ? r.texto ? primeira(r.texto) : 'Sem descrição do autor.' : 'Lendo do que se trata…'; lugarDoCartao(v); };
    cartao.replaceChildren(fotos, el('div', {className: 'dentro'}, el('b', {textContent: nome(v)}), el('small', {textContent: [v.c, v.dur, g.quando(v), v.prog > .02 && v.prog < .9 ? `você viu ${Math.round(v.prog * 100)}%` : v.visto ? 'já visto' : '', v.copias ? `mais ${v.copias.length} ${v.copias.length > 1 ? 'canais' : 'canal'} com a mesma notícia` : ''].filter(Boolean).join(' · ')}), txt));
    cartao.hidden = false; por(); g.pintar(); soltarRolo(); if (!g.calmo && g.tocando !== v) rodar(v, fotos); if (v.resumo || v.det) return; if (YouTube.cansado()) { txt.textContent = ''; return; }
    relogios.push(setTimeout(() => g.lerPagina(v).then(() => espiado === v && por(), () => { if (espiado === v) txt.textContent = ''; }), 200));
  }
  function lugarDoCartao(v) {
    const [x, y] = g.px(v.x, v.y), k = g.cam.k * .59, L = 300, A = cartao.offsetHeight, r = g.area(), meio = v.w * k + 14; let cx = x + meio; if (cx + L > r.x + r.w - 8) cx = x - meio - L; if (cx < 8) cx = Math.max(8, Math.min(innerWidth - L - 8, x - L / 2));
    cartao.style.transform = `translate(${Math.round(cx)}px,${Math.round(Math.max(8, Math.min(innerHeight - A - 8, y - A / 2)))}px)`;
  }

  /* ---------- botão direito ---------- */
  const menu = el('div', {id: 'menu', role: 'menu', hidden: true}); let origemMenu = null;
  function opcoes(v) {
    const t = g.temaDe(v), b = g.brotos(v).length;
    return [[g.video !== v && ['Abrir', () => g.abrirVideo(v)], [naFila(v) ? 'Tirar da fila' : 'Pôr na fila', () => alternarFila(v)], ['Abrir em outra guia', () => g.emOutraGuia(v)], [g.salvo(v) ? 'Tirar dos guardados' : 'Guardar', () => { g.guardar(v); dizer(g.salvo(v) ? 'Guardado.' : 'Tirei dos guardados.'); if (g.video === v) g.abrirVideo(v); }]],
      [['Puxar parecidos', () => g.crescer(v)], b && [`Recolher ${b} que ${b > 1 ? 'brotaram' : 'brotou'} dele`, () => g.recolher(v)], t && t !== 'Variados' && g.isolado !== t && [`Só ${t.replace('?', '')}`, () => g.isolar(t)], v.copias && ['Separar os repetidos', () => g.separar(v)]],
      [['Passear a partir daqui', () => passear(v)], ['Comparar com outro', () => escolher('comparar', v)], ['Ponte até outro vídeo', () => escolher('ponte', v)], ['Ouvir o outro lado', () => outroLado(v)], ['Por onde começar nisso', () => comecar(v, ingles(v))]],
      [[g.voto(v) > 0 ? 'Tirar o “Gostei”' : 'Gostei', () => g.votar(v, 1)], ['Menos como este', () => g.votar(v, -1)], v.c && ['Não recomendar o canal', () => g.esconderCanal(v)]]].map(x => x.filter(Boolean)).filter(x => x.length);
  }
  function abrirMenu(v, x, y, de = null) {
    if (v.canal) return; espiar(null); origemMenu = de; menu.replaceChildren(...opcoes(v).map(gr => el('div', {role: 'group'}, ...gr.map(([t, f]) => el('button', {role: 'menuitem', textContent: t, onclick: () => { fecharMenu(); f(); }}))))); menu.hidden = false;
    menu.style.left = Math.max(8, Math.min(x, innerWidth - menu.offsetWidth - 8)) + 'px'; menu.style.top = Math.max(8, Math.min(y, innerHeight - menu.offsetHeight - 8)) + 'px'; menu.querySelector('button').focus({preventScroll: true});
  }
  function fecharMenu() { if (menu.hidden) return false; menu.hidden = true; origemMenu?.isConnected && origemMenu.focus({preventScroll: true}); return true; }
  function tecla(e, onde) { // o grafo segura as teclas antes de qualquer caixa e repassa para cá
    if (onde?.enter && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); onde.enter(onde.value.trim()); return true; }
    if (menu.hidden) return false; const bs = [...menu.querySelectorAll('button')], i = bs.indexOf(onde), n = {ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: bs.length - 1}[e.key]; if (n !== undefined) { e.preventDefault(); bs[(n + bs.length) % bs.length].focus(); } else if (e.key === 'Tab') { e.preventDefault(); fecharMenu(); } return n !== undefined || e.key === 'Tab';
  }
  g.sombra.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target)) fecharMenu(); }, true);

  /* ---------- painel de um canal ---------- */
  function painelDoCanal(n) {
    const foto = el('img', {src: g.capa(n), alt: ''}), bTraz = botao('Trazer mais vídeos dele', async () => { bTraz.disabled = true; bTraz.textContent = 'Trazendo…'; try { const l = await passam(await YouTube.doCanal(n.casa, n.t), 14), novos = l.filter(v => !v.on).slice(0, 10); if (!novos.length) { bTraz.textContent = 'Nada novo que passe nos filtros'; return; } g.verCanais(false); g.trazer(novos, n.t); g.mexeu = true; g.voar(() => g.enquadrar(novos.filter(v => v.vis), 1.5, 100), 800); } catch (e) { bTraz.disabled = false; bTraz.textContent = 'Tentar de novo'; dizer(FALHA(e)); } });
    return [el('div', {className: 'info'}, el('div', {className: 'dono'}, foto, el('div', {}, el('h1', {textContent: n.t}), el('p', {textContent: [n.videos.length + (n.videos.length > 1 ? ' vídeos no mapa' : ' vídeo no mapa'), n.assuntos.filter(x => x !== 'Variados').slice(0, 3).join(', ').replaceAll('?', '')].filter(Boolean).join(' · ')}))),
      el('div', {className: 'acoes'}, ...(n.casa ? [bTraz, el('a', {className: 'acao', target: '_blank', rel: 'noopener', href: 'https://www.youtube.com' + n.casa, textContent: 'Abrir o canal'})] : []), botao('Não recomendar', () => g.esconderCanal({c: n.t})), botao('Fechar', g.fecharVideo, {id: 'fechar'})), el('h2', {textContent: 'Vídeos dele no mapa'})),
      el('div', {className: 'itens'}, ...n.videos.slice(0, 12).map(v => g.item(v, [v.dur, v.meta].filter(Boolean).join(' · '), () => g.abrirVideo(v)))), el('div', {className: 'info'}, el('h2', {textContent: 'Falam de coisas parecidas'})), el('div', {className: 'itens'}, ...(n.viz.size ? [...n.viz].sort((a, b) => b[1].f - a[1].f).map(([u, l]) => g.item(u, l.por, () => g.abrirVideo(u))) : [el('p', {className: 'fora', textContent: 'Nenhum outro canal do mapa tem prova suficiente de falar do mesmo.'})]))];
  }

  /* ---------- gaveta Explorar ---------- */
  const bExplorar = el('button', {className: 'aba', textContent: 'Explorar', 'aria-expanded': 'false', onclick: () => g.abrirGaveta(g.gaveta === 'explorar' ? '' : 'explorar')}), cExplorar = gaveta('explorar', 'Explorar');
  const fOrigem = linha(), fListas = linha(), fTipo = linha(), fTemas = linha(), fTempo = linha(), nListas = nota(''), campo = (rotulo, placeholder, faz, extra = {}) => { const i = el('input', {type: 'text', placeholder, autocomplete: 'off', spellcheck: false, 'aria-label': rotulo, ...extra}); i.enter = faz; return i; };
  const colarLista = s => { const id = YouTube.idDePlaylist(s); id ? daPlaylist(id, '') : dizer('Isso não parece um link de playlist.'); }, iLista = campo('Link de uma playlist', 'Cole o link de uma playlist', colarLista), dListas = el('div', {className: 'dobra', hidden: true}, fListas, nListas, iLista);
  const iTempo = campo('Quantos minutos você tem', 'min', s => tenho(+s.replace(',', '.')), {inputMode: 'numeric'}), iTema = campo('Tema para começar', 'ex.: xadrez, python', s => s && comecar(s)), lado = (i, txt, faz) => el('div', {className: 'lado'}, i, botao(txt, () => faz(i.value.trim())));
  const grande = (t, d, faz) => el('button', {className: 'grande', onclick: faz}, el('b', {textContent: t}), el('small', {textContent: d}));
  cExplorar.append(topo('Explorar'), el('div', {className: 'grandes'}, grande('Do seu gosto', 'Canais novos sobre o que você já gosta', doGosto), grande('Fora da bolha', 'Assuntos novos que têm a ver com você', foraDaBolha), grande('Passeio', 'Toca de vizinho em vizinho e o mapa vai junto', () => g.tocando?.on ? passear(g.tocando) : escolher('passeio')), grande('Ponte', 'Escolha dois vídeos e veja o que liga um ao outro', () => escolher('ponte')), grande('Comparar', 'Dois ou três vídeos lado a lado', () => escolher('comparar')), grande('Seu mês', 'O que você mais viu e o que sumiu', () => abrirMes())),
    bloco('Tenho este tempo', fTempo, lado(iTempo, 'Montar', s => tenho(+s.replace(',', '.')))), bloco('Por onde começar', lado(iTema, 'Montar', s => s ? comecar(s) : iTema.focus())), bloco('Só um assunto', fTemas), bloco('Fazer o mapa com', fOrigem, dListas), bloco('Cada ponto é', fTipo));
  function desenharExplorar() {
    const o = g.origem, m = new Map(); for (const v of g.videos) { const t = g.temaDe(v); if (t) m.set(t, (m.get(t) || 0) + 1); }
    fichas(fTempo, [10, 20, 40, 60].map(n => ({valor: n, txt: n + ' min', faz: () => tenho(n)})));
    fichas(fTemas, [...m].filter(x => x[1] > 1 || x[0] === g.isolado).sort((a, b) => b[1] - a[1]).slice(0, 24).map(([t, n]) => ({valor: t, txt: t.replace('?', ''), n, ligado: g.isolado === t, faz: () => g.isolar(g.isolado === t ? '' : t)})));
    fichas(fOrigem, [{valor: 'home', txt: 'Home', ligado: o === 'home', faz: () => o === 'home' || origem('home', '', async () => [])}, {valor: 'sub', txt: 'Inscrições', ligado: o === 'inscricoes', faz: () => origem('inscricoes', 'Inscrições', YouTube.inscricoes)}, {valor: 'pl', txt: 'Playlist', ligado: o.startsWith('playlist') || naLista, faz: abrirPlaylists}]);
    dListas.hidden = !naLista; nListas.textContent = listas ? listas.length ? '' : 'Entre na sua conta para ver as suas. Com o link, funciona com qualquer playlist pública.' : 'Lendo as suas playlists…'; nListas.hidden = !nListas.textContent; fichas(fListas, (listas || []).map(l => ({valor: l.id, txt: curto(l.nome, 34), ligado: o === 'playlist:' + l.id, faz: () => daPlaylist(l.id, l.nome)})));
    fichas(fTipo, [{valor: 'v', txt: 'Um vídeo', ligado: !g.canais, faz: () => g.verCanais(false)}, {valor: 'c', txt: 'Um canal', ligado: g.canais, faz: () => { pararPasseio(); g.verCanais(true); }}]);
  }

  /* ---------- faixa: em que modo o mapa está e como sair dele ---------- */
  let faixaDe = '';
  function estado() {
    if (mao) { const n = mao.nos.length, p = {ponte: ['Clique no primeiro vídeo da ponte', 'Agora clique no segundo'], comparar: ['Clique nos vídeos que quer comparar', 'Clique em mais um', 'Pode comparar já, ou clicar em mais um'], passeio: ['Clique no vídeo de onde o passeio sai']}[mao.tipo][n]; return [p, ...(mao.tipo === 'comparar' && n > 1 ? [['Comparar', comparar]] : []), ['Cancelar', largar]]; }
    if (passeio) return [passeio.depois ? `Passeio. Depois: ${curto(nome(passeio.depois))}` : passeio.fim ? 'Passeio. Este é o último' : 'Passeio. Procurando o próximo…', ...(passeio.depois ? [['Pular', avancar]] : []), ['Parar', pararPasseio]];
    if (g.trilho) return [g.trilho.titulo, ...(g.gaveta === 'achado' ? [] : [['Ver lista', () => g.abrirGaveta('achado')]]), ['Sair', sairDoResultado]];
    if (g.isolado) return [`Só ${g.isolado.replace('?', '')}: ${g.vis.length} ${g.vis.length === 1 ? 'vídeo' : 'vídeos'}`, ['Mostrar tudo', () => g.isolar('')]];
    if (g.canais) return [`${g.vis.length} canais do seu mapa`, ['Voltar aos vídeos', () => g.verCanais(false)]];
    if (g.origem !== 'home') return [titulo, ['Voltar para a home', () => origem('home', '', async () => [])]]; return null;
  }
  function mudou() {
    bFila.textContent = fila.length ? `Fila: ${fila.length}` : 'Fila'; const e = estado(), k = e ? e.map(x => Array.isArray(x) ? x[0] : x).join('|') : ''; if (k !== faixaDe) { faixaDe = k; g.faixa.hidden = !e; if (e) g.faixa.replaceChildren(el('div', {}, el('span', {role: 'status', textContent: e[0]}), ...e.slice(1).map(([t, f]) => botao(t, f)))); }
    if (!cExplorar.hidden) desenharExplorar(); if (!cFila.hidden) desenharFila();
  }

  g.abas.append(bExplorar, bFila); Object.assign(g.gavetas, {explorar: [cExplorar, bExplorar], fila: [cFila, bFila], achado: [cAchado, null]}); g.painel.before(cExplorar, cFila, cAchado); raiz.append(cartao, menu, folha);
  function lembrar(r) { fila = r.fila; ordem = new Map(fila.map((d, i) => [d.id, i + 1])); meses = r.meses; trouxe = new Set(r.bolha); mudou(); }
  // o que a tecla Esc fecha primeiro
  const escapar = () => { if (fecharMenu()) return true; if (!folha.hidden) { fecharFolha(); return true; } if (mao) { largar(); return true; } return false; };
  return {mudou, lembrar, escapar, tecla, largar, escolheu, marca, espiar, abrirMenu, comecou, acabou, andou, alternarFila, naFila, painelDoCanal, parou: pararPasseio, get folhaAberta() { return !folha.hidden; }, folha, posicao: v => ordem.get(v.id) || 0, get espiado() { return espiado; }, get passeio() { return passeio; }, get temProximo() { return !!(passeio ? passeio.depois : fila.length); },
    usa: v => naFila(v) || !!mao?.nos.includes(v) || !!passeio?.foram.includes(v) || passeio?.depois === v || !!g.trilho?.nos.includes(v), _teste: {doGosto, tenho, comecar, ponte, outroLado, foraDaBolha, passear, abrirMes, escolher, origem, daPlaylist, anotar, get fila() { return fila; }, get meses() { return meses; }}};
}
return {criar};
})();
