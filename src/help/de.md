## Erste Schritte

mdHaus ist ein Programm zum Schreiben und Lesen von Markdown. Öffne einen Ordner auf deinem Mac, schreibe im Editor und sieh das Ergebnis daneben.

- {folder.open}: Wähle einen Ordner mit Markdown-Dateien. Die Dateien stehen links.
- {file.open}: Öffne eine einzelne Datei. Du kannst eine Markdown-Datei auch im Finder doppelklicken oder auf mdHaus im Dock ziehen. Öffnet sie sich in einer anderen App, wähle im Finder **Informationen** und dann mdHaus unter **Öffnen mit**.
- {folder.newDocs}: Erstelle ein Repository für Dokumentation auf GitHub und fang an zu schreiben.
- {folder.openFromGithub}: Hole eines deiner Repositorys auf deinen Mac.
- {help.example}: Geh zurück zum Beispiel vom ersten Start. Deine Änderungen bleiben erhalten.

**Links ist der Ordner.** Hier findest du {panels.files}, {panels.search}, {panels.git} und {panels.tags}. Klicke erneut auf ein aktives Symbol, um die Leiste auszublenden.

**Rechts ist das Dokument.** Hier findest du {panels.outline}, {panels.links}, {panels.metadata} und {panels.syntax} für die geöffnete Datei.

Drei Tastenkürzel solltest du kennen:

- {help.palette}: Finde jede Funktion und jede Datei. Tippe ein paar Buchstaben von dem, was du suchst.
- {help.shortcuts}: Sieh dir alle Tastenkürzel an.
- {help.news}: Sieh dir an, was in jeder Version neu ist. Der Text ist auf Englisch.
- {view.closePanel}: Schließe, was gerade offen ist.

Diese Seite findest du immer unter {help.guide}.

## Schreiben

Schreibe im Editor. Die Vorschau folgt beim Schreiben, und beide Seiten scrollen zusammen. Klicke in der Vorschau auf eine Überschrift, um im Editor dorthin zu springen.

- **Vorschläge:** Tippe `/` für die ganze Syntax, `[[` für Notizen im Ordner und drei Backticks für Programmiersprachen. Der Befehl heißt {settings.suggestSyntax}.
- **Bilder:** Ziehe ein Bild in den Editor. mdHaus legt es neben die Datei und fügt den Link ein.
- **Links zwischen Notizen:** Tippe `[[name]]` und klicke in der Vorschau auf den Link, um die Notiz zu öffnen.
- **Aufgaben, Tabellen, Formeln und Diagramme:** Die Vorschau zeigt Aufgabenlisten, Tabellen, Formeln mit KaTeX und Diagramme mit Mermaid.
- **Farben:** Eine Farbe im Code, z. B. `#3b82f6`, bekommt ein Farbfeld davor, und `:::colors` zeigt eine ganze Palette. `:::colors-contrast` zeigt, ob zwei Farben zusammen lesbar sind.
- {settings.spellcheck}: Sieh Rechtschreibfehler im Editor.
- {view.syntax}: Sieh die wichtigsten Markdown-Zeichen neben deinem Text. Der Link ganz unten öffnet die vollständige Anleitung.

## Dateien und Ordner

- {file.new}: Wähle zwischen einer leeren Datei, einer Notiz, einer Besprechungsnotiz und einem Blogbeitrag.
- {folder.new}: Erstelle einen Ordner im geöffneten Ordner.
- {file.rename}: Schreibe einen neuen Ordner vor den Namen, um die Datei zu verschieben.
- {file.delete}: mdHaus fragt vorher und legt die Datei in den Papierkorb. Du kannst sie im Finder zurückholen.
- {file.favourite}: Favoriten stehen oben in der Dateiliste.
- {file.next} und {file.previous}: Gehe durch die Dateien im Ordner.
- {file.copyPath} und {file.copyFullPath}: Kopiere den Pfad der Datei, um ihn anderswo einzufügen.
- {folder.files}: Zeige die Dateiliste.
- **Ungelesen:** Die Datei ist neu oder wurde von einer anderen App, einer KI oder {git.pull} geändert, seit du sie zuletzt geöffnet hast. Die Markierung verschwindet, wenn du die Datei öffnest.
- {folder.close}: Schließe den Ordner. Die Dateien bleiben auf deinem Mac.

Klicke mit der rechten Maustaste auf eine Datei, um zu sehen, was du mit ihr tun kannst. Klicke mit der rechten Maustaste neben die Dateien, um eine neue anzulegen.

Geöffnete Dateien liegen als Tabs über dem Text. Dateien, die `.gitignore` ausschließt, werden nicht angezeigt.

## Suchen und finden

- {document.find}: Suche und ersetze in der geöffneten Datei.
- {document.searchAll}: Durchsuche Namen und Text im ganzen Ordner. Klicke auf eine Zeile, um die Datei dort zu öffnen.
- {folder.tags}: Sieh alle Tags im Ordner und wähle einen, um nur Dateien mit diesem Tag zu sehen. Ein Tag ist `#wort` im Text oder `tags:` am Anfang der Datei.
- {help.palette}: Tippe einen Teil eines Dateinamens, um die Datei zu öffnen.

## Über das Dokument

- {view.documentPanel}: Zeige oder verberge die Leiste rechts.
- {document.outline}: Sieh die Überschriften und klicke, um dorthin zu springen.
- {document.backlinks}: Sieh die Dateien, die auf die geöffnete Datei verweisen.
- {document.metadata}: Ändere Titel, Datum, Autor und Tags, ohne YAML zu schreiben.

Unten im Fenster stehen die Anzahl der Wörter und die Lesezeit. In einem Git-Repository siehst du auch, wer die Datei zuletzt geändert hat.

## Speichern und Sicherheit

mdHaus speichert, wenn du es sagst, und nicht von selbst.

- {file.save}: Speichere die geöffnete Datei.
- {file.saveAs}: Speichere unter einem anderen Namen.
- {document.diff}: Sieh, was du seit dem letzten Speichern oder Commit geändert hast. Die Änderungen erscheinen im Fenster; schließe sie, um zum Dokument zurückzukehren.
- {settings.autoBackup}: Lege jedes Mal eine Kopie in `.open-mdhaus-backup/` ab, wenn eine Datei überschrieben wird.

**Die Lampen** zeigen, ob eine Datei ungespeichert, gespeichert oder committet ist. Die Erklärung steht unter der Dateiliste.

**Schließt du mit ungespeicherten Änderungen,** kannst du speichern, ohne Speichern schließen oder zurückgehen.

**Ändert ein anderes Programm eine Datei,** lädt mdHaus die neue Version. Hast du in der Datei ungespeicherte Änderungen, wählst du, was du behalten willst.

## KI

Gib eine Datei oder einige Zeilen an die KI weiter, die du benutzt. Markiere zuerst Text, wenn es nur um einige Zeilen geht.

Beim ersten Mal fragt mdHaus, welche KI du benutzt. Was auf deinem Mac ist, steht oben. Fehlt deine in der Liste, wähle **{settings.aiOther}**

- **Kann deine KI den Ordner lesen,** bekommt sie eine Referenz auf die Datei und die Zeilen. Das gilt für Code-Programme und KIs im Terminal.
- **Ist es ein Chat,** bekommt er den Text selbst. Das gilt auch für Chats im Browser und Modelle auf deinem eigenen Mac.

Das kannst du tun:

- {ai.send}: Macht, was du in den Einstellungen gewählt hast: kopiert, oder kopiert und öffnet das Programm.
- {ai.copy}: Kopiert die Referenz, zum Beispiel `notizen/treffen.md lines 19-23`. Die Form passt zu deiner KI.
- {ai.copyText}: Kopiert den Text mit dem Namen der Datei darüber. Das geht in jedem Chat.
- {ai.open}: Kopiert und öffnet das Programm.
- {ai.settings}: Wähle eine andere KI.

mdHaus schickt deinen Text nicht selbst irgendwohin. Das machst du, wenn du ihn einfügst.

## Git und GitHub

Ist der Ordner ein Git-Repository, kannst du Versionen der Dateien aufbewahren und teilen.

- {git.changes}: Sieh, welche Dateien geändert sind und wer beigetragen hat.
- {git.commit}: Wähle Dateien, schreibe eine Nachricht und bewahre eine Version auf. Ungespeicherte Dateien werden zuerst gespeichert.
- {git.push}: Schicke deine Commits an GitHub.
- {git.pull}: Hole, was andere gemacht haben.
- {git.github}: Sieh das Repository im Browser.
- {git.publish}: Lege einen Ordner, der nur auf deinem Mac ist, auf GitHub ab. Du siehst die Liste der Dateien, bevor etwas gesendet wird.

**GitHub verbinden** kannst du unter {settings.open}. Du gibst im Browser einen Code ein und wählst selbst, welche Repositorys mdHaus benutzen darf. Der Zugriff liegt im Schlüsselbund deines Mac, und du kannst ihn wieder entfernen.

## VitePress

Öffne einen Ordner mit einer VitePress-Website und lies sie als Dokumentation statt als lose Dateien. Du musst keinen Server starten.

- {files.viewSite} zeigt die Seiten in derselben Reihenfolge wie auf der Website. Seiten, die nicht im Menü stehen, kommen zuletzt.
- {files.viewFolders} zeigt die Dateien, wie sie auf der Festplatte liegen. Öffnest du ein ganzes Repository, beginnt mdHaus hier.
- Boxen, Tabs mit Code und Links zwischen den Seiten funktionieren in der Vorschau.

**Das kann mdHaus nicht:**

- Vue-Komponenten laufen nicht. Sie erscheinen als Box mit Name und Inhalt.
- Das Menü muss in der Config-Datei selbst stehen. Ist es importiert oder erzeugt, siehst du die Ordner.
- `{{ }}`, `[[toc]]`, `<<<`, hervorgehobene Zeilen und mehrsprachige Websites werden nicht unterstützt.

## Drucken und exportieren

- {export.print}: Drucke, was du in der Vorschau siehst.
- {export.pdf}: mdHaus benutzt den Druckdialog von macOS. Wähle unten **PDF › Als PDF sichern**.
- {export.html}: Speichere das Dokument als HTML-Datei.
- {export.toc}: Speichere die Überschriften als Inhaltsverzeichnis.

## Ansicht und Einstellungen

- {view.layout.split}, {view.layout.editor} und {view.layout.preview}: Wähle, was du sehen willst.
- {view.readOnly}: Zeige nur den Text, groß und ruhig, ohne Bereiche und Schaltflächen. Das Dokument ist solange gesperrt. Drücke Esc, wenn du fertig bist.
- {view.readingAid}: Die Lesehilfe dunkelt alles ab außer dem Absatz, den du liest. Sie folgt dir beim Scrollen. Pfeil nach oben und unten geht Absatz für Absatz, und ein Klick wählt einen Absatz. Die Schaltfläche ist im Lesemodus unten.
- {view.focus}: Schreibe ohne Bereiche und Schaltflächen um den Text.
- {view.leftPanel}: Zeige oder verberge die Leiste links.
- {settings.fontSize.increase} und {settings.fontSize.decrease}: Mache den Text im Editor größer oder kleiner.
- {settings.open}: Wähle Thema, Sprache, KI-App, Rechtschreibprüfung und Backup.

mdHaus gibt es auf Dänisch, Schwedisch, Norwegisch, Englisch, Deutsch und Spanisch, hell und dunkel.
