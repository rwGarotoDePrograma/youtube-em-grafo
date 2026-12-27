var ESTILO = `
:host{all:initial;color-scheme:dark;--fundo:#191715;--placa:#23201d;--placa2:#312d29;--texto:#efeae3;--fraco:#aca399;--luz:172,163,153;--painel:clamp(408px,36vw,640px)}
*{box-sizing:border-box;margin:0}
[hidden]{display:none!important}
#raiz{position:absolute;inset:2px;overflow:hidden;background:var(--fundo);color:var(--texto);font:400 15px/1.4 Roboto,Arial,sans-serif;scrollbar-width:thin;scrollbar-color:#4a443e transparent}
button,input{font:inherit;color:inherit;background:none;border:0}
button{cursor:pointer}
:focus-visible{outline:2px solid var(--texto);outline-offset:2px}
canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}
canvas.mao{cursor:pointer}canvas.puxa{cursor:grabbing}
header{position:absolute;top:16px;left:16px;right:16px;display:flex;justify-content:space-between;gap:12px;pointer-events:none;z-index:3}
header>*{pointer-events:auto}
.aberto header{right:calc(var(--painel) + 32px)}
.busca{position:relative;width:min(400px,100%)}
#q{width:100%;height:44px;padding:0 16px;border-radius:10px;background:var(--placa)}
#q::placeholder{color:var(--fraco);opacity:1}
#achados{position:absolute;top:50px;left:0;right:0;padding:6px;border-radius:12px;background:var(--placa);max-height:70vh;overflow:auto;overscroll-behavior:contain}
.fora{display:block;width:100%;min-height:44px;padding:10px;border-radius:10px;text-align:left}
.modo{display:flex;flex:none;padding:4px;border-radius:10px;background:var(--placa)}
.modo button{height:36px;padding:0 14px;border-radius:7px;color:var(--fraco)}
.modo [aria-pressed=true]{background:var(--placa2);color:var(--texto)}
.modo button:hover{color:var(--texto)}
#dica{position:absolute;left:20px;bottom:24px;max-width:38ch;color:var(--fraco);pointer-events:none;transition:opacity .3s}
#aviso{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:16px;padding:24px;text-align:center;pointer-events:none}
#aviso p{max-width:44ch;font-size:18px;text-wrap:balance}
#aviso button{pointer-events:auto}
.zoom{position:absolute;right:16px;bottom:16px;display:flex;border-radius:10px;background:var(--placa);z-index:2}
.zoom button{height:44px;min-width:44px;padding:0 12px;border-radius:10px;white-space:nowrap}
.zoom button:hover,.item:hover,.fora:hover{background:var(--placa2)}
button:disabled{color:var(--fraco);cursor:default}
.aberto .zoom{right:calc(var(--painel) + 32px)}
#painel{position:absolute;top:16px;right:16px;bottom:16px;width:var(--painel);border-radius:14px;background:var(--placa);overflow:auto;overscroll-behavior:contain;z-index:4;box-shadow:0 0 140px rgba(var(--luz),.28)}
.tela{position:relative;display:block;width:100%;aspect-ratio:16/9;background:#000 center/cover}
.tela iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.tela span{position:absolute;left:14px;bottom:14px;padding:8px 14px;border-radius:8px;background:rgba(25,23,21,.9)}
.info{padding:18px 20px 8px}
.info h1{font-size:20px;line-height:1.25;font-weight:500;text-wrap:pretty}
.info p,.item small{color:var(--fraco)}
.info p{margin-top:8px}
.acoes{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.acao{height:40px;padding:0 14px;border-radius:8px;background:var(--placa2);display:inline-flex;align-items:center;color:inherit;text-decoration:none}
.acao:hover:not(:disabled){background:#3d3833}
.info h2{margin-top:28px;font-size:15px;font-weight:500}
.info #resumo{margin-top:20px}.info #resumo p{margin:0;color:var(--texto);line-height:1.5;text-wrap:pretty}.info #resumo p.espera{color:var(--fraco);min-height:4.5em}.info #resumo[aria-busy=false] p.espera{min-height:0}
#resumo small{display:block;margin-top:6px;font-size:13px;color:var(--fraco)}#resumo h3{margin-top:16px;font-size:15px;font-weight:500}
#resumo ul{list-style:none;margin:8px 0 0;padding:0;outline:none}#resumo li{padding:5px 0 5px 14px;border-left:2px solid rgba(var(--luz),.55);line-height:1.35;overflow-wrap:anywhere}
#resumo .mais{margin-top:6px;height:40px;padding:0 14px 0 16px;border-radius:8px;color:var(--fraco)}#resumo .mais:hover{background:var(--placa2);color:var(--texto)}
.itens{padding:0 10px 14px}
.item{display:grid;grid-template-columns:112px 1fr;gap:12px;align-items:center;width:100%;padding:8px 10px;border-radius:10px;text-align:left}
.item img{width:112px;aspect-ratio:16/9;object-fit:cover;border-radius:6px;display:block;background:var(--placa2)}
.item b{font-weight:400;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.3}
.item small{display:block;font-size:13px;margin-top:3px}
.itens .acao{margin:8px 10px}
.esq{display:flex;gap:8px;flex:0 1 auto;min-width:0}
.esq .busca{width:400px;flex:0 1 auto;min-width:0}
.abas{display:flex;gap:8px;flex:none}
#bfiltros,.aba{flex:none;height:44px;padding:0 16px;border-radius:10px;background:var(--placa);white-space:nowrap}
#bfiltros:hover,#bfiltros[aria-expanded=true],.aba:hover,.aba[aria-expanded=true]{background:var(--placa2)}
#bfiltros[ligado]{background:var(--texto);color:var(--fundo)}
#filtros{padding-top:0}
.gaveta{position:absolute;top:70px;left:16px;bottom:16px;width:360px;padding:0 16px 20px;border-radius:14px;background:var(--placa);overflow:auto;overscroll-behavior:contain;scroll-padding:72px 0 16px;z-index:5}
.topo{position:sticky;top:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 0 10px;background:var(--placa);z-index:1}
.gaveta fieldset{border:0;padding:0;margin-top:22px;min-width:0}
.gaveta legend{padding:0;margin-bottom:8px;font-weight:500}
.gaveta input:not([type=checkbox]){width:100%;min-width:0;height:40px;padding:0 12px;border-radius:8px;background:var(--fundo);color-scheme:dark}
.gaveta input::placeholder{color:var(--fraco);opacity:1}
.gaveta input[aria-invalid]{outline:2px solid #e0785f}
.faixa{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;color:var(--fraco)}.faixa input{color:var(--texto)}
.fichas{display:flex;flex-wrap:wrap;gap:6px}.faixa+.fichas{margin-top:8px}
.ficha{min-height:34px;padding:0 12px;border-radius:17px;background:var(--placa2);font-size:14px;text-align:left}
.ficha:hover{background:#3d3833}.ficha small{margin-left:6px;font-size:13px;color:var(--fraco)}
.ficha[aria-pressed=true],.acao[aria-pressed=true],.ficha[aria-pressed=true]:hover,.acao[aria-pressed=true]:hover:not(:disabled){background:var(--texto);color:var(--fundo)}.ficha[aria-pressed=true] small{color:#5f574f}
.nota{margin-top:8px;font-size:13px;color:var(--fraco)}
.ligas{margin-top:22px}.liga{display:flex;align-items:center;gap:10px;min-height:40px;cursor:pointer}.liga input{width:18px;height:18px;margin:0;accent-color:var(--texto)}
#aviso .acoes{margin:0;justify-content:center}.filtrando #aviso{left:376px}
.item{color:inherit;text-decoration:none}
.presa{position:sticky;top:0;z-index:1}
#toca{position:absolute;overflow:hidden;background:var(--placa)}
.lugar{position:relative;aspect-ratio:16/9;background:#000}.lugar iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.acao{white-space:nowrap}.barra{padding:8px 10px 10px}.barra>div{display:flex;gap:6px;margin-top:6px}
.titulo{display:block;width:100%;padding:4px;border-radius:6px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.titulo:hover{text-decoration:underline}
#toca[data-modo=painel]{top:16px;right:16px;width:var(--painel);border-radius:14px 14px 0 0;z-index:5}#toca[data-modo=painel] .barra{display:none}
#toca[data-modo=mini]{left:16px;bottom:16px;width:clamp(320px,28vw,480px);border-radius:14px;z-index:2;box-shadow:0 8px 40px rgba(0,0,0,.5)}
.filtrando #toca[data-modo=mini]{left:392px}.comMini #dica{display:none}
#toca[data-modo=foco]{inset:0;z-index:9;display:flex;flex-direction:column-reverse;background:#000}#toca[data-modo=foco] .lugar{flex:1;aspect-ratio:auto;min-height:0}
#toca[data-modo=foco] .barra{display:flex;align-items:center;gap:16px;padding:10px 16px;background:var(--fundo)}#toca[data-modo=foco] .barra>div{margin:0;flex:none}#toca[data-modo=foco] .titulo{font-size:17px}
#faixa{position:absolute;top:70px;left:16px;right:16px;display:flex;justify-content:center;pointer-events:none;z-index:2}.filtrando #faixa{left:392px}.aberto #faixa{right:calc(var(--painel) + 32px)}
#faixa>div{display:flex;align-items:center;gap:8px;min-width:0;max-width:100%;padding:6px 6px 6px 16px;border-radius:12px;background:var(--placa);pointer-events:auto}#faixa span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#faixa .acao{height:36px;flex:none}
#recado{position:absolute;left:50%;bottom:76px;transform:translateX(-50%);max-width:min(440px,calc(100% - 32px));width:max-content;padding:12px 18px;border-radius:10px;background:var(--texto);color:var(--fundo);z-index:8;text-align:center}#recado{display:flex;align-items:center;gap:14px}#recado[hidden]{display:none}#recado button{flex:none;padding:4px 10px;margin:-4px -8px -4px 0;border-radius:6px;font-weight:500;text-decoration:underline;color:inherit}#recado button:hover{background:#0000001a}.voto{margin-top:8px}.nota.sub{margin:12px 0 6px}
.topo h2{font-size:17px;font-weight:500}.topo small{color:var(--fraco);font-size:13px}.topo>div{min-width:0}.fecha{flex:none;width:40px;height:40px;margin-right:-8px;border-radius:8px;font-size:22px;line-height:1}.fecha:hover,.mais1:hover,.mexe button:hover:not(:disabled){background:var(--placa2)}
.gaveta h3{margin:22px 0 4px;font-size:15px;font-weight:500}.gaveta .acoes{margin:12px 0 8px}.gaveta .item{padding:8px 0;grid-template-columns:104px 1fr}.gaveta .item img{width:104px}.gaveta .item:hover{background:none}.gaveta .item:hover b{text-decoration:underline}
.gaveta .nota{line-height:1.45}.lado{display:flex;gap:8px;margin-top:8px}.fichas+.lado{margin-top:10px}.lado input{flex:1}.dobra{margin-top:10px;display:grid;gap:10px}.dobra .nota{margin:0}
.grandes{display:grid;margin:0 -8px}.grande{display:grid;gap:1px;padding:9px 8px;border-radius:8px;text-align:left}.grande b{font-weight:500}.grande small{font-size:13px;color:var(--fraco)}.grande:hover{background:var(--placa2)}
.par{display:flex;align-items:center}.par .item{flex:1;min-width:0}.mais1{flex:none;width:40px;height:40px;border-radius:8px;font-size:20px;color:var(--fraco)}.mais1:hover{color:var(--texto)}
.item.redondo{grid-template-columns:52px 1fr}.item.redondo img{width:52px;aspect-ratio:1;border-radius:50%}.copias{margin:4px -10px 0}
.dono{display:flex;gap:16px;align-items:center}.dono img{flex:none;width:64px;height:64px;border-radius:50%;object-fit:cover;background:var(--placa2)}
.passos{list-style:none;padding:0;margin:0}.passo{padding:4px 0 8px;border-bottom:1px solid var(--placa2)}.passo:last-child{border:0}.mexe{display:flex;gap:4px;padding-left:112px}.mexe button{width:40px;height:34px;border-radius:8px;color:var(--fraco)}.mexe button:disabled{opacity:.35}
#menu{position:absolute;min-width:236px;padding:6px;border-radius:12px;background:var(--placa2);box-shadow:0 10px 40px rgba(0,0,0,.55);z-index:10}#menu>div+div{margin-top:6px;padding-top:6px;border-top:1px solid #494239}#menu button{display:block;width:100%;min-height:36px;padding:0 12px;border-radius:7px;text-align:left}#menu button:hover,#menu button:focus-visible{background:#494239;outline-offset:-2px}
#espia{position:absolute;top:0;left:0;width:300px;border-radius:12px;overflow:hidden;background:var(--placa);box-shadow:0 10px 40px rgba(0,0,0,.6);pointer-events:none;z-index:3}.fotos{position:relative;aspect-ratio:16/9;background:#000;overflow:hidden}.fotos img,.fotos canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.hora{position:absolute;right:8px;bottom:12px;padding:1px 6px;border-radius:5px;background:rgba(25,23,21,.8);font-size:12px;font-variant-numeric:tabular-nums}.pedacos{position:absolute;left:8px;right:8px;bottom:5px;display:flex;gap:3px}.pedacos i{flex:1;height:3px;border-radius:2px;background:rgba(239,234,227,.35)}.pedacos i[aceso]{background:#efeae3}

.dentro{padding:10px 14px 14px}.dentro b{display:block;font-weight:500;line-height:1.3}.dentro small{display:block;margin-top:4px;font-size:13px;color:var(--fraco)}.frase{margin-top:8px;line-height:1.45}.frase:empty{display:none}
#folha{position:absolute;inset:16px;margin:auto;width:min(1180px,calc(100% - 32px));height:fit-content;max-height:calc(100% - 32px);padding:0 24px 24px;border-radius:14px;background:var(--placa);overflow:auto;overscroll-behavior:contain;z-index:9;outline:none;box-shadow:0 0 0 100vmax rgba(15,13,12,.7)}#folha .topo{padding-top:16px}#folha h3{margin-top:22px;font-size:15px;font-weight:500}#folha>p{max-width:70ch}#folha .espera,#folha small{color:var(--fraco)}
.colunas{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:28px}.colunas img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:8px;display:block}.colunas h2{margin-top:12px;font-size:17px;line-height:1.3;font-weight:500}.colunas dl{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;margin-top:16px}.colunas dt{color:var(--fraco)}.colunas dd{margin:0}.corpo{margin-top:16px;line-height:1.5}.corpo ul{list-style:none;padding:0;margin:8px 0 0}.corpo li{padding:4px 0 4px 12px;border-left:2px solid var(--placa2);line-height:1.35}.corpo small{display:block;margin-top:6px;font-size:13px}
.vira{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:16px}.vira strong{font-size:20px;font-weight:500}.conta{font-size:17px}
.barras{list-style:none;padding:0;margin:8px 0 0;max-width:820px}.barras li{display:grid;grid-template-columns:minmax(110px,190px) 1fr 3ch 9ch;gap:12px;align-items:center;min-height:34px}.barras i{display:block;height:12px;min-width:3px;border-radius:0 4px 4px 0;background:#c9a26b}.barras b{font-weight:500;text-align:right;font-variant-numeric:tabular-nums}.barras small{font-size:13px}
@media(max-width:1360px){.esq .busca{width:300px}}
@media(max-width:1360px){#toca[data-modo=mini]{bottom:76px}}
@media(max-width:900px){
  #toca[data-modo=painel]{top:44vh;left:0;right:0;width:auto}
  #toca[data-modo=mini],.filtrando #toca[data-modo=mini]{left:auto;right:16px;top:70px;bottom:auto;width:264px}
  #toca[data-modo=mini] .acao{padding:0 10px;font-size:14px}
  .gaveta{width:auto;right:16px}.filtrando #aviso{left:0}.filtrando #faixa{left:16px}.aberto #faixa,.filtrando #faixa{display:none}#recado{bottom:84px}#raiz:has(#recado:not([hidden])) #dica{opacity:0!important}
  #painel{top:auto;left:0;right:0;bottom:0;width:auto;height:56vh;border-radius:14px 14px 0 0}
  .aberto header{right:16px}
  .aberto .zoom,.aberto #dica{display:none}
  #dica{bottom:72px}
}
@media(max-width:640px){
  header{flex-wrap:wrap}.esq{order:2;width:100%;flex-wrap:wrap}.esq .busca{flex:1 0 100%}
  .gaveta{top:178px}#faixa{top:178px}#toca[data-modo=mini],.filtrando #toca[data-modo=mini]{top:178px}#folha{padding:0 16px 20px}.barras li{grid-template-columns:96px 1fr 3ch}.barras small{display:none}
  #toca[data-modo=foco] .barra{display:block}#toca[data-modo=foco] .barra>div{margin-top:8px}
}
`;
var ESTILO_BOTAO = `:host{all:initial}button{position:fixed;right:24px;bottom:24px;height:48px;padding:0 22px;border:2px solid #191715;border-radius:24px;background:#efeae3;color:#191715;font:500 15px Roboto,Arial,sans-serif;cursor:pointer;box-shadow:0 4px 20px rgba(0,0,0,.45)}:host([esquerda]) button{right:auto;left:24px}button:hover{background:#fff}button:focus-visible{outline:2px solid #efeae3;outline-offset:2px}`;
