/* Lê vídeos do YouTube: da home já carregada na página e das páginas de vídeo e de busca. */
var YouTube = (() => {
  const texto = o => !o ? '' : typeof o === 'string' ? o : o.content ?? o.simpleText ?? (o.runs ? o.runs.map(r => r.text).join('') : '');
  const segundos = s => s.split(':').reduce((a, b) => a * 60 + +b, 0);
  function numero(s) {
    const m = s.toLowerCase().match(/([\d.,\s\u00a0]*\d)\s*(mil(?!h)|mi|k|m|bi|b|lakh|crore)?/); if (!m) return 0;
    const mult = {mil: 1e3, k: 1e3, mi: 1e6, m: 1e6, bi: 1e9, b: 1e9, lakh: 1e5, crore: 1e7}[m[2]];
    return mult ? parseFloat(m[1].replace(/\s/g, '').replace(',', '.')) * mult : +m[1].replace(/\D/g, '');
  }
  const VISTO = /"[a-z]*(ProgressBar|ResumePlayback)[a-z]*"/i; // a barrinha vermelha embaixo da capa
  const acha = (o, k) => { if (!o || typeof o !== 'object') return; if (k in o) return o[k]; for (const x in o) { const r = acha(o[x], k); if (r !== undefined) return r; } };
  // foto e endereço do canal, e quanto do vídeo já foi visto (0 a 1)
  const foto = o => { const u = acha(o, 'avatarViewModel')?.image?.sources?.[0]?.url || acha(o, 'thumbnails')?.[0]?.url || ''; return /^https:\/\/yt3\./.test(u) ? u : ''; };
  const casaDoCanal = o => { const u = acha(o, 'canonicalBaseUrl') || ''; return /^\/(@|channel\/)/.test(u) ? u : ''; };
  const andamento = o => { const n = acha(o, 'percentDurationWatched') ?? acha(o, 'startPercent'); return n ? Math.min(1, n / 100) : 0; };
  function deLockup(l) {
    if (l.contentType && l.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO') return null;
    const m = l.metadata?.lockupMetadataViewModel, linhas = m?.metadata?.contentMetadataViewModel?.metadataRows || [];
    const partes = linhas.map(r => (r.metadataParts || []).map(p => texto(p.text)).filter(Boolean)).filter(r => r.length);
    let dur = ''; (function w(o) { if (dur || !o || typeof o !== 'object') return; const t = o.thumbnailBadgeViewModel?.text; if (t && /^\d+(:\d\d)+$/.test(t)) dur = t; else Object.values(o).forEach(w); })(l.contentImage);
    const visto = VISTO.test(JSON.stringify(l.contentImage || {}));
    // na página do próprio canal não vem o nome dele, só visualizações e data
    const semCanal = partes.length === 1 && partes[0].length > 1 && /\d/.test(partes[0][0]);
    return {id: l.contentId, t: texto(m?.title), c: semCanal ? '' : partes[0]?.[0] || '', meta: semCanal ? partes[0] : partes.slice(1).flat(), dur, visto, prog: visto ? andamento(l.contentImage) : 0, foto: foto(m?.image), casa: casaDoCanal(m?.metadata) || casaDoCanal(m?.image)};
  }
  const deRenderer = r => ({id: r.videoId, t: texto(r.title), c: texto(r.ownerText || r.longBylineText || r.shortBylineText), meta: [texto(r.shortViewCountText || r.viewCountText), texto(r.publishedTimeText)].filter(Boolean), dur: texto(r.lengthText), visto: VISTO.test(JSON.stringify(r.thumbnailOverlays || [])), prog: andamento(r.thumbnailOverlays), foto: foto(r.channelThumbnailSupportedRenderers || r.avatar), casa: casaDoCanal(r.ownerText || r.longBylineText || r.shortBylineText)});
  function arruma(v) {
    if (!v || !/^[\w-]{11}$/.test(v.id || '') || !v.t) return null;
    const d = v.dur ? segundos(v.dur) : 0, vistas = v.meta.find(x => /\d/.test(x)) || '';
    const quando = v.meta.find(x => /\d.*\b(ago|atrás)\b|\bh(á|ace)\s+\d|ontem|yesterday/i.test(x)) || '';
    return {quando, visto: !!v.visto, prog: v.prog || 0, foto: v.foto || '', casa: v.casa || '', id: v.id, t: v.t.replace(/\s+/g, ' ').trim(), c: v.c.trim(), meta: v.meta.slice(0, 2).map((x, i) => !i && /^[\d.,\s\u00a0]+(mil|mi|bi|k|m|b)?$/i.test(x) ? x + ' visualizações' : x).join(', '), dur: v.dur, d, v: numero(vistas)};
  }
  function achar(raiz) {
    const r = new Map();
    (function w(o) {
      if (!o || typeof o !== 'object') return;
      if (Array.isArray(o)) return o.forEach(w);
      for (const k in o) {
        if (k === 'adSlotRenderer' || k === 'reelShelfRenderer') continue;
        const v = k === 'lockupViewModel' ? deLockup(o[k]) : k === 'videoRenderer' || k === 'compactVideoRenderer' ? deRenderer(o[k]) : undefined;
        if (v === undefined) w(o[k]); else { const a = arruma(v); if (a && !r.has(a.id)) r.set(a.id, a); }
      }
    })(raiz);
    return [...r.values()];
  }
  // lê o que está escrito na tela: muda bem menos que os dados internos da página
  function textos(raiz) {
    const r = [], w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const t = w.currentNode.nodeValue.trim(); if (t && /[\p{L}\p{N}]/u.test(t)) r.push(t); } return r;
  }
  function daTela(el) {
    if (el.querySelector('ytd-ad-slot-renderer, ytd-in-feed-ad-layout-renderer')) return null;
    const links = [...el.querySelectorAll('a[href*="/watch?v="]')], a = links.find(x => x.closest('h3') || x.id === 'video-title-link'); if (!a) return null;
    const u = new URL(a.href, location.origin); if (u.searchParams.has('list')) return null; // mixes e playlists ficam de fora
    const donos = [...el.querySelectorAll('a[href^="/@"], a[href^="/channel/"]')], canal = donos.map(x => x.textContent.trim()).find(Boolean) || '';
    const barra = el.querySelector('ytd-thumbnail-overlay-resume-playback-renderer #progress, [class*="ProgressBarHostWatchedProgressBarSegment"], [class*="OverlayProgressBar"] [style*="width"]');
    const linha = el.querySelector('yt-content-metadata-view-model, .ytContentMetadataViewModelHost, #metadata-line'), info = linha ? textos(linha).filter(t => t !== canal) : [];
    const dur = links.filter(x => x !== a).flatMap(textos).find(t => /^\d+(:\d\d)+$/.test(t)) || '';
    return arruma({id: u.searchParams.get('v'), t: (el.querySelector('h3') || a).textContent, c: canal || info.shift() || '', meta: info, dur, prog: (parseFloat(barra?.style.width) || 0) / 100, foto: [...el.querySelectorAll('img[src^="https://yt3."]')][0]?.src || '', casa: donos[0]?.getAttribute('href').split('?')[0] || '', visto: !!el.querySelector('ytd-thumbnail-overlay-resume-playback-renderer, yt-thumbnail-overlay-progress-bar-view-model, [class*="OverlayProgressBar"]')});
  }
  const lidos = new WeakMap();
  function home() {
    const r = new Map();
    for (const el of document.querySelectorAll('ytd-browse[page-subtype="home"] ytd-rich-item-renderer')) {
      // o cartão se completa aos poucos; depois de quatro leituras iguais, só volta a ser lido se trocar de vídeo
      const link = el.querySelector('a[href*="/watch?v="]')?.href || '', m = lidos.get(el); let v = m?.v;
      if (!m || m.link !== link || m.n < 4) { v = daTela(el); const como = v ? JSON.stringify(v) : ''; lidos.set(el, {link, v, como, n: m && m.link === link && m.como === como && v ? m.n + 1 : 0}); }
      if (v && !r.has(v.id)) r.set(v.id, v);
    }
    return [...r.values()];
  }
  /* Os dados da página, sem executar nada. Desde 26/12/2026 o YouTube manda numa etiqueta própria;
     quem ainda recebe a página antiga tem "ytInitialData = {…}", e aí é contar chaves até fechar. */
  function inicial(html) {
    const nova = /<script[^>]*\bid="yt-initial-data"[^>]*>/.exec(html); if (nova) { const i = nova.index + nova[0].length, f = html.indexOf('</script>', i); try { return JSON.parse(html.slice(i, f < 0 ? undefined : f)); } catch { /* tenta do jeito antigo */ } }
    const m = /ytInitialData["'\]]*\s*=\s*(?=\{)/.exec(html); if (!m) return null;
    const i = m.index + m[0].length; let n = 0, s = false;
    for (let j = i; j < html.length; j++) {
      const c = html[j];
      if (s) { if (c === '\\') j++; else if (c === '"') s = false; }
      else if (c === '"') s = true; else if (c === '{') n++; else if (c === '}' && !--n) return JSON.parse(html.slice(i, j + 1));
    }
    return null;
  }
  /* Idioma em que o vídeo foi feito. O YouTube marca com final .4 a faixa de áudio original; as outras são dublagem.
     Sem faixa marcada, serve a legenda automática, desde que haja uma só: em vídeo dublado vem uma por dublagem. */
  function falaDe(html) {
    const m = /"audioTrack":\{"displayName":"[^"]*","id":"([a-z]{2,3})[^".]*\.4"/.exec(html); if (m) return m[1];
    const s = new Set([...html.matchAll(/"vssId":"a\.([a-z]{2,3})/g)].map(x => x[1])); return s.size === 1 ? [...s][0] : '';
  }
  // o título como o autor escreveu, sem a tradução automática. Resposta de menos de 1 KB
  async function original(id) {
    const r = await fetch('/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), {credentials: 'omit'}); if (!r.ok) throw Object.assign(new Error(r.status), {status: r.status}); return (await r.json()).title || '';
  }
  // só o começo da página do vídeo: para de baixar assim que passa da parte das faixas de áudio
  async function fala(id) {
    const r = await fetch('/watch?v=' + id, {credentials: 'omit'}); if (!r.ok) throw Object.assign(new Error(r.status), {status: r.status}); const l = r.body.getReader(), d = new TextDecoder(); let html = '';
    for (;;) { const {done, value} = await l.read(); if (done) break; html += d.decode(value, {stream: true}); if (html.includes('"publishDate":"', Math.max(0, html.length - value.length - 20))) { l.cancel(); break; } }
    return falaDe(html);
  }
  /* Freio: no máximo duas páginas por vez, com um respiro entre elas. Pedido demais faz o YouTube exigir verificação de robô;
     quando ele recusa, a extensão para de pedir por um tempo em vez de insistir. */
  const VAGAS = 2, RESPIRO = 250, PAUSA = 90000; let andando = 0, ultimo = 0, parado = 0; const espera = [];
  const cansado = () => Date.now() < parado;
  function chamar() {
    if (!espera.length || andando >= VAGAS) return; andando++; const vai = espera.shift(), falta = Math.max(0, ultimo + RESPIRO - Date.now()); ultimo = Date.now() + falta;
    setTimeout(() => vai().finally(() => { andando--; chamar(); }), falta);
  }
  const pedir = url => new Promise((ok, nao) => {
    espera.push(async () => {
      if (cansado()) return nao(Object.assign(new Error('pausa'), {pausa: true}));
      // a verificação fica em outro endereço, que a página não pode ler: por isso o redirecionamento é tratado como recusa
      try { const r = await fetch(url, {credentials: 'include', redirect: 'manual'}); if (r.type === 'opaqueredirect' || r.status === 429) { parado = Date.now() + PAUSA; throw Object.assign(new Error('pausa'), {pausa: true}); } if (!r.ok) throw new Error(r.status); ok(await r.text()); } catch (e) { nao(e); }
    }); chamar();
  });
  async function pagina(url, extra = {}) {
    const html = await pedir(url), d = inicial(html); if (!d) throw new Error('sem dados'); extra.logado = /"LOGGED_IN":true/.test(html);
    // a página do vídeo traz o que a home esconde: o dia exato e o idioma falado
    extra.data = Date.parse(/"(?:publishDate|uploadDate)":"(\d{4}-[^"]+)"/.exec(html)?.[1]) || 0; extra.fala = falaDe(html); if (extra.id) try { extra.resumo = Resumo.de(html, d); } catch (e) { console.warn('[YouTube em grafo] resumo', e); } return d;
  }
  const relacionados = async id => { const extra = {id}, d = await pagina('/watch?v=' + id, extra), l = achar(d.contents?.twoColumnWatchNextResults?.secondaryResults || d).filter(v => v.id !== id); guardaCalor(id, calorDe(d)); return Object.assign(l, {extra}); };
  const buscar = async q => achar((await pagina('/results?search_query=' + encodeURIComponent(q))).contents);
  /* Descrição, tags, categoria e dia exato de um vídeo, numa resposta de uns 4 KB (a página inteira passa de 1 MB). Não toca nada nem entra no histórico.
     Tem fila e pausa próprias: se o YouTube recusar só isto, o mapa segue com os títulos e a busca de parecidos continua funcionando. */
  const LEVES = 2, FOLGA = 250, HORA = 3600000, naFila = []; let lendo = 0, vez = 0, leveParado = 0;
  // a pausa vale também para a próxima visita: insistir só piora
  const lembraPausa = typeof browser === 'undefined' ? Promise.resolve() : browser.storage.local.get({leveParado: 0}).then(r => { leveParado = Math.max(leveParado, r.leveParado); }, () => {});
  function pararLeve() { if (Date.now() >= leveParado) { leveParado = Date.now() + HORA; if (typeof browser !== 'undefined') browser.storage.local.set({leveParado}).catch(() => {}); } return Object.assign(new Error('pausa'), {pausa: true}); }
  function chamarLeve() {
    if (!naFila.length || lendo >= LEVES) return; lendo++; const vai = naFila.shift(), falta = Date.now() < leveParado ? 0 : Math.max(0, vez + FOLGA - Date.now()); vez = Date.now() + falta;
    setTimeout(() => vai().finally(() => { lendo--; chamarLeve(); }), falta);
  }
  const detalhes = (id, ja) => new Promise((ok, nao) => {
    naFila[ja ? 'unshift' : 'push'](async () => {
      await lembraPausa;
      if (cansado() || Date.now() < leveParado) return nao(Object.assign(new Error('pausa'), {pausa: true}));
      try {
        const r = await fetch('/youtubei/v1/player?prettyPrint=false', {method: 'POST', credentials: 'omit', redirect: 'manual', headers: {'content-type': 'application/json'}, body: JSON.stringify({context: {client: {clientName: 'WEB', clientVersion: '2.20261220.00.00', hl: 'pt', gl: 'BR'}}, videoId: id})});
        if (r.type === 'opaqueredirect' || r.status === 429) throw pararLeve(); if (!r.ok) throw new Error(r.status);
        const j = await r.json(), d = j.videoDetails, m = j.microformat?.playerMicroformatRenderer || {};
        // sem os dados do vídeo: ou ele saiu do ar, ou o YouTube quer confirmar que não é um robô (vem com código 200). Nos dois casos não há o que guardar
        if (!d) throw j.playabilityStatus?.status === 'ERROR' ? new Error('fora do ar') : pararLeve();
        ok({...Resumo.pistas({titulo: d.title, desc: d.shortDescription, tags: d.keywords, cat: m.category}), data: Date.parse(m.publishDate || m.uploadDate) || 0});
      } catch (e) { nao(e); }
    }); chamarLeve();
  });
  /* ---------- o seu voto, também no YouTube ----------
     Quem faz o pedido é a própria página do YouTube, do jeito que faria se você clicasse nela. A extensão não lê nem guarda nada do seu login.
     "Não tenho interesse" e "Não recomendar o canal" só existem no menu dos vídeos que o YouTube pôs na sua home. */
  const daPagina = () => window.wrappedJSObject || window;
  const logado = () => { try { return !!daPagina().ytcfg.get('LOGGED_IN'); } catch { return false; } };
  const MENU = {menos: /^(não tenho interesse|not interested|no me interesa)$/i, canal: /^(não recomendar (o |este |esse )?canal|don.t recommend (this )?channel|no recomendar (el |este )?canal)$/i}, DESFAZER = /^(desfazer|undo|deshacer)$/i;
  const respira = ms => new Promise(r => setTimeout(r, ms)), ate = async (f, ms) => { for (const fim = Date.now() + ms; ;) { const r = f(); if (r || Date.now() > fim) return r; await respira(60); } };
  const itensDoMenu = () => [...document.querySelectorAll('ytd-popup-container yt-list-item-view-model, ytd-popup-container ytd-menu-service-item-renderer')].filter(e => e.getBoundingClientRect().width > 0);
  async function fecharMenu() {
    if (!itensDoMenu().length) return true; document.body.click(); if (await ate(() => !itensDoMenu().length, 500)) return true;
    for (const d of document.querySelectorAll('ytd-popup-container tp-yt-iron-dropdown')) try { (d.wrappedJSObject || d).close(); } catch { /* não é um menu */ }
    return ate(() => !itensDoMenu().length, 800);
  }
  const botaoCom = (el, re) => [...el.querySelectorAll('button, a[role=button]')].find(b => re.test(b.textContent.trim()));
  const marcados = new Map(); let umPorVez = Promise.resolve();
  async function peloMenu(id, qual) {
    const el = [...document.querySelectorAll('ytd-browse[page-subtype="home"] ytd-rich-item-renderer')].find(e => e.querySelector(`a[href*="/watch?v=${id}"]`)); if (!el) return 'fora';
    const b = el.querySelector('yt-lockup-metadata-view-model button, ytd-menu-renderer button') || [...el.querySelectorAll('button')].at(-1); if (!b) return 'falhou';
    if (!await fecharMenu()) return 'falhou'; // um menu aberto é de outro vídeo
    b.click(); if (!await ate(() => itensDoMenu().length, 2500)) return 'falhou'; await respira(120);
    const i = itensDoMenu().find(e => MENU[qual].test(e.textContent.trim())); if (!i) { await fecharMenu(); return 'fora'; }
    (i.querySelector('button, a, tp-yt-paper-item') || i).click(); marcados.set(id, el);
    const foi = await ate(() => botaoCom(el, DESFAZER), 5000); await fecharMenu(); return foi ? 'ok' : 'falhou'; // o YouTube troca o vídeo por um aviso com "Desfazer" quando aceita
  }
  const cru = x => x?.wrappedJSObject || x; // a página não rejeita quando dá erro: ele vem dentro da resposta
  async function servico(comando) {
    const app = document.querySelector('ytd-app'), d = {actionName: 'yt-service-request', returnValue: [], optionalAction: false, args: [app, comando]}, detail = typeof cloneInto === 'function' ? cloneInto(d, window, {wrapReflectors: true}) : d;
    app.dispatchEvent(new CustomEvent('yt-action', {bubbles: true, composed: true, detail})); const r = detail.returnValue[0]; if (!r) return 'falhou';
    // a promessa é da biblioteca da página: vista daqui ela parece um objeto qualquer, então o "then" tem que ser o de lá
    const p = cru(cru(r).ajaxPromise), la = f => typeof exportFunction === 'function' ? exportFunction(f, window) : f; if (typeof p?.then !== 'function') return 'falhou';
    return Promise.race([new Promise(fim => p.then(la(x => { const d = cru(cru(x)?.data); fim(d && !d.errorMetadata && !d.error ? 'ok' : 'falhou'); }), la(() => fim('falhou')))), respira(8000).then(() => 'falhou')]);
  }
  const curtir = (id, sim) => servico({clickTrackingParams: '', commandMetadata: {webCommandMetadata: {sendPost: true, apiUrl: '/youtubei/v1/like/' + (sim ? 'like' : 'removelike')}}, likeEndpoint: {status: sim ? 'LIKE' : 'INDIFFERENT', target: {videoId: id}}});
  async function desfazer(id) { const el = marcados.get(id), b = el?.isConnected && botaoCom(el, DESFAZER); marcados.delete(id); if (!b) return 'fora'; b.click(); return await ate(() => !botaoCom(el, DESFAZER), 4000) ? 'ok' : 'falhou'; }
  // o que: gostei, menos, canal, e "tirar" + o voto que está sendo desfeito
  const votar = (que, id) => umPorVez = umPorVez.catch(() => {}).then(() => !logado() ? 'conta' : que === 'gostei' || que === 'tirar gostei' ? curtir(id, que === 'gostei') : que.startsWith('tirar') ? desfazer(id) : peloMenu(id, que)).catch(e => { console.warn('[YouTube em grafo] voto', e); return 'falhou'; });
  /* ---------- outras origens do mapa ---------- */
  const listar = async url => { const extra = {}, d = await pagina(url, extra); return Object.assign(achar(d.contents || d), {extra, titulo: texto(acha(d.header, 'pageTitle')) || texto(d.metadata?.playlistMetadataRenderer?.title)}); };
  const inscricoes = () => listar('/feed/subscriptions'), playlist = id => listar('/playlist?list=' + encodeURIComponent(id));
  const idDePlaylist = s => /[?&]list=([\w-]{10,})/.exec(s)?.[1] || (/^\s*((?:PL|UU|FL|OL|LL)[\w-]{10,})\s*$/.exec(s)?.[1] ?? '');
  async function minhasPlaylists() {
    const extra = {}, d = await pagina('/feed/playlists', extra), r = new Map();
    (function w(o) { if (!o || typeof o !== 'object') return; const l = o.lockupViewModel; if (l?.contentType === 'LOCKUP_CONTENT_TYPE_PLAYLIST' && l.contentId) r.set(l.contentId, texto(l.metadata?.lockupMetadataViewModel?.title)); else Object.values(o).forEach(w); })(d.contents);
    return Object.assign([...r].filter(x => x[1]).map(([id, nome]) => ({id, nome})), {extra});
  }
  // o histórico vem separado por dia: "Hoje", "Ontem", "segunda-feira", "20 de dez."
  async function historico() {
    const extra = {}, d = await pagina('/feed/history', extra), dias = [];
    (function w(o) { if (!o || typeof o !== 'object') return; const s = o.itemSectionRenderer; if (!s) return void Object.values(o).forEach(w); const v = achar(s.contents); if (v.length) dias.push({dia: texto(acha(s.header, 'title')), videos: v}); })(d.contents);
    return Object.assign(dias, {extra});
  }
  async function doCanal(casa, nome) { if (!/^\/(@[^/?#]+|channel\/[\w-]+)$/.test(casa)) return []; return (await listar(casa + '/videos')).map(v => ({...v, c: v.c || nome, casa: v.casa || casa})); }
  /* ---------- trechos do vídeo para a prévia ----------
     Usa o player mudo que a própria home tem para quando o mouse passa numa capa. Um vídeo por vez, uns 9 segundos ao todo;
     o YouTube recebe o mesmo aviso que recebe da prévia dele. Se vier anúncio, a prévia desiste e fica a capa. */
  let vezTrecho = 0, naCapa = null, picoParado = 0; const calores = new Map();
  // o gráfico "Mais repetidos" que aparece em cima da barra do vídeo: cem pedaços, cada um com o quanto foi revisto
  function calorDe(d) {
    const l = (d?.frameworkUpdates?.entityBatchUpdate?.mutations || []).map(m => m.payload?.macroMarkersListEntity?.markersList).find(m => /HEATMAP/.test(m?.markerType)); if (!l?.markers?.length) return [];
    const m = l.markers.map(x => ({t: x.startMillis / 1000, d: x.durationMillis / 1000, n: x.intensityScoreNormalized || 0})), selo = l.markersDecoration?.timedMarkerDecorations?.[0], meio = m.map(x => x.n).sort((a, b) => a - b)[m.length >> 1];
    // o comecinho é sempre alto porque todo mundo passa por ele: não conta
    const topos = m.filter((x, i) => i >= 4 && x.n > meio * 1.1 && x.n >= (m[i - 1]?.n ?? 0) && x.n >= (m[i + 1]?.n ?? 0)).sort((a, b) => b.n - a.n), fica = [], fim = m.at(-1).t + m.at(-1).d;
    if (selo) { const de = selo.visibleTimeRangeStartMillis / 1000, ate = selo.visibleTimeRangeEndMillis / 1000, x = m.filter((x, i) => i >= 4 && x.t >= de && x.t <= ate).sort((a, b) => b.n - a.n)[0]; if (x) topos.unshift(x); }
    for (const x of topos) if (fica.length < 3 && fica.every(y => Math.abs(y.t - x.t) > Math.max(8, fim * .07))) fica.push(x);
    return fica.map(x => Math.max(0, Math.floor(x.t + x.d / 2 - 1.5)));
  }
  const guardaCalor = (id, l) => { calores.set(id, l); if (calores.size > 400) calores.delete(calores.keys().next().value); return l; };
  // os momentos mais vistos, do mais forte ao mais fraco. Vazio quando o vídeo não tem o gráfico
  async function picos(id) {
    if (calores.has(id)) return calores.get(id); if (cansado() || Date.now() < picoParado) return [];
    try {
      const r = await fetch('/youtubei/v1/next?prettyPrint=false', {method: 'POST', credentials: 'omit', redirect: 'manual', signal: AbortSignal.timeout(3000), headers: {'content-type': 'application/json'}, body: JSON.stringify({context: {client: {clientName: 'WEB', clientVersion: '2.20261220.00.00', hl: 'pt', gl: 'BR'}}, videoId: id})});
      if (r.type === 'opaqueredirect' || r.status === 429) { picoParado = Date.now() + HORA; return []; } if (!r.ok) return [];
      return guardaCalor(id, calorDe(await r.json()));
    } catch { return []; }
  }
  // cada card da home guarda, separado do link, o endereço da prévia dele: é ali que se diz em que segundo ela começa
  function enderecos(a) {
    try { const f = a.closest('ytd-rich-item-renderer').wrappedJSObject.rawProps?.data; for (const k of f ? Object.getOwnPropertySymbols(f) : []) { const p = f[k]?.value?.content?.lockupViewModel?.itemPlayback?.inlinePlayerData; if (p) return ['onSelect', 'onVisible'].map(k => p[k]?.innertubeCommand).filter(c => c?.watchEndpoint); } } catch { /* o YouTube mudou por dentro: a prévia começa do início */ } return [];
  }
  const doMouse = () => document.querySelector('ytd-video-preview .html5-video-player');
  const capaDe = id => [...document.querySelectorAll('ytd-rich-item-renderer a[href*="/watch?v="]')].find(a => a.querySelector('img') && !/[?&]list=/.test(a.href) && (!id || a.href.includes('v=' + id)));
  // o mapa fica na frente da home: estes avisos fazem as vezes do mouse passando na capa
  function mouse(a, entra) {
    const manda = (alvo, t, sobe) => alvo.dispatchEvent(new (t[0] === 'p' ? PointerEvent : MouseEvent)(t, {bubbles: sobe, composed: true, cancelable: true, view: window})), img = a.querySelector('img') || a;
    for (const t of entra ? ['pointerover', 'mouseover', 'mousemove'] : ['pointerout', 'mouseout']) manda(img, t, true);
    for (const t of entra ? ['pointerenter', 'mouseenter'] : ['pointerleave', 'mouseleave']) for (let e = a; e && e.localName !== 'ytd-rich-grid-renderer'; e = e.parentElement) manda(e, t, false);
    naCapa = entra ? a : null;
  }
  const quieto = () => { if (naCapa) mouse(naCapa, false); try { doMouse()?.wrappedJSObject.pauseVideo?.(); } catch { /* ainda montando */ } };
  // vídeo que não está na home não tem card para o mouse passar: o pedido vai direto ao player. Quando ele ainda não existe, ou ficou preso num anúncio, passar num card qualquer resolve
  async function acorda(vale) {
    const a = capaDe(); if (!a) return false; mouse(a, true); await ate(() => !vale() || doMouse()?.wrappedJSObject.getPlayerState?.() === 1, 4000); if (!vale()) return false;
    mouse(a, false); await respira(120); return vale() && !!doMouse();
  }
  // mostra(video, qual, quantos, instante, maisVisto) é chamado a cada quadro. Devolve quantos trechos tocou
  async function trechos(id, dur, mostra) {
    const meu = ++vezTrecho, vale = () => meu === vezTrecho; if (naCapa) mouse(naCapa, false); let feitos = 0, fim = [], antes = [];
    try {
      const fortes = await picos(id); if (!vale()) return 0; const capa = capaDe(id), quente = !!fortes.length;
      // sem o gráfico, três pontos espalhados pelo vídeo
      const pontos = quente ? fortes : dur > 45 ? [.15, .45, .75].map(x => Math.floor(dur * x)) : [0]; const cada = [0, 7, 4.5, 3.2][pontos.length];
      if (capa) { fim = enderecos(capa); antes = fim.map(c => c.watchEndpoint); }
      else if (!doMouse() && !await acorda(vale)) return 0;
      for (const [i, onde] of pontos.entries()) {
        if (capa) {
          if (naCapa) { mouse(capa, false); await respira(60); if (!vale()) return feitos; }
          fim.forEach((c, k) => { const O = window.wrappedJSObject.Object, w = O.assign(new O(), antes[k]); w.startTimeSeconds = onde; c.watchEndpoint = w; }); mouse(capa, true);
        }
        const p = await ate(() => !vale() || doMouse(), 5000); if (!vale() || !p) return feitos; const q = p.wrappedJSObject; const pede = () => q.loadVideoByPlayerVars(cloneInto({video_id: id, start: onde, autoplay: 1, is_inline_playback_no_ad: 1}, window));
        if (!capa) { pede(); if (!await ate(() => !vale() || q.getVideoData?.().video_id === id, 1200)) { if (!await acorda(vale)) return feitos; pede(); } }
        const v = await ate(() => { if (!vale() || p.classList.contains('ad-showing')) return true; const v = p.querySelector('video'); if (v && !v.muted) v.muted = true; return v && q.getVideoData?.().video_id === id && q.getPlayerState?.() === 1 && v.readyState > 2 && !v.seeking && !v.paused && (capa && !fim.length || Math.abs(v.currentTime - onde) < 4) && v; }, i ? 3000 : 6000);
        if (!vale() || v === true) return feitos; if (!v) { if (i) continue; return 0; }
        const certo = Math.abs(v.currentTime - onde) < 4, de = v.currentTime, limite = Date.now() + cada * 1000 + 900; while (vale() && v.currentTime - de < cada && Date.now() < limite && !v.ended && !p.classList.contains('ad-showing')) { mostra(v, i, certo ? pontos.length : 1, v.currentTime, quente && certo); await respira(66); } feitos++; if (!certo) break;
      }
    } catch (e) { console.warn('[YouTube em grafo] trechos', e); } finally { try { fim.forEach((c, k) => { c.watchEndpoint = antes[k]; }); } catch { /* o card saiu da página */ } if (vale()) quieto(); }
    return feitos;
  }
  function pararTrechos() { vezTrecho++; quieto(); }
  return {cansado, trechos, pararTrechos, detalhes, votar, logado, inscricoes, playlist, idDePlaylist, minhasPlaylists, historico, doCanal, home, relacionados, buscar, original, fala, falaDe, achar, inicial, numero};
})();
if (typeof module !== 'undefined') module.exports = YouTube;
