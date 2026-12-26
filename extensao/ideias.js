/* As contas por trás das novidades: repetidos, tempo livre, por onde começar, outro lado, fora da bolha, ponte, canais e mês.
   Não mexe na tela nem na internet: recebe vídeos e devolve listas. */
var Ideias = (() => {
  const DIA = 864e5, limpo = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const sorteia = l => l[Math.random() * l.length | 0];

  /* ---------- a mesma notícia contada por vários canais ----------
     Só junta canal diferente, publicado quase no mesmo dia e com mais de uma palavra específica em comum. */
  function repetidos(lista, S, agora = Date.now()) {
    const l = lista.filter(v => v.c && v.pub && v.pub[1] > agora - 60 * DIA), grupos = [], pares = [];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      const a = l[i], b = l[j]; if (a.c === b.c || Math.max(a.pub[0], b.pub[0]) - Math.min(a.pub[1], b.pub[1]) > 3 * DIA) continue;
      const {n, parte, cobre, s} = S.comuns(a, b); if (n >= 3 && cobre >= .6 && s > .3 || n >= 3 && parte >= .36 && s > .3 || n >= 2 && parte >= .5 && s > .42) pares.push([a, b, s]);
    }
    // cada um precisa repetir quase todos do grupo: sem isso, A parece B, B parece C, e notícias diferentes da mesma pessoa viram uma só
    const bate = new Map(); for (const [a, b] of pares) { (bate.get(a) || bate.set(a, new Set()).get(a)).add(b); (bate.get(b) || bate.set(b, new Set()).get(b)).add(a); }
    const de = new Map(); for (const [a, b] of pares.sort((x, y) => y[2] - x[2])) {
      const A = de.get(a) || [a], B = de.get(b) || [b]; if (A === B) continue; let n = 0; for (const x of A) for (const y of B) if (bate.get(x)?.has(y)) n++; if (n < A.length * B.length * .75) continue;
      const J = [...A, ...B]; J.forEach(v => de.set(v, J));
    }
    for (const g of new Set(de.values())) grupos.push(g.sort((a, b) => b.v - a.v)); return grupos;
  }

  /* ---------- tenho X minutos ----------
     Tenta muitas sequências e fica com a que melhor enche o tempo com vídeos que conversam entre si. Nunca passa do tempo. */
  function sequencia(lista, minutos, afins, evitar = new Set()) {
    const teto = minutos * 60, l = lista.filter(v => v.d >= 45 && v.d <= teto && !(v.prog >= .9)); if (!l.length) return [];
    let melhor = [], nota = -1;
    for (let t = 0; t < 300; t++) {
      const seq = [sorteia(l)]; let soma = seq[0].d, liga = 0;
      while (seq.length < 8) {
        const cabem = l.filter(v => !seq.includes(v) && v.d <= teto - soma); if (!cabem.length) break; const u = seq.at(-1);
        const [v, a] = Array.from({length: Math.min(10, cabem.length)}, () => sorteia(cabem)).map(v => [v, afins(u, v)]).sort((x, y) => y[1] + y[0].d / teto * .25 - x[1] - x[0].d / teto * .25)[0];
        seq.push(v); soma += v.d; liga += a;
      }
      const cheio = soma / teto, n = (cheio > .8 ? .8 + (cheio - .8) * .5 : cheio) + .5 * (seq.length > 1 ? liga / (seq.length - 1) : .15) - .04 * Math.max(0, seq.length - 4) - (evitar.has(seq.map(v => v.id).sort().join()) ? 2 : 0) + Math.random() * .04;
      if (n > nota) { nota = n; melhor = seq; }
    }
    return melhor;
  }

  /* ---------- por onde começar ---------- */
  const BASICO = /\b(iniciantes?|do zero|o que (e|sao|significa)|introducao|introdutori[ao]|basic[ao]s?|basics?|beginners?|comecar|comecando|primeiros? (passos?|contatos?)|pra quem nao sabe|nao sabe|aprenda|fundamentos?|essentials?|getting started|crash course|101|what (is|are)|how to start|regras|aula 0*1|parte 0*1|part 0*1|ep(isodio)? 0*1|explained|explicad[ao]|resumao|for dummies|simples)\b/;
  const AVANCADO = /\b(avancad[ao]s?|advanced|aprofundad[ao]|a fundo|deep dive|masterclass|mestres?|grandmasters?|especialistas?|experts?|nivel (hard|pro|profissional)|profissional|estrategias?|strateg(y|ies)|otimiza\w*|optimiz\w*|internals|teoria|theory|erros|segredos|tecnicas|analise|analysis|pos-graduacao|mestrado|under the hood)\b/;
  function nivel(v) { const t = limpo(v.orig || v.t), b = BASICO.exec(t), a = AVANCADO.exec(t); return a && !b ? 1 : b && !a ? -1 : a && b ? (/iniciante|beginner|do zero/.test(t) ? -1 : 0) : 0; }
  // lista na ordem de relevância da busca. Devolve três levas, sem deixar um canal tomar conta
  function comeco(lista, porLeva = 3) {
    lista = lista.filter(v => v.d > 60); // ao vivo e trecho curtinho não ensinam
    const usados = new Set(), canais = new Map(), pega = l => { const r = []; for (const v of l) { if (r.length === porLeva) break; if (usados.has(v) || (canais.get(v.c) || 0) >= 2) continue; r.push(v); usados.add(v); canais.set(v.c, (canais.get(v.c) || 0) + 1); } return r; };
    const de = n => lista.filter(v => nivel(v) === n), meio = de(0), curto = [...meio].sort((a, b) => (a.d > 1500) - (b.d > 1500));
    const base = pega([...de(-1), ...curto]), fundo = pega(de(1)), depois = pega(meio);
    if (!fundo.length) fundo.push(...pega([...meio].sort((a, b) => b.d - a.d)));
    return {base, depois, fundo};
  }

  /* ---------- outro lado ---------- */
  const CONTRA = /\b(critic[ao]s?|critique|criticism|refut\w*|respost[ao] (a|ao|para)|respondendo|mentiras?|mitos?|myths?|debates?|errad[ao]s?|wrong|problemas? (com|d[aeo])|the problem|por ?que nao|why not|nao (funciona|vale|compre|caia|existe|acredite)|farsa|fraude|golpe|scam|exagero|overrated|superestimad[ao]|desmascar\w*|debunk\w*|controvers\w*|polemic[ao]s?|em defesa|in defense|sera (mesmo|que)|outro lado|other side)(?=\s|$|[^\p{L}])/u;
  const contraponto = v => CONTRA.exec(limpo(v.orig || v.t))?.[0].trim() || '';
  // um por canal, nunca o canal do próprio vídeo; quem mostra sinal de discordar vem primeiro
  function outroLado(v, lista, copia, max = 8) {
    const canais = new Set([v.c]), r = []; for (const u of [...lista].sort((a, b) => !!contraponto(b) - !!contraponto(a))) { if (canais.has(u.c) || copia(v, u) >= .8) continue; canais.add(u.c); r.push(u); if (r.length === max) break; } return r;
  }

  /* ---------- fora da bolha ---------- */
  const BUSCAS = {
    'Matemática': ['a matemática por trás de', 'paradoxo matemático explicado'], 'Ciência': ['descoberta científica documentário', 'como funciona a física quântica'], 'Vida marinha': ['criaturas do fundo do mar documentário', 'polvo inteligência documentário'],
    'História': ['história antiga documentário', 'civilizações perdidas história'], 'Música': ['como essa música foi feita', 'história do jazz brasileiro'], 'Casa e construção': ['marcenaria projeto do zero', 'casa pequena construção artesanal'],
    'Comida': ['comida de rua pelo mundo', 'história de um prato tradicional'], 'Viagem': ['vilarejo isolado documentário', 'viagem de trem mais longa do mundo'], 'Design': ['história do design gráfico', 'arquitetura brutalista explicada'], '3D e arte?': ['restauração de pintura antiga', 'como esse pintor mudou a arte'],
    'Mente e filosofia': ['estoicismo explicado', 'experimento de psicologia famoso'], 'Animais': ['formigas colônia documentário', 'comportamento animal surpreendente'], 'Esportes': ['escalada livre documentário', 'a história de um atleta improvável'], 'Carros': ['restauração de carro antigo completa', 'engenharia de fórmula 1 explicada'],
    'Linux': ['história do linux documentário'], 'Programação': ['como um jogo antigo cabia em poucos kilobytes'], 'Xadrez': ['partida de xadrez mais bonita da história'], 'Dinheiro e negócios': ['como essa empresa faliu documentário'], 'Filmes e séries': ['análise de filme clássico', 'como fizeram os efeitos especiais antigos'],
    'Saúde e treino': ['a ciência do sono explicada'], 'Idiomas': ['por que os idiomas mudam linguística', 'línguas em extinção'], 'Curiosidades': ['lugares mais isolados do mundo'], 'Tecnologia': ['história do computador documentário', 'como são feitos os chips'], 'Religião': ['história das religiões comparadas']
  };
  const BUSCAS_EN = {'Matemática': ['the math behind'], 'Ciência': ['science discovery documentary'], 'Vida marinha': ['deep sea creatures documentary'], 'História': ['ancient history documentary'], 'Música': ['how this song was made'], 'Casa e construção': ['woodworking project from scratch'], 'Comida': ['street food around the world'], 'Viagem': ['remote village documentary'], 'Design': ['history of graphic design'], '3D e arte?': ['painting restoration'], 'Mente e filosofia': ['stoicism explained'], 'Animais': ['ant colony documentary'], 'Esportes': ['free solo climbing documentary'], 'Carros': ['classic car restoration full'], 'Tecnologia': ['how chips are made'], 'Idiomas': ['endangered languages'], 'Curiosidades': ['most isolated places on earth'], 'Filmes e séries': ['classic film analysis']};
  // conta = Map(assunto → quantos você já tem). Sorteia entre os que menos aparecem, sem repetir os que já trouxe
  function bolha(conta, trouxe = new Set(), ingles = false, quantos = 3) {
    const B = ingles ? BUSCAS_EN : BUSCAS; let l = Object.keys(B).filter(a => !trouxe.has(a)); if (l.length < quantos) { trouxe.clear(); l = Object.keys(B); }
    return l.map(a => [a, (conta.get(a) || 0) + Math.random() * .9]).sort((x, y) => x[1] - y[1]).slice(0, quantos).map(([a]) => ({assunto: a, nome: a.replace('?', ''), busca: sorteia(B[a])}));
  }

  /* ---------- ponte entre dois vídeos ----------
     viz(v) → lista de [vizinho, motivo]. Procura o caminho mais curto pelos dois lados ao mesmo tempo. */
  function caminho(a, b, viz, max = 5) {
    const de = new Map([[a, null]]), fila = [[a, 0]];
    while (fila.length) { const [v, n] = fila.shift(); if (n >= max) continue; for (const [u, por] of viz(v)) { if (de.has(u) || v === a && u === b) continue; de.set(u, [v, por]); if (u === b) { const r = []; for (let x = b; x; x = de.get(x)?.[0]) r.unshift({v: x, por: de.get(x)?.[1] || ''}); return r; } fila.push([u, n + 1]); } }
    return null;
  }

  /* ---------- canais como mapa ---------- */
  function canais(videos, S, assunto) {
    const m = new Map(); for (const v of videos) if (v.c) { const k = m.get(v.c) || m.set(v.c, {nome: v.c, videos: [], foto: '', casa: ''}).get(v.c); k.videos.push(v); k.foto ||= v.foto; k.casa ||= v.casa; }
    const l = [...m.values()], pares = [];
    for (const k of l) { k.videos.sort((a, b) => b.v - a.v); const n = new Map(); for (const v of k.videos) { const t = assunto(v); if (t) n.set(t, (n.get(t) || 0) + 1); } k.assuntos = [...n].sort((a, b) => b[1] - a[1]).map(x => x[0]); }
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      let n = 0, melhor = null; for (const v of l[i].videos.slice(0, 6)) for (const u of l[j].videos.slice(0, 6)) { const p = S.laco(v, u); if (p) { n++; if (!melhor || p.f > melhor.f) melhor = p; } }
      if (melhor) pares.push([l[i], l[j], {f: Math.min(1, melhor.f + .06 * (n - 1)), por: melhor.por}]);
    }
    // cada canal guarda só os laços mais fortes, senão vira um novelo
    const tem = new Map(), liga = pares.sort((a, b) => b[2].f - a[2].f).filter(([a, b]) => { const x = tem.get(a) || 0, y = tem.get(b) || 0; if (x >= 4 && y >= 2 || y >= 4 && x >= 2) return false; tem.set(a, x + 1); tem.set(b, y + 1); return true; });
    return {canais: l, liga};
  }

  /* ---------- o mês ---------- */
  const MES = {jan: 0, fev: 1, feb: 1, mar: 2, abr: 3, apr: 3, mai: 4, may: 4, jun: 5, jul: 6, ago: 7, aug: 7, set: 8, sep: 8, out: 9, oct: 9, nov: 10, dez: 11, dec: 11};
  const SEMANA = [/^(dom|sun)/, /^(seg|mon)/, /^(ter|tue)/, /^(qua|wed)/, /^(qui|thu)/, /^(sex|fri)/, /^(sab|sat)/];
  function dataDe(txt, agora = Date.now()) {
    const t = limpo(txt).trim(), h = new Date(agora), hoje = new Date(h.getFullYear(), h.getMonth(), h.getDate()).getTime(), volta = n => new Date(h.getFullYear(), h.getMonth(), h.getDate() - n).getTime();
    if (/^(hoje|today)/.test(t)) return hoje; if (/^(ontem|yesterday)/.test(t)) return volta(1);
    const m = /(\d{1,2})(?: de|\.)?\s+([a-z]{3})[a-z]*\.?(?:(?: de|,)?\s+(\d{4}))?/.exec(t) || (x => x && [x[0], x[2], x[1], x[3]])(/^(?:[a-z]+,\s*)?([a-z]{3})[a-z]*\.?\s+(\d{1,2})(?:,?\s+(\d{4}))?/.exec(t));
    if (m && MES[m[2]] !== undefined) { const d = new Date(+m[3] || h.getFullYear(), MES[m[2]], +m[1]); if (!m[3] && d.getTime() > agora) d.setFullYear(d.getFullYear() - 1); return d.getTime(); }
    const i = SEMANA.findIndex(re => re.test(t)); return i < 0 ? 0 : volta((h.getDay() - i + 7) % 7 || 7);
  }
  const chaveMes = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const vizinho = (k, n) => { const [a, m] = k.split('-').map(Number); return chaveMes(new Date(a, m - 1 + n, 1).getTime()); };
  function mes(este, antes, assunto) {
    const conta = l => { const m = new Map(); for (const v of l) { const t = assunto(v) || 'Outros', x = m.get(t) || m.set(t, {nome: t, n: 0, seg: 0}).get(t); x.n++; x.seg += v.seg || 0; } return m; }, a = conta(este), b = conta(antes);
    const temas = [...a.values()].map(x => ({...x, antes: b.get(x.nome)?.n || 0})).sort((x, y) => (x.nome === 'Outros') - (y.nome === 'Outros') || y.n - x.n), cs = new Map(); for (const v of este) if (v.c) cs.set(v.c, (cs.get(v.c) || 0) + 1);
    return {total: este.length, seg: este.reduce((s, v) => s + (v.seg || 0), 0), temas, sumiram: [...b.values()].filter(x => x.n > 1 && !a.has(x.nome) && x.nome !== 'Outros').sort((x, y) => y.n - x.n).map(x => x.nome), novos: antes.length ? temas.filter(x => !x.antes && x.n > 1 && x.nome !== 'Outros').map(x => x.nome) : [], canais: [...cs].filter(x => x[1] > 1).sort((x, y) => y[1] - x[1]).slice(0, 5)};
  }
  const relogio = s => { s = Math.round(s / 60); return s < 60 ? `${s} min` : `${Math.floor(s / 60)} h${s % 60 ? ` ${s % 60} min` : ''}`; };
  return {repetidos, sequencia, nivel, comeco, contraponto, outroLado, bolha, caminho, canais, dataDe, chaveMes, vizinho, mes, relogio, BUSCAS, BUSCAS_EN};
})();
if (typeof module !== 'undefined') module.exports = Ideias;
