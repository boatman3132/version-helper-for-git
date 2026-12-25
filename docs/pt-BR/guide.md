# Guia de uso do Version Helper

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · [English](../en/guide.md) · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · [Deutsch](../de/guide.md) · [Español](../es/guide.md) · [Français](../fr/guide.md) · [Italiano](../it/guide.md) · **Português (Brasil)** · [Русский](../ru/guide.md) · [Tiếng Việt](../vi/guide.md) · [ไทย](../th/guide.md) · [Bahasa Indonesia](../id/guide.md) <!-- languages -->

Este guia é para quem usa o Version Helper pela primeira vez. Você não precisa saber programar nem conhecer o Git, e tudo é feito com o mouse.

Textos como **“Salvar esta versão”** são botões ou palavras que você verá na tela. No Windows, a tela é quase igual às imagens deste guia.

> **Só quer o básico?** Leia os capítulos de 1 a 4 e você já pode começar. Deixe o resto para quando precisar.

1. [Para que serve](#1-para-que-serve)
2. [Instalação](#2-instalação)
3. [A primeira vez](#3-a-primeira-vez)
4. [No dia a dia](#4-no-dia-a-dia)
5. [Voltar ao passado](#5-voltar-ao-passado)
6. [Quando algo dá errado](#6-quando-algo-dá-errado)
7. [Testar outro jeito de fazer](#7-testar-outro-jeito-de-fazer)
8. [Fazer backup na nuvem](#8-fazer-backup-na-nuvem)
9. [Perguntas frequentes](#9-perguntas-frequentes)
10. [Tudo em uma página](#10-tudo-em-uma-página)

## 1. Para que serve

Na sua pasta também há “Relatório”, “Relatório final”, “Relatório final 2” e “Relatório final de verdade”?

Com o Version Helper, basta um único arquivo. Sempre que terminar uma etapa, clique em **“Salvar esta versão”**, e ele guarda como a pasta inteira estava naquele momento. Se depois algo der errado ou você mudar de ideia, pode voltar quando quiser.

É como salvar o progresso em um videogame: depois de salvar, você pode tentar qualquer coisa sem medo.

| Palavras que você verá | O que significam |
| --- | --- |
| Pasta | O lugar onde ficam seus arquivos. O Version Helper cuida de todos os que estão dentro dela. |
| Versão, também chamada de commit | Um ponto salvo: como a pasta inteira estava naquele momento. |
| Ramo (Branch) | Um caminho separado para o mesmo conteúdo, onde você pode fazer testes com tranquilidade. Só será usado no capítulo 7. |

**Qual é a diferença para o salvamento comum?** Quando você salva no Word, só fica o último estado. Quando salva uma versão no Version Helper, ficam todos. Por isso, faça as duas coisas: primeiro salve no Word e depois salve uma versão no Version Helper.

## 2. Instalação

Vá à [página de download](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/pt-BR/README.md#download) e baixe o instalador para o seu computador.

### Mac

É preciso ter um chip M1 ou mais novo e o macOS 13 ou posterior. Na dúvida, abra o menu Apple, no canto superior esquerdo da tela, e escolha “Sobre Este Mac”. Se aparecer “Chip”, pode usar. Se aparecer “Processador”, esse Mac não é compatível por enquanto.

1. Abra o arquivo baixado e arraste “Version Helper for Git” para “Aplicativos”.
2. Abra o app em “Aplicativos”. O Mac vai dizer que ele não foi aberto. Clique em **“OK”**, não em “Mover para o Lixo”.
3. Abra “Ajustes do Sistema”, entre em “Privacidade e Segurança”, role até “Segurança” e clique em **“Abrir Mesmo Assim”**. Se a pergunta aparecer de novo, clique outra vez em **“Abrir Mesmo Assim”** e digite a senha deste Mac.

### Windows 10 ou 11

1. Clique duas vezes no arquivo baixado. O app é instalado e aberto automaticamente. Se o navegador avisar que esse arquivo não é baixado com frequência, escolha mantê-lo.
2. Se aparecer uma tela azul de proteção, clique em **“Mais informações”** e depois em **“Executar assim mesmo”**. Se **“Executar assim mesmo”** não aparecer, as configurações desse computador não permitem, e por enquanto não é possível instalar.

> **Por que aparece um aviso de segurança?** Só abre sem aviso o software que tem uma assinatura paga da Apple e da Microsoft. Esta versão de teste gratuita ainda não tem assinatura, por isso é preciso fazer isso a cada instalação. Baixe somente pela página indicada acima.

## 3. A primeira vez

Teste primeiro com uma pasta de treino. Quando se acostumar, use com seus arquivos importantes.

### Passo 1: escolher uma pasta

Abra o Version Helper e clique em **“Escolher pasta”**, ou arraste uma pasta para a janela.

<img src="guide/start.webp" width="760" alt="A tela inicial, com “Escolher pasta” no centro">

> Escolha uma pasta que tenha um único projeto, como o livreto de uma viagem. Não escolha a pasta “Documentos” inteira nem a “Mesa” ou “Área de Trabalho”.

### Passo 2: começar

Clique em **“Começar”**. Este passo não altera nenhum dos seus arquivos.

<img src="guide/begin.webp" width="405" alt="A pergunta se você quer começar, com “Começar” no canto inferior direito">

### Passo 3: salvar a primeira versão

Agora você verá esta tela. Siga os números da imagem:

<img src="guide/first.webp" width="760" alt="A tela para salvar uma versão, com a lista de arquivos, o campo de descrição e “Salvar esta versão” destacados">

- ① Aqui estão todos os arquivos da pasta, já marcados.
- ② Escreva uma descrição curta. Você também pode deixar vazio, e ela será preenchida automaticamente.
- ③ Clique em **“Salvar esta versão”**.

Na primeira vez, será pedido o seu nome, para registrar quem salvou cada versão. O e-mail pode ficar vazio. Clique em **“OK”** e pronto. A pergunta não aparece de novo, e você pode mudar o nome em **“Configurações”**.

Agora você tem o seu primeiro ponto salvo.

## 4. No dia a dia

São só três coisas a cada vez:

1. Abra um arquivo como sempre, altere e salve.
2. Volte ao Version Helper. Os arquivos alterados aparecem sozinhos.
3. Escreva uma descrição curta e clique em **“Salvar esta versão”**.

<img src="guide/save.webp" width="760" alt="A tela depois de alterar arquivos, com os arquivos alterados, as alterações, o campo de descrição e “Salvar esta versão” destacados">

- ① Os arquivos alterados. Desmarque os que não quiser incluir desta vez.
- ② O que mudou. Verde é o que foi adicionado, vermelho é o que foi excluído.
- ③ Descreva o que você mudou. Quanto mais claro, mais fácil será encontrar a versão depois.
- ④ Clique aqui e você terá mais um ponto salvo. Se tiver desmarcado algum arquivo, o botão mostrará algo como **“Salvar 1 arquivo selecionado”**. Clique nele do mesmo jeito.

**Você também vê o que mudou em arquivos do Word, do Excel e em PDFs.** No Word, as palavras alteradas ficam destacadas:

<img src="guide/word.webp" width="464" alt="Alterações em proposta.docx: o custo passou de NT$ 5.650 para NT$ 5.450, e foi adicionado um parágrafo sobre a inscrição">

No Excel, as células alteradas ficam destacadas. As células cinza não foram alteradas por você: são resultados de fórmulas que mudaram junto:

<img src="guide/excel.webp" width="464" alt="Alterações em orçamento.xlsx: o preço da hospedagem passou de 3.600 para 3.200, e foi adicionada uma linha para o seguro">

Nos PDFs, as palavras alteradas também ficam destacadas, com o número da página:

<img src="guide/pdf.webp" width="464" alt="Alterações na página 2 de informações.pdf: o horário de encontro passou de 7:30 para 7:10, e foi adicionado um lembrete sobre o cartão do plano de saúde">

Só o texto e os números são comparados. Se você mudou apenas a fonte, as cores ou o layout, verá **“O texto não mudou”**.

Se você adicionar uma página no começo de um arquivo do Word ou de um PDF, todos os números de página do sumário mudam. Se adicionar uma referência, um [3] mais adiante vira [4]. Não foi você quem mudou esses números, então eles não são destacados um por um: aparece só uma linha no topo, como **“5 números de página do sumário mudaram em consequência.”**

Em alguns arquivos ainda não dá para ver o que mudou, mas eles também são salvos por completo: os antigos .doc e .xls, arquivos com senha e PDFs feitos com scanner ou fotos (cada página é uma única imagem, sem texto).

**Quando vale a pena salvar uma versão?** Ao terminar uma parte, antes de uma mudança grande, antes de entregar o trabalho a alguém e no fim do dia. Salvar mais vezes não faz mal nenhum.

**Precisa ficar sempre aberto?** Não. Abra quando quiser salvar uma versão. Clique na sua pasta em **“Recentes”** para voltar a ela.

## 5. Voltar ao passado

Clique em **“Histórico”**, à esquerda. Todas as versões salvas estão ali, com a mais recente no topo. Clique em uma versão para ver à direita quais arquivos ela alterou. Clique no nome de um arquivo para ver as alterações:

<img src="guide/history.webp" width="760" alt="A tela do histórico, com “Ir para esta versão” e “Salvar uma cópia” destacados">

- Para ver como a pasta inteira estava, clique em ① **“Ir para esta versão”**.
- Para recuperar um único arquivo, clique primeiro no nome dele e depois em ② **“Salvar uma cópia”**. O arquivo daquela época é salvo separadamente, e o atual não muda.

> **Antes de ir para outra versão**, salve e feche os arquivos em que estiver trabalhando. Se houver alterações que ainda não foram salvas como versão, o Version Helper pergunta antes o que você quer fazer com elas.

### Primeiro veja, depois decida

A pasta inteira volta temporariamente a ser como era. Abra os arquivos e veja com calma. Quando terminar, escolha uma destas três opções:

<img src="guide/travel.webp" width="760" alt="A tela depois de ir para uma versão antiga, com “Voltar para a mais recente”, “Restaurar esta versão” e “Criar ramo daqui” destacados">

| O que você quer | Clique em | O que acontece |
| --- | --- | --- |
| Já viu e quer voltar ao presente | ① **“Voltar para a mais recente”** | A pasta volta ao estado mais recente. |
| Usar de novo o conteúdo daquela época | ② **“Restaurar esta versão”** | A pasta recebe o conteúdo daquela época, salvo como uma nova versão. |
| Começar algo separado a partir dali | ③ **“Criar ramo daqui”** | Você ganha um novo caminho, sem afetar o conteúdo original. O capítulo 7 explica os ramos. |

Nenhuma das três faz você perder as versões posteriores, então pode testar sem medo.

### Encontrar a versão certa

Mesmo com muitas versões, não é preciso percorrer uma por uma. No histórico, digite no campo de pesquisa ① uma palavra de que você se lembre, e as versões correspondentes aparecem. Clique em uma delas ②, e o arquivo se abre à direita com a palavra destacada:

<img src="guide/find.webp" width="760" alt="Pesquisa por “Taroko”, com o campo de pesquisa e uma versão encontrada destacados">

- **O que dá para pesquisar?** Etiquetas, descrições, nomes de arquivos, quem salvou a versão e o texto adicionado ou excluído em cada uma, inclusive em arquivos do Word, do Excel e PDFs.
- **Só se lembra da data?** Digite “24/12”, “dezembro” ou “semana passada”.
- **Resultados demais?** Digite mais uma palavra depois de um espaço. Só aparecem as versões que correspondem a tudo.

Imagens, PDFs digitalizados, apresentações e os antigos .doc e .xls devem ser procurados pelo nome do arquivo.

### Colocar etiquetas nas versões importantes

Uma etiqueta (Tag) é como um marcador de página: com ela você reconhece uma versão importante de relance. Depois de salvar, clique na primeira versão do histórico e em ① **“Adicionar etiqueta”**. Digite um nome, como “para-a-professora”, e clique de novo em **“Adicionar etiqueta”**.

<img src="guide/tag.webp" width="307" alt="Uma versão com etiqueta, com “Adicionar etiqueta” e “Excluir”, à direita da etiqueta, destacados">

Para etiquetar uma versão anterior, clique primeiro em **“Ir para esta versão”**, e **“Adicionar etiqueta”** aparecerá.

Depois, você pode encontrá-la digitando o nome da etiqueta no campo de pesquisa ou escolhendo **“Versões com etiqueta”** em **“Mostrar”**.

Se não precisar mais de uma etiqueta, clique em ② **“Excluir”**. Só a etiqueta é removida; a versão e seus arquivos não mudam.

## 6. Quando algo dá errado

O Version Helper pede confirmação antes de cada uma das ações abaixo, então não se preocupe em clicar no lugar errado.

### Você estragou um arquivo e quer deixá-lo como foi salvo

Clique em **“Salvar versões”**, à esquerda. À direita do arquivo, clique em ① **“⋯”** e depois em ② **“Descartar as alterações deste arquivo…”**.

<img src="guide/undo.webp" width="443" alt="O menu que se abre com “⋯” à direita de um arquivo, com “Descartar as alterações deste arquivo…”">

O conteúdo descartado vai primeiro para o Lixo (Lixeira, no Windows), então você pode recuperá-lo se mudar de ideia.

### Você excluiu um arquivo sem querer

Faça do mesmo jeito. O arquivo excluído aparece com a indicação **“Excluído”**. Clique em **“⋯”** e depois em **“Descartar as alterações deste arquivo…”**, e o arquivo volta.

### A versão que você acabou de salvar está errada

Clique em **“Histórico”**, à esquerda, na primeira versão e depois em **“Desfazer este salvamento”**. O conteúdo dos seus arquivos continua como está. Corrija o que for preciso e salve de novo.

Uma versão que já foi sincronizada com a nuvem não pode ser desfeita assim. Nesse caso, vá para a versão anterior, como no capítulo 5, e clique em **“Restaurar esta versão”**.

## 7. Testar outro jeito de fazer

Quer testar outra forma de escrever sem bagunçar o que já existe? Crie um ramo (Branch).

Imagine uma bifurcação. O caminho original se chama main. Não importa o que você mude no outro caminho, main continua igual. Se der certo, traga o resultado de volta. Se não gostar, é só voltar para main.

### Criar um ramo

Clique em **“Novo ramo”**, no canto superior direito, digite um nome e clique em **“Criar e trocar para ele”**.

<img src="guide/branch.webp" width="405" alt="A janela de novo ramo, com o nome do ramo e “Criar e trocar para ele” destacados">

Depois, altere seus arquivos e salve versões como sempre.

### Ir para outro caminho

Clique em **“Ramos”**, à esquerda, e depois em **“Trocar”** (Switch) no ramo desejado.

Os arquivos da pasta passam a ter o conteúdo daquele ramo. Se algo que você acabou de escrever parecer ter sumido, veja o que aparece em **“Ramo atual”**, na parte de cima da janela. Ao voltar para o outro ramo, tudo reaparece.

### Gostou do resultado? Mescle

Clique em **“Ramos”**, à esquerda:

<img src="guide/merge.webp" width="760" alt="A tela de ramos, com a direção da mesclagem e “Mesclar” destacados">

- ① Confira a direção: o trabalho do novo ramo vai para main.
- ② Clique em **“Mesclar”** (Merge).

### Os dois lados mudaram o mesmo lugar

Nesse caso, o Version Helper pergunta qual deles você quer manter:

<img src="guide/conflict.webp" width="760" alt="A tela para escolher o que manter, com os dois conteúdos, “Aplicar estas escolhas” e “Concluir a mesclagem” destacados">

- ① Clique no que você quer manter.
- ② Clique em **“Aplicar estas escolhas”**.
- ③ Clique em **“Concluir a mesclagem”**.

Não sabe qual escolher? Clique em **“Cancelar a mesclagem e voltar a como estava”**. O conteúdo dos dois lados continua lá.

## 8. Fazer backup na nuvem

Este capítulo pode ficar para depois. Com um backup, mesmo que o computador quebre, você recupera os arquivos e todas as versões.

1. Crie uma conta gratuita no [GitHub](https://github.com/signup).
2. Clique em **“Backup na nuvem”**, à esquerda, e depois em **“Backup com o GitHub”**.
3. Digite um nome com letras sem acento e clique em **“Criar e enviar”**. Depois, entre no GitHub pelo navegador que se abrir.

<img src="guide/cloud.webp" width="760" alt="A tela de backup na nuvem, com “Backup com o GitHub” destacado">

Daí em diante, depois de salvar uma versão ou de adicionar ou excluir uma etiqueta, clique em **“Sincronizar”**, no canto superior direito, para atualizar a nuvem.

> **Outras pessoas podem ver?** Não, a menos que você marque **“Deixar público para todos”**. Se ficar público, outras pessoas verão todas as versões antigas e também os nomes e e-mails que você digitou.

**Continuar em outro computador:** instale o Version Helper no novo computador, clique em **“Baixar um projeto da nuvem”** e cole o endereço do seu projeto. Se for preciso, será pedido que você entre no GitHub. O endereço está em **“Backup na nuvem”**, no computador original.

## 9. Perguntas frequentes

### Meus arquivos são enviados para a internet?

Não. O conteúdo só é enviado se você mesmo configurar um backup na nuvem. O app verifica na internet se há uma nova versão, mas apenas lê as informações da versão e nunca envia os seus dados.

### Como atualizo para uma nova versão?

Quando há uma nova versão, o app pergunta ao ser aberto:

<img src="guide/update.webp" width="405" alt="O aviso de nova versão, com a caixa de atualização automática e o botão “Atualizar” destacados">

Clique em ② **“Atualizar”**. Você pode continuar trabalhando durante o download. Quando estiver pronto, clique em **“Reiniciar e atualizar”** para passar para a nova versão. Seus arquivos, versões e configurações não mudam.

Se não quiser responder toda vez, marque ① antes de clicar em ②, e o app passará a se atualizar sozinho. Para mudar isso, ou para procurar uma nova versão na hora, vá a **“Atualizações”**, no fim de **“Configurações”**.

Depois de uma atualização no Mac, pode ser perguntado de novo se o app pode usar pastas como “Documentos”. É só permitir.

### Quais arquivos posso usar?

Todos. Em arquivos de texto, imagens, Word, Excel e PDF, você vê as alterações direto no app. Os outros arquivos também são salvos por completo. Arquivos muito grandes, como vídeos, são menos indicados, porque cada alteração ocupa de novo o mesmo espaço. Além disso, arquivos com mais de 100 MB não podem ir para o GitHub.

### Posso renomear a pasta, movê-la ou copiá-la para um pen drive?

Pode, todas as versões vão junto. Depois, basta escolher a pasta de novo. As versões ficam dentro dela, em uma pasta oculta chamada “.git”. Não a exclua.

### Posso deixá-la no iCloud, no OneDrive ou no Dropbox?

É melhor não, principalmente se você usa a pasta em dois computadores. Esses serviços movem arquivos por conta própria e às vezes danificam o histórico de versões. Para fazer backup, use o método do capítulo 8.

### Digitei o nome errado. Posso mudar?

Pode. Clique em **“Configurações”**, no canto inferior esquerdo, corrija **“Seu nome”** e clique em **“Aplicar”**. As versões salvas a partir de agora terão o novo nome. As anteriores não mudam.

Se só a versão mais recente estiver errada, desfaça-a com **“Desfazer este salvamento”**, como no capítulo 6, e salve de novo. Ela terá o novo nome.

### Posso usar outro idioma?

Pode: chinês tradicional, chinês simplificado, inglês, japonês, coreano, alemão, espanhol, francês, italiano, português (Brasil), russo, vietnamita, tailandês e indonésio. Clique em **“Configurações”**, no canto inferior esquerdo, escolha um em **“Idioma”**, no topo, e clique em **“Aplicar”**. A tela muda na hora. Se você ainda não escolheu uma pasta, também dá para trocar na parte de baixo da tela inicial.

Só o texto da tela muda. Seus arquivos, etiquetas e as descrições que você escreveu continuam iguais. Este guia está disponível nos mesmos idiomas: os links ficam no topo da versão web.

### O que é o “Modo Git completo”?

É para quem já conhece o Git e traz muitas funções avançadas. Se a tela ficar complicada de repente, clique em **“Configurações”**, no canto inferior esquerdo, escolha **“Modo simples”** e clique em **“Aplicar”** para voltar ao normal. Seus arquivos não são afetados.

### E se eu não quiser mais usar?

É só desinstalar o app. Todos os seus arquivos ficam onde estão.

### A quem peço ajuda?

Conte na [página de problemas](https://github.com/boatman3132/version-helper-for-git/issues) o que você fez e qual mensagem apareceu (é preciso ter uma conta no GitHub).

## 10. Tudo em uma página

| Eu quero | Onde | Clique em | No Git |
| --- | --- | --- | --- |
| Guardar como está agora | Salvar versões | **“Salvar esta versão”** | Commit |
| Ver como era antes | Histórico | **“Ir para esta versão”** | Checkout |
| Voltar ao presente | O aviso amarelo no topo | **“Voltar para a mais recente”** | Switch |
| Usar de novo um conteúdo antigo | Histórico, depois de ir para essa versão | **“Restaurar esta versão”** | Restore |
| Começar à parte de uma versão antiga | Histórico, depois de ir para essa versão | **“Criar ramo daqui”** | Branch |
| Recuperar um único arquivo antigo | Histórico, depois de clicar no nome dele | **“Salvar uma cópia”** | Show |
| Recuperar um arquivo estragado ou excluído | Salvar versões, ⋯ à direita do arquivo | **“Descartar as alterações deste arquivo…”** | Restore |
| Desfazer a versão que acabei de salvar | Histórico, a primeira versão | **“Desfazer este salvamento”** | Undo |
| Encontrar uma versão | Histórico | O campo de pesquisa no topo | Log |
| Dar nome a uma versão importante | Histórico | **“Adicionar etiqueta”** | Tag |
| Remover uma etiqueta | Histórico, à direita da etiqueta | **“Excluir”** | Tag |
| Abrir um caminho para testar outra coisa | Canto superior direito | **“Novo ramo”** | Branch |
| Ir para outro caminho | Ramos | **“Trocar”** | Switch |
| Trazer o resultado de volta | Ramos | **“Mesclar”** | Merge |
| Atualizar o backup na nuvem | Canto superior direito | **“Sincronizar”** | Sync |
| Mudar meu nome ou o idioma | Canto inferior esquerdo | **“Configurações”** | Config |
