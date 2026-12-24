# Version Helper – Anleitung

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · [English](../en/guide.md) · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · **Deutsch** · [Español](../es/guide.md) · [Français](../fr/guide.md) · [Italiano](../it/guide.md) · [Português (Brasil)](../pt-BR/guide.md) · [Русский](../ru/guide.md) · [Tiếng Việt](../vi/guide.md) · [ไทย](../th/guide.md) · [Bahasa Indonesia](../id/guide.md) <!-- languages -->

Diese Anleitung ist für alle, die Version Helper zum ersten Mal benutzen. Du musst weder programmieren können noch Git kennen. Alles lässt sich mit der Maus erledigen.

Text wie **„Diese Version speichern“** ist eine Schaltfläche oder Beschriftung auf dem Bildschirm. Unter Windows sieht fast alles genauso aus wie auf den Bildern hier.

> **Dir reichen erst einmal die Grundlagen?** Lies die Kapitel 1 bis 4, dann kannst du loslegen. Den Rest liest du, wenn du ihn brauchst.

1. [Wobei es dir hilft](#1-wobei-es-dir-hilft)
2. [Installieren](#2-installieren)
3. [Der erste Start](#3-der-erste-start)
4. [Im Alltag](#4-im-alltag)
5. [Zurück in die Vergangenheit](#5-zurück-in-die-vergangenheit)
6. [Etwas ist schiefgegangen](#6-etwas-ist-schiefgegangen)
7. [Etwas anderes ausprobieren](#7-etwas-anderes-ausprobieren)
8. [In der Cloud sichern](#8-in-der-cloud-sichern)
9. [Häufige Fragen](#9-häufige-fragen)
10. [Alles auf einer Seite](#10-alles-auf-einer-seite)

## 1. Wobei es dir hilft

Liegen in deinem Ordner auch „Bericht“, „Bericht endgültig“, „Bericht endgültig 2“ und „Bericht wirklich endgültig“?

Mit Version Helper genügt eine einzige Datei. Klicke nach jedem Arbeitsschritt auf **„Diese Version speichern“**, und der Stand des ganzen Ordners wird festgehalten. Wenn später etwas schiefgeht oder du es dir anders überlegst, kannst du jederzeit zurück.

Das ist wie ein Speicherpunkt in einem Computerspiel: Wer gespeichert hat, kann danach unbesorgt alles ausprobieren.

| Diese Wörter siehst du | Das bedeuten sie |
| --- | --- |
| Ordner | Der Ort, an dem deine Dateien liegen. Version Helper kümmert sich um alle Dateien darin. |
| Version, auch Commit genannt | Ein Speicherpunkt: der Stand des ganzen Ordners in diesem Moment. |
| Zweig (Branch) | Ein eigener Weg für denselben Inhalt, auf dem du gefahrlos etwas ausprobieren kannst. Du brauchst ihn erst in Kapitel 7. |

**Was ist der Unterschied zum normalen Speichern?** Wenn du in Word speicherst, bleibt nur der letzte Stand erhalten. Wenn du in Version Helper eine Version speicherst, bleibt jeder Stand erhalten. Mach deshalb beides: erst in Word speichern, dann in Version Helper eine Version speichern.

## 2. Installieren

Lade auf der [Downloadseite](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/de/README.md#download) die Installationsdatei für deinen Computer herunter.

### Mac

Du brauchst einen M1-Chip oder neuer und macOS 13 oder neuer. Du bist nicht sicher? Klicke oben links auf das Apple-Menü und dann auf „Über diesen Mac“. Steht dort „Chip“, passt es. Steht dort „Prozessor“, wird dein Mac zurzeit nicht unterstützt.

1. Öffne die heruntergeladene Datei und ziehe „Version Helper for Git“ in den Ordner „Programme“.
2. Öffne die App im Ordner „Programme“. Der Mac meldet, dass sie nicht geöffnet wurde. Klicke auf **„Fertig“**, nicht auf „In den Papierkorb bewegen“.
3. Öffne in den „Systemeinstellungen“ den Bereich „Datenschutz und Sicherheit“, scrolle nach unten zu „Sicherheit“ und klicke auf **„Dennoch öffnen“**. Wenn noch einmal gefragt wird, klicke wieder auf **„Dennoch öffnen“** und gib das Passwort dieses Macs ein.

### Windows 10 oder 11

1. Doppelklicke auf die heruntergeladene Datei. Die App wird automatisch installiert und geöffnet. Falls der Browser warnt, dass diese Datei selten heruntergeladen wird, entscheide dich dafür, sie zu behalten.
2. Falls ein blaues Schutzfenster erscheint, klicke auf **„Weitere Informationen“** und dann auf **„Trotzdem ausführen“**. Wenn es **„Trotzdem ausführen“** nicht gibt, lassen die Einstellungen dieses Computers es nicht zu, und die App kann dort vorerst nicht installiert werden.

> **Warum kommt eine Sicherheitswarnung?** Ohne Warnung öffnet sich nur Software, für die eine kostenpflichtige Signatur von Apple und Microsoft gekauft wurde. Diese kostenlose Testversion ist noch nicht signiert, deshalb ist der Schritt bei jeder Installation nötig. Bitte lade sie nur von der oben genannten Seite herunter.

## 3. Der erste Start

Probiere es zuerst mit einem Übungsordner aus. Wenn du dich damit auskennst, nimm deine wichtigen Dateien.

### Schritt 1: Ordner auswählen

Öffne Version Helper und klicke auf **„Ordner auswählen“**, oder ziehe einen Ordner in das Fenster.

<img src="guide/start.webp" width="760" alt="Der Startbildschirm mit „Ordner auswählen“ in der Mitte">

> Wähle einen Ordner, in dem nur ein einziges Vorhaben liegt, zum Beispiel ein Reiseheft. Nimm nicht den ganzen Ordner „Dokumente“ und auch nicht den „Schreibtisch“ oder „Desktop“.

### Schritt 2: Verwalten starten

Klicke auf **„Verwalten starten“**. Deine Dateien werden dabei nicht verändert.

<img src="guide/begin.webp" width="405" alt="Die Frage, ob die Versionen verwaltet werden sollen, unten rechts „Verwalten starten“">

### Schritt 3: Die erste Version speichern

Danach siehst du diesen Bildschirm. Folge den Nummern im Bild:

<img src="guide/first.webp" width="760" alt="Der Bildschirm zum Speichern einer Version; markiert sind die Dateiliste, das Beschreibungsfeld und „Diese Version speichern“">

- ① Hier stehen alle Dateien aus dem Ordner. Alle haben schon ein Häkchen.
- ② Schreib eine kurze Beschreibung. Du kannst das Feld auch leer lassen, dann wird es automatisch ausgefüllt.
- ③ Klicke auf **„Diese Version speichern“**.

Beim ersten Speichern wirst du nach deinem Namen gefragt, damit bei jeder Version steht, von wem sie ist. Die E-Mail-Adresse kannst du leer lassen. Klicke auf **„OK“**, und du bist fertig. Die Frage kommt nicht wieder. Ändern kannst du den Namen in den **„Einstellungen“**.

Damit hast du deinen ersten Speicherpunkt.

## 4. Im Alltag

Es sind jedes Mal nur drei Schritte:

1. Öffne, bearbeite und speichere eine Datei so, wie du es sonst auch tust.
2. Geh zurück zu Version Helper. Die geänderten Dateien erscheinen von selbst.
3. Schreib eine kurze Beschreibung und klicke auf **„Diese Version speichern“**.

<img src="guide/save.webp" width="760" alt="Der Bildschirm nach dem Bearbeiten von Dateien; markiert sind die geänderten Dateien, die Änderungen, das Beschreibungsfeld und „Diese Version speichern“">

- ① Die geänderten Dateien. Bei Dateien, die dieses Mal nicht mitgespeichert werden sollen, entfernst du das Häkchen.
- ② Was sich geändert hat. Grün ist hinzugekommen, Rot wurde gelöscht.
- ③ Beschreibe, was du geändert hast. Je klarer, desto leichter findest du die Version später wieder.
- ④ Klicke hier, und du hast einen Speicherpunkt mehr. Hast du Häkchen entfernt, steht auf der Schaltfläche etwas wie **„1 ausgewählte Datei speichern“**. Klicke genauso darauf.

**Auch bei Word, Excel und PDF siehst du, was sich geändert hat.** In Word-Dateien sind die geänderten Wörter markiert:

<img src="guide/word.webp" width="464" alt="Änderungen in Reiseplan.docx: Die Kosten wurden von 5.650 NT$ auf 5.450 NT$ geändert, und ein Absatz zur Anmeldung kam dazu">

In Excel-Dateien sind die geänderten Zellen markiert. Die grauen Zellen hast du nicht selbst geändert. Dort hat sich nur das Ergebnis einer Formel mitgeändert:

<img src="guide/excel.webp" width="464" alt="Änderungen in Kosten.xlsx: Der Preis der Unterkunft wurde von 3.600 auf 3.200 geändert, und eine Zeile für die Versicherung kam dazu">

Auch in PDF-Dateien sind die geänderten Wörter markiert, dazu steht die Seitenzahl:

<img src="guide/pdf.webp" width="464" alt="Änderungen auf Seite 2 von Hinweise.pdf: Der Treffpunkt wurde von 7:30 auf 7:10 Uhr geändert, und ein Satz zur Versichertenkarte kam dazu">

Verglichen werden Text und Zahlen. Wenn du nur Schrift, Farbe oder Layout geändert hast, steht dort **„Der Text ist unverändert“**.

Fügst du weit vorn in einer Word- oder PDF-Datei eine Seite ein, verschieben sich alle Seitenzahlen im Inhaltsverzeichnis. Kommt eine Quelle dazu, wird aus einer späteren [3] eine [4]. Diese Nummern hast du nicht selbst geändert, deshalb werden sie nicht einzeln markiert. Ganz oben steht nur eine Zeile, zum Beispiel **„Im Inhaltsverzeichnis haben sich 5 Seitenzahlen verschoben.“**

Bei manchen Dateien lassen sich die Änderungen noch nicht anzeigen. Gespeichert werden sie trotzdem vollständig: alte .doc- und .xls-Dateien, Dateien mit Passwort und PDF-Dateien aus Scans oder Fotos (jede Seite ist ein einziges Bild ohne Text).

**Wann solltest du eine Version speichern?** Wenn ein Abschnitt fertig ist, vor einer größeren Änderung, bevor du etwas weitergibst und am Ende des Tages. Lieber einmal zu oft als zu selten.

**Muss es immer geöffnet sein?** Nein. Öffne es, wenn du eine Version speichern möchtest. Ein Klick auf deinen Ordner unter **„Zuletzt geöffnet“** bringt dich wieder dorthin.

## 5. Zurück in die Vergangenheit

Klicke links auf **„Verlauf“**. Hier stehen alle gespeicherten Versionen, die neueste ganz oben. Klicke auf eine Version, dann siehst du rechts, welche Dateien darin geändert wurden. Klicke auf einen Dateinamen, um die Änderungen zu sehen:

<img src="guide/history.webp" width="760" alt="Der Verlauf; markiert sind „Zu dieser Version wechseln“ und „Kopie sichern“">

- Du möchtest sehen, wie der ganze Ordner damals aussah? Klicke auf ① **„Zu dieser Version wechseln“**.
- Du möchtest nur eine Datei zurück? Klicke erst auf ihren Namen und dann auf ② **„Kopie sichern“**. Die Datei von damals wird zusätzlich gespeichert, deine jetzige bleibt, wie sie ist.

> **Bevor du zu einer anderen Version wechselst**, speichere und schließe die Dateien, an denen du arbeitest. Falls es noch Änderungen gibt, die nicht als Version gespeichert sind, fragt Version Helper zuerst, was damit passieren soll.

### Erst ansehen, dann entscheiden

Der ganze Ordner sieht vorübergehend wieder so aus wie damals. Öffne die Dateien und sieh dir alles in Ruhe an. Danach wählst du eine dieser drei Möglichkeiten:

<img src="guide/travel.webp" width="760" alt="Der Bildschirm nach dem Wechsel zu einer alten Version; markiert sind „Zur neuesten Version“, „Diese Version wiederherstellen“ und „Zweig von hier erstellen“">

| Du möchtest | Klicke auf | Was passiert |
| --- | --- | --- |
| zurück in die Gegenwart | ① **„Zur neuesten Version“** | Der Ordner hat wieder den neuesten Stand. |
| den Inhalt von damals wieder benutzen | ② **„Diese Version wiederherstellen“** | Der Ordner bekommt den Inhalt von damals. Das wird als neue Version gespeichert. |
| von dort aus getrennt weiterarbeiten | ③ **„Zweig von hier erstellen“** | Du bekommst einen neuen Weg, der bisherige Inhalt bleibt unberührt. Mehr über Zweige in Kapitel 7. |

Bei keiner der drei Möglichkeiten gehen spätere Versionen verloren. Probiere sie ruhig aus.

### Eine Version finden

Auch bei vielen Versionen musst du nicht lange blättern. Gib im Verlauf in das Suchfeld ① ein Wort ein, an das du dich erinnerst. Alle passenden Versionen werden aufgelistet. Klicke auf eine davon ②, dann öffnet sich rechts die Datei, und das gesuchte Wort ist markiert:

<img src="guide/find.webp" width="760" alt="Die Suche nach „Taroko“; markiert sind das Suchfeld und eine gefundene Version">

- **Wonach kannst du suchen?** Nach Markierungen, Beschreibungen, Dateinamen, der Person, die gespeichert hat, und nach Text, der in einer Version hinzugekommen oder gelöscht worden ist. Das gilt auch für Text in Word-, Excel- und PDF-Dateien.
- **Du weißt nur noch das Datum?** Gib „24.12.“, „Dezember“ oder „letzte Woche“ ein.
- **Zu viele Treffer?** Gib nach einem Leerzeichen ein weiteres Wort ein. Dann werden nur Versionen aufgelistet, auf die alles zutrifft.

Bilder, gescannte PDF-Dateien, Präsentationen und alte .doc- und .xls-Dateien findest du über den Dateinamen.

### Wichtige Versionen markieren

Eine Markierung (Tag) ist wie ein Lesezeichen: Wichtige Versionen erkennst du damit auf einen Blick. Klicke nach dem Speichern im Verlauf auf die oberste Version und dann auf ① **„Markierung hinzufügen“**. Gib einen Namen wie „für-die-Lehrerin“ ein und klicke auf **„Hinzufügen“**.

<img src="guide/tag.webp" width="307" alt="Eine Version mit Markierung; markiert sind „Markierung hinzufügen“ und „Löschen“ rechts neben der Markierung">

Soll eine frühere Version die Markierung bekommen, klicke zuerst auf **„Zu dieser Version wechseln“**. Dann erscheint **„Markierung hinzufügen“**.

Später findest du die Version, wenn du den Namen der Markierung in das Suchfeld eingibst oder bei **„Zeige“** die Auswahl **„Versionen mit Markierung“** triffst.

Eine Markierung, die du nicht mehr brauchst, entfernst du mit ② **„Löschen“**. Nur die Markierung verschwindet, die Version und deine Dateien bleiben unverändert.

## 6. Etwas ist schiefgegangen

Bei jedem der folgenden Schritte fragt Version Helper vorher nach. Du musst also keine Angst vor einem falschen Klick haben.

### Eine Datei soll wieder so sein wie zuletzt gespeichert

Klicke links auf **„Version speichern“**. Klicke rechts neben der Datei auf ① **„⋯“** und dann auf ② **„Änderungen an dieser Datei verwerfen…“**.

<img src="guide/undo.webp" width="443" alt="Das Menü, das sich mit „⋯“ rechts neben einer Datei öffnet, darin „Änderungen an dieser Datei verwerfen…“">

Der verworfene Inhalt kommt zuerst in den Papierkorb. Wenn du es dir anders überlegst, kannst du ihn von dort zurückholen.

### Eine Datei wurde aus Versehen gelöscht

Das geht genauso. Die gelöschte Datei ist mit **„Gelöscht“** gekennzeichnet. Klicke auf **„⋯“** und dann auf **„Änderungen an dieser Datei verwerfen…“**, und die Datei ist wieder da.

### Die gerade gespeicherte Version ist falsch

Klicke links auf **„Verlauf“**, dann auf die oberste Version und auf **„Speichern rückgängig machen“**. Der Inhalt deiner Dateien bleibt erhalten. Verbessere, was nötig ist, und speichere noch einmal.

Bei einer Version, die schon mit der Cloud synchronisiert wurde, geht das nicht. Wechsle dann wie in Kapitel 5 zur vorherigen Version und klicke auf **„Diese Version wiederherstellen“**.

## 7. Etwas anderes ausprobieren

Du möchtest etwas anders schreiben, aber das Bisherige nicht durcheinanderbringen? Dann erstelle einen Zweig (Branch).

Stell dir eine Weggabelung vor. Der ursprüngliche Weg heißt main. Egal, was du auf dem Seitenweg änderst: main bleibt, wie es ist. Klappt es, holst du das Ergebnis zurück. Gefällt es dir nicht, gehst du einfach zurück zu main.

### Einen Zweig erstellen

Klicke oben rechts auf **„Neuer Zweig“**, gib einen Namen ein und klicke auf **„Erstellen und wechseln“**.

<img src="guide/branch.webp" width="405" alt="Das Fenster für einen neuen Zweig; markiert sind der Name des Zweigs und „Erstellen und wechseln“">

Danach bearbeitest du deine Dateien und speicherst Versionen wie gewohnt.

### Auf einen anderen Weg wechseln

Klicke links auf **„Zweige“** und dann beim gewünschten Zweig auf **„Wechseln“** (Switch).

Die Dateien im Ordner bekommen den Inhalt dieses Zweigs. Wenn etwas verschwunden scheint, das du gerade erst geschrieben hast, schau oben im Fenster nach, was bei **„Aktueller Zweig“** steht. Wechselst du zurück, ist alles wieder da.

### Zufrieden? Dann zusammenführen

Klicke links auf **„Zweige“**:

<img src="guide/merge.webp" width="760" alt="Der Bildschirm mit den Zweigen; markiert sind die Richtung und „Zusammenführen“">

- ① Prüfe die Richtung: Die Arbeit aus dem neuen Zweig kommt in main.
- ② Klicke auf **„Zusammenführen“** (Merge).

### Auf beiden Seiten wurde dieselbe Stelle geändert

Dann fragt dich Version Helper, welche Fassung bleiben soll:

<img src="guide/conflict.webp" width="760" alt="Der Bildschirm zur Auswahl der Fassung; markiert sind beide Inhalte, „Auswahl anwenden“ und „Zusammenführung abschließen“">

- ① Klicke auf die Fassung, die bleiben soll.
- ② Klicke auf **„Auswahl anwenden“**.
- ③ Klicke auf **„Zusammenführung abschließen“**.

Du weißt nicht, was du wählen sollst? Klicke auf **„Zusammenführung abbrechen und zurück zum vorherigen Stand“**. Der Inhalt beider Seiten ist weiterhin da.

## 8. In der Cloud sichern

Dieses Kapitel kannst du dir für später aufheben. Mit einer Sicherung bekommst du deine Dateien und alle Versionen auch dann zurück, wenn dein Computer kaputtgeht.

1. Erstelle auf [GitHub](https://github.com/signup) ein kostenloses Konto.
2. Klicke links auf **„Cloud-Sicherung“** und dann auf **„Mit GitHub sichern“**.
3. Gib einen Namen aus englischen Buchstaben ein und klicke auf **„Erstellen und hochladen“**. Melde dich dann in dem Browser, der sich öffnet, bei GitHub an.

<img src="guide/cloud.webp" width="760" alt="Der Bildschirm für die Cloud-Sicherung; markiert ist „Mit GitHub sichern“">

Wenn du später eine Version gespeichert oder eine Markierung hinzugefügt oder gelöscht hast, klicke oben rechts auf **„Sync“**. Dann wird auch die Cloud aktualisiert.

> **Können andere das sehen?** Nein, außer du setzt das Häkchen bei **„Für alle sichtbar machen“**. Ist das Projekt öffentlich, sehen andere auch alle alten Versionen sowie die Namen und E-Mail-Adressen, die du eingegeben hast.

**Auf einem anderen Computer weiterarbeiten:** Installiere Version Helper auf dem neuen Computer, klicke auf **„Projekt aus der Cloud laden“** und füge die Adresse deines Projekts ein. Falls nötig, wirst du gebeten, dich bei GitHub anzumelden. Die Adresse steht auf dem alten Computer unter **„Cloud-Sicherung“**.

## 9. Häufige Fragen

### Werden meine Dateien ins Internet übertragen?

Nein. Hochgeladen wird nur, wenn du selbst eine Cloud-Sicherung einrichtest. Die App sieht im Internet nach, ob es eine neue Version gibt. Dabei liest sie nur Angaben zur Version und sendet keine Daten von dir.

### Wie bekomme ich eine neue App-Version?

Gibt es eine neue Version, fragt dich die App beim Öffnen:

<img src="guide/update.webp" width="405" alt="Der Hinweis auf eine neue Version; markiert sind das Kästchen für automatische Updates und die Schaltfläche „Aktualisieren“">

Klicke auf ② **„Aktualisieren“**. Während des Herunterladens kannst du normal weiterarbeiten. Wenn alles bereit ist, klicke auf **„Neu starten und aktualisieren“**, um zur neuen Version zu wechseln. Deine Dateien, Versionen und Einstellungen bleiben unverändert.

Du möchtest nicht jedes Mal gefragt werden? Setze zuerst das Häkchen bei ① und klicke dann auf ②. Ab dann aktualisiert sich die App von selbst. Ändern kannst du das ganz unten in den **„Einstellungen“** unter **„Updates“**. Dort kannst du auch sofort nach einer neuen Version suchen.

Nach einem Update auf dem Mac wirst du vielleicht noch einmal gefragt, ob die App Ordner wie „Dokumente“ benutzen darf. Erlaube es einfach.

### Welche Dateien kann ich verwenden?

Alle. Bei Textdateien, Bildern, Word, Excel und PDF siehst du die Änderungen direkt in der App. Andere Dateien werden ebenfalls vollständig gespeichert. Sehr große Dateien wie Videos eignen sich weniger, weil jede Änderung noch einmal so viel Platz braucht. Außerdem lassen sich Dateien über 100 MB nicht auf GitHub sichern.

### Kann ich den Ordner umbenennen, verschieben oder auf einen USB-Stick kopieren?

Ja, alle Versionen kommen mit. Wähle den Ordner danach einfach noch einmal aus. Die Versionen liegen in einem versteckten Ordner namens „.git“ in deinem Ordner. Bitte lösche ihn nicht.

### Kann der Ordner in iCloud, OneDrive oder Dropbox liegen?

Besser nicht, vor allem nicht, wenn du an zwei Computern damit arbeitest. Diese Dienste verschieben Dateien von selbst und beschädigen dabei manchmal den Verlauf. Zum Sichern nimm bitte den Weg aus Kapitel 8.

### Ich habe den falschen Namen eingegeben. Kann ich ihn ändern?

Ja. Klicke unten links auf **„Einstellungen“**, ändere **„Dein Name“** und klicke auf **„Anwenden“**. Versionen, die du ab jetzt speicherst, bekommen den neuen Namen. Frühere Versionen bleiben, wie sie sind.

Ist nur die neueste Version betroffen, nimm sie mit **„Speichern rückgängig machen“** aus Kapitel 6 zurück und speichere sie noch einmal. Dann steht der neue Name dabei.

### Gibt es andere Sprachen?

Ja: Chinesisch (traditionell und vereinfacht), Englisch, Japanisch, Koreanisch, Deutsch, Spanisch, Französisch, Italienisch, Portugiesisch (Brasilien), Russisch, Vietnamesisch, Thailändisch und Indonesisch. Klicke unten links auf **„Einstellungen“**, wähle ganz oben unter **„Sprache“** eine Sprache und klicke auf **„Anwenden“**. Der Bildschirm ändert sich sofort. Solange du noch keinen Ordner ausgewählt hast, geht das auch unten auf dem Startbildschirm.

Es ändert sich nur der Text auf dem Bildschirm. Deine Dateien, Markierungen und Beschreibungen bleiben, wie sie sind. Auch diese Anleitung gibt es in denselben Sprachen. In der Webfassung kannst du ganz oben wechseln.

### Was ist „Voller Git-Modus“?

Er ist für alle gedacht, die Git kennen, und bringt viele zusätzliche Funktionen. Falls der Bildschirm plötzlich kompliziert aussieht, klicke unten links auf **„Einstellungen“**, wähle **„Einfacher Modus“** und klicke auf **„Anwenden“**. Dann ist alles wieder wie vorher. Deine Dateien sind davon nicht betroffen.

### Was, wenn ich es nicht mehr benutzen möchte?

Deinstalliere einfach die App. Alle deine Dateien bleiben, wo sie sind.

### Wer hilft mir bei Problemen?

Schreib uns auf der [Seite für Rückmeldungen](https://github.com/boatman3132/version-helper-for-git/issues), was du getan und welche Meldung du gesehen hast (dafür brauchst du ein GitHub-Konto).

## 10. Alles auf einer Seite

| Ich möchte | Wo | Klicke auf | Git-Begriff |
| --- | --- | --- | --- |
| den jetzigen Stand festhalten | Version speichern | **„Diese Version speichern“** | Commit |
| einen früheren Stand ansehen | Verlauf | **„Zu dieser Version wechseln“** | Checkout |
| zurück in die Gegenwart | Gelber Hinweis oben | **„Zur neuesten Version“** | Switch |
| früheren Inhalt wieder benutzen | Verlauf, erst zu der Version wechseln | **„Diese Version wiederherstellen“** | Restore |
| von einer alten Version aus getrennt weiterarbeiten | Verlauf, erst zu der Version wechseln | **„Zweig von hier erstellen“** | Branch |
| nur eine alte Datei zurück | Verlauf, erst auf den Dateinamen klicken | **„Kopie sichern“** | Show |
| eine verdorbene oder gelöschte Datei zurück | Version speichern, ⋯ rechts neben der Datei | **„Änderungen an dieser Datei verwerfen…“** | Restore |
| die gerade gespeicherte Version zurücknehmen | Verlauf, die oberste Version | **„Speichern rückgängig machen“** | Undo |
| eine Version finden | Verlauf | Das Suchfeld oben | Log |
| einer wichtigen Version einen Namen geben | Verlauf | **„Markierung hinzufügen“** | Tag |
| eine Markierung entfernen | Verlauf, rechts neben der Markierung | **„Löschen“** | Tag |
| einen Weg zum Ausprobieren | Oben rechts | **„Neuer Zweig“** | Branch |
| auf einen anderen Weg wechseln | Zweige | **„Wechseln“** | Switch |
| das Ergebnis zurückholen | Zweige | **„Zusammenführen“** | Merge |
| die Sicherung in der Cloud aktualisieren | Oben rechts | **„Sync“** | Sync |
| meinen Namen oder die Sprache ändern | Unten links | **„Einstellungen“** | Config |
