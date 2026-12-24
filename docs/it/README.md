# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · [Español](../es/README.md) · [Français](../fr/README.md) · **Italiano** · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

Conserva ogni versione della tua cartella e torna al passato quando vuoi. È pensato per chi non sa nulla di programmazione: si fa tutto con il mouse, senza scrivere comandi.

Basta con “definitivo”, “definitivo 2” e “definitivo davvero”. Se qualcosa va storto, torni a com’era prima. E puoi provare un altro modo senza rovinare i file originali.

## Download

| Il tuo computer | File di installazione |
| --- | --- |
| Mac (chip Apple M1 o successivo, macOS 13 o successivo) | **[Scarica per Mac](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 o 11 (64 bit) | **[Scarica per Windows](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

È gratuito e non serve installare Git a parte. I Mac con chip Intel per ora non sono supportati.

L’app è disponibile in 14 lingue: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. Alla prima apertura segue la lingua del computer, poi puoi cambiarla in “Impostazioni”.

**È la prima volta?** Segui passo per passo la [guida illustrata](guide.md), a partire dall’installazione. Puoi anche [scaricarla in PDF](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/it/VersionHelper-guide.pdf) per stamparla o condividerla.

> **Questa è una versione di prova.** Provala prima con una cartella di esercizio. Su Windows è stato verificato, su un computer reale, che l’installazione e l’aggiornamento automatico funzionano, ma le altre funzioni non sono ancora state provate del tutto. Se hai un problema, [faccelo sapere](https://github.com/boatman3132/version-helper-for-git/issues).

![Cronologia: qui ci sono tutte le versioni salvate e puoi tornare a ognuna di esse](history.webp)

### Installare su Mac

1. Apri il file scaricato e trascina “Version Helper for Git” in “Applicazioni”.
2. Aprila da “Applicazioni”. Il Mac dirà che l’app non è stata aperta. Fai clic su **“Fine”**, non su “Sposta nel Cestino”.
3. Apri “Impostazioni di sistema”, vai a “Privacy e sicurezza”, scorri fino a “Sicurezza” e fai clic su **“Apri comunque”**. Se la domanda compare di nuovo, fai ancora clic su **“Apri comunque”** e inserisci la password di questo Mac.

Serve solo alla prima apertura dopo ogni installazione.

### Installare su Windows

1. Fai doppio clic sul file scaricato. L’app si installa e si apre da sola. Se il browser avvisa che il file viene scaricato raramente, scegli di conservarlo.
2. Se compare una schermata di protezione blu, fai clic su **“Ulteriori informazioni”** e poi su **“Esegui comunque”**.
3. In seguito puoi anche fare clic con il pulsante destro su qualsiasi cartella e scegliere “Apri con Version Helper” (in Windows 11 si trova in “Mostra altre opzioni”).

Su alcuni computer con Windows 11 è attivo il controllo intelligente delle app (Smart App Control). Blocca del tutto il software non firmato, senza offrire **“Esegui comunque”**. Per ora l’app non si può installare su questi computer.

### Perché compare un avviso di sicurezza?

Si apre senza avvisi solo il software il cui sviluppatore ha pagato una firma di Apple e Microsoft. Questa versione di prova gratuita non è ancora firmata. Scaricala solo da questa pagina. Tutto il codice è pubblico qui: se hai dubbi, puoi chiedere a chi sa programmare di dargli un’occhiata.

### Aggiornamenti

Quando c’è una nuova versione, l’app te lo chiede all’apertura. Fai clic su “Aggiorna”: la scarica e la installa da sola. I progetti e le impostazioni restano. Puoi anche scegliere di aggiornare sempre automaticamente, oppure disattivare il controllo in “Impostazioni”.

La versione 0.3.1 e quelle precedenti non hanno questa funzione. Scarica il nuovo file di installazione e installa di nuovo l’app.

## Primi passi

1. Scegli una cartella o trascinala nella finestra e fai clic su “Inizia”.
2. Dopo aver modificato i file, guarda che cosa è cambiato in “Salva versioni”, scrivi una breve descrizione e fai clic su “Salva questa versione”. La prima volta ti verrà chiesto il nome, che potrai cambiare in “Impostazioni”.
3. Per tornare al passato, scegli una versione in “Cronologia” e fai clic su “Vai a questa versione” per vedere com’era. Quando hai finito, puoi tornare all’ultima versione. Se vuoi davvero usare di nuovo il contenuto di allora, fai clic su “Ripristina questa versione”.
4. Puoi mettere un’etichetta alle versioni importanti. Quando sono tante, usa la ricerca in “Cronologia”: trova etichette, descrizioni, nomi dei file, date e testo modificato, anche nei file Word, Excel e PDF.

Nella [guida](guide.md) ci sono le immagini di ogni passo e le spiegazioni su rami, annullamento delle modifiche e backup nel cloud.

![Salva versioni: a sinistra i file modificati, a destra le modifiche](save.webp)

Per file di testo, immagini, Word (.docx), Excel (.xlsx) e PDF vedi direttamente che cosa è cambiato. In Word e PDF sono evidenziate le parole modificate, in Excel vedi quale cella è cambiata, da quale valore a quale:

<img src="guide/excel.webp" width="464" alt="Modifiche in spese.xlsx: il prezzo dell’alloggio passa da 3.600 a 3.200 ed è stata aggiunta una riga per l’assicurazione">

I tuoi file restano sul tuo computer e l’app non raccoglie alcun dato. Il contenuto viene caricato solo se configuri tu il “Backup nel cloud”, e solo nel posto che indichi. L’app controlla su GitHub se c’è una nuova versione, ma legge solo le informazioni sulla versione. Puoi disattivare il controllo in “Impostazioni”.

## Due modalità

Fai clic su “Impostazioni” in basso a sinistra per cambiare modalità (scorciatoia: Comando + virgola su Mac, Ctrl + virgola su Windows). Le due modalità usano la stessa cronologia, quindi puoi cambiare quando vuoi senza effetti sui file.

- **Modalità semplice** (predefinita): solo le funzioni più usate, senza bisogno di conoscere Git.
- **Modalità Git completa**: tutto ciò che c’è nella modalità semplice, più funzioni avanzate come la preparazione dei file, le modifiche messe da parte e il rebase, sempre con il mouse.

![Impostazioni: cambiare nome, scegliere la modalità e decidere come aggiornare quando c’è una nuova versione](modes.webp)

<details>
<summary>Elenco delle funzioni (con i termini di Git)</summary>

In entrambe le modalità:

| Nell’app | In Git |
| --- | --- |
| Inizia (il ramo principale si chiama main) | init（主分支為 main） |
| Salva questa versione (puoi scegliere i file) | add + commit |
| Scarta le modifiche (il contenuto va prima nel Cestino) | restore |
| Annulla l’ultimo salvataggio | reset --soft |
| Vai a questa versione | checkout |
| Ripristina questa versione (come nuova versione, senza cancellare la cronologia) | restore + commit |
| Creare, cambiare, rinominare ed eliminare rami | branch / switch |
| Unire rami e scegliere, parte per parte, che cosa tenere | merge |
| Cronologia come linea del tempo e come grafico | log --graph |
| Cercare nella cronologia (etichette, descrizioni, nomi, date, contenuto modificato) | log --grep / -S |
| Salvare una copia di un vecchio file | show |
| Aggiungere ed eliminare etichette (anche nel cloud quando sincronizzi) | tag / tag -d |
| Ignorare file | .gitignore |
| Backup nel cloud, sincronizzazione, download di un progetto | remote / fetch / merge / push / clone |

Solo nella modalità Git completa:

| Nell’app | In Git |
| --- | --- |
| Preparare i file e toglierli dai preparati (un file intero o una parte) | stage / unstage / hunk |
| Aggiungere all’ultimo commit | commit --amend |
| Mettere da parte le modifiche e rimetterle | stash |
| Scegliere come unire (anche in un solo commit) | merge --no-ff / --ff / --squash |
| Rebase di un ramo | rebase |
| Riordinare i commit: cambiare descrizione o ordine, accorpare, togliere | rebase -i |
| Applicare al ramo attuale | cherry-pick |
| Annulla questo commit | revert |
| Reimposta fin qui (tre modi) | reset --soft / --mixed / --hard |
| Fetch, pull, push, forza push | fetch / pull / push / push --force-with-lease |
| Più remoti, invio delle etichette, eliminazione di rami ed etichette sul remoto | remote / push --tags / push --delete |
| Registro attività (recupera anche commit che non sono più in alcun ramo) | reflog |
| Vedere chi ha modificato ogni riga, cronologia di un singolo file | blame / log |

Non inclusi: sottomoduli (submodule), più cartelle di lavoro (worktree), ricerca binaria (bisect), preparazione di singole righe, finestra dei comandi.

</details>

## Problemi e suggerimenti

Vai alla [pagina delle segnalazioni](https://github.com/boatman3132/version-helper-for-git/issues), fai clic su “New issue” e racconta che cosa hai fatto e quale messaggio hai visto (serve un account GitHub). Prima di fare uno screenshot, controlla che non si veda nulla di privato.

## Licenza

Il codice è distribuito con [licenza MIT](../../LICENSE): chiunque può usarlo, modificarlo e ridistribuirlo. Git e gli altri programmi inclusi nei file di installazione hanno le proprie licenze. Vedi le [licenze di terze parti](../../THIRD-PARTY-NOTICES.md).

Questo non è un software ufficiale di Git e non ha alcun legame con il progetto Git. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## Per gli sviluppatori

- `npm install`, `npm start`: modalità di sviluppo (al primo avvio Electron viene scaricato automaticamente)
- `npm test`: test delle funzioni principali
- `npm run test:ui`: test che usano la finestra reale con il mouse (con `APP` si prova un’app già pacchettizzata)
- `npm run test:random`: modifica file e usa funzioni a caso, controllando che nessun contenuto sparisca e che nulla si blocchi
- `npm run docs`: segue la guida nella finestra reale in tutte le 14 lingue, rifà le immagini dei README e delle guide e crea i PDF. Aggiungi i codici delle lingue per farne solo alcune, per esempio `npm run docs -- en ja`
- Con `LIKE_WINDOWS=1`, i tre test precedenti usano i valori predefiniti del Git incluso nella versione Windows
- `npm run test:update`: aggiorna davvero una volta l’app per Mac pacchettizzata (prima bisogna crearla)
- `npm run build`: esegue i test, crea i pacchetti per Mac e Windows in `dist/`, controlla che contengano lo stesso codice ed esegue un aggiornamento automatico (serve un Mac con chip Apple)
- Dopo il primo avvio, su Mac puoi fare doppio clic su `開啟測試版.command` per provare mentre modifichi. L’app si aggiorna quando cambia il codice e torna alla stessa cartella. Le cartelle aperte sono reali, quindi usane una di esercizio

`src/core` contiene le operazioni di Git, la ricerca e l’aggiornamento automatico, `src/main` le finestre e le funzioni di sistema, `src/renderer` le schermate. In `src/lang` ci sono le traduzioni, un file per lingua, con l’originale a sinistra e la traduzione a destra. Dopo averle modificate, esegui `npm test` per controllare che non manchi nulla. I file `full.js` in `core` e `renderer` contengono le parti aggiuntive della modalità Git completa. Le versioni per Mac e Windows condividono tutto il codice.
