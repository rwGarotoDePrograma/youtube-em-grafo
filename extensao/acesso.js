/* Página que aparece quando a extensão está sem acesso ao YouTube. */
document.getElementById('liberar').addEventListener('click', async () => {
  const ok = await browser.permissions.request({origins: ['https://www.youtube.com/*']}).catch(() => false);
  if (!ok) { document.getElementById('aviso').textContent = 'Ainda sem acesso. Clique de novo e escolha permitir.'; return; }
  await browser.storage.local.set({grafo: true}); location.replace('https://www.youtube.com/');
});
