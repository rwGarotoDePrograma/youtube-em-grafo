/* Ícone da barra e atalho: alternam o grafo de qualquer lugar. Fora do YouTube, abrem a home já em grafo. */
const YT = {origins: ['https://www.youtube.com/*']}, PEDIDO = browser.runtime.getURL('acesso.html');

browser.action.onClicked.addListener(async aba => {
  // o pedido só vale se sair no mesmo instante do clique, então vem antes de qualquer espera; já liberado, não pergunta nada
  const tinha = browser.permissions.contains(YT), deu = browser.permissions.request(YT).catch(() => false);
  if (!await tinha) { if (await deu) await liberado(aba); return; }
  try { await browser.tabs.sendMessage(aba.id, 'alternar'); }
  catch { await browser.storage.local.set({grafo: true}); browser.tabs.create({url: 'https://www.youtube.com/'}); }
});

// o navegador só dá acesso ao YouTube numa instalação do zero; se ele se perder, a extensão fica muda, então ela mesma avisa
async function liberado(aba) {
  await browser.storage.local.set({grafo: true}); browser.action.setBadgeText({text: ''});
  // só a guia da frente recarrega: um vídeo tocando em outra não pode parar por isso
  if (/^https:\/\/www\.youtube\.com\/(\?|$)/.test(aba?.url || '')) return browser.tabs.reload(aba.id);
  return aba?.url === PEDIDO ? browser.tabs.update(aba.id, {url: 'https://www.youtube.com/'}) : browser.tabs.create({url: 'https://www.youtube.com/'});
}
async function conferir(abre) {
  if (await browser.permissions.contains(YT)) { browser.action.setBadgeText({text: ''}); return; }
  browser.action.setBadgeBackgroundColor({color: '#e8a23d'}); browser.action.setBadgeText({text: '!'});
  if (abre) browser.tabs.create({url: PEDIDO});
}
browser.runtime.onInstalled.addListener(() => setTimeout(conferir, 1500, true));
browser.runtime.onStartup.addListener(() => conferir(true));
browser.permissions.onAdded.addListener(() => conferir(false)); browser.permissions.onRemoved.addListener(() => conferir(false));

// botão do meio num vídeo do mapa: abre em outra guia, sem sair da atual
browser.runtime.onMessage.addListener((m, de) => {
  if (!/^[\w-]{11}$/.test(m?.guia || '')) return;
  // o Zen nem sempre diz de qual guia veio o pedido; sem isso, a nova só não fica ao lado da atual
  return browser.tabs.create({url: 'https://www.youtube.com/watch?v=' + m.guia, active: false, ...(de.tab ? {openerTabId: de.tab.id} : {})}).then(() => true);
});

// os sons do mapa antes do primeiro clique na página. Pedido velho, de quando esta página dormia, não toca atrasado
browser.runtime.onMessage.addListener(m => {
  if (Sons.tipos.includes(m?.som) && Date.now() - m.t < 400) Sons.soar(m.som, Number.isInteger(m.n) && m.n >= 0 ? m.n : 0);
});
