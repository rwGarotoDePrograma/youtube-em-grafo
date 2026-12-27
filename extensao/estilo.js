/* O visual, no espírito do "Folio" (seg6/dotfiles): tinta e papel, serifa para ler, letra pixelada para os comandos,
   linhas de 1 px, nada de cantos redondos. O vermelho só aparece no que está ativo. */
var Letras = (() => {
  let tudo = null, so = {}; const poe = (nome, arq, mais = {}) => so[arq] ||= fetch(browser.runtime.getURL('fontes/' + arq)).then(r => r.arrayBuffer()).then(b => new FontFace(nome, b, mais).load()).then(f => { document.fonts.add(f); }).catch(e => console.warn('[YouTube em grafo] letra', arq, e));
  const mono = () => poe('grafo mono', 'mono.otf');
  return {mono, carregar: () => tudo ||= Promise.all([mono(), poe('grafo serifa', 'serifa.ttf', {weight: '200 800'}), poe('grafo serifa', 'serifa-italica.ttf', {weight: '200 800', style: 'italic'})])};
})();
var ESTILO = `
:host{all:initial;color-scheme:dark;--papel:#0d0d0e;--tinta:#e6e1d5;--fraca:#948f85;--tenue:#343330;--sinal:#ff4a2b;--toque:#1d1d1c;--painel:clamp(408px,36vw,640px);--serifa:'grafo serifa',Georgia,'Times New Roman',serif;--mono:'grafo mono',ui-monospace,monospace}
*{box-sizing:border-box;margin:0}
[hidden]{display:none!important}
#raiz{position:absolute;inset:2px;overflow:hidden;background:var(--papel);color:var(--tinta);font:400 17px/1.35 var(--serifa);scrollbar-width:thin;scrollbar-color:var(--tenue) transparent}
button,input{font:inherit;color:inherit;background:none;border:0;border-radius:0;padding:0}
button{cursor:pointer}
:focus-visible{outline:1px solid var(--tinta);outline-offset:3px}
::selection{background:var(--tinta);color:var(--papel)}
canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
canvas.mao{cursor:pointer}canvas.puxa{cursor:grabbing}

/* comandos: letra pixelada, sempre no tamanho certo dela (11 ou 22 px) */
#bfiltros,.aba,.modo button,.zoom button,.acao,.ficha,.mais,#rodape,#dados,.dono p,.topo small,.tela span,.hora,.dentro small,legend,h3,.info h2,.conta,.barras b,.barras small,.vira .acao,dt,button.fora,#recado button,.sub{font:400 11px/16px var(--mono);text-transform:uppercase;font-variant-numeric:normal}
/* a linha que cresce da esquerda quando o mouse chega */
#bfiltros,.aba,.modo button,.zoom button,.acao,.mais,#recado button{position:relative;display:inline-flex;align-items:center;flex:none;height:32px;white-space:nowrap;color:var(--fraca);text-decoration:none;transition:color .14s}
.acao,#recado button{color:var(--tinta)}
#bfiltros::after,.aba::after,.modo button::after,.zoom button::after,.acao::after,.mais::after,#recado button::after{content:'';position:absolute;left:0;right:0;bottom:6px;height:1px;background:currentColor;transform:scaleX(0);transform-origin:0 0;transition:transform .15s cubic-bezier(.33,1,.68,1)}
:is(#bfiltros,.aba,.modo button,.zoom button,.acao,.mais,#recado button):hover:not(:disabled){color:var(--tinta)}
:is(#bfiltros,.aba,.modo button,.zoom button,.acao,.mais,#recado button):hover:not(:disabled)::after,.aba[aria-expanded=true]::after,#bfiltros[aria-expanded=true]::after,.modo [aria-pressed=true]::after{transform:none}
.aba[aria-expanded=true],#bfiltros[aria-expanded=true],.modo [aria-pressed=true]{color:var(--tinta)}
button:disabled{color:var(--fraca)!important;cursor:default}

header{position:absolute;top:0;left:0;right:0;height:60px;padding:0 28px;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:28px;pointer-events:none;z-index:3}
header>*,.esq>*{pointer-events:auto}
.esq{display:contents}
.aberto header{right:calc(var(--painel) + 16px)}
.busca{position:relative;width:min(400px,100%);background:var(--papel)}
#q{display:block;width:100%;height:36px;padding:0 0 2px;border-bottom:1px solid var(--tenue);font-size:21px;outline:none;caret-color:var(--sinal);transition:border-color .14s}
#q:hover,#q:focus{border-color:var(--tinta)}
#q::placeholder{color:var(--fraca);font-style:italic;opacity:1}
#q::-webkit-search-cancel-button{display:none}
#achados{position:absolute;top:48px;left:0;width:max(100%,360px);padding:6px 0;border:1px solid var(--tinta);background:var(--papel);max-height:70vh;overflow:auto;overscroll-behavior:contain}
.fora{display:block;width:100%;min-height:40px;padding:12px 16px;text-align:left;color:var(--fraca);line-height:1.3}p.fora{font-style:italic;padding-inline:14px}
button.fora:hover{background:var(--toque);color:var(--tinta)}
.abas{display:flex;gap:30px;padding:0 12px;background:var(--papel)}
.modo{display:flex;gap:24px;justify-self:end;padding:0 0 0 12px;background:var(--papel)}
/* filtro ligado: o ponto vermelho ao lado da palavra */
#bfiltros[ligado]{color:var(--tinta)}#bfiltros[ligado]::before{content:'';order:2;width:5px;height:5px;margin-left:7px;border-radius:50%;background:var(--sinal)}

#dica{position:absolute;left:28px;bottom:56px;max-width:44ch;padding:4px 8px 4px 0;color:var(--fraca);background:var(--papel);font-size:16px;line-height:1.3;font-style:italic;pointer-events:none;transition:opacity .3s;text-wrap:pretty}
#rodape{position:absolute;left:20px;bottom:14px;display:flex;gap:22px;padding:8px;background:var(--papel);color:var(--fraca);pointer-events:none}#rodape b{font-weight:400;color:var(--tinta)}
#aviso{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:22px;padding:24px;text-align:center;pointer-events:none}
#aviso p{max-width:26ch;font-size:clamp(26px,2.4vw,42px);line-height:1.15;font-style:italic;color:var(--fraca);text-wrap:balance}
#aviso button{pointer-events:auto}
.zoom{position:absolute;right:20px;bottom:14px;display:flex;gap:22px;padding:0 8px;background:var(--papel);z-index:2}
.zoom button[aria-label]{font-size:22px;min-width:18px;justify-content:center}
.aberto .zoom{right:calc(var(--painel) + 32px)}
/* interruptor */
.zoom .cor{gap:9px}.zoom .cor::before,.liga input{content:'';flex:none;appearance:none;width:26px;height:14px;margin:0;border:1px solid currentColor;border-radius:7px;background:radial-gradient(circle 3.5px at 6px 6px,var(--tinta) 95%,transparent);cursor:pointer;transition:background-position .14s}
.zoom .cor[aria-checked=true]{color:var(--tinta)}.zoom .cor[aria-checked=true]::before,.liga input:checked{background-image:radial-gradient(circle 3.5px at 18px 6px,var(--sinal) 95%,transparent)}

#painel{position:absolute;top:16px;right:16px;bottom:16px;width:var(--painel);border:1px solid var(--tinta);background:var(--papel);overflow:auto;overscroll-behavior:contain;z-index:4}
.tela{position:relative;display:block;width:100%;aspect-ratio:16/9;background:#000 center/cover}
.tela iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.tela span{position:absolute;left:-1px;bottom:-1px;padding:9px 14px;border:1px solid var(--tinta);background:var(--papel)}
button.tela:hover span{background:var(--tinta);color:var(--papel)}
.info{padding:22px 22px 6px}
.info h1{font-size:31px;line-height:1.1;font-weight:400;letter-spacing:-.012em;text-wrap:pretty}
#dados,.dono p{margin-top:12px;color:var(--fraca)}
.acoes{display:flex;flex-wrap:wrap;gap:0 22px;margin-top:14px}
.acoes.voto{margin-top:0;gap:0 22px}
.acao[aria-pressed=true]{height:20px;margin:6px 0;color:var(--papel);background:var(--tinta);box-shadow:-6px 0 var(--tinta),6px 0 var(--tinta)}.acao[aria-pressed=true]:hover:not(:disabled){color:var(--papel)}.acao[aria-pressed=true]::after{display:none}
.info h2,h3,legend{padding:0;color:var(--fraca)}
.info h2{margin-top:24px;padding-top:14px;border-top:1px solid var(--tenue)}
.info #resumo{margin-top:18px;padding-top:18px;border-top:1px solid var(--tenue)}#resumo p{line-height:1.42;text-wrap:pretty}#resumo p.espera{color:var(--fraca);font-style:italic;min-height:4.2em}#resumo[aria-busy=false] p.espera{min-height:0}
#resumo small,.corpo small{display:block;margin-top:6px;font-size:15px;font-style:italic;color:var(--fraca)}#resumo h3{margin-top:18px}
#resumo ul,.corpo ul{list-style:none;margin:6px 0 0;padding:0;outline:none}#resumo li,.corpo li{padding:6px 0;border-top:1px solid var(--tenue);line-height:1.25;overflow-wrap:anywhere}#resumo li:first-child,.corpo li:first-child{border:0}
.itens{padding:0 8px 14px}
.item{position:relative;display:grid;grid-template-columns:112px 1fr;gap:14px;align-items:center;width:100%;padding:8px 14px;text-align:left;color:inherit;text-decoration:none;transition:background .11s}
.item img,.dono img,.colunas img{display:block;object-fit:cover;background:var(--toque)}
.item img{width:112px;aspect-ratio:16/9;filter:grayscale(1) contrast(1.12);transition:filter .14s}
.item:hover{background:var(--toque)}.item:hover img,.item:focus-visible img,.comCor .item img{filter:none}
.item b{font-weight:400;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.2}
.item small{display:block;font-size:15px;line-height:1.2;margin-top:3px;font-style:italic;color:var(--fraca)}
.itens .acao{margin:6px 14px}

#filtros{padding-top:0}
.gaveta{position:absolute;top:64px;left:16px;bottom:16px;width:360px;padding:0 20px 22px;border:1px solid var(--tinta);background:var(--papel);overflow:auto;overscroll-behavior:contain;scroll-padding:72px 0 16px;z-index:5}
.topo{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:12px 0 8px;background:var(--papel);z-index:1}
.topo h2{font-size:27px;line-height:1.1;font-weight:400;letter-spacing:-.01em}.topo small{color:var(--fraca)}.topo>div{min-width:0}#filtros .topo p{font-size:21px;line-height:1.15}
.fecha,.mais1,.mexe button{flex:none;font:400 22px/1 var(--mono);color:var(--fraca);transition:color .14s}.fecha:hover,.mais1:hover,.mexe button:hover:not(:disabled){color:var(--sinal)}
.fecha{width:36px;height:36px;margin-right:-10px}
.gaveta fieldset{border:0;border-top:1px solid var(--tenue);padding:0;margin-top:20px;min-width:0}
.gaveta legend{float:left;width:100%;padding:12px 0 8px}.gaveta legend+*{clear:both}
.gaveta input:not([type=checkbox]){width:100%;min-width:0;height:34px;padding:0;border-bottom:1px solid var(--tenue);outline:none;caret-color:var(--sinal);color-scheme:dark;transition:border-color .14s}
.gaveta input:not([type=checkbox]):is(:hover,:focus){border-color:var(--tinta)}
.gaveta input::placeholder{color:var(--fraca);font-style:italic;opacity:1}
.gaveta input[aria-invalid]:not([type=checkbox]){border-color:var(--sinal)}
.faixa{display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;color:var(--fraca);font-style:italic}.faixa input{color:var(--tinta);font-style:normal}
.fichas{display:flex;flex-wrap:wrap;gap:6px}.faixa+.fichas{margin-top:12px}
.ficha{min-height:26px;padding:4px 8px;border:1px solid var(--tenue);text-align:left;color:var(--tinta);transition:border-color .14s}
.ficha:hover{border-color:var(--tinta)}.ficha small{margin-left:7px;font-size:11px;color:var(--fraca)}
.ficha[aria-pressed=true]{background:var(--tinta);border-color:var(--tinta);color:var(--papel)}.ficha[aria-pressed=true] small{color:#5c584f}
.nota{margin-top:10px;font-size:15px;line-height:1.3;font-style:italic;color:var(--fraca)}.nota.sub{margin:14px 0 6px;font-style:normal}
.ligas{margin-top:20px;padding-top:8px;border-top:1px solid var(--tenue)}.liga{display:flex;align-items:center;gap:12px;min-height:34px;line-height:1.2;cursor:pointer}
#aviso .acoes{margin:0;justify-content:center}.filtrando #aviso{left:376px}
.gaveta h3{margin:20px -20px 4px;padding:14px 20px 0;border-top:1px solid var(--tenue)}.gaveta .acoes{margin:4px 0 8px}.gaveta .item{width:calc(100% + 40px);margin:0 -20px;padding:7px 20px;grid-template-columns:104px 1fr}.gaveta .item img{width:104px}.gaveta .par .item{width:auto;margin-right:0;padding-right:8px}
.lado{display:flex;gap:18px;align-items:center;margin-top:6px}.fichas+.lado{margin-top:10px}.lado input{flex:1}.dobra{margin-top:12px;display:grid;gap:10px}.dobra .nota{margin:0}
/* o lançador do Folio: nome, explicação em itálico e a seta vermelha na linha escolhida */
.grandes{display:grid;margin:4px -20px 0}.grande{position:relative;display:grid;gap:1px;padding:9px 20px 10px 40px;text-align:left;transition:background .11s}.grande+.grande::after{content:'';position:absolute;top:0;left:20px;right:20px;height:1px;background:var(--tenue)}
.grande b{font-size:21px;line-height:1.15;font-weight:400}.grande small{font-size:15px;line-height:1.2;font-style:italic;color:var(--fraca)}
.grande::before{content:'→';position:absolute;left:18px;top:13px;font:400 11px/16px var(--mono);color:var(--sinal);opacity:0;transform:translateX(-5px);transition:opacity .11s,transform .15s}
.grande:is(:hover,:focus-visible){background:var(--toque)}.grande:is(:hover,:focus-visible)::before{opacity:1;transform:none}
.par{display:flex;align-items:center}.par .item{flex:1;min-width:0}.mais1{width:36px;height:40px}
.item.redondo{grid-template-columns:52px 1fr}.item.redondo img{width:52px;aspect-ratio:1;border-radius:50%}.copias{margin:4px -14px 0}
.dono{display:flex;gap:18px;align-items:center}.dono img{flex:none;width:72px;height:72px;border-radius:50%}
.passos{list-style:none;padding:0;margin:0}.passo{padding:4px 0 6px;border-bottom:1px solid var(--tenue)}.passo:last-child{border:0}.mexe{display:flex;gap:4px;padding-left:110px}.mexe button{width:36px;height:30px;font-size:11px}.mexe button:disabled{opacity:.35}

.presa{position:sticky;top:0;z-index:1}
#toca{position:absolute;overflow:hidden;border:1px solid var(--tinta);background:var(--papel)}
.lugar{position:relative;aspect-ratio:16/9;background:#000}.lugar iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.barra{padding:8px 14px 4px}.barra>div{display:flex;gap:22px}
.titulo{display:block;width:100%;padding:2px 0;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.titulo:hover{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:4px}
/* tocando: o farol vermelho */
.titulo::before,#faixa span::before{content:'';display:inline-block;width:6px;height:6px;margin:0 9px 2px 0;border-radius:50%;background:var(--sinal);animation:farol 1.6s steps(8) infinite alternate}@keyframes farol{to{opacity:.25}}
#toca[data-modo=painel]{top:16px;right:16px;width:var(--painel);border-bottom:0;z-index:5}#toca[data-modo=painel] .barra{display:none}
#toca[data-modo=mini]{left:16px;bottom:16px;width:clamp(320px,28vw,480px);z-index:2}
.filtrando #toca[data-modo=mini]{left:392px}.comMini #dica,.comMini #rodape,.filtrando #rodape{display:none}
#toca[data-modo=foco]{inset:0;z-index:9;display:flex;flex-direction:column-reverse;border:0;background:#000}#toca[data-modo=foco] .lugar{flex:1;aspect-ratio:auto;min-height:0}
#toca[data-modo=foco] .barra{display:flex;align-items:center;gap:28px;padding:8px 28px;background:var(--papel)}#toca[data-modo=foco] .barra>div{flex:none}#toca[data-modo=foco] .titulo{font-size:21px}
#faixa{position:absolute;top:64px;left:16px;right:16px;display:flex;justify-content:center;pointer-events:none;z-index:2}.filtrando #faixa{left:392px}.aberto #faixa{right:calc(var(--painel) + 32px)}
#faixa>div{display:flex;align-items:center;gap:22px;min-width:0;max-width:100%;padding:4px 16px;border:1px solid var(--tenue);background:var(--papel);pointer-events:auto}#faixa span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#recado{position:absolute;left:50%;bottom:72px;transform:translateX(-50%);display:flex;align-items:center;gap:20px;max-width:min(480px,calc(100% - 32px));width:max-content;padding:12px 18px;border:1px solid var(--tinta);background:var(--papel);line-height:1.25;z-index:8;animation:chega .26s cubic-bezier(.23,1,.32,1)}@keyframes chega{from{opacity:0;translate:0 14px}}
#menu{position:absolute;min-width:248px;padding:6px 0;border:1px solid var(--tinta);background:var(--papel);z-index:10}#menu>div+div{margin-top:6px;padding-top:6px;border-top:1px solid var(--tenue)}#menu button{display:block;width:100%;min-height:32px;padding:3px 16px;text-align:left}#menu button:is(:hover,:focus-visible){background:var(--tinta);color:var(--papel);outline:none}
#espia{position:absolute;top:0;left:0;width:302px;border:1px solid var(--tinta);background:var(--papel);pointer-events:none;z-index:3}.fotos{position:relative;aspect-ratio:16/9;background:#000;overflow:hidden}.fotos img,.fotos canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.hora{position:absolute;right:0;bottom:0;padding:3px 7px;background:var(--papel)}.pedacos{position:absolute;left:0;right:0;top:0;display:flex;gap:2px}.pedacos i{flex:1;height:3px;background:rgba(13,13,14,.6)}.pedacos i[aceso]{background:var(--sinal)}
.dentro{padding:12px 16px 15px}.dentro b{display:block;font-size:19px;font-weight:400;line-height:1.15}.dentro small{display:block;margin-top:8px;color:var(--fraca)}.frase{margin-top:8px;font-size:16px;line-height:1.32}.frase:empty{display:none}
#folha{position:absolute;inset:16px;margin:auto;width:min(1180px,calc(100% - 32px));height:fit-content;max-height:calc(100% - 32px);padding:0 30px 30px;border:1px solid var(--tinta);background:var(--papel);overflow:auto;overscroll-behavior:contain;z-index:9;outline:none;box-shadow:0 0 0 100vmax rgba(13,13,14,.82)}#folha .topo{padding-top:18px}#folha .topo h2{font-size:38px}#folha h3{margin-top:24px}#folha>p{max-width:70ch}#folha .espera{color:var(--fraca);font-style:italic}
.colunas{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:32px;margin-top:8px}.colunas img{width:100%;aspect-ratio:16/9}.colunas h2{margin-top:14px;font-size:23px;line-height:1.12;font-weight:400}.colunas dl{display:grid;grid-template-columns:auto 1fr;margin-top:12px;align-items:baseline}.colunas dt{padding-right:18px;color:var(--fraca)}.colunas dt,.colunas dd{margin:0;padding-block:5px;border-top:1px solid var(--tenue)}.colunas dt{align-self:stretch;padding-top:8px}.corpo{margin-top:16px;line-height:1.4}
.vira{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;border-block:1px solid var(--tenue);padding:6px 0}.vira strong{font-size:23px;font-weight:400;font-style:italic}.conta{margin-top:18px;color:var(--fraca)}
/* barra cheia sobre uma trilha de pontos */
.barras{list-style:none;padding:0;margin:8px 0 0;max-width:860px}.barras li{display:grid;grid-template-columns:minmax(110px,210px) 1fr 4ch 11ch;gap:14px;align-items:center;min-height:32px}.barras div{height:9px;background:radial-gradient(circle,var(--tenue) .8px,transparent 1.1px) 0 0/6px 9px}.barras i{display:block;height:9px;min-width:3px;background:var(--tinta)}.barras b{text-align:right}.barras small{color:var(--fraca)}
@media(max-width:1360px){header{gap:20px}.abas{gap:22px}.modo{gap:18px}}
@media(max-width:1360px){#toca[data-modo=mini]{bottom:72px}}
@media(max-width:900px){
  #toca[data-modo=painel]{top:44vh;left:0;right:0;width:auto}
  #toca[data-modo=mini],.filtrando #toca[data-modo=mini]{left:auto;right:16px;top:70px;bottom:auto;width:264px}
  #toca[data-modo=mini] .barra>div{gap:14px}
  .gaveta{width:auto;right:16px}.filtrando #aviso{left:0}.filtrando #faixa{left:16px}.aberto #faixa,.filtrando #faixa{display:none}#recado{bottom:80px}#raiz:has(#recado:not([hidden])) #dica{opacity:0!important}
  #painel{top:auto;left:0;right:0;bottom:0;width:auto;height:56vh}.info h1{font-size:26px}
  .aberto header{right:0}#rodape{display:none}
  .aberto .zoom,.aberto #dica{display:none}
  #dica{bottom:60px}
}
@media(max-width:640px){
  header{height:auto;padding:12px 16px 0;grid-template-columns:1fr auto;gap:4px 16px}.busca{grid-column:1/-1;width:100%}.abas{padding:0}
  .gaveta{top:104px}#faixa{top:104px}#toca[data-modo=mini],.filtrando #toca[data-modo=mini]{top:104px}#folha{padding:0 16px 20px}.barras li{grid-template-columns:96px 1fr 3ch}.barras small{display:none}
  .zoom{right:8px;gap:0 16px;max-width:calc(100% - 16px);flex-wrap:wrap;justify-content:flex-end}#dica{bottom:92px}#toca[data-modo=foco] .barra{display:block}
}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{transition:none!important;animation:none!important}}
`;
var ESTILO_BOTAO = `:host{all:initial}button{position:fixed;right:24px;bottom:24px;height:44px;padding:0 20px;border:1px solid #e6e1d5;border-radius:0;outline:1px solid #0d0d0e;background:#0d0d0e;color:#e6e1d5;font:400 11px/16px 'grafo mono',ui-monospace,monospace;text-transform:uppercase;cursor:pointer;transition:background .14s,color .14s}:host([esquerda]) button{right:auto;left:24px}button:hover{background:#e6e1d5;color:#0d0d0e}button:focus-visible{outline:2px solid #ff4a2b;outline-offset:3px}`;
