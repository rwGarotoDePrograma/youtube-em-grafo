/* Do que o vídeo trata, sem ter que assistir. Usa só o que já vem na página do vídeo:
   o resumo que o YouTube escreve para parte deles; sem ele, a descrição do autor sem a propaganda. E os capítulos, quando há. */
var Resumo = (() => {
  const acha = (o, k, r = []) => { if (o && typeof o === 'object') for (const [a, b] of Object.entries(o)) a === k ? r.push(b) : acha(b, k, r); return r; };
  const texto = o => !o ? '' : typeof o === 'string' ? o : o.content ?? o.simpleText ?? (o.runs || []).map(r => r.text).join('');
  const chave = s => s.normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
  const PROPAGANDA = /https?:|www\.|\.com\b|@\w|\bpix\b|inscrev|subscri|suscr[ií]b|ativ[ea]r? (o sininho|as notifica)|notifica[çc][õo]es|deix[ea] (o |seu |um )*(seu )?like|\blikes?\b|seja membro|vire membro|become a member|\bjoin\b|\bpatreon\b|apoi[ae]|vakinha|doa[çc]|cupom|\bcoupon\b|desconto|\bdiscount\b|% ?off|promo[çc]|oferta|garanta|matr[ií]cul|black friday|giveaway|sorteio|patroc[ií]n|sponsor|parceria|afiliad|affiliate|publi\b|clique|\bclick\b|\blinks?\b|acesse|baixe|download|cadastr|teste gr[aá]tis|free trial|lista de espera|turma|\bcurso completo|instagram|twitter|facebook|tik ?tok|telegram|whats ?app|discord|twitch|spotify|\bsiga\b|me segue|follow (me|us)|redes sociais|newsletter|\bcontato\b|\be-?mail\b|business inquir|copyright|direitos autorais|fair use|todos os direitos|all rights|\bcr[eé]ditos?\b|\bcredits\b|assist(a|ir) tamb[eé]m|veja tamb[eé]m|watch (more|next|also)|outros v[ií]deos|playlist|meu canal|my channel|nosso canal|our channel|see more|for more|bestsell|merch|\bloja\b|\bstore\b|compre|adquira|\bbuy\b|quer mandar|presentes para|encontre aqui|j[aá] conhece (o|a|os|as|nosso|meu)|pre[çc]o|mande |envie |equipamentos?|bem-?vind|welcome to|cap[ií]tulos|chapters|timestamps|refer[eê]ncias|c[oó]digo\b|use code/i;
  const HORA = /^[^\p{L}\p{N}]*((?:\d{1,2}:)?\d{1,2}:\d{2})[\s\])–—|:.•-]*(.*)$/u;
  const APRESENTA = /\b(n(este|esse|o) (v[ií]deo|epis[oó]dio|document[aá]rio|especial|tutorial|programa)|in (this|today[’']s) (video|episode|documentary)|en este v[ií]deo|hoje (vamos|voc[eê]|eu|a gente))\b/i; // a frase em que o autor diz do que é o vídeo
  const gritando = s => { const l = s.replace(/[^\p{L}]/gu, ''); return l.length > 12 && l.replace(/[^\p{Lu}]/gu, '').length > l.length * .6; };

  function autor(desc, titulo) {
    const t = chave(titulo), soltas = []; let frases = [], sem = 0;
    const linhas = desc.split('\n').map(l => l.trim()), link = l => /https?:|www\./.test(l || ''), palavras = s => new Set(s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) || []), doTitulo = palavras(titulo), combina = s => [...palavras(s)].some(p => doTitulo.has(p));
    for (let [n, linha] of linhas.entries()) {
      if (link(linha) || (link(linhas[n + 1]) || link(linhas[n - 1])) && !combina(linha) && !APRESENTA.test(linha)) continue; // texto colado num link é anúncio
      linha = linha.replace(/(\s*#[\p{L}\p{N}_]+){2,}/gu, ' ').replace(/\s#[\p{L}\p{N}_]+$/u, '').replace(/#(?=\p{L})/gu, '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{200B}\u{20E3}\u{1F3FB}-\u{1F3FF}\u{1F1E6}-\u{1F1FF}]/gu, ' ').replace(/^[\s*_=~•·✔✓➡►▶→-]+|[\s*_=~]+$/g, '').replace(/\s+/g, ' ').trim();
      if (HORA.test(linha) || linha.length < 40 || /[:：]$/.test(linha) || /^[\p{L} ]{3,22}:/u.test(linha) && linha.length < 90) { if (frases.length && ++sem > 4) break; continue; }
      for (const f of linha.match(/[^.!?…]+(?:[.!?…]+(?=\s|$|["”')])["”')]*|$)|\S[^]*?(?=\s|$)/g) || []) {
        const s = f.trim(), c = chave(s); if (s.length < 25 || PROPAGANDA.test(s) || gritando(s) || c && (t.includes(c) || c.includes(t) && c.length < t.length * 1.25) || frases.includes(s)) continue; (/[.!?…]["”')]*$/.test(s) || s.length > 110 ? frases : soltas).push(s);
      }
      if (frases.join(' ').length > 420) break;
    }
    if (!frases.length) frases = soltas.slice(0, 2).map(f => f + '.');
    // o que vem antes de "neste vídeo..." costuma ser recado
    const i = frases.findIndex(f => APRESENTA.test(f)); if (i > 1) frases = frases.slice(i);
    let r = ''; for (const f of frases) { if (r && (r + ' ' + f).length > 340) break; r += (r ? ' ' : '') + f; }
    if (r.length > 400) r = r.slice(0, 380).replace(/\s+\S*$/, '') + '…'; return r.length < 40 || r.length < 200 && doTitulo.size && !combina(r) && !APRESENTA.test(r) ? '' : r; // curto e sem nada do título: sobra de propaganda
  }
  const VAGO = /^(intro\w*|abertura|come[çc]o|in[ií]cio|start|opening|apresenta[çc][ãa]o|vinheta|conclus\w*|encerramento|final|fim|the end|end|outro|considera[çc][õo]es finais|final thoughts|an[uú]ncio|sponsor\w*|patroc\w*|recado\w*|avisos?|publi\w*|ad)[.!]?$/i;
  function capitulos(d, desc) {
    let l = acha(d, 'macroMarkersListItemRenderer').map(x => texto(x.title)); if (new Set(l).size < 3) l = desc.split('\n').map(x => HORA.exec(x.trim())?.[2]).filter(Boolean);
    l = [...new Set(l.map(x => x.replace(/^(cap[ií]tulo|chapter|parte|part)\s*\d+\s*[·:.–—-]\s*/i, '').replace(/^\d+[.)]\s+/, '').replace(/[\p{Extended_Pictographic}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim()))].filter(x => x.length > 2 && x.length < 110 && !VAGO.test(x) && !/\blikes?\b|inscrev|subscri|patroc|sponsor|cupom/i.test(x) && !/^(epis[oó]dio|parte|part|track|faixa)?\s*\d+$/i.test(x));
    return l.length < 3 ? [] : l;
  }
  const lista = (html, k) => { try { return JSON.parse(new RegExp('"' + k + '":(\\["(?:[^"\\\\]|\\\\.)*"(?:,"(?:[^"\\\\]|\\\\.)*")*\\])').exec(html)?.[1] || '[]'); } catch { return []; } };
  function de(html, d) {
    let desc = '', titulo = ''; const m = /"shortDescription":"((?:[^"\\]|\\.)*)"/.exec(html), t = /"videoDetails":\{"videoId":"[^"]*","title":"((?:[^"\\]|\\.)*)"/.exec(html);
    try { desc = m ? JSON.parse('"' + m[1] + '"') : texto(acha(d, 'attributedDescription')[0]); titulo = t ? JSON.parse('"' + t[1] + '"') : ''; } catch { /* sem descrição legível */ }
    const pronto = [...new Set(acha(d, 'videoSummaryParagraphViewModel').map(x => texto(x.text).trim()).filter(Boolean))].join(' ');
    return {texto: pronto || autor(desc, titulo), fonte: pronto ? 'Resumo feito pelo YouTube' : 'Da descrição do autor', partes: capitulos(d, desc), det: pistas({titulo, desc, tags: lista(html, 'keywords'), cat: /"category":"((?:[^"\\]|\\.)*)"/.exec(html)?.[1].replace(/\\u0026/g, '&') || ''}, pronto)};
  }
  /* O que serve para comparar dois vídeos: a descrição sem propaganda, as tags, as partes e a categoria. Curto, porque fica guardado. */
  function pistas({titulo = '', desc = '', tags = [], cat = ''}, pronto = '') {
    const ht = [...desc.matchAll(/#([\p{L}\p{N}_]{3,30})/gu)].map(m => m[1].replace(/_/g, ' ')), vistas = new Set(), l = [];
    for (const x of [...tags, ...ht]) { const k = chave(x); if (k.length > 2 && x.length < 45 && !vistas.has(k) && !PROPAGANDA.test(x)) { vistas.add(k); l.push(x.trim()); } if (l.length >= 24) break; }
    return {txt: (pronto || autor(desc, titulo)).slice(0, 500), tags: l, partes: capitulos({}, desc).slice(0, 14).map(x => x.slice(0, 70)), cat};
  }
  return {de, autor, capitulos, pistas};
})();
if (typeof module !== 'undefined') module.exports = Resumo;
