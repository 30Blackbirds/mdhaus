# Börja här

Det här är en mapp på din Mac med sex korta sidor. Ändra vad du vill: inget kan gå sönder här.

**Till vänster ser du filerna, i mitten skriver du, och bredvid ser du resultatet.** Prova: skriv ditt namn efter kolonet.

Jag heter:

## Sidorna

- [[2 Skriv och spara]]
- [[3 Länkar och taggar]]
- [[4 Tabeller och diagram]]
- [[5 Färger]]
- [[6 Git och AI]]

Klicka på en länk i förhandsvisningen för att öppna sidan.

## När du är redo

- {folder.open}: öppna en av dina egna mappar.
- {help.palette}: hitta alla funktioner och filer.
- {help.guide}: läs om allt mdHaus kan.
- {help.example}: kom tillbaka hit. Dina ändringar finns kvar. Tar du bort en sida kommer den tillbaka som den var.

# Skriv och spara

Markdown är vanlig text med några få tecken. I förhandsvisningen är tecknen borta.

## De vanligaste tecknen

- `**fet**` blir **fet**
- `*kursiv*` blir *kursiv*
- `## Rubrik` gör en rubrik
- `- ` börjar en lista

> En rad som börjar med `>` är ett citat.

## Prova

1. Skriv `/` på den tomma raden nedanför och välj något i listan.
2. Titta på lampan vid filnamnet. Den visar att filen inte är sparad.
3. Spara med {file.save}.

Skriv här:

## Se vad du har ändrat

{document.diff} visar dina ändringar sedan du sparade senast.

Nästa: [[3 Länkar och taggar]]

# Länkar och taggar

## Länkar mellan anteckningar

Skriv två hakparenteser och namnet på en anteckning: [[2 Skriv och spara]]. mdHaus föreslår namn medan du skriver.

Du kan också välja länkens text själv: [[4 Tabeller och diagram|se ett diagram]].

Panelen till höger visar vilka anteckningar som länkar till den här. Öppna den med {document.backlinks}.

## Taggar

En tagg är ett ord med nummertecken framför: #exempel #musik

{folder.tags} visar alla taggar i mappen. Välj en för att bara se filerna som har den.

## Sök

{document.searchAll} hittar text i mappens alla filer. Sök efter "trummor" och se vilken sida som kommer upp.

Nästa: [[4 Tabeller och diagram]]

# Tabeller och diagram

## Uppgifter

- [x] Stäm gitarren
- [ ] Ställ upp trummor
- [ ] Skriv låtlistan

## Tabell

| Låt | Tonart | Minuter |
| --- | --- | ---: |
| Öppning | A-moll | 4 |
| Ballad | G-dur | 6 |
| Extranummer | E-dur | 3 |

## Diagram

Ändra ett ord i diagrammet och se teckningen följa med.

```mermaid
graph LR
  A[Idé] --> B[Repetition]
  B --> C{Fungerar det?}
  C -->|Ja| D[Konsert]
  C -->|Nej| B
```

## Formel

Frekvensen för en ton, $n$ halvtoner över A:

$$
f = 440 \cdot 2^{n/12}
$$

#musik

Nästa: [[5 Färger]]

# Färger

En färg i kod får en färgprick: `#3b82f6` och `rgb(220 38 38)`.

## En palett

:::colors
#1e1b4b #4338ca #818cf8 #fbbf24 #fef3c7
:::

## En tabell med färger

:::colors
| Color | Token | Purpose |
| --- | --- | --- |
| #4338ca | scen | Knappar och länkar |
| #fbbf24 | spot | Det som ska synas först |
| #1e1b4b | natt | Bakgrund |
:::

Ändra ett värde och se färgen skifta.

Nästa: [[6 Git och AI]]

# Git och AI

## Skicka text till din AI

Markera några rader och välj {ai.send}. Första gången frågar mdHaus vilken AI du använder. mdHaus skickar inget själv: du klistrar in texten.

## Spara versioner med Git

Git sparar varje version av dina filer, och GitHub delar dem med andra. Den här mappen är inget Git-repo, så prova med en av dina egna:

- {folder.newDocs}: starta ett nytt repo för dokumentation.
- {folder.openFromGithub}: hämta ett du redan har.
- {git.publish}: lägg mappen du har öppen på GitHub.

## Dela en sida

- {export.pdf}: spara sidan som PDF.
- {export.html}: spara den som en webbsida.

## Nu är det din tur

{folder.open} öppnar en av dina egna mappar. Du kan alltid komma tillbaka med {help.example}.
