# Guida all’uso di Version Helper

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · [English](../en/guide.md) · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · [Deutsch](../de/guide.md) · [Español](../es/guide.md) · [Français](../fr/guide.md) · **Italiano** · [Português (Brasil)](../pt-BR/guide.md) · [Русский](../ru/guide.md) · [Tiếng Việt](../vi/guide.md) · [ไทย](../th/guide.md) · [Bahasa Indonesia](../id/guide.md) <!-- languages -->

Questa guida è per chi usa Version Helper per la prima volta. Non serve saper programmare né conoscere Git, e si fa tutto con il mouse.

I testi come **“Salva questa versione”** sono pulsanti o scritte che vedrai sullo schermo. Su Windows la schermata è quasi uguale alle immagini di questa guida.

> **Ti basta l’essenziale?** Leggi i capitoli da 1 a 4 e potrai iniziare. Tieni il resto per quando ti servirà.

1. [A cosa serve](#1-a-cosa-serve)
2. [Installazione](#2-installazione)
3. [La prima volta](#3-la-prima-volta)
4. [Uso quotidiano](#4-uso-quotidiano)
5. [Tornare al passato](#5-tornare-al-passato)
6. [Quando qualcosa va storto](#6-quando-qualcosa-va-storto)
7. [Provare in un altro modo](#7-provare-in-un-altro-modo)
8. [Fare un backup nel cloud](#8-fare-un-backup-nel-cloud)
9. [Domande frequenti](#9-domande-frequenti)
10. [Tutto in una pagina](#10-tutto-in-una-pagina)

## 1. A cosa serve

Anche nella tua cartella ci sono “Relazione”, “Relazione definitiva”, “Relazione definitiva 2” e “Relazione definitiva davvero”?

Con Version Helper basta un solo file. Ogni volta che finisci una parte del lavoro, fai clic su **“Salva questa versione”**: viene conservato lo stato di tutta la cartella in quel momento. Se poi qualcosa va storto o cambi idea, puoi tornare indietro quando vuoi.

È come un punto di salvataggio in un videogioco: una volta salvato, puoi provare tutto senza timore.

| Parole che vedrai | Cosa significano |
| --- | --- |
| Cartella | Il posto in cui tieni i tuoi file. Version Helper si occupa di tutti quelli al suo interno. |
| Versione, chiamata anche commit | Un punto di salvataggio: lo stato di tutta la cartella in quel momento. |
| Ramo (Branch) | Una strada separata per lo stesso contenuto, dove puoi fare prove senza rischi. Ti servirà solo dal capitolo 7. |

**Che differenza c’è con il solito salvataggio?** Quando salvi in Word resta solo l’ultimo stato. Quando salvi una versione in Version Helper, restano tutti. Quindi servono entrambe le cose: prima salva in Word, poi salva una versione in Version Helper.

## 2. Installazione

Vai alla [pagina di download](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/it/README.md#download) e scarica il file di installazione per il tuo computer.

### Mac

Servono un chip M1 o successivo e macOS 13 o successivo. Se hai dubbi, apri il menu Apple in alto a sinistra e scegli “Informazioni su questo Mac”. Se c’è scritto “Chip”, va bene. Se c’è scritto “Processore”, per ora quel Mac non è supportato.

1. Apri il file scaricato e trascina “Version Helper for Git” in “Applicazioni”.
2. Aprila da “Applicazioni”. Il Mac dirà che l’app non è stata aperta. Fai clic su **“Fine”**, non su “Sposta nel Cestino”.
3. Apri “Impostazioni di sistema”, vai a “Privacy e sicurezza”, scorri fino a “Sicurezza” e fai clic su **“Apri comunque”**. Se la domanda compare di nuovo, fai ancora clic su **“Apri comunque”** e inserisci la password di questo Mac.

### Windows 10 o 11

1. Fai doppio clic sul file scaricato. L’app si installa e si apre da sola. Se il browser avvisa che il file viene scaricato raramente, scegli di conservarlo.
2. Se compare una schermata di protezione blu, fai clic su **“Ulteriori informazioni”** e poi su **“Esegui comunque”**. Se **“Esegui comunque”** non c’è, le impostazioni di quel computer non lo permettono e per ora non è possibile installare l’app.

> **Perché compare un avviso di sicurezza?** Si apre senza avvisi solo il software per cui è stata acquistata una firma di Apple e Microsoft. Questa versione di prova gratuita non è ancora firmata, quindi bisogna farlo a ogni installazione. Scaricala solo dalla pagina indicata sopra.

## 3. La prima volta

Prova prima con una cartella di esercizio. Quando avrai preso confidenza, passa ai tuoi file importanti.

### Passo 1: scegli una cartella

Apri Version Helper e fai clic su **“Scegli cartella”**, oppure trascina una cartella nella finestra.

<img src="guide/start.webp" width="760" alt="La schermata iniziale, con “Scegli cartella” al centro">

> Scegli una cartella dedicata a un solo progetto, come l’opuscolo di un viaggio. Non scegliere tutta la cartella “Documenti” né la “Scrivania” o il “Desktop”.

### Passo 2: inizia

Fai clic su **“Inizia”**. Questo passo non modifica nessuno dei tuoi file.

<img src="guide/begin.webp" width="405" alt="La domanda se vuoi iniziare, con “Inizia” in basso a destra">

### Passo 3: salva la prima versione

Ora vedrai questa schermata. Segui i numeri nell’immagine:

<img src="guide/first.webp" width="760" alt="La schermata per salvare una versione, con l’elenco dei file, il campo della descrizione e “Salva questa versione” evidenziati">

- ① Qui ci sono tutti i file della cartella, già selezionati.
- ② Scrivi una breve descrizione. Puoi anche lasciarla vuota: verrà aggiunta in automatico.
- ③ Fai clic su **“Salva questa versione”**.

La prima volta ti verrà chiesto il nome, per ricordare chi ha salvato ogni versione. L’indirizzo e-mail puoi lasciarlo vuoto. Fai clic su **“OK”** e hai finito. Non ti verrà più chiesto, e potrai cambiare il nome nelle **“Impostazioni”**.

Ora hai il tuo primo punto di salvataggio.

## 4. Uso quotidiano

Ogni volta bastano tre cose:

1. Apri un file come al solito, modificalo e salvalo.
2. Torna a Version Helper. I file modificati compaiono da soli.
3. Scrivi una breve descrizione e fai clic su **“Salva questa versione”**.

<img src="guide/save.webp" width="760" alt="La schermata dopo aver modificato dei file, con i file modificati, le modifiche, il campo della descrizione e “Salva questa versione” evidenziati">

- ① I file modificati. Deseleziona quelli che questa volta non vuoi includere.
- ② Che cosa è cambiato. In verde ciò che è stato aggiunto, in rosso ciò che è stato eliminato.
- ③ Descrivi che cosa hai cambiato. Se è chiaro, sarà più facile ritrovare la versione.
- ④ Fai clic qui e avrai un nuovo punto di salvataggio. Se hai deselezionato dei file, sul pulsante c’è scritto qualcosa come **“Salva 1 file selezionato”**. Fai clic allo stesso modo.

**Puoi vedere che cosa è cambiato anche in Word, Excel e PDF.** Nei file Word sono evidenziate le parole modificate:

<img src="guide/word.webp" width="464" alt="Modifiche in proposta.docx: il costo passa da 5.650 NT$ a 5.450 NT$ ed è stato aggiunto un paragrafo sulle iscrizioni">

Nei file Excel sono evidenziate le celle modificate. Quelle grigie non le hai cambiate tu: sono risultati di formule cambiati di conseguenza:

<img src="guide/excel.webp" width="464" alt="Modifiche in spese.xlsx: il prezzo dell’alloggio passa da 3.600 a 3.200 ed è stata aggiunta una riga per l’assicurazione">

Anche nei PDF sono evidenziate le parole modificate, con il numero della pagina:

<img src="guide/pdf.webp" width="464" alt="Modifiche a pagina 2 di informazioni.pdf: il ritrovo passa dalle 7:30 alle 7:10 ed è stata aggiunta una frase sulla tessera sanitaria">

Vengono confrontati solo il testo e i numeri. Se hai cambiato solo il carattere, i colori o l’impaginazione, vedrai **“Il testo non è cambiato”**.

Se aggiungi una pagina all’inizio di un file Word o PDF, tutti i numeri di pagina del sommario si spostano. Se aggiungi un riferimento, un [3] più avanti diventa [4]. Questi numeri non li hai cambiati tu, quindi non vengono evidenziati uno per uno: in alto compare solo una riga, come **“Sono cambiati di conseguenza 5 numeri di pagina nel sommario.”**

Per alcuni file non è ancora possibile vedere che cosa è cambiato, ma vengono comunque salvati per intero: i vecchi .doc e .xls, i file con password e i PDF ricavati da scansioni o foto (ogni pagina è un’unica immagine, senza testo).

**Quando conviene salvare una versione?** Quando finisci una parte, prima di una modifica importante, prima di consegnare il lavoro a qualcuno e a fine giornata. Salvare spesso non crea problemi.

**Deve restare sempre aperto?** No, aprilo quando vuoi salvare una versione. Fai clic sulla tua cartella in **“Recenti”** per ritrovarla.

## 5. Tornare al passato

Fai clic su **“Cronologia”** a sinistra. Qui ci sono tutte le versioni salvate, con la più recente in alto. Fai clic su una versione per vedere a destra quali file ha modificato. Fai clic sul nome di un file per vedere le modifiche:

<img src="guide/history.webp" width="760" alt="La schermata della cronologia, con “Vai a questa versione” e “Salva una copia” evidenziati">

- Per vedere com’era tutta la cartella, fai clic su ① **“Vai a questa versione”**.
- Per recuperare un solo file, fai clic prima sul suo nome e poi su ② **“Salva una copia”**. Il file di allora viene salvato a parte e quello attuale non cambia.

> **Prima di andare a un’altra versione**, salva e chiudi i file su cui stai lavorando. Se ci sono modifiche non ancora salvate come versione, Version Helper ti chiede prima che cosa vuoi farne.

### Prima guarda, poi decidi

Tutta la cartella torna temporaneamente com’era. Apri i file e guardali con calma. Quando hai finito, scegli una di queste tre possibilità:

<img src="guide/travel.webp" width="760" alt="La schermata dopo essere andati a una vecchia versione, con “Torna all’ultima versione”, “Ripristina questa versione” e “Crea un ramo da qui” evidenziati">

| Che cosa vuoi | Fai clic su | Che cosa succede |
| --- | --- | --- |
| Hai finito di guardare e vuoi tornare al presente | ① **“Torna all’ultima versione”** | La cartella torna allo stato più recente. |
| Usare di nuovo il contenuto di allora | ② **“Ripristina questa versione”** | La cartella riprende il contenuto di allora, salvato come nuova versione. |
| Iniziare qualcosa di separato da lì | ③ **“Crea un ramo da qui”** | Avrai una nuova strada e il contenuto originale non cambia. I rami sono spiegati nel capitolo 7. |

Con nessuna delle tre si perdono le versioni successive, quindi prova pure senza timore.

### Trovare la versione che cerchi

Anche con molte versioni non serve scorrerle tutte. Nella cronologia, scrivi nel campo di ricerca ① una parola che ricordi: compaiono le versioni corrispondenti. Fai clic su una di esse ② e a destra si apre il file con la parola evidenziata:

<img src="guide/find.webp" width="760" alt="Ricerca di “Taroko”, con il campo di ricerca e una versione trovata evidenziati">

- **Che cosa puoi cercare?** Etichette, descrizioni, nomi dei file, chi ha salvato la versione e il testo aggiunto o eliminato in ogni versione, anche nei file Word, Excel e PDF.
- **Ricordi solo la data?** Scrivi “24/12”, “dicembre” o “settimana scorsa”.
- **Troppi risultati?** Aggiungi un’altra parola dopo uno spazio: compaiono solo le versioni che corrispondono a tutto.

Per immagini, PDF scansionati, presentazioni e vecchi file .doc e .xls, cerca il nome del file.

### Mettere un’etichetta alle versioni importanti

Un’etichetta (Tag) è come un segnalibro: ti fa riconoscere a colpo d’occhio una versione importante. Dopo aver salvato, fai clic sulla prima versione della cronologia e poi su ① **“Aggiungi etichetta”**. Scrivi un nome, come “per-la-prof”, e fai di nuovo clic su **“Aggiungi etichetta”**.

<img src="guide/tag.webp" width="307" alt="Una versione con un’etichetta, con “Aggiungi etichetta” e “Elimina”, a destra dell’etichetta, evidenziati">

Per una versione precedente, fai prima clic su **“Vai a questa versione”**: comparirà **“Aggiungi etichetta”**.

Più avanti la troverai scrivendo il nome dell’etichetta nel campo di ricerca, oppure scegliendo **“Versioni con etichetta”** accanto a **“Mostra”**.

Se un’etichetta non serve più, fai clic su ② **“Elimina”**. Sparisce solo l’etichetta: la versione e i tuoi file non cambiano.

## 6. Quando qualcosa va storto

Prima di ognuna di queste operazioni Version Helper chiede conferma, quindi non preoccuparti di fare clic nel posto sbagliato.

### Hai rovinato un file e lo rivuoi com’era all’ultimo salvataggio

Fai clic su **“Salva versioni”** a sinistra. A destra del file, fai clic su ① **“⋯”** e poi su ② **“Scarta le modifiche di questo file…”**.

<img src="guide/undo.webp" width="443" alt="Il menu che si apre con “⋯” a destra di un file, con “Scarta le modifiche di questo file…”">

Il contenuto scartato va prima nel Cestino, quindi puoi recuperarlo se cambi idea.

### Hai eliminato un file per sbaglio

Si fa allo stesso modo. Il file eliminato ha la scritta **“Eliminato”**. Fai clic su **“⋯”** e poi su **“Scarta le modifiche di questo file…”**, e il file torna al suo posto.

### La versione appena salvata è sbagliata

Fai clic su **“Cronologia”** a sinistra, sulla prima versione e poi su **“Annulla questo salvataggio”**. Il contenuto dei tuoi file resta com’è. Correggi ciò che serve e salva di nuovo.

Una versione già sincronizzata con il cloud non si può annullare così. In quel caso vai alla versione precedente, come nel capitolo 5, e fai clic su **“Ripristina questa versione”**.

## 7. Provare in un altro modo

Vuoi provare a scrivere diversamente senza rovinare ciò che hai già? Crea un ramo (Branch).

Immagina un bivio. La strada originale si chiama main. Qualunque cosa tu cambi sull’altra strada, main resta com’è. Se la prova riesce, porti indietro il risultato. Se non ti convince, torni su main.

### Creare un ramo

Fai clic su **“Nuovo ramo”** in alto a destra, scrivi un nome e fai clic su **“Crea e passa al ramo”**.

<img src="guide/branch.webp" width="405" alt="La finestra per un nuovo ramo, con il nome del ramo e “Crea e passa al ramo” evidenziati">

Poi modifica i file e salva le versioni come al solito.

### Passare a un’altra strada

Fai clic su **“Rami”** a sinistra e poi su **“Passa”** (Switch) accanto al ramo che vuoi.

I file nella cartella prendono il contenuto di quel ramo. Se sembra sparito qualcosa che hai appena scritto, controlla che cosa c’è scritto in **“Ramo attuale”** nella parte alta della finestra. Torna all’altro ramo e ricomparirà tutto.

### Il risultato ti piace? Uniscilo

Fai clic su **“Rami”** a sinistra:

<img src="guide/merge.webp" width="760" alt="La schermata dei rami, con la direzione dell’unione e “Unisci” evidenziati">

- ① Controlla la direzione: il lavoro del nuovo ramo va in main.
- ② Fai clic su **“Unisci”** (Merge).

### Le due parti hanno cambiato lo stesso punto

In questo caso Version Helper ti chiede quale tenere:

<img src="guide/conflict.webp" width="760" alt="La schermata per scegliere quale contenuto tenere, con i due contenuti, “Applica le scelte” e “Completa l’unione” evidenziati">

- ① Fai clic su quello che vuoi tenere.
- ② Fai clic su **“Applica le scelte”**.
- ③ Fai clic su **“Completa l’unione”**.

Se non sai quale scegliere, fai clic su **“Interrompi l’unione e torna a com’era prima”**. Il contenuto di entrambe le parti resta al suo posto.

## 8. Fare un backup nel cloud

Puoi tenere questo capitolo per quando vorrai. Con un backup, anche se il computer si rompe, puoi recuperare i file e tutte le versioni.

1. Crea un account gratuito su [GitHub](https://github.com/signup).
2. Fai clic su **“Backup nel cloud”** a sinistra e poi su **“Backup con GitHub”**.
3. Scrivi un nome con lettere non accentate e fai clic su **“Crea e carica”**. Poi accedi a GitHub nel browser che si apre.

<img src="guide/cloud.webp" width="760" alt="La schermata del backup nel cloud, con “Backup con GitHub” evidenziato">

Da quel momento, dopo aver salvato una versione o aggiunto o eliminato un’etichetta, fai clic su **“Sincronizza”** in alto a destra per aggiornare il cloud.

> **Gli altri possono vederlo?** No, a meno che tu non selezioni **“Rendilo pubblico per tutti”**. Se lo rendi pubblico, gli altri vedranno tutte le vecchie versioni e anche i nomi e gli indirizzi e-mail che hai inserito.

**Continuare su un altro computer:** installa Version Helper sul nuovo computer, fai clic su **“Scarica un progetto dal cloud”** e incolla l’indirizzo del tuo progetto. Se necessario ti verrà chiesto di accedere a GitHub. L’indirizzo si trova in **“Backup nel cloud”**, sul computer originale.

## 9. Domande frequenti

### I miei file vengono inviati su internet?

No. Il contenuto viene caricato solo se configuri tu un backup nel cloud. L’app controlla in rete se c’è una nuova versione, ma legge solo le informazioni sulla versione e non invia mai i tuoi dati.

### Come passo a una nuova versione?

Quando c’è una nuova versione, l’app te lo chiede all’apertura:

<img src="guide/update.webp" width="405" alt="Il messaggio su una nuova versione, con la casella per l’aggiornamento automatico e il pulsante “Aggiorna” evidenziati">

Fai clic su ② **“Aggiorna”**. Puoi continuare a lavorare durante il download. Quando è pronta, fai clic su **“Riavvia e aggiorna”** per passare alla nuova versione. File, versioni e impostazioni non cambiano.

Se non vuoi rispondere ogni volta, seleziona ① prima di fare clic su ②: da allora l’app si aggiornerà da sola. Per cambiare idea, o per cercare subito una nuova versione, vai a **“Aggiornamenti”** in fondo alle **“Impostazioni”**.

Dopo un aggiornamento su Mac, potrebbe esserti chiesto di nuovo se l’app può usare cartelle come “Documenti”. Consenti.

### Quali file posso usare?

Tutti. Per file di testo, immagini, Word, Excel e PDF puoi vedere le modifiche direttamente nell’app. Anche gli altri file vengono salvati per intero. I file molto grandi, come i video, sono meno adatti, perché ogni modifica occupa di nuovo lo stesso spazio. Inoltre, i file oltre i 100 MB non si possono salvare su GitHub.

### Posso rinominare la cartella, spostarla o copiarla su una chiavetta USB?

Sì, tutte le versioni la seguono. Dopo averla spostata, basta sceglierla di nuovo. Le versioni si trovano dentro la cartella, in una cartella nascosta chiamata “.git”. Non eliminarla.

### Posso tenerla in iCloud, OneDrive o Dropbox?

Meglio di no, soprattutto se la usi su due computer. Questi servizi spostano i file da soli e a volte danneggiano la cronologia delle versioni. Per il backup usa il metodo del capitolo 8.

### Ho scritto il nome sbagliato. Posso cambiarlo?

Sì. Fai clic su **“Impostazioni”** in basso a sinistra, cambia **“Il tuo nome”** e fai clic su **“Applica”**. Le versioni che salverai da ora avranno il nuovo nome. Quelle precedenti non cambiano.

Se è sbagliata solo l’ultima versione, annullala con **“Annulla questo salvataggio”**, come nel capitolo 6, e salvala di nuovo. Avrà il nuovo nome.

### Posso usare un’altra lingua?

Sì: cinese tradizionale, cinese semplificato, inglese, giapponese, coreano, tedesco, spagnolo, francese, italiano, portoghese (Brasile), russo, vietnamita, thailandese e indonesiano. Fai clic su **“Impostazioni”** in basso a sinistra, scegli una lingua in **“Lingua”**, in alto, e fai clic su **“Applica”**. La schermata cambia subito. Se non hai ancora scelto una cartella, puoi farlo anche in fondo alla schermata iniziale.

Cambia solo il testo sullo schermo. I tuoi file, le etichette e le descrizioni che hai scritto restano come sono. Questa guida è disponibile nelle stesse lingue: i link sono all’inizio della versione web.

### Che cos’è “Modalità Git completa”?

È per chi conosce Git e aggiunge molte funzioni avanzate. Se la schermata diventa all’improvviso complicata, fai clic su **“Impostazioni”** in basso a sinistra, scegli **“Modalità semplice”** e fai clic su **“Applica”** per tornare come prima. I tuoi file non ne risentono.

### E se non voglio più usarlo?

Disinstalla l’app. Tutti i tuoi file restano dove sono.

### A chi posso chiedere aiuto?

Raccontaci nella [pagina delle segnalazioni](https://github.com/boatman3132/version-helper-for-git/issues) che cosa hai fatto e quale messaggio hai visto (serve un account GitHub).

## 10. Tutto in una pagina

| Voglio | Dove | Fai clic su | In Git |
| --- | --- | --- | --- |
| Conservare lo stato attuale | Salva versioni | **“Salva questa versione”** | Commit |
| Vedere com’era prima | Cronologia | **“Vai a questa versione”** | Checkout |
| Tornare al presente | L’avviso giallo in alto | **“Torna all’ultima versione”** | Switch |
| Riusare un vecchio contenuto | Cronologia, dopo essere andato a quella versione | **“Ripristina questa versione”** | Restore |
| Ripartire da una vecchia versione | Cronologia, dopo essere andato a quella versione | **“Crea un ramo da qui”** | Branch |
| Recuperare un solo vecchio file | Cronologia, dopo aver fatto clic sul nome | **“Salva una copia”** | Show |
| Recuperare un file rovinato o eliminato | Salva versioni, ⋯ a destra del file | **“Scarta le modifiche di questo file…”** | Restore |
| Annullare la versione appena salvata | Cronologia, la prima versione | **“Annulla questo salvataggio”** | Undo |
| Trovare una versione | Cronologia | Il campo di ricerca in alto | Log |
| Dare un nome a una versione importante | Cronologia | **“Aggiungi etichetta”** | Tag |
| Togliere un’etichetta | Cronologia, a destra dell’etichetta | **“Elimina”** | Tag |
| Aprire una strada per provare altro | In alto a destra | **“Nuovo ramo”** | Branch |
| Passare a un’altra strada | Rami | **“Passa”** | Switch |
| Portare indietro il risultato | Rami | **“Unisci”** | Merge |
| Aggiornare il backup nel cloud | In alto a destra | **“Sincronizza”** | Sync |
| Cambiare il mio nome o la lingua | In basso a sinistra | **“Impostazioni”** | Config |
