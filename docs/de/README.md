# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · **Deutsch** · [Español](../es/README.md) · [Français](../fr/README.md) · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

Bewahre jede Version deines Ordners auf und kehre jederzeit in die Vergangenheit zurück. Gemacht für Menschen, die nichts vom Programmieren verstehen: Alles geht mit der Maus, ohne einen einzigen Befehl.

Schluss mit „endgültig“, „endgültig 2“ und „wirklich endgültig“. Geht etwas schief, holst du den früheren Stand zurück. Und wenn du etwas anderes ausprobierst, bleiben deine ursprünglichen Dateien unversehrt.

## Download

| Dein Computer | Installationsdatei |
| --- | --- |
| Mac (Apple-Chip M1 oder neuer, macOS 13 oder neuer) | **[Für Mac herunterladen](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 oder 11 (64 Bit) | **[Für Windows herunterladen](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

Die App ist kostenlos, und Git musst du nicht extra installieren. Macs mit Intel-Chip werden zurzeit nicht unterstützt.

Es gibt sie in 14 Sprachen: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. Beim ersten Öffnen richtet sie sich nach der Sprache deines Computers. Später kannst du das unter „Einstellungen“ ändern.

**Zum ersten Mal hier?** Folge der [bebilderten Anleitung](guide.md) Schritt für Schritt, angefangen bei der Installation. Du kannst sie auch [als PDF herunterladen](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/de/VersionHelper-guide.pdf), um sie auszudrucken oder weiterzugeben.

> **Das ist eine Testversion.** Probiere sie bitte zuerst mit einem Übungsordner aus. Unter Windows wurde auf einem echten Computer bestätigt, dass Installation und automatische Updates funktionieren. Die anderen Funktionen sind dort noch nicht vollständig getestet. Wenn etwas nicht klappt, [sag uns Bescheid](https://github.com/boatman3132/version-helper-for-git/issues).

![Verlauf: Hier stehen alle gespeicherten Versionen, und du kannst jederzeit zu ihnen zurück](history.webp)

### Auf dem Mac installieren

1. Öffne die heruntergeladene Datei und ziehe „Version Helper for Git“ in den Ordner „Programme“.
2. Öffne die App im Ordner „Programme“. Der Mac meldet, dass sie nicht geöffnet wurde. Klicke auf **„Fertig“**, nicht auf „In den Papierkorb bewegen“.
3. Öffne in den „Systemeinstellungen“ den Bereich „Datenschutz und Sicherheit“, scrolle nach unten zu „Sicherheit“ und klicke auf **„Dennoch öffnen“**. Wenn noch einmal gefragt wird, klicke wieder auf **„Dennoch öffnen“** und gib das Passwort dieses Macs ein.

Das ist nur beim ersten Öffnen nach jeder Installation nötig.

### Unter Windows installieren

1. Doppelklicke auf die heruntergeladene Datei. Die App wird automatisch installiert und geöffnet. Falls der Browser warnt, dass diese Datei selten heruntergeladen wird, entscheide dich dafür, sie zu behalten.
2. Falls ein blaues Schutzfenster erscheint, klicke auf **„Weitere Informationen“** und dann auf **„Trotzdem ausführen“**.
3. Danach kannst du auch jeden Ordner mit der rechten Maustaste anklicken und „Mit Version Helper öffnen“ wählen (unter Windows 11 bei „Weitere Optionen anzeigen“).

Auf manchen Computern mit Windows 11 ist Smart App Control eingeschaltet. Es blockiert nicht signierte Software vollständig, ohne **„Trotzdem ausführen“** anzubieten. Auf solchen Computern lässt sich die App zurzeit nicht installieren.

### Warum kommt eine Sicherheitswarnung?

Ohne Warnung öffnet sich nur Software, für die eine kostenpflichtige Entwicklersignatur von Apple und Microsoft gekauft wurde. Diese kostenlose Testversion ist noch nicht signiert. Bitte lade sie nur von dieser Seite herunter. Der gesamte Code ist hier öffentlich. Wenn du unsicher bist, bitte jemanden mit Programmierkenntnissen, einen Blick darauf zu werfen.

### Updates

Gibt es eine neue Version, fragt dich die App beim Öffnen. Mit „Aktualisieren“ lädt sie die neue Version herunter und installiert sie von selbst. Deine Projekte und Einstellungen bleiben erhalten. Du kannst auch festlegen, dass sie sich immer automatisch aktualisiert, oder die Prüfung unter „Einstellungen“ abschalten.

In Version 0.3.1 und älter gibt es diese Funktion noch nicht. Lade dafür die neue Installationsdatei herunter und installiere die App noch einmal.

## Erste Schritte

1. Wähle einen Ordner aus oder ziehe ihn in das Fenster und klicke auf „Verwalten starten“.
2. Sieh dir nach dem Bearbeiten unter „Version speichern“ an, was sich geändert hat, schreib eine kurze Beschreibung und klicke auf „Diese Version speichern“. Beim ersten Mal wirst du nach deinem Namen gefragt. Du kannst ihn später unter „Einstellungen“ ändern.
3. Um in die Vergangenheit zu gehen, wähle unter „Verlauf“ eine Version und klicke auf „Zu dieser Version wechseln“. Sieh dir erst an, wie es damals war. Danach kannst du zur neuesten Version zurückkehren. Soll der Inhalt von damals wieder gelten, klicke auf „Diese Version wiederherstellen“.
4. Wichtige Versionen kannst du markieren. Wenn es viele werden, hilft die Suche unter „Verlauf“: Sie findet Markierungen, Beschreibungen, Dateinamen, Daten und geänderten Text, auch in Word-, Excel- und PDF-Dateien.

Bilder zu jedem Schritt sowie alles über Zweige, das Zurücknehmen von Änderungen und die Cloud-Sicherung findest du in der [Anleitung](guide.md).

![Version speichern: links die geänderten Dateien, rechts die Änderungen](save.webp)

Bei Textdateien, Bildern, Word (.docx), Excel (.xlsx) und PDF siehst du direkt, was sich geändert hat. In Word- und PDF-Dateien sind die geänderten Wörter markiert, in Excel-Dateien siehst du, welche Zelle von welchem Wert auf welchen geändert wurde:

<img src="guide/excel.webp" width="464" alt="Änderungen in Kosten.xlsx: Der Preis der Unterkunft wurde von 3.600 auf 3.200 geändert, und eine Zeile für die Versicherung kam dazu">

Deine Dateien bleiben auf deinem Computer, und die App sammelt keinerlei Daten. Hochgeladen wird nur, wenn du selbst die „Cloud-Sicherung“ einrichtest, und nur an den Ort, den du bestimmst. Die App sieht auf GitHub nach, ob es eine neue Version gibt. Dabei liest sie nur Angaben zur Version. Du kannst das unter „Einstellungen“ abschalten.

## Zwei Modi

Klicke unten links auf „Einstellungen“, um zu wechseln (Tastenkürzel: Command + Komma auf dem Mac, Strg + Komma unter Windows). Beide Modi benutzen denselben Verlauf. Du kannst jederzeit wechseln, ohne dass sich das auf deine Dateien auswirkt.

- **Einfacher Modus** (Standard): nur die wichtigsten Funktionen, ohne Git-Kenntnisse.
- **Voller Git-Modus**: alles aus dem einfachen Modus, dazu erweiterte Funktionen wie Staging-Bereich, Beiseitelegen und Rebase, ebenfalls alles mit der Maus.

![Einstellungen: Namen ändern, Modus wählen und festlegen, wie neue Versionen installiert werden](modes.webp)

<details>
<summary>Funktionsübersicht (mit Git-Begriffen)</summary>

In beiden Modi:

| In der App | Git-Begriff |
| --- | --- |
| Verwalten starten (der Hauptzweig heißt main) | init（主分支為 main） |
| Diese Version speichern (Dateien auswählbar) | add + commit |
| Änderungen verwerfen (der Inhalt kommt zuerst in den Papierkorb) | restore |
| Letztes Speichern rückgängig machen | reset --soft |
| Zu dieser Version wechseln | checkout |
| Diese Version wiederherstellen (als neue Version, der Verlauf bleibt erhalten) | restore + commit |
| Zweige erstellen, wechseln, umbenennen, löschen | branch / switch |
| Zweige zusammenführen und Abschnitt für Abschnitt wählen, was bleibt | merge |
| Verlauf als Zeitachse und als Grafik | log --graph |
| Verlauf durchsuchen (Markierungen, Beschreibungen, Dateinamen, Daten, geänderter Inhalt) | log --grep / -S |
| Kopie einer alten Datei sichern | show |
| Markierungen hinzufügen und löschen (beim Synchronisieren auch in der Cloud) | tag / tag -d |
| Dateien ignorieren | .gitignore |
| Cloud-Sicherung, Synchronisieren, Projekt herunterladen | remote / fetch / merge / push / clone |

Nur im vollen Git-Modus:

| In der App | Git-Begriff |
| --- | --- |
| Vormerken und Vormerkung aufheben (ganze Datei oder ein Teil) | stage / unstage / hunk |
| In den letzten Commit aufnehmen | commit --amend |
| Änderungen beiseitelegen und zurückholen | stash |
| Art der Zusammenführung wählen (auch als ein einziger Commit) | merge --no-ff / --ff / --squash |
| Rebase eines Zweigs | rebase |
| Commits aufräumen: Beschreibung ändern, umsortieren, zusammenfassen, entfernen | rebase -i |
| Auf den aktuellen Zweig anwenden | cherry-pick |
| Diesen Commit zurücknehmen | revert |
| Hierher zurücksetzen (drei Arten) | reset --soft / --mixed / --hard |
| Fetch, Pull, Push, Force-Push | fetch / pull / push / push --force-with-lease |
| Mehrere Remotes, Tags pushen, Zweige und Tags auf dem Remote löschen | remote / push --tags / push --delete |
| Protokoll (holt auch Commits zurück, die zu keinem Zweig mehr gehören) | reflog |
| Zeigen, wer welche Zeile geändert hat; Verlauf einer einzelnen Datei | blame / log |

Nicht enthalten: Submodule (submodule), mehrere Arbeitsordner (worktree), binäre Suche (bisect), Vormerken einzelner Zeilen, ein Fenster für Befehle.

</details>

## Probleme und Vorschläge

Klicke auf der [Seite für Rückmeldungen](https://github.com/boatman3132/version-helper-for-git/issues) auf „New issue“ und beschreibe, was du getan und welche Meldung du gesehen hast (dafür brauchst du ein GitHub-Konto). Achte vor einem Bildschirmfoto darauf, dass nichts Privates zu sehen ist.

## Lizenz

Der Code steht unter der [MIT-Lizenz](../../LICENSE): Alle dürfen ihn benutzen, ändern und weitergeben. Git und andere mitgelieferte Software haben eigene Lizenzen, siehe [Lizenzen von Drittanbietern](../../THIRD-PARTY-NOTICES.md).

Dies ist keine offizielle Git-Software und steht in keiner Verbindung zum Git-Projekt. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## Für Entwickler

- `npm install`, `npm start`: Entwicklungsmodus (beim ersten Start wird Electron automatisch heruntergeladen)
- `npm test`: Tests der Kernfunktionen
- `npm run test:ui`: Tests, die das echte Fenster mit der Maus bedienen (mit `APP` lässt sich stattdessen eine gepackte App testen)
- `npm run test:random`: ändert Dateien und benutzt Funktionen nach dem Zufallsprinzip und prüft, dass kein Inhalt verschwindet und nichts hängen bleibt
- `npm run docs`: arbeitet die Anleitung in allen 14 Sprachen im echten Fenster durch, nimmt die Bilder für README und Anleitung neu auf und erzeugt die PDF-Dateien. Mit angehängten Sprachcodes laufen nur einzelne Sprachen, zum Beispiel `npm run docs -- en ja`
- Mit `LIKE_WINDOWS=1` benutzen die drei oben genannten Tests die Voreinstellungen des Git, das der Windows-Version beiliegt
- `npm run test:update`: aktualisiert die gepackte Mac-App einmal wirklich (vorher packen)
- `npm run build`: testet, packt die Mac- und die Windows-Version nach `dist/`, prüft, dass beide denselben Code enthalten, und führt ein automatisches Update aus (nur auf einem Mac mit Apple-Chip)
- Nach dem ersten Start kannst du auf dem Mac `開啟測試版.command` doppelklicken, um beim Bearbeiten zu testen. Bei jeder Änderung am Code aktualisiert sich die App und kehrt zum selben Ordner zurück. Die geöffneten Ordner sind echt, nimm also einen Übungsordner

`src/core` enthält Git-Operationen, Suche und automatische Updates, `src/main` Fenster und Systemfunktionen, `src/renderer` die Bildschirme. In `src/lang` liegen die Übersetzungen, eine Datei pro Sprache, links das Original, rechts die Übersetzung. Nach Änderungen prüft `npm test`, ob etwas fehlt. Die Dateien `full.js` in `core` und `renderer` enthalten die zusätzlichen Teile des vollen Git-Modus. Mac- und Windows-Version teilen sich den gesamten Code.
