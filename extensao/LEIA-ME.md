# YouTube em grafo

Mostra a home do YouTube como um mapa de vídeos ligados por assunto. Só funciona na home; o resto do YouTube fica intacto.

## Instalar no Zen (fica de vez)
1. Abra `about:config`, procure `xpinstall.signatures.required` e deixe em `false`. Isso libera qualquer extensão sem assinatura da Mozilla, então só instale arquivos em que você confia.
2. Abra `about:addons`, clique na engrenagem, "Instalar extensão de um arquivo" e escolha o arquivo `.xpi`.

Depois disso as versões novas chegam sozinhas, em até um dia. Para buscar na hora: `about:addons`, engrenagem, "Verificar se há atualizações".

## Instalar no Firefox comum
Ele só aceita extensão assinada. Para testar: `about:debugging#/runtime/this-firefox`, "Carregar extensão temporária" e escolha o `.xpi`. Ela some quando o Firefox fecha.

## Voltar para o grafo
- Botão "Ver em grafo", no canto de baixo de qualquer página do YouTube.
- Atalho Alt+Shift+G.
- Ícone da extensão. No Zen ele pode ficar dentro do menu de extensões.

## Botão direito num vídeo
É o caminho mais curto para tudo: fila, guardar, puxar parecidos, passear, comparar, ponte, outro lado, por onde começar. No painel do vídeo, o mesmo menu está em "Mais".

## Seu gosto
No painel do vídeo ou no botão direito:
- "Gostei": puxa mais vídeos como aquele para o alto dos parecidos e marca o "Gostei" no YouTube. Clicar de novo tira.
- "Menos como este": tira do mapa aquele vídeo e os quase iguais. Um voto não apaga um assunto; dois ou três do mesmo assunto já escondem boa parte dele. O que você buscou, guardou ou pôs na fila continua aparecendo.
- "Não recomendar o canal" (só no botão direito e no menu "Mais"): some com o canal inteiro.

Todos têm "Desfazer" no aviso. A lista completa, para tirar um voto depois, fica em Filtros, "Seu gosto".

Cada clique também avisa o YouTube, para mudar a sua home de verdade. Precisa estar com a conta aberta. "Menos como este" e "Não recomendar o canal" usam as opções do menu do próprio YouTube, que só existem nos vídeos que estão na sua home; nos outros o voto vale só no mapa, e o aviso diz isso. Para não avisar o YouTube, desligue em Filtros, "Avisar o YouTube também".

## Explorar
- Do seu gosto: canais que você não conhece, sobre o que você já gosta. Parte do que você marcou, guardou e assistiu (inclusive o histórico recente e as inscrições, se estiver na conta) e só completa com a home. Cada sugestão diz de qual vídeo seu ela veio.
- Fora da bolha: assuntos que você ainda não assiste, mas vizinhos do que você curte. Quem gosta de teclado e marcenaria recebe computador de 8 bits ou relojoaria, e não mais teclado. Cada assunto diz por que foi escolhido. "Trazer outros" troca os assuntos.
- Os dois só trazem vídeo feito no idioma do que o canal aberto assiste, segue e recebe na home; idioma marcado nos filtros manda mais. O histórico é lido aqui no navegador e não vai para lugar nenhum.
- Passeio: toca um vídeo e, quando ele acaba, vai para o vizinho mais próximo, com o mapa acompanhando. "Pular" e "Parar" ficam no topo.
- Ponte: escolha dois vídeos e ele procura o que liga um ao outro. Se não houver ligação de verdade, ele avisa em vez de inventar.
- Comparar: dois ou três vídeos lado a lado, com resumo, partes, duração e data.
- Seu mês: os assuntos que você mais viu e os que sumiram. As anotações ficam só neste navegador e dá para apagar. O YouTube entrega só os dias mais recentes do histórico.
- Tenho este tempo: monta uma sequência, com o que está no mapa, que cabe nos minutos que você tem.
- Por onde começar: digite um tema e ele sugere uma ordem. É um palpite pelo título e pela duração.
- Só um assunto: isola o grupo. Clicar no nome do assunto no mapa faz o mesmo.
- Fazer o mapa com: home, inscrições ou uma playlist (os primeiros 100 vídeos).
- Cada ponto é: um vídeo ou um canal.

## Fila
Entre pelo `+` das listas, pelo botão direito ou com Shift+clique no mapa. Quando um vídeo acaba, o próximo começa, inclusive em tela cheia. A fila continua lá depois de fechar o navegador.

## No mapa
- As capas aparecem em preto e branco e ganham cor quando você passa o mouse ou abre o vídeo. "Capas em cor", no canto de baixo, deixa todas coloridas e fica guardado.
- Passar o mouse e clicar fazem sons curtos, e cada assunto tem a sua nota. Só começam depois do primeiro clique na página, porque o navegador não deixa antes. Com um vídeo tocando, só o clique soa, mais baixo. "Sons", no canto de baixo, desliga.
- Parar o mouse num vídeo toca, sem som, os momentos mais vistos dele (o gráfico "Mais repetidos" do YouTube), do mais forte ao mais fraco, e mostra a primeira frase do resumo. Vídeo sem esse gráfico, em geral novo ou com poucas visualizações, mostra três pontos espalhados. Em vídeos que não estão na sua home às vezes entra anúncio: aí a prévia para e fica só a capa.
- Já visto fica apagado; visto pela metade ganha uma barra com o quanto você já viu.
- A mesma notícia em vários canais vira um vídeo só, com o número de canais. Para ver todos: abra o vídeo, ou use "Separar os repetidos". Nos filtros dá para desligar isso.
- Abrir um vídeo faz brotar os parecidos em volta, e cada broto pode crescer também. "Recolher" tira o que brotou. Passando de 240 vídeos, os brotos mais antigos sem uso saem sozinhos.

Se aparecer que o YouTube pediu uma pausa, espere um minuto e meio: ele limita quantas buscas aceita seguidas.

## Se o mapa sumir e o ícone disser "Permission needed"
O navegador tirou o acesso da extensão ao YouTube. Clique no ícone dela e permita. Não remova a extensão para resolver: remover apaga a fila, os guardados e o seu mês.

## Resumo
Ao abrir um vídeo, o painel mostra do que ele trata. Quando o YouTube tem um resumo pronto, é ele que aparece; senão, entra a descrição do autor sem a propaganda. "Passa por" lista os capítulos, se houver. Nada é enviado para fora: tudo sai da própria página do vídeo.

## Relacionados
Ao abrir um vídeo, a extensão junta os recomendados do YouTube com a busca pelo título e, se render pouco, faz outra busca só com o assunto. Entra quem é do mesmo assunto. O texto embaixo de cada um diz o que os dois têm em comum. "Puxar mais" traz os próximos.

## Assistir
- O vídeo continua tocando num player pequeno quando você abre outro, busca ou fecha o painel. Clicar no título dele volta ao painel.
- "Ampliar" ocupa a janela inteira. Esc volta ao mapa.
- "Abrir em outra guia" continua do mesmo ponto e pausa o vídeo daqui.
- Botão do meio do mouse (ou Ctrl+clique) num vídeo do mapa ou da lista também abre em outra guia, sem sair do mapa.

## Filtros
Vários valores separados por vírgula valem como "ou". Os filtros, os vídeos guardados e os canais escondidos ficam salvos só neste navegador.
- Data: na home o YouTube informa "há 6 meses"; a data exata chega junto com a descrição, uns segundos depois.
- Idioma: vale o idioma em que o vídeo foi feito. A extensão pergunta ao YouTube o título original de cada vídeo do mapa e, se ele não der pista, lê a faixa de áudio original. Título traduzido e dublagem não contam. As respostas ficam guardadas neste navegador.

## Quando dois vídeos se ligam
Uma palavra repetida só liga se for do assunto dos dois e se eles não falarem também de coisas diferentes. Palavras que cabem em qualquer vídeo (IA, tecnologia, trailer), primeiros nomes e verbos soltos não ligam sozinhos. As listas estão em `sentido.js` (`DE_PASSAGEM`, `PRENOMES`).

Além do título, contam a descrição, as tags e os capítulos que o autor escreveu, sem propaganda, redes sociais e frases que o canal repete em todo vídeo. O mapa abre com os títulos; uns segundos depois as descrições chegam e as ligações são refeitas. O que foi lido fica guardado neste navegador (até 2.500 vídeos), então na visita seguinte já vale desde o começo. O resumo pronto do YouTube só entra quando você abre o vídeo, porque ele só existe na página do vídeo. As perguntas vão só para o próprio YouTube, sem a sua conta. Se ele recusar, a extensão espera uma hora antes de pedir de novo e o mapa segue com os títulos.

"Os dois falam de…" quer dizer que a ligação veio da descrição; "Em comum: …", do título.

## Arquivos
- `ideias.js`: as contas das novidades (repetidos, sequência por tempo, ordem para começar, ponte, mês). `extras.js`: as caixas e botões delas.
- `filtros.js`: idioma, data, números e a caixa de filtros. `fundo.js`: ícone, atalho e abertura em outra guia.
- `assuntos.js`: os assuntos e as palavras que os denunciam. É o lugar para mexer se um vídeo cair no grupo errado. Uma palavra com `?` no fim é pista fraca: ajuda a agrupar, mas não liga dois vídeos.
- `sentido.js`: compara títulos, agrupa e dá nomes. A função `laco` decide se dois vídeos se ligam e por quê; sem palavra ou assunto em comum, não há fio.
- `youtube.js`: lê os vídeos da página. Se o YouTube mudar o site e o mapa vier vazio, o conserto é aqui.
- `vizinhos.js`: que assunto é vizinho de qual, no Fora da bolha. Dá para acrescentar os seus.
- `gosto.js`: quanto cada voto pesa. `LIMITE` diz com que peso um vídeo some.
- `resumo.js`: monta o resumo e os capítulos.
- `grafo.js`: física, desenho, painel e busca. `inicio.js`: liga e desliga.
- `modelo/`: tabela de sentido das palavras, destilada do paraphrase-multilingual-MiniLM-L12-v2 (Apache 2.0).

Nada sai do seu computador além de pedidos ao próprio YouTube. Os votos só são enviados quando você clica neles.
