# YouTube em grafo

Extensão para Zen e outros navegadores da família do Firefox. Mostra a home do YouTube como um mapa de vídeos ligados por assunto.

<!-- baixar -->[Baixar a versão 0.10.0](https://raw.githubusercontent.com/rwGarotoDePrograma/youtube-em-grafo/main/youtube-em-grafo-0.10.0.xpi)<!-- fim -->

## Instalar
1. Abra `about:config`, procure `xpinstall.signatures.required` e deixe em `false`. Isso libera qualquer extensão sem assinatura da Mozilla, então só instale o que você confia. O Firefox comum ignora esse ajuste e não aceita esta extensão.
2. Baixe o arquivo acima. Se o navegador oferecer instalar direto, aceite e pule o passo 3.
3. Abra `about:addons`, clique na engrenagem, "Instalar extensão de um arquivo" e escolha o arquivo.

Se já tem uma versão instalada, instale por cima. Remover apaga a fila, os vídeos guardados e o mês.

## Atualizações
Chegam sozinhas, em até um dia. Para buscar na hora: `about:addons`, engrenagem, "Verificar se há atualizações". A fila e os guardados são de cada navegador e não passam de um PC para outro.

## Como usar
Está em [extensao/LEIA-ME.md](extensao/LEIA-ME.md).

## Publicar uma versão
```
python3 publicar.py 0.9.0
```
O comando monta o pacote, atualiza o `updates.json` e mostra o que falta para enviar. O número precisa ser maior que o anterior.

## Se uma versão sair quebrada
As últimas três ficam em `anteriores/`. Para voltar todos os navegadores para a 0.8.1, sem perder fila, guardados nem votos:
```
python3 publicar.py 0.9.1 --voltar 0.8.1
```
O número tem que ser novo porque os navegadores ignoram número menor. Depois é enviar como sempre. O código em `extensao/` não muda, para dar para consertar.

## Créditos
O visual segue o rice Folio, de [seg6/dotfiles](https://github.com/seg6/dotfiles). É só referência de estilo: nenhum arquivo de lá foi copiado.

As letras em `extensao/fontes/` são Departure Mono e Newsreader, as duas sob a SIL Open Font License 1.1. As licenças estão na mesma pasta.

A tabela em `extensao/modelo/` foi destilada do modelo paraphrase-multilingual-MiniLM-L12-v2 (Apache 2.0).
