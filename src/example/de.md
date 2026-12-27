# Hier starten

Das ist ein Ordner auf deinem Mac mit sechs kurzen Seiten. Ändere, was du willst: Hier kann nichts kaputtgehen.

**Links siehst du die Dateien, in der Mitte schreibst du, und daneben siehst du das Ergebnis.** Probier es aus: Schreib deinen Namen hinter den Doppelpunkt.

Ich heiße:

## Die Seiten

- [[2 Schreiben und speichern]]
- [[3 Links und Tags]]
- [[4 Tabellen und Diagramme]]
- [[5 Farben]]
- [[6 Git und KI]]

Klick in der Vorschau auf einen Link, um die Seite zu öffnen.

## Wenn du so weit bist

- {folder.open}: Öffne einen eigenen Ordner.
- {help.palette}: Finde jede Funktion und jede Datei.
- {help.guide}: Lies, was mdHaus alles kann.
- {help.example}: Komm hierher zurück. Deine Änderungen bleiben erhalten. Löschst du eine Seite, kommt sie zurück, wie sie war.

# Schreiben und speichern

Markdown ist normaler Text mit ein paar Zeichen. In der Vorschau sind die Zeichen weg.

## Die wichtigsten Zeichen

- `**fett**` wird zu **fett**
- `*kursiv*` wird zu *kursiv*
- `## Überschrift` macht eine Überschrift
- `- ` beginnt eine Liste

> Eine Zeile, die mit `>` beginnt, ist ein Zitat.

## Probier es aus

1. Schreib `/` in die leere Zeile unten und wähle etwas aus der Liste.
2. Sieh dir die Lampe beim Dateinamen an. Sie zeigt, dass die Datei nicht gespeichert ist.
3. Speichere mit {file.save}.

Schreib hier:

## Sieh, was du geändert hast

{document.diff} zeigt deine Änderungen seit dem letzten Speichern.

Weiter: [[3 Links und Tags]]

# Links und Tags

## Links zwischen Notizen

Schreib zwei eckige Klammern und den Namen einer Notiz: [[2 Schreiben und speichern]]. mdHaus schlägt beim Schreiben Namen vor.

Du kannst den Text des Links auch selbst wählen: [[4 Tabellen und Diagramme|ein Diagramm ansehen]].

Die Leiste rechts zeigt, welche Notizen auf diese verlinken. Öffne sie mit {document.backlinks}.

## Tags

Ein Tag ist ein Wort mit einer Raute davor: #beispiel #musik

{folder.tags} zeigt alle Tags im Ordner. Wähle einen, um nur die Dateien mit diesem Tag zu sehen.

## Suchen

{document.searchAll} findet Text in allen Dateien des Ordners. Suche nach "Schlagzeug" und sieh, welche Seite erscheint.

Weiter: [[4 Tabellen und Diagramme]]

# Tabellen und Diagramme

## Aufgaben

- [x] Gitarre stimmen
- [ ] Schlagzeug aufbauen
- [ ] Setliste schreiben

## Tabelle

| Lied | Tonart | Minuten |
| --- | --- | ---: |
| Eröffnung | a-Moll | 4 |
| Ballade | G-Dur | 6 |
| Zugabe | E-Dur | 3 |

## Diagramm

Ändere ein Wort im Diagramm und sieh, wie die Zeichnung folgt.

```mermaid
graph LR
  A[Idee] --> B[Probe]
  B --> C{Klappt es?}
  C -->|Ja| D[Konzert]
  C -->|Nein| B
```

## Formel

Die Frequenz eines Tons, $n$ Halbtöne über A:

$$
f = 440 \cdot 2^{n/12}
$$

#musik

Weiter: [[5 Farben]]

# Farben

Eine Farbe im Code bekommt einen Farbpunkt: `#3b82f6` und `rgb(220 38 38)`.

## Eine Palette

:::colors
#1e1b4b #4338ca #818cf8 #fbbf24 #fef3c7
:::

## Eine Tabelle mit Farben

:::colors
| Color | Token | Purpose |
| --- | --- | --- |
| #4338ca | stage | Schaltflächen und Links |
| #fbbf24 | spotlight | Was auffallen soll |
| #1e1b4b | night | Hintergrund |
:::

Ändere einen Wert und sieh, wie die Farbe wechselt.

Weiter: [[6 Git und KI]]

# Git und KI

## Text an deine KI senden

Markiere ein paar Zeilen und wähle {ai.send}. Beim ersten Mal fragt mdHaus, welche KI du nutzt. mdHaus sendet selbst nichts: Du fügst den Text ein.

## Versionen mit Git behalten

Git behält jede Version deiner Dateien, und GitHub teilt sie mit anderen. Dieser Ordner ist kein Git-Repository, also probier es mit einem eigenen:

- {folder.newDocs}: Beginne ein neues Repository für Dokumentation.
- {folder.openFromGithub}: Hol eines, das du schon hast.
- {git.publish}: Bring den geöffneten Ordner auf GitHub.

## Eine Seite teilen

- {export.pdf}: Speichere die Seite als PDF.
- {export.html}: Speichere sie als Webseite.

## Jetzt bist du dran

{folder.open} öffnet einen eigenen Ordner. Mit {help.example} kommst du immer hierher zurück.
