# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · [Español](../es/README.md) · [Français](../fr/README.md) · [Italiano](../it/README.md) · **Português (Brasil)** · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

Guarde todas as versões da sua pasta e volte ao passado quando quiser. Feito para quem não entende nada de programação: tudo é feito com o mouse, sem digitar nenhum comando.

Chega de “final”, “final 2” e “final de verdade”. Se algo der errado, você volta para como era antes. E pode testar outro jeito sem medo de bagunçar os arquivos originais.

## Download

| Seu computador | Instalador |
| --- | --- |
| Mac (chip Apple M1 ou mais novo, macOS 13 ou posterior) | **[Baixar para Mac](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 ou 11 (64 bits) | **[Baixar para Windows](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

É gratuito, e não é preciso instalar o Git separadamente. Macs com chip Intel não são compatíveis por enquanto.

O app está disponível em 14 idiomas: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. Na primeira vez, ele segue o idioma do computador. Depois, você pode mudar em “Configurações”.

**É a sua primeira vez?** Siga o [guia ilustrado](guide.md) passo a passo, começando pela instalação. Você também pode [baixar em PDF](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/pt-BR/VersionHelper-guide.pdf) para imprimir ou compartilhar.

> **Esta é uma versão de teste.** Experimente primeiro com uma pasta de treino. No Windows, a instalação e a atualização automática foram confirmadas em um computador real, mas as outras funções ainda não foram totalmente testadas. Se tiver algum problema, [conte para nós](https://github.com/boatman3132/version-helper-for-git/issues).

![Histórico: todas as versões salvas estão aqui, e você pode voltar a qualquer uma delas](history.webp)

### Instalar no Mac

1. Abra o arquivo baixado e arraste “Version Helper for Git” para “Aplicativos”.
2. Abra o app em “Aplicativos”. O Mac vai dizer que ele não foi aberto. Clique em **“OK”**, não em “Mover para o Lixo”.
3. Abra “Ajustes do Sistema”, entre em “Privacidade e Segurança”, role até “Segurança” e clique em **“Abrir Mesmo Assim”**. Se a pergunta aparecer de novo, clique outra vez em **“Abrir Mesmo Assim”** e digite a senha deste Mac.

Isso só é necessário na primeira vez que você abre o app depois de cada instalação.

### Instalar no Windows

1. Clique duas vezes no arquivo baixado. O app é instalado e aberto automaticamente. Se o navegador avisar que esse arquivo não é baixado com frequência, escolha mantê-lo.
2. Se aparecer uma tela azul de proteção, clique em **“Mais informações”** e depois em **“Executar assim mesmo”**.
3. Depois, você também pode clicar com o botão direito em qualquer pasta e escolher “Abrir com o Version Helper” (no Windows 11, fica em “Mostrar mais opções”).

Alguns computadores com Windows 11 têm o controle inteligente de aplicativos (Smart App Control) ativado. Ele bloqueia totalmente softwares sem assinatura e não oferece **“Executar assim mesmo”**. Por enquanto, não é possível instalar o app nesses computadores.

### Por que aparece um aviso de segurança?

Só abre sem aviso o software cujo desenvolvedor pagou por uma assinatura da Apple e da Microsoft. Esta versão de teste gratuita ainda não tem assinatura. Baixe somente por esta página. Todo o código é público aqui: se tiver dúvidas, peça a alguém que saiba programar para dar uma olhada.

### Atualizações

Quando há uma nova versão, o app pergunta ao ser aberto. Clique em “Atualizar”, e ele baixa e instala a nova versão sozinho. Seus projetos e configurações são mantidos. Você também pode escolher atualizar sempre automaticamente ou desativar a verificação em “Configurações”.

A versão 0.3.1 e as anteriores não têm essa função. Baixe o novo instalador e instale o app de novo.

## Primeiros passos

1. Escolha uma pasta ou arraste-a para a janela e clique em “Começar”.
2. Depois de alterar os arquivos, veja o que mudou em “Salvar versões”, escreva uma descrição curta e clique em “Salvar esta versão”. Na primeira vez, será pedido o seu nome, que pode ser mudado depois em “Configurações”.
3. Para voltar ao passado, escolha uma versão em “Histórico” e clique em “Ir para esta versão” para ver como era. Quando terminar, você pode voltar para a versão mais recente. Se quiser mesmo usar de novo o conteúdo antigo, clique em “Restaurar esta versão”.
4. Você pode colocar etiquetas nas versões importantes. Quando houver muitas, use a pesquisa em “Histórico”: ela encontra etiquetas, descrições, nomes de arquivos, datas e textos alterados, inclusive em arquivos do Word, do Excel e PDFs.

O [guia](guide.md) traz imagens de cada passo e também explica os ramos, como desfazer alterações e o backup na nuvem.

![Salvar versões: à esquerda, os arquivos alterados; à direita, as alterações](save.webp)

Em arquivos de texto, imagens, Word (.docx), Excel (.xlsx) e PDF, você vê direto o que mudou. No Word e no PDF, as palavras alteradas ficam destacadas. No Excel, dá para ver qual célula mudou e de qual valor para qual:

<img src="guide/excel.webp" width="464" alt="Alterações em orçamento.xlsx: o preço da hospedagem passou de 3.600 para 3.200, e foi adicionada uma linha para o seguro">

Seus arquivos ficam no seu computador, e o app não coleta nenhum dado. O conteúdo só é enviado se você mesmo configurar o “Backup na nuvem”, e somente para o lugar que você indicar. O app verifica no GitHub se há uma nova versão, mas apenas lê as informações da versão. Você pode desativar isso em “Configurações”.

## Dois modos

Clique em “Configurações”, no canto inferior esquerdo, para trocar de modo (atalho: Command + vírgula no Mac, Ctrl + vírgula no Windows). Os dois modos usam o mesmo histórico, então você pode trocar quando quiser sem afetar os arquivos.

- **Modo simples** (padrão): só as funções mais usadas, sem precisar conhecer o Git.
- **Modo Git completo**: tudo o que há no modo simples e mais funções avançadas, como preparar arquivos, guardar alterações à parte e fazer rebase, também com o mouse.

![Configurações: mudar o nome, escolher o modo e decidir como atualizar quando houver uma nova versão](modes.webp)

<details>
<summary>Lista de funções (com os termos do Git)</summary>

Nos dois modos:

| No app | No Git |
| --- | --- |
| Começar (o ramo principal se chama main) | init（主分支為 main） |
| Salvar esta versão (você pode escolher os arquivos) | add + commit |
| Descartar alterações (o conteúdo vai antes para o Lixo) | restore |
| Desfazer o último salvamento | reset --soft |
| Ir para esta versão | checkout |
| Restaurar esta versão (como nova versão, sem apagar o histórico) | restore + commit |
| Criar, trocar, renomear e excluir ramos | branch / switch |
| Mesclar ramos e escolher, parte por parte, o que manter | merge |
| Histórico como linha do tempo e como gráfico | log --graph |
| Pesquisar no histórico (etiquetas, descrições, nomes, datas, conteúdo alterado) | log --grep / -S |
| Salvar uma cópia de um arquivo antigo | show |
| Adicionar e excluir etiquetas (também na nuvem ao sincronizar) | tag / tag -d |
| Ignorar arquivos | .gitignore |
| Backup na nuvem, sincronizar, baixar um projeto | remote / fetch / merge / push / clone |

Só no modo Git completo:

| No app | No Git |
| --- | --- |
| Preparar e remover dos preparados (o arquivo inteiro ou uma parte) | stage / unstage / hunk |
| Incluir no último commit | commit --amend |
| Guardar alterações à parte e trazê-las de volta | stash |
| Escolher como mesclar (inclusive em um único commit) | merge --no-ff / --ff / --squash |
| Rebase de um ramo | rebase |
| Organizar commits: mudar a descrição, reordenar, juntar, remover | rebase -i |
| Aplicar ao ramo atual | cherry-pick |
| Reverter este commit | revert |
| Redefinir até aqui (três formas) | reset --soft / --mixed / --hard |
| Fetch, pull, push, forçar push | fetch / pull / push / push --force-with-lease |
| Vários remotos, envio de etiquetas, exclusão de ramos e etiquetas no remoto | remote / push --tags / push --delete |
| Registro de atividades (recupera commits que não estão mais em nenhum ramo) | reflog |
| Ver quem mudou cada linha, histórico de um único arquivo | blame / log |

Não inclui: submódulos (submodule), várias pastas de trabalho (worktree), busca binária (bisect), preparar linhas avulsas nem uma janela de comandos.

</details>

## Problemas e sugestões

Vá à [página de problemas](https://github.com/boatman3132/version-helper-for-git/issues), clique em “New issue” e conte o que você fez e qual mensagem apareceu (é preciso ter uma conta no GitHub). Antes de capturar a tela, confira se não há nada particular visível.

## Licença

O código usa a [licença MIT](../../LICENSE): qualquer pessoa pode usar, modificar e redistribuir. O Git e os outros programas incluídos nos instaladores têm suas próprias licenças. Veja as [licenças de terceiros](../../THIRD-PARTY-NOTICES.md).

Este não é um software oficial do Git e não tem relação com o projeto Git. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## Para desenvolvedores

- `npm install`, `npm start`: modo de desenvolvimento (na primeira vez, o Electron é baixado automaticamente)
- `npm test`: testes das funções principais
- `npm run test:ui`: testes que usam a janela real com o mouse (defina `APP` para testar um app já empacotado)
- `npm run test:random`: altera arquivos e usa funções ao acaso, verificando se nenhum conteúdo some e se nada trava
- `npm run docs`: segue o guia na janela real nos 14 idiomas, refaz as imagens dos READMEs e dos guias e gera os PDFs. Acrescente códigos de idioma para fazer só alguns, por exemplo `npm run docs -- en ja`
- Com `LIKE_WINDOWS=1`, os três testes acima usam os valores padrão do Git incluído na versão para Windows
- `npm run test:update`: atualiza de verdade, uma vez, o app de Mac empacotado (é preciso empacotar antes)
- `npm run build`: executa os testes, empacota as versões para Mac e Windows em `dist/`, confere se as duas têm o mesmo código e faz uma atualização automática (exige um Mac com chip Apple)
- Depois de iniciar uma vez, no Mac você pode clicar duas vezes em `開啟測試版.command` para testar enquanto edita. O app se atualiza quando o código muda e volta para a mesma pasta. As pastas abertas são reais, então use uma pasta de treino

`src/core` contém as operações do Git, a pesquisa e a atualização automática; `src/main`, as janelas e as funções do sistema; `src/renderer`, as telas. Em `src/lang` ficam as traduções, um arquivo por idioma, com o original à esquerda e a tradução à direita. Depois de alterá-las, execute `npm test` para conferir se não falta nada. Os arquivos `full.js` em `core` e `renderer` são a parte extra do modo Git completo. As versões para Mac e Windows compartilham todo o código.
