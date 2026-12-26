/* Entende os vídeos sem internet: transforma cada título em números, junta o que a descrição, as tags e os capítulos contam (v.det) e compara, agrupa e dá nome aos assuntos. */
var Sentido = (() => {
  const PARTE_PALAVRAS = .45, BONUS_CANAL = .22;
  const VAZIAS = new Set(('a o e é as os um uma uns umas de do da dos das em no na nos nas por pelo pela para pra pro com sem sob sobre entre até que quem qual quais como quando onde porque se não sim já só mais menos muito muita muitos muitas todo toda todos todas tudo nada isso isto esse essa este esta esses essas aquele aquela ele ela eles elas eu você vocês nós meu minha seu sua seus suas foi ser são era está estão estou tem têm ter vai vou vamos fazer faz fiz feito pode ainda também depois antes agora hoje aqui ali lá aí ' +
    'the an and or of to in on for with without from by at is are was were be been it its this that these those i you we they he she my your our their his her what why how who when where which do does did done not no all any can could will would should just get got make made making vs into out up down about than then so if but as me us one ' +
    'el la los las un una y del al lo con para por que como más es son ' +
    'vídeo video videos vídeos oficial official parte part ep episódio episodio episode full completo completa hd 4k ft feat live ao vivo novo nova new best melhor melhores top aula curso tutorial explained explicado aprenda learn dia dias anos ano year years day days hour hours minutes minutos horas minuto hora shorts trailer course beginner beginners crash practice rules tips dicas iniciantes complete guide guia mundo world fofo vida life coisas things pessoas people maior maiores pior piores perfect incrivel incrível learn using use give need').split(/\s+/));
  let ids, notas, pesos, dim, maior = 1, pronto = false;
  const limpar = s => s.normalize('NFKC').toLowerCase();
  const semAcento = s => s.normalize('NFD').replace(/\p{M}/gu, '');
  const palavras = s => limpar(s).match(/[\p{L}\p{N}][\p{L}\p{N}.+#]*[\p{L}\p{N}+#]|[\p{L}\p{N}]/gu) || [];
  const uteis = s => palavras(s).filter(p => p.length > 1 && !VAZIAS.has(p) && !/^[\d.]+$/.test(p));
  const radical = p => semAcento(p).slice(0, 6);

  function carregar(texto, buf) {
    const [n, d] = new Uint32Array(buf.slice(0, 8)); dim = d; ids = new Map();
    texto.split('\n').forEach((t, i) => { ids.set(t, i); if (t.length > maior) maior = t.length; });
    if (ids.size !== n) throw new Error('modelo incompleto');
    notas = new Float32Array(buf.slice(8, 8 + 4 * n)); pesos = new Int8Array(buf, 8 + 4 * n, n * d); pronto = true;
  }
  // corta a palavra nos pedaços mais prováveis (Viterbi do SentencePiece)
  function pedacos(p) {
    p = '▁' + p; const n = p.length, melhor = new Float64Array(n + 1).fill(-1e9), de = new Int32Array(n + 1), qual = new Int32Array(n + 1).fill(-1); melhor[0] = 0;
    for (let i = 0; i < n; i++) {
      if (melhor[i] <= -1e8) continue;
      for (let j = i + 1; j <= Math.min(n, i + maior); j++) {
        const id = ids.get(p.slice(i, j)), s = id === undefined ? (j === i + 1 ? -25 : null) : notas[id];
        if (s !== null && melhor[i] + s > melhor[j]) { melhor[j] = melhor[i] + s; de[j] = i; qual[j] = id ?? -1; }
      }
    }
    const r = []; for (let j = n; j > 0; j = de[j]) if (qual[j] >= 0) r.push(qual[j]); return r;
  }
  function vetor(titulo) {
    const v = new Float32Array(dim || 1); if (!pronto) return v;
    for (const p of limpar(titulo).split(/\s+/)) if (p) for (const id of pedacos(p)) {
      const w = 1e-4 / (1e-4 + Math.exp(notas[id])), b = id * dim; let m = 0;
      for (let k = 0; k < dim; k++) m += pesos[b + k] ** 2; m = w / Math.sqrt(m || 1);
      for (let k = 0; k < dim; k++) v[k] += pesos[b + k] * m;
    }
    return norma(v);
  }
  function norma(v) { let m = 0; for (let i = 0; i < v.length; i++) m += v[i] * v[i]; m = Math.sqrt(m) || 1; for (let i = 0; i < v.length; i++) v[i] /= m; return v; }

  /* Prepara os vídeos: v.vec (sentido) e v.rad (palavras). Recalcula a média quando chegam novos. */
  function preparar(V) {
    for (const v of V) { v.cru ||= vetor(v.t); v.rads ||= [...new Set(palavras(v.t).filter(p => p.length > 2).map(radical))]; }
    const media = new Float32Array(dim || 1), df = new Map();
    for (const v of V) { const c = v.cru; for (let i = 0; i < c.length; i++) media[i] += c[i] / V.length; for (const r of v.rads) df.set(r, (df.get(r) || 0) + 1); }
    for (const v of V) {
      const c = v.cru, z = new Float32Array(c.length); for (let i = 0; i < c.length; i++) z[i] = c[i] - media[i]; v.vec = norma(z); v.rad = new Map(); let m = 0;
      for (const r of v.rads) { const w = Math.log((V.length + 1) / df.get(r)); v.rad.set(r, w); m += w * w; }
      m = Math.sqrt(m) || 1; for (const [r, w] of v.rad) v.rad.set(r, w / m);
    }
    aprofundar(V);
  }
  function raizCrua(p) { const r = radical(p); return r.length > 4 ? r.replace(/s$/, '') : r; }
  /* ---------- o que o vídeo conta de si, além do título ----------
     v.corpo guarda as palavras que dizem algo, com peso: título > tags e descrição > capítulos. */
  // enchem descrição de todo tipo de vídeo e não contam do que ele trata
  const DE_CONVERSA = new Set('basico basica classico classica mega detalhe detalhes delicioso deliciosa fluxo fluxos trabalho trabalhos marcante conteudo conteudos assunto assuntos tema temas exemplo exemplos passo pratica praticas pratico projeto projetos problema problemas resultado resultados anuncio aluno alunos mercado sistema sistemas forma formas parte partes momento momentos nivel gratuito gratuita absolute beginner everything ultimate create creating build building world story stories history content fans cena cenas personagem personagens capitulo capitulos temporada famoso famosa popular populares diversao divertido fun relaxante perfeito perfeita ideal incluindo atraves junto grandes futuro impacto importante principais principal ferramenta ferramentas tools versao version cortes corte censura edicao classics favorito favoritos horas presente presentes interagem reforcar numero numeros lista nerd geek vale pena surpreendi surpreende surpreendente dentro clareza mostrar mostra performance desempenho teste testes test segredo segredos spoiler spoilers escondido escondidos inteira inteiro discutem discute discussao devastating destaque destaques bastidores novidade novidades opiniao sincera analise review critica polemica bate papo convidado convidados sucesso especialista especialistas mudanca mudancas caminho comum lugar lugares humano humanos social jovem jovens realidade'.split(' ').map(raizCrua));
  const serve = p => !/(.)\1{3}|^(k|ha|rs)+$/u.test(p) && !DE_CONVERSA.has(raizCrua(p)) && p.length > 2 && !VAZIAS.has(p) && !/^[\d.]+$/.test(p) && !GENERICAS.has(radical(p)) && !DE_PASSAGEM.has(radical(p)) && !vaga(p) && !FORMATOS.has(raiz(p));
  const lerDet = v => { const d = v.det, r = new Map(), por = (txt, w) => { for (const p of uteis(juntar(txt))) if (serve(p)) { const k = raiz(p), x = r.get(k); if (!x || x.w < w) r.set(k, {p: x?.p || p, w}); } }; por(d.txt || '', 1); por((d.tags || []).join(' '), 1); por((d.partes || []).join(' '), .7); return r; };
  function aprofundar(V) {
    const com = V.filter(v => v.det); if (!com.some(v => !v.lido)) return;
    const canais = new Map(), df = new Map();
    for (const v of com) { v.lido ||= lerDet(v); (canais.get(v.c) || canais.set(v.c, []).get(v.c)).push(v); }
    for (const v of com) {
      // o que o canal repete em quase todo vídeo ("a bancada mais famosa do Brasil") é assinatura dele, não assunto
      const irmaos = canais.get(v.c), tit = new Map(uteis(juntar(v.t)).filter(serve).map(p => [raiz(p), p])); v.assina = new Set(); v.corpo = new Map();
      if (v.c && irmaos.length > 1) for (const k of v.lido.keys()) if (!tit.has(k)) { const n = irmaos.filter(u => u.lido.has(k)).length; if (n > 1 && n >= irmaos.length * .5) v.assina.add(k); }
      for (const [k, x] of v.lido) if (!v.assina.has(k)) v.corpo.set(k, {...x}); v.rico = v.corpo.size >= 6;
      for (const [k, p] of tit) v.corpo.set(k, {p, w: 2, tit: true}); for (const k of v.corpo.keys()) df.set(k, (df.get(k) || 0) + 1);
      const jeito = [...v.assina].join(); if (v.temaDet !== v.det || v.temaJeito !== jeito) { v.tema = undefined; v.temaDet = v.det; v.temaJeito = jeito; } // só relê o assunto de quem mudou
    }
    for (const v of com) { let m = 0; for (const x of v.corpo.values()) x.w *= Math.min(1, (x.raro = raridade(x.p) || 16) / 16) ** 2; for (const [k, x] of v.corpo) { x.w *= Math.log((com.length + 1) / df.get(k)); m += x.w ** 2; } m = Math.sqrt(m) || 1; for (const x of v.corpo.values()) x.w /= m; }
  }
  const ricos = (a, b) => a.rico && b.rico;
  // as palavras que os dois usam, da mais reveladora para a menos, e quanto isso pesa no todo (0 a 1)
  function emComum(a, b) {
    const [x, y] = a.corpo.size < b.corpo.size ? [a.corpo, b.corpo] : [b.corpo, a.corpo], l = []; let c = 0;
    for (const [k, p] of x) { const q = y.get(k); if (!q) continue; const w = p.w * q.w; c += w; l.push({k, w, p: (p.tit ? p : q).p, tit: p.tit || q.tit, ambos: p.tit && q.tit, raro: p.raro}); }
    return {c, l: l.sort((p, q) => q.w - p.w)};
  }
  function semelhanca(a, b) {
    let s = 0, p = 0; for (let i = 0; i < a.vec.length; i++) s += a.vec[i] * b.vec[i];
    const [x, y] = a.rad.size < b.rad.size ? [a.rad, b.rad] : [b.rad, a.rad]; for (const [r, w] of x) p += w * (y.get(r) || 0);
    return s * (1 - PARTE_PALAVRAS) + p * PARTE_PALAVRAS + (a.c && a.c === b.c ? BONUS_CANAL : 0);
  }
  /* Junta os grupos mais parecidos até não valer mais a pena. Devolve listas de índices. */
  const perto = (a, b) => semelhanca(a, b) + (ricos(a, b) ? Math.min(.3, emComum(a, b).c) : 0);
  function agrupar(V, corte = .17, teto = 14) {
    const n = V.length, S = V.map((a, i) => V.map((b, j) => i === j ? -9 : perto(a, b))), G = V.map((_, i) => [i]);
    for (;;) {
      let m = corte, x = -1, y = -1;
      for (let i = 0; i < n; i++) if (G[i]) for (let j = i + 1; j < n; j++) if (G[j] && S[i][j] > m && G[i].length + G[j].length <= teto) { m = S[i][j]; x = i; y = j; }
      if (x < 0) break;
      const a = G[x].length, b = G[y].length;
      for (let k = 0; k < n; k++) if (G[k] && k !== x && k !== y) S[x][k] = S[k][x] = (S[x][k] * a + S[y][k] * b) / (a + b);
      G[x].push(...G[y]); G[y] = null;
    }
    return G.filter(Boolean).sort((a, b) => b.length - a.length);
  }
  /* Nome do assunto: a palavra ou dupla que se repete no grupo e é rara fora dele. */
  function nomear(grupo, todos, usados = new Set()) {
    const termos = v => {
      const cru = (v.t.normalize('NFKC').match(/[\p{L}\p{N}][\p{L}\p{N}.+#]*[\p{L}\p{N}+#]|[\p{L}\p{N}]|[^\s\p{L}\p{N}]/gu) || []), r = new Map();
      cru.forEach((p, i) => {
        const b = limpar(p), ok = x => x && x.length > 1 && !VAZIAS.has(limpar(x)) && !/^[\d.]+$/.test(x) && /[\p{L}]/u.test(x);
        if (ok(p) && b.length > 2) r.set(b, p);
        if (ok(p) && ok(cru[i + 1])) r.set(b + ' ' + limpar(cru[i + 1]), p + ' ' + cru[i + 1]);
      });
      return r;
    };
    const fora = todos.filter(v => !grupo.includes(v)), conta = new Map(), forma = new Map();
    for (const v of grupo) for (const [k, f] of (v.termos ||= termos(v))) { conta.set(k, (conta.get(k) || 0) + 1); (forma.get(k) || forma.set(k, []).get(k)).push(f); }
    const canais = new Map(); grupo.forEach(v => v.c && canais.set(v.c, (canais.get(v.c) || 0) + 1));
    const [canal, vezes] = [...canais].sort((a, b) => b[1] - a[1])[0] || ['', 0];
    let melhor = null, nota = 0;
    for (const [k, c] of conta) {
      if (c < 2 || usados.has(k)) continue;
      const cob = c / grupo.length, ext = fora.filter(v => (v.termos ||= termos(v)).has(k)).length / (fora.length || 1);
      const s = cob * Math.log((cob + .02) / (ext + .02)) * (k.includes(' ') ? 1.35 : 1);
      if (s > nota) { nota = s; melhor = k; }
    }
    if (vezes >= 2 && vezes / grupo.length >= .7) return canal;
    if (melhor && conta.get(melhor) / grupo.length >= .3) {
      usados.add(melhor); const f = forma.get(melhor), bonita = f.find(x => x !== x.toUpperCase() && x !== x.toLowerCase()) || f.find(x => x !== x.toUpperCase()) || f[0];
      const x = bonita.length > 5 && bonita === bonita.toUpperCase() ? bonita.toLowerCase() : bonita; return x[0].toUpperCase() + x.slice(1);
    }
    return vezes >= 2 ? canal : '';
  }
  /* Assunto geral: conta palavras que denunciam o tema no título e no canal, e desempata pelo sentido. */
  const CATEGORIAS = {Gaming: ['Jogos', 'Xadrez'], Music: ['Música'], Comedy: ['Humor'], 'News & Politics': ['Notícias'], Sports: ['Esportes', 'Xadrez'], 'Pets & Animals': ['Animais', 'Vida marinha'], 'Autos & Vehicles': ['Carros'], 'Travel & Events': ['Viagem']}; // a que o autor marcou
  let temas = null;
  function prepararTemas(lista, amplos = [], familias = []) {
    temas = Object.entries(lista).map(([nome, txt]) => {
      const todas = txt.split(/\s+/).filter(Boolean).map(x => semAcento(x)), fracas = new Set(todas.filter(x => x.endsWith('?')).map(x => x.slice(0, -1))), p = todas.map(x => x.replace('?', ''));
      return {nome, familia: familias.findIndex(f => f.includes(nome)), fracas, amplo: amplos.includes(nome), exatas: new Set(p.filter(x => !x.endsWith('*') && !x.includes('-'))), raizes: p.filter(x => x.endsWith('*') && !x.includes('-')).map(x => x.slice(0, -1)),
        frases: p.filter(x => x.includes('-')).map(x => x.replace('*', '').replace(/-/g, ' ')), vec: vetor(p.slice(0, 16).map(x => x.replace('*', '').replace(/-/g, ' ')).join(' '))};
    });
    const m = new Float32Array(dim || 1); for (const t of temas) t.vec.forEach((x, i) => m[i] += x / temas.length); for (const t of temas) t.vec = norma(t.vec.map((x, i) => x - m[i]));
  }
  function temaDe(v) {
    if (v.tema !== undefined) return v.tema;
    const ler = txt => {
      const ps = palavras(semAcento(txt.replace(/(?<!\p{L})aí(?!\p{L})/giu, ' '))), junto = ' ' + ps.join(' ').replace(/-/g, ' ') + ' ', presas = new Map();
      // palavra que faz parte de uma expressão pertence ao assunto dela: a aranha do "homem-aranha" não é bicho
      for (const t of temas) for (const f of t.frases) if (junto.includes(' ' + f)) for (const p of f.split(' ')) (presas.get(p) || presas.set(p, new Set()).get(p)).add(t);
      return {ps, junto, presas};
    }, titulo = ler(v.t), canal = ler(v.c || ''), det = v.rico && v.det, corpo = ler(det ? [...(det.tags || []), det.txt || '', ...(det.partes || [])].join(' . ').split(/\s+/).filter(p => !v.assina.has(raiz(limpar(p).replace(/[^\p{L}\p{N}]+/gu, '')))).join(' ') : ''), daCategoria = CATEGORIAS[det?.cat] || [];
    const pontos = ({ps, junto, presas}, t, provas) => {
      let n = 0;
      for (const p of new Set(ps)) { if (presas.has(p) && !presas.get(p).has(t)) continue; const exata = t.exatas.has(p), r = exata ? p : t.raizes.find(r => p.startsWith(r)); if (r === undefined) continue; const f = t.fracas.has(exata ? p : r + '*'); n += f ? .5 : 1; if (!f) provas?.add(radical(p)); }
      for (const f of t.frases) if (junto.includes(' ' + f)) { const fr = t.fracas.has(f.replace(/ /g, '-')); n += fr ? .5 : 1.5; if (!fr) provas?.add(f); }
      return n;
    };
    v.temas = new Map(); // assuntos que o próprio título prova, com as palavras que provam
    v.assuntos = new Set(); // os do título mais os que o nome do canal prova ("Intoxi Anime")
    let melhor = null, nota = 0; const li = new Map(temas.map(t => { const no = new Set(), n = pontos(corpo, t, no); for (const r of no) if (DE_PASSAGEM.has(r)) no.delete(r); return [t, {n: Math.min(3, no.size) + .15 * Math.min(2, n), no}]; }));
    for (const t of temas) {
      const provas = new Set(), doCanal = new Set(), {n: noCorpo, no} = li.get(t); let noTitulo = pontos(titulo, t, provas); pontos(canal, t, doCanal);
      // a descrição confirma ou desmente o título: "Código da Vinci" não é programação, e quem conta isso é o resto do texto
      if (det && provas.size === 1 && !doCanal.size && !daCategoria.includes(t.nome)) {
        const [r] = provas, mais = [...no].some(x => x !== r), outro = Math.max(0, ...temas.map(u => u === t || JEITOS.has(u.nome) ? 0 : li.get(u).no.size));
        if (!mais && !r.includes(' ') && (outro > 2 || !no.has(r) && (outro > 1 || DE_PASSAGEM.has(r)))) { provas.clear(); noTitulo *= .3; }
      }
      const conta = det && !JEITOS.has(t.nome) && no.size > (daCategoria.length && !daCategoria.includes(t.nome) ? 3 : 1) && no.size >= Math.max(...[...li.values()].map(x => x.no.size)) * .5; // assunto que só o texto prova
      if (provas.size || conta) v.temas.set(t, new Set([...provas, ...(provas.size || conta ? no : [])])); if (provas.size || conta || doCanal.size) v.assuntos.add(t);
      const k = Math.min(3, noTitulo) + .7 * Math.min(2, pontos(canal, t)) + (noTitulo || doCanal.size ? .5 : no.size > 1 ? .35 : 0) * noCorpo + (daCategoria.includes(t.nome) ? .4 : 0); let s = 0; for (let i = 0; i < t.vec.length; i++) s += v.vec[i] * t.vec[i];
      const total = k + .8 * s; if (k >= .5 && total > nota && (noTitulo || doCanal.size || pontos(canal, t) || no.size > 2 || no.size > 1 && s > .08)) { nota = total; melhor = t.nome; }
    }
    v.fraco = nota < 1 || !v.temas.size || ![...v.temas.keys()].some(t => t.nome === melhor && [...v.temas.get(t)].some(r => tituloDe(v).has(r))); return v.tema = melhor;
  }
  /* Divide os vídeos em assuntos. Assunto grande demais se parte em outros mais específicos. */
  function organizar(V) {
    const por = new Map(), usados = new Set(), sem = []; for (const v of V) { const t = temaDe(v); t ? (por.get(t) || por.set(t, []).get(t)).push(v) : sem.push(v); }
    // um vídeo só, denunciado apenas pelo nome do canal, é prova fraca demais para virar assunto
    for (const [t, m] of [...por]) if (m.length < 2 && m[0].fraco) { sem.push(...m); por.delete(t); }
    // vídeo sem tema vai para o assunto mais próximo, se for mesmo parecido
    const casas = [...por.values()].map(m => [m, [...m]]), sobra = [];
    for (const v of sem) {
      let b = null, n = .24; for (const [m, base] of casas) { const o = base.map(u => perto(v, u)).sort((a, b) => b - a), s = (o[0] + (o[1] ?? 0)) / 2; if (s > n) { n = s; b = m; } }
      b ? b.push(v) : sobra.push(v);
    }
    const r = [];
    for (const [nome, m] of por) {
      if (m.length <= 16) { r.push({nome, membros: m}); continue; }
      const resto = [];
      for (const ix of agrupar(m)) { const g = ix.map(i => m[i]), n = g.length >= 4 ? nomear(g, V, usados) : ''; n && n !== nome ? r.push({nome: n, membros: g}) : resto.push(...g); }
      if (resto.length) r.push({nome, membros: resto});
    }
    if (sobra.length > 7) { const resto = []; for (const ix of agrupar(sobra)) { const g = ix.map(i => sobra[i]), n = g.length > 2 ? nomear(g, V, usados) : ''; n ? r.push({nome: n, membros: g}) : resto.push(...g); } sobra.splice(0, sobra.length, ...resto); }
    if (sobra.length) r.push({nome: 'Variados', membros: sobra});
    // dois grupos com o mesmo nome (o do canal, por exemplo) são um só
    const unicos = new Map(); for (const g of r) { const u = unicos.get(g.nome); u ? u.membros.push(...g.membros) : unicos.set(g.nome, g); }
    return [...unicos.values()].sort((a, b) => b.membros.length - a.membros.length);
  }
  /* Prova de que dois vídeos têm a ver. Sem prova devolve null e não existe ligação.
     A nota de sentido sozinha não serve de prova: títulos com o mesmo jeito de frase enganam. Ela só ordena. */
  const GENERICAS = new Set('explicad explica explain descob assust assombr impossi inacred increv inteli mudara mudou aconte conhec entend escolh perigo comple precis necess especi diferen verdad signif funcio consegu acredi sobrev insane bizarr brasil brazil brasile portug english inscre canal channel react reacts reage reagin reagi oficial compil episod tempor season desafi challe obstac motivo motivos respos questi pergun tornar torna transf testei tested tentei tried secret engrac funny hilari melhor simple rapida rapido gratis free really actual better every things peopl someth gigant antigo antiga pessoa minuto segund primei ultimo ultima grande pequen'.split(' ').map(x => x.slice(0, 6)));
  const raras = new Map(); // a mesma palavra é pesada milhares de vezes
  const raridade = p => { if (!pronto) return 0; let n = raras.get(p); if (n === undefined) { n = 0; for (const i of pedacos(limpar(p))) n -= notas[i]; if (raras.size > 60000) raras.clear(); raras.set(p, n); } return n; };
  const marcas = v => v.marcas ||= new Map(uteis(v.t).filter(p => p.length > 2 && !GENERICAS.has(radical(p)) && raridade(p) >= 17).map(p => [radical(p), p]));
  /* Palavras que dizem o assunto mas aparecem em vídeo de tudo quanto é tema. Sozinhas não ligam. */
  const DE_PASSAGEM = new Set(['ia', 'ai', 'a.i', 'i.a', 'inteligencia artificial', 'artificial intelligence', ...'robo robos tech tecnologia science ciencia ciencias music musica musicas news noticia noticias trailer teaser movie game gaming gameplay podcast entrevista interview meme memes historia curiosidade curiosidades misterio misterios dinheiro money business negocio negocios marketing policia police crime politica animal animais comida food pc cnn globo jornal english ingles spanish espanhol french frances bilionario milionario billionaire millionaire'.split(' ')].map(x => x.includes(' ') ? x : radical(x)));
  const JEITOS = new Set(['Curiosidades', 'Humor', 'Notícias', 'Podcast']); // dizem como o vídeo é, não do que ele trata
  const PRENOMES = new Set('lucas leo leonardo pedro joao jose maria ana paulo carlos bruno gabriel rafael felipe filipe fernando fernanda gustavo guilherme rodrigo ricardo roberto eduardo daniel daniela marcelo marcos marco mateus matheus thiago tiago vinicius victor vitor andre anderson antonio augusto fabio fabricio renato renata renan diego diogo douglas igor ivan jorge julio julia juliana larissa leticia luis luiz luana luciano manuel manoel mario mariana miguel murilo otavio patricia priscila raul samuel sergio silvio sandra tatiana vanessa wagner wesley william yuri caio cesar claudio cristiano alex alexandre aline amanda beatriz bianca camila carol carolina debora arthur artur bernardo breno danilo davi david enzo erick eric henrique hugo isabela jessica john james michael robert mike peter paul mark steve kevin brian chris jason ryan tom sam max ben jack joe adam scott sarah emma lisa anna laura kate silva santos souza oliveira pereira costa lima gomes ribeiro almeida ferreira rodrigues martins junior'.split(' '));
  const vaga = p => PRENOMES.has(semAcento(p)) || /.{3}([aei]r|[aei]ndo|ou|aram|eram|mente)$/.test(p); // primeiro nome ou verbo: não diz do que o vídeo trata
  const tituloDe = v => { const ps = palavras(semAcento(v.t)); return {has: r => r.includes(' ') ? (' ' + ps.join(' ').replace(/-/g, ' ') + ' ').includes(' ' + r) : (v.rads6 ||= new Set(ps.map(radical))).has(r)}; };
  function laco(a, b) {
    temaDe(a); temaDe(b); marcas(a); marcas(b);
    const fundo = ricos(a, b), tudo = fundo ? emComum(a, b) : {c: 0, l: []}, c = tudo.c, iguais = [...a.temas.keys()].filter(t => b.temas.has(t));
    // nada em comum: não há prova possível, e a conta de semelhança (a mais cara) nem precisa ser feita
    if (!iguais.length && !tudo.l.length && !(a.c && a.c === b.c) && ![...a.marcas.keys()].some(r => b.marcas.has(r))) return null;
    const s = semelhanca(a, b) - (a.c && a.c === b.c ? BONUS_CANAL : 0) + (fundo ? Math.min(.3, c) : 0);
    // só de passagem: a única prova do assunto é uma palavra que cabe em qualquer vídeo
    const passagem = (v, t) => [...v.temas.get(t)].every(r => DE_PASSAGEM.has(r)), firmes = iguais.filter(t => !passagem(a, t) && !passagem(b, t));
    const outros = (v, t) => [...v.assuntos].filter(x => x !== t && !JEITOS.has(x.nome)), juntos = t => { const x = outros(a, t), y = outros(b, t); return x.length && y.length ? (x.some(k => y.includes(k)) ? 1 : -1) : x.length || y.length ? 0 : 1; };
    const temaDaPalavra = r => iguais.find(t => a.temas.get(t).has(r) && b.temas.get(t).has(r));
    // palavras em comum que dizem do que o vídeo trata: as de um assunto conhecido e as soltas
    const doTema = new Map(), soltas = new Map([...a.marcas].filter(([r, p]) => b.marcas.has(r) && !DE_PASSAGEM.has(r) && !vaga(p)));
    const nos = r => (a.noTit ||= tituloDe(a)).has(r) + (b.noTit ||= tituloDe(b)).has(r); // em quantos títulos a palavra está
    for (const t of iguais) for (const r of a.temas.get(t)) if (b.temas.get(t).has(r) && nos(r) > (c >= .05 ? 0 : 1) && r.length > 2 && !GENERICAS.has(r) && !DE_PASSAGEM.has(r)) { r.split(' ').forEach(x => r.includes(' ') && soltas.delete(radical(x))); soltas.delete(r); doTema.set(r, palavras(a.t).find(p => radical(p) === r) || palavras(b.t).find(p => radical(p) === r) || a.corpo?.get(raiz(r))?.p || r); }
    const n = doTema.size + soltas.size, comuns = [...doTema.values(), ...soltas.values()], achado = {f: .55 + .12 * Math.min(3, n) + .4 * s, por: 'Em comum: ' + comuns.slice(0, 2).join(', ')};
    const briga = a.assuntos.size && b.assuntos.size && ![...a.assuntos].some(t => b.assuntos.has(t)); // cada um prova um assunto, e são outros
    if (n > 1) return achado;
    // com a descrição dos dois na mão, vale o que eles contam: palavras reveladoras em comum, e pelo menos uma delas em um dos títulos
    if (fundo) {
      const l = []; for (const x of tudo.l) if ((x.raro >= 13 || x.ambos) && !l.some(y => y.k.slice(0, 4) === x.k.slice(0, 4))) l.push(x); // "ímã" e "ímãs" contam uma vez
      const tit = l.filter(x => x.tit), junta = briga ? tit.length > 1 && c >= .2 : tit.length > 1 && c >= .09 || tit.length && l.length > 2 && c >= .12 || tit.length && firmes.length && c >= .07 || c >= .03 && l.some(x => x.ambos && x.raro >= 15);
      if (junta) return {f: .5 + .1 * Math.min(3, l.length) + .4 * s, por: 'Os dois falam de ' + l.slice(0, 2).map(x => x.p).join(' e ')};
      if (n && c < .03 && !firmes.length) return null; // só uma palavra solta, e o resto não tem nada a ver
    }
    // uma palavra só: precisa ser de um assunto dos dois, e o resto não pode apontar para lados diferentes
    const td = doTema.size && temaDaPalavra([...doTema.keys()][0]); if (td && juntos(td) >= (JEITOS.has(td.nome) ? 1 : 0)) return achado;
    if (soltas.size && !briga && (firmes.length || a.c && a.c === b.c)) return achado;
    // só de passagem nos dois: vale se nenhum fala de mais nada e os títulos forem parecidos ("A IA vai dominar tudo?")
    const pura = t => passagem(a, t) && passagem(b, t) && !outros(a, t).length && !outros(b, t).length;
    // o assunto tem que estar em título: nos dois, ou em um só se as descrições também se parecem. "repair" na descrição não faz de uma picape uma obra
    const dito = (v, t) => { const e = tituloDe(v); return [...v.temas.get(t)].some(r => !DE_PASSAGEM.has(r) && e.has(r)); }, noTitulo = t => { const k = dito(a, t) + dito(b, t); return k > 1 || k && fundo && c >= .05; };
    const t = firmes.find(t => !t.amplo && s > .04 && juntos(t) >= 0 && noTitulo(t)) || iguais.find(t => s > .22 && (firmes.includes(t) ? juntos(t) >= 0 && noTitulo(t) : pura(t))); if (t) return {f: .3 + .5 * s, por: 'Os dois são sobre ' + (t.nome === t.nome.toUpperCase() ? t.nome : t.nome[0].toLowerCase() + t.nome.slice(1))};
    const vizinhos = briga && [...a.assuntos].some(x => x.familia >= 0 && [...b.assuntos].some(y => y.familia === x.familia));
    // canal que fala de tudo não prova nada: o assunto também tem que bater
    if (a.c && a.c === b.c && (vizinhos || iguais.length && s > .04 || (!a.temas.size || !b.temas.size) && s > .16) && (!fundo || c >= .03 || firmes.length)) return {f: .22 + .4 * s, por: 'Mesmo canal'};
    return null;
  }
  /* Assunto do vídeo segundo a própria busca do YouTube: a palavra do título que se repete nos resultados.
     Serve para o que não está em assuntos.js ("Vaticano", "Judas", "quedas"). Quanto mais comum a palavra, mais ela precisa se repetir. */
  const raiz = raizCrua, juntar = t => t.replace(/#\S+/g, ' ').replace(/\b(pr[eé]|p[oó]s|anti)-(?=\p{L})/giu, '$1');
  const FORMATOS = new Set('cada dublado dublada legendado completo completa filme filmes video videos youtube parte full episode ao vivo live action hoje dia dias mundo vida anos ano coisas coisa jeito forma verdade todos todas tudo official music veja certo passo existe'.split(' ').map(raiz));
  const partes = (v, busca) => { const l = busca.filter(u => u !== v), tem = l.map(u => new Set(palavras(juntar(u.t)).map(raiz))), r = new Map(); for (const p of uteis(juntar(v.t + ' ' + (v.orig || '')))) { const k = raiz(p); if (p.length > 3 && !r.has(k)) r.set(k, [p, l.length ? tem.filter(t => t.has(k)).length / l.length : 0, l.length]); } return r; };
  function nucleo(v, busca) {
    v.partes = partes(v, busca);
    return v.nucleo = new Map([...v.partes].filter(([k, [p, parte, n]]) => n && parte * n >= Math.min(2, n) && !vaga(p) && !DE_PASSAGEM.has(k) && !DE_PASSAGEM.has(radical(p)) && !GENERICAS.has(radical(p)) && !FORMATOS.has(k) && parte >= (raridade(p) >= 14 ? .25 : .45)));
  }
  // segunda busca, só com o assunto: a primeira, pelo título inteiro, às vezes só devolve cópias do mesmo vídeo
  function consulta(v) {
    const t = [...(v.partes || new Map())], nota = ([k, x]) => x[1] + (v.nucleo.has(k) ? 1 : 0), r = [...t].filter(x => v.nucleo.has(x[0]) || x[1][1] >= .25 || !v.nucleo.size).sort((a, b) => nota(b) - nota(a)).slice(0, 3);
    return t.filter(x => r.includes(x)).map(x => x[1][0].replace(/^(pr[eé]|p[oó]s)(?=hist|guerra)/, '$1-')).join(' ');
  }
  /* Ligação de um vídeo aberto com um candidato. b1 e b2: posição nas duas buscas (-1 se não veio); rec: está nos recomendados.
     "fraco" é o que a busca trouxe sem outra prova: só completa a lista quando falta coisa melhor. */
  function parente(v, u, {b1 = -1, b2 = -1, rec = false} = {}) {
    const busca = b1 >= 0 || b2 >= 0, mais = (b1 >= 0 ? .12 : 0) + (rec ? .05 : 0), l = laco(v, u); if (l) return {...l, f: l.f + mais};
    const s = semelhanca(v, u) - (v.c && v.c === u.c ? BONUS_CANAL : 0), mesmo = [...v.assuntos].some(t => u.assuntos.has(t)), briga = v.assuntos.size && u.assuntos.size && !mesmo;
    const ps = new Set(palavras(juntar(u.t)).map(raiz)), c = [...(v.nucleo || [])].filter(([k]) => ps.has(k)).sort((x, y) => y[1][1] - x[1][1]);
    if (c.length > 1 || c.length && !briga) return {f: .42 + .1 * Math.min(3, c.length) + .1 * c[0][1][1] + .4 * s + mais, por: 'Em comum: ' + c.slice(0, 2).map(x => x[1][0]).join(', ')};
    // a busca e o YouTube também erram: se as descrições não têm nada em comum, não é parente
    if (briga || !busca || ricos(v, u) && !mesmo && emComum(v, u).c < .02) return null;
    if (s > .38) return {f: .3 + .4 * s + mais, por: 'Título parecido'};
    if (rec && s > .08) return {f: .25 + .4 * s + mais, por: 'O YouTube relaciona os dois'};
    if (b1 >= 0 && b1 < 12 && (s > .1 || mesmo && s > -.05)) return {f: .1 + .4 * s, por: 'Veio na busca pelo assunto', fraco: true};
    return null;
  }
  // quanto dois títulos contam a mesma coisa: palavras específicas em comum, a parte que elas são de tudo o que os dois dizem e do título menor e a semelhança
  const especificas = v => v.espec ||= new Set(uteis(v.t.replace(/#\S+/g, ' ')).filter(p => p.length > 2 && !GENERICAS.has(radical(p)) && !DE_PASSAGEM.has(radical(p)) && !vaga(p) && !/^\d+$/.test(p)).map(raiz));
  function comuns(a, b) { const x = especificas(a), y = especificas(b); let n = 0; for (const p of x) if (y.has(p)) n++; return {n, parte: n / (x.size + y.size - n || 1), cobre: n / (Math.min(x.size, y.size) || 1), get s() { return semelhanca(a, b) - (a.c && a.c === b.c ? BONUS_CANAL : 0); }}; }
  return {comuns, assunto: v => temaDe(v), carregar, prepararTemas, organizar, preparar, semelhanca, laco, nucleo, consulta, parente, agrupar, nomear, semAcento: s => semAcento(limpar(s))};
})();
if (typeof module !== 'undefined') module.exports = Sentido;
