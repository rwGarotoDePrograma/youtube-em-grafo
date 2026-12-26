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
      const o = S.comuns(a, b), {n, parte, cobre} = o; if (n < 2) continue; const s = o.s; if (n >= 3 && cobre >= .6 && s > .3 || n >= 3 && parte >= .36 && s > .3 || n >= 2 && parte >= .5 && s > .42) pares.push([a, b, s]);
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

  /* ---------- do seu gosto ----------
     Canais que você não conhece, sobre o que você já gosta.
     gosto = [{v, w (o quanto diz de você), de (de onde veio)}] */
  // de quais gostos partir: pesa mais o que você marcou e o interesse que se repete; um vídeo solto da home quase não conta
  function sementes(gosto, S, usadas = new Set(), quantas = 4) {
    if (gosto.filter(x => x.w >= .7).length > 2) gosto = gosto.filter(x => x.w >= .7); // com gosto de verdade para usar, a home não opina
    const nota = gosto.map(({v, w}) => { let apoio = 0; for (const o of gosto) if (o.v !== v) { const l = S.laco(v, o.v); if (l) apoio += Math.min(1, l.f) * o.w * (l.por === 'Mesmo canal' ? .4 : 1); } return (w + .5 * Math.min(3, apoio)) * (w < .5 && apoio < .3 ? .2 : 1) * (.8 + .4 * Math.random()); });
    let l = gosto.map((x, i) => ({...x, nota: nota[i]})).sort((a, b) => b.nota - a.nota); if (l.filter(x => !usadas.has(x.v.id)).length < quantas) usadas.clear(); l = l.filter(x => !usadas.has(x.v.id));
    const r = [], igual = (a, b) => S.laco(a.v, b.v) || S.semelhanca(a.v, b.v) > .4 || S.comuns(a.v, b.v).n > 0;
    for (const x of l) if (r.length < quantas && !r.some(y => igual(x, y))) r.push(x); return r;
  }
  // em que idiomas você assiste. lista = [{lang, w}]. Um vídeo perdido noutro idioma não abre a porta para ele
  function linguasDe(lista) { const m = new Map(); let n = 0; for (const {lang, w} of lista) if (lang && lang !== '?') { m.set(lang, (m.get(lang) || 0) + w); n += w; } return new Set([...m].filter(x => x[1] >= n * .2).sort((a, b) => b[1] - a[1]).map(x => x[0])); } // o principal vem primeiro
  // o que o YouTube empurra para todo mundo não é descoberta
  const EMPURRADO = /podcast|cortes?\b|ao vivo|\blive\b|lula|bolsonaro|trump|pol[ií]tic|deputad|ufc|react(s|ion|ing)?\b|news\b|jornal/i;
  // o quanto um vídeo combina com o seu gosto inteiro, e com quais
  function combina(u, gosto, S) { const com = []; for (const {v, w} of gosto) { const l = v !== u && S.laco(u, v); if (l) com.push([v, l.f * Math.min(1, w)]); } com.sort((a, b) => b[1] - a[1]); return {soma: com.slice(0, 4).reduce((s, x) => s + x[1], 0), com: com.map(x => x[0])}; }
  /* achados = [[semente, [[vídeo, ligação], …]], …]. Exige prova forte com a semente, ou uma média e outro gosto seu confirmando.
     Um vídeo por canal, e nenhum canal que você já conhece. */
  function descobertas(achados, gosto, S, {canais, linguas, copia, por = 4}) {
    const ja = new Set(), foram = [], blocos = [], conhece = c => canais.has(c) || c.split(/ (?:e|and|y) |, /).some(p => canais.has(p)); // vídeo em parceria traz os dois nomes
    for (const [x, l] of achados) {
      const bons = l.filter(([u, k]) => u.c && !conhece(u.c) && u.d > 120 && u.d < 3 * 3600 && !k.fraco && k.f >= .4 && (!linguas.size || linguas.has(u.lang)) && !(u.v !== null && u.v < 1000) && copia(x.v, u) < .8)
        .map(([u, k]) => { const c = combina(u, gosto, S), outros = c.com.filter(v => v !== x.v); return {v: u, k, outros, nota: k.f + .3 * c.soma}; }).filter(o => o.k.f >= .55 || o.outros.length).sort((a, b) => b.nota - a.nota), r = [];
      for (const o of bons) { if (r.length >= por) break; if (ja.has(o.v.c) || foram.some(w => w === o.v || copia(w, o.v) > .6)) continue; ja.add(o.v.c); foram.push(o.v); r.push(o); }
      if (r.length) blocos.push({semente: x, videos: r});
    }
    return blocos;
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
  return {repetidos, sequencia, nivel, comeco, contraponto, outroLado, sementes, linguasDe, empurrado: v => EMPURRADO.test(v.t + ' ' + v.c), combina, descobertas, caminho, canais, dataDe, chaveMes, vizinho, mes, relogio};
})();
if (typeof module !== 'undefined') module.exports = Ideias;
