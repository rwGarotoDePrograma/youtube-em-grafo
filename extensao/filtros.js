/* Filtros do mapa: as contas (idioma, data, números) e a caixa onde se escolhe. */
var Filtros = (() => {
  const DIA = 864e5, limpo = s => String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  const VAZIO = {tem: '', nao: '', idiomas: [], temas: [], vMin: '', vMax: '', de: '', ate: '', dMin: '', dMax: '', vistos: false, guardados: false, separados: false};
  const NOMES = {pt: 'Português', en: 'Inglês', es: 'Espanhol', fr: 'Francês', de: 'Alemão', it: 'Italiano', ja: 'Japonês', ko: 'Coreano', zh: 'Chinês', ru: 'Russo', ar: 'Árabe', hi: 'Híndi', '?': 'Não identificado'};

  /* ---------- idioma, pelo título ---------- */
  const lista = s => new Set(s.split(' '));
  const PISTAS = {
    pt: lista('não você vocês é são foi do da dos das no na nos nas em um uma uns umas os ao aos à às com pelo pela seu sua seus suas meu minha mais muito muita isso esse essa este esta isto eu ele ela eles nós quem qual quando onde porque também já até só sem depois antes agora hoje ainda tudo nada todo toda todos todas ninguém melhor pior maior mundo vida dia dias ano anos fazer faz fiz tem têm ter vai vou está estão era ser pode sobre entre contra jeito coisas pessoas homem história jogo jogos aula completo melhores piores erros dinheiro brasil brasileiro brasileira partida explicada explicado completa insana insano parte o a e de que como para pra por se'),
    en: lista('the and of to is are was were be been i you he she it we they my your his her its our their this that these those what why how who when where which with without for from by at on in an not no do does did can could will would should just get got make made making into out up down about than then so if but every never ever most best worst first last only new old after before one all world life day days year years explained full story people something things has have had really actually'),
    es: lista('el los las del al y una con por qué más es son fue muy lo su sus mi tu yo él ella nosotros quién cuál cuando donde también ya hasta sin después antes ahora hoy todavía todo nada todos todas nadie mejor peor mayor mundo vida día días año años hacer hace hice tiene tienen tener está están era ser puede sobre entre hombre historia juego juegos la de que como para se un en a'),
    fr: lista('le les des du et une est sont avec pour dans sur pas plus qui quoi je tu il elle nous vous ce cette ces mon ma mes son sa ses au aux par la de un en que'),
    de: lista('der die das und ist sind nicht ein eine einen mit für auf von zu den dem des ich du er sie wir ihr wie was warum wer im am es'),
    it: lista('il gli di che è sono con per non una del della dei delle nel nella più come perché questo questa mio la un e in')};
  const uso = new Map(); for (const k in PISTAS) for (const p of PISTAS[k]) uso.set(p, (uso.get(p) || 0) + 1);
  const LETRAS = [['ja', /[\u3040-\u30ff]/g], ['ko', /[\uac00-\ud7af]/g], ['zh', /[\u4e00-\u9fff]/g], ['ru', /[\u0400-\u04ff]/g], ['ar', /[\u0600-\u06ff]/g], ['hi', /[\u0900-\u097f]/g]];
  function idioma(titulo) {
    const t = titulo.normalize('NFC').toLowerCase().replace(/[#@]\S+/g, ' '), total = (t.match(/\p{L}/gu) || []).length || 1;
    for (const [k, re] of LETRAS) if ((t.match(re) || []).length / total > .3) return k;
    const n = {pt: 0, en: 0, es: 0, fr: 0, de: 0, it: 0};
    for (const p of t.match(/\p{L}+/gu) || []) {
      for (const k in PISTAS) if (PISTAS[k].has(p)) n[k] += 1 / uso.get(p);
      if (/[ãõ]|ção$|ções$|nh[aoe]s?$|lh[aoe]s?$|ç[aou]|[êô]/.test(p)) n.pt += 1; if (/[áéíóúàâ]/.test(p)) n.pt += .5; if (/ñ|ción$|ciones$/.test(p)) n.es += 1.5; if (/(ing|tion|ness|ght|'s)$/.test(p) || /th|sh|wh|ck|ee|oo/.test(p)) n.en += .5; if (/[ßäöü]/.test(p)) n.de += 1; if (/(ado|ada|ados|adas|ando|endo|indo|eiro|eira|dade|agem|ou|ei|am|em)$/.test(p) && p.length > 4) n.pt += .4;
    }
    if (/[¿¡]/.test(t)) n.es += 2;
    if (n.pt && n.pt >= n.es * .85) n.es = 0; // português e espanhol dividem quase tudo; na dúvida, português
    const [[k, a], [, b]] = Object.entries(n).sort((x, y) => y[1] - x[1]); return a >= .5 && a > b * 1.15 ? k : '?';
  }
  /* Vale o idioma em que o vídeo foi feito: o que se fala nele e, sem isso, o título original. O título da home não conta,
     porque o YouTube traduz. Sem pista nenhuma, vale o idioma que o canal mais usa. lang vazio = ainda conferindo. */
  const saber = (v, orig, fala) => { v.orig = orig; v.fala = fala; v.lang = v.lingua = fala || idioma(orig); };
  function idiomas(V) {
    const canal = new Map(); for (const v of V) if (v.lingua && v.lingua !== '?' && v.c) { const m = canal.get(v.c) || canal.set(v.c, {}).get(v.c); m[v.lingua] = (m[v.lingua] || 0) + 1; }
    for (const v of V) v.lang = v.lingua === '?' ? Object.entries(canal.get(v.c) || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || '?' : v.lingua || '';
  }
  const nomes = new Intl.DisplayNames('pt-BR', {type: 'language'}), nomeDe = k => { if (NOMES[k]) return NOMES[k]; try { const n = nomes.of(k); return n[0].toUpperCase() + n.slice(1); } catch { return k; } };

  /* ---------- data: o YouTube só diz "há 6 meses", então cada vídeo tem um intervalo possível ---------- */
  const UNID = [[/^(a|ano|anos|y|yr|yrs|year|years|años|año)$/, 365.25], [/^(mes|meses|mo|mos|month|months)$/, 30.44], [/^(sem|semana|semanas|w|wk|wks|week|weeks)$/, 7], [/^(d|dia|dias|day|days)$/, 1], [/^(h|hora|horas|hr|hrs|hour|hours)$/, 1 / 24], [/^(m|min|mins|minuto|minutos|minute|minutes)$/, 1 / 1440], [/^(s|seg|segundo|segundos|sec|second|seconds)$/, 1 / 86400]];
  function publicado(meta, agora = Date.now()) {
    const t = limpo(meta); if (/\bontem\b|\byesterday\b/.test(t)) return [agora - 2 * DIA, agora - DIA];
    const m = /(?:\bha|\bhace)\s+(\d+)\s*([a-z]+)/.exec(t) || /(\d+)\s*([a-z]+)\s+(?:ago|atras)\b/.exec(t); if (!m) return null;
    const u = UNID.find(([re]) => re.test(m[2]))?.[1]; return u ? [agora - (+m[1] + 1) * u * DIA, agora - m[1] * u * DIA] : null;
  }
  const local = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d).getTime(); };
  const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  /* ---------- números escritos à mão: "10 mil", "1,5 mi", "200k", "10.000" ---------- */
  function numero(s) {
    const m = /^\s*([\d.,\s]*\d)\s*(mil|mi|milhao|milhoes|bi|bilhao|bilhoes|k|m|b)?\s*$/.exec(limpo(s)); if (!m) return null;
    const x = m[2] ? parseFloat(m[1].replace(/\s/g, '').replace(',', '.')) : +m[1].replace(/\D/g, '');
    return x * (/^(mil|k)$/.test(m[2]) ? 1e3 : /^(mi|milh.*|m)$/.test(m[2]) ? 1e6 : m[2] ? 1e9 : 1);
  }
  const bonito = n => new Intl.NumberFormat('pt-BR', {notation: 'compact', maximumFractionDigits: 1}).format(n).replace(/\u00a0/g, ' ');
  const minutos = s => { const x = parseFloat(String(s).replace(',', '.')); return Number.isFinite(x) ? x : null; };

  /* ---------- a decisão ---------- */
  const termos = s => limpo(s).split(',').map(x => x.trim()).filter(Boolean);
  function compilar(F, canais = [], salvos = new Map()) {
    const tem = termos(F.tem), nao = termos(F.nao); let a = numero(F.vMin), b = numero(F.vMax), x = minutos(F.dMin), y = minutos(F.dMax), de = F.de ? local(F.de) : null, ate = F.ate ? local(F.ate) + DIA : null;
    if (a !== null && b !== null && a > b) [a, b] = [b, a]; if (x !== null && y !== null && x > y) [x, y] = [y, x]; if (de !== null && ate !== null && de >= ate) [de, ate] = [ate - DIA, de + DIA];
    const I = new Set(F.idiomas), T = new Set(F.temas), C = new Set(canais);
    return v => {
      if (v.c && C.has(v.c)) return false;
      if (F.guardados && !salvos.has(v.id)) return false; if (F.vistos && v.visto) return false;
      if (I.size && !I.has(v.lang)) return false; if (T.size && !T.has(v.g?.mae || v.g?.nome)) return false;
      if (a !== null && !(v.v >= a) || b !== null && !(v.v <= b && v.v > 0)) return false;
      if (x !== null && !(v.d >= x * 60) || y !== null && !(v.d > 0 && v.d <= y * 60)) return false;
      if (tem.length || nao.length) { const t = limpo(v.t + ' ' + (v.orig || '') + ' ' + v.c); if (tem.length && !tem.some(p => t.includes(p)) || nao.some(p => t.includes(p))) return false; }
      if (de !== null || ate !== null) {
        if (!v.pub) return false; const [i, f] = v.pub, junto = Math.min(f, ate ?? Infinity) - Math.max(i, de ?? -Infinity);
        // data exata: dentro ou fora. Data aproximada: passa se for mais provável estar dentro
        if (f - i < 1 ? junto < 0 || f === ate : junto < .5 * Math.min(f - i, (ate ?? Infinity) - (de ?? -Infinity))) return false;
      }
      return true;
    };
  }
  const ativos = F => !!F.tem.trim() + !!F.nao.trim() + !!F.idiomas.length + !!F.temas.length + !!(F.vMin || F.vMax) + !!(F.de || F.ate) + !!(F.dMin || F.dMax) + !!F.vistos + !!F.guardados;

  /* ---------- a caixa ---------- */
  function montar({el, mudou, liberar, puxar, desvotar, avisarYT}) {
    let F = {...VAZIO}, canais = [], adia = 0; const caixa = el('section', {id: 'filtros', hidden: true, 'aria-label': 'Filtros'});
    const resumo = el('p', {role: 'status'}), bLimpa = el('button', {className: 'acao', textContent: 'Limpar', onclick: () => usar({...VAZIO})}), bPuxa = el('button', {className: 'acao', textContent: 'Procurar mais na home', onclick: () => puxar()});
    const avisa = () => { clearTimeout(adia); mudou(F); };
    const campo = (k, rotulo, extra = {}) => {
      const i = el('input', {type: 'text', autocomplete: 'off', spellcheck: false, 'aria-label': rotulo, ...extra}); i.oninput = () => { F[k] = i.value; clearTimeout(adia); adia = setTimeout(avisa, 250); atalhos(); };
      if (k === 'vMin' || k === 'vMax') i.onchange = () => { const n = numero(i.value); i.toggleAttribute('aria-invalid', !!i.value.trim() && n === null); if (n !== null) { F[k] = i.value = bonito(n); avisa(); } };
      i.ler = () => { if (i.value !== F[k]) i.value = F[k]; i.removeAttribute('aria-invalid'); }; return i;
    };
    const c = {tem: campo('tem', 'Tem que ter', {placeholder: 'ex.: linux, python'}), nao: campo('nao', 'Não pode ter', {placeholder: 'ex.: shorts, react'}), vMin: campo('vMin', 'Mínimo de visualizações', {placeholder: 'ex.: 10 mil'}), vMax: campo('vMax', 'Máximo de visualizações', {placeholder: 'ex.: 1 mi'}),
      de: campo('de', 'Publicado a partir de', {type: 'date'}), ate: campo('ate', 'Publicado até', {type: 'date'}), dMin: campo('dMin', 'Duração mínima em minutos', {placeholder: 'min', inputMode: 'decimal'}), dMax: campo('dMax', 'Duração máxima em minutos', {placeholder: 'min', inputMode: 'decimal'})};
    const prontos = [];
    const pronto = (txt, faz) => { const b = el('button', {className: 'ficha', textContent: txt}); b.vale = () => Object.entries(faz()).every(([k, x]) => F[k] === x); b.onclick = () => { const x = faz(); usar({...F, ...(b.vale() ? Object.fromEntries(Object.keys(x).map(k => [k, ''])) : x)}); }; prontos.push(b); return b; };
    const atras = n => iso(Date.now() - n * DIA), faixa = (a, b) => el('div', {className: 'faixa'}, a, el('span', {textContent: 'até'}), b), linha = (...f) => el('div', {className: 'fichas'}, ...f);
    const liga = (k, txt) => { const i = el('input', {type: 'checkbox'}); i.onchange = () => { F[k] = i.checked; avisa(); atalhos(); }; i.ler = () => i.checked = F[k]; c[k] = i; return el('label', {className: 'liga'}, i, txt); };
    const fIdiomas = linha(), fTemas = linha(), fCanais = linha(), bloco = (t, ...f) => el('fieldset', {}, el('legend', {textContent: t}), ...f), bCanais = bloco('Canais escondidos', fCanais), fMenos = linha(), fMais = linha(), nGosto = el('p', {className: 'nota'}), iAvisa = el('input', {type: 'checkbox', onchange: () => avisarYT(iAvisa.checked)}), bGosto = bloco('Seu gosto', nGosto, el('p', {className: 'nota sub', textContent: 'Menos como estes'}), fMenos, el('p', {className: 'nota sub', textContent: 'Mais como estes'}), fMais, el('label', {className: 'liga'}, iAvisa, 'Avisar o YouTube também')), notaIdioma = el('p', {className: 'nota'});
    caixa.append(el('div', {className: 'topo'}, resumo, bLimpa), bPuxa,
      bloco('Tem que ter', c.tem), bloco('Não pode ter', c.nao), bloco('Assunto', fTemas), bloco('Idioma original', fIdiomas, notaIdioma),
      bloco('Visualizações', faixa(c.vMin, c.vMax), linha(pronto('Até 10 mil', () => ({vMin: '', vMax: '10 mil'})), pronto('100 mil ou mais', () => ({vMin: '100 mil', vMax: ''})), pronto('1 mi ou mais', () => ({vMin: '1 mi', vMax: ''})))),
      bloco('Data de publicação', faixa(c.de, c.ate), linha(pronto('7 dias', () => ({de: atras(7), ate: ''})), pronto('30 dias', () => ({de: atras(30), ate: ''})), pronto('1 ano', () => ({de: atras(365), ate: ''})), pronto('Mais de 1 ano', () => ({de: '', ate: atras(365)}))), el('p', {className: 'nota', textContent: 'Na home o YouTube só informa “há 6 meses”, então a data é aproximada. Ela fica exata quando você abre o vídeo.'})),
      bloco('Duração em minutos', faixa(c.dMin, c.dMax), linha(pronto('Até 10', () => ({dMin: '', dMax: '10'})), pronto('10 a 30', () => ({dMin: '10', dMax: '30'})), pronto('30 ou mais', () => ({dMin: '30', dMax: ''})))),
      el('div', {className: 'ligas'}, liga('vistos', 'Esconder os que já assisti'), liga('guardados', 'Só os guardados'), liga('separados', 'Não juntar os que contam a mesma notícia')), bGosto, bCanais);
    function atalhos() { for (const b of prontos) b.setAttribute('aria-pressed', b.vale()); }
    function usar(novo, calado) { F = novo; for (const k in c) c[k].ler(); atalhos(); if (!calado) avisa(); }
    // fichas com a contagem de cada opção. Os botões são reaproveitados: recriar no meio de um clique faria o clique sumir
    function fichas(onde, k, opcoes) {
      const tem = new Map([...onde.children].map(b => [b.valor, b]));
      const novas = opcoes.map(([valor, txt, n]) => {
        let b = tem.get(valor); if (!b) { b = el('button', {className: 'ficha'}, txt, el('small')); b.valor = valor; b.onclick = () => { F[k] = F[k].includes(valor) ? F[k].filter(x => x !== valor) : [...F[k], valor]; avisa(); }; }
        b.lastChild.textContent = n; b.setAttribute('aria-pressed', F[k].includes(valor)); return b;
      });
      for (const b of [...onde.children]) if (!novas.includes(b)) b.remove(); novas.forEach((b, i) => { if (onde.children[i] !== b) onde.insertBefore(b, onde.children[i] || null); });
    }
    function atualizar({tudo, vis, esconde, votos = [], avisaYT = true, barrados = 0}) {
      const fichaVoto = x => el('button', {className: 'ficha', title: x.v.t, 'aria-label': 'Tirar o voto de ' + x.v.t, textContent: (x.v.t.length > 34 ? x.v.t.slice(0, 32).trim() + '…' : x.v.t) + ' ×', onclick: () => desvotar(x.v.id)}), chave = votos.map(x => x.v.id + x.n).join();
      if (bGosto.chave !== chave) { bGosto.chave = chave; for (const [f, n] of [[fMenos, -1], [fMais, 1]]) { f.replaceChildren(...votos.filter(x => x.n === n).slice(0, 30).map(fichaVoto)); f.hidden = f.previousSibling.hidden = !f.children.length; } }
      iAvisa.checked = avisaYT; nGosto.textContent = !votos.length ? 'Use “Gostei” e “Menos como este” no painel de um vídeo ou no botão direito.' : barrados ? `${barrados} ${barrados > 1 ? 'vídeos escondidos' : 'vídeo escondido'} do mapa por causa disso.` : 'Nada escondido por causa disso agora.';
      canais = esconde; const conta = f => { const m = new Map(); for (const v of tudo) { const x = f(v); if (x) m.set(x, (m.get(x) || 0) + 1); } return m; }, junta = (m, k) => { for (const x of F[k]) if (!m.has(x)) m.set(x, 0); return [...m].sort((a, b) => b[1] - a[1]); };
      fichas(fIdiomas, 'idiomas', junta(conta(v => v.lang), 'idiomas').map(([x, n]) => [x, nomeDe(x), n])); fichas(fTemas, 'temas', junta(conta(v => v.g?.mae || v.g?.nome), 'temas').map(([x, n]) => [x, x, n]));
      const espera = tudo.filter(v => !v.lang).length; notaIdioma.textContent = espera ? `Conferindo em que idioma os vídeos foram feitos. Faltam ${espera}.` : 'Vale o idioma em que o vídeo foi feito. Título traduzido e dublagem não contam.';
      bCanais.hidden = !canais.length; fCanais.replaceChildren(...canais.map(x => el('button', {className: 'ficha', 'aria-label': 'Voltar a mostrar ' + x, textContent: x + ' ×', onclick: () => liberar(x)})));
      const n = ativos(F); resumo.textContent = n || canais.length ? `${vis.length} de ${tudo.length} vídeos` : `${tudo.length} vídeos, sem filtro`; bLimpa.disabled = !n;
    }
    return {caixa, atualizar, usar, bPuxa, get F() { return F; }};
  }
  return {VAZIO, NOMES, idioma, idiomas, saber, publicado, numero, bonito, compilar, ativos, montar};
})();
if (typeof module !== 'undefined') module.exports = Filtros;
