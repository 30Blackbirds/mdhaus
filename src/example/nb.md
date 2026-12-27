# Start her

Dette er en mappe på din Mac med seks korte sider. Endre det du vil: ingenting kan gå i stykker her.

**Til venstre ser du filene, i midten skriver du, og ved siden av ser du resultatet.** Prøv det: skriv navnet ditt etter kolonet.

Jeg heter:

## Sidene

- [[2 Skriv og lagre]]
- [[3 Lenker og tagger]]
- [[4 Tabeller og diagrammer]]
- [[5 Farger]]
- [[6 Git og AI]]

Klikk på en lenke i forhåndsvisningen for å åpne siden.

## Når du er klar

- {folder.open}: åpne en av dine egne mapper.
- {help.palette}: finn alle funksjoner og filer.
- {help.guide}: les om alt mdHaus kan.
- {help.example}: kom tilbake hit. Endringene dine er der fortsatt. Sletter du en side, kommer den tilbake slik den var.

# Skriv og lagre

Markdown er vanlig tekst med noen få tegn. I forhåndsvisningen er tegnene borte.

## De mest brukte tegnene

- `**fet**` blir til **fet**
- `*kursiv*` blir til *kursiv*
- `## Overskrift` lager en overskrift
- `- ` starter en liste

> En linje som starter med `>`, er et sitat.

## Prøv det

1. Skriv `/` på den tomme linjen under, og velg noe fra listen.
2. Se på lampen ved filnavnet. Den viser at filen ikke er lagret.
3. Lagre med {file.save}.

Skriv her:

## Se hva du har endret

{document.diff} viser endringene dine siden du sist lagret.

Neste: [[3 Lenker og tagger]]

# Lenker og tagger

## Lenker mellom notater

Skriv to hakeparenteser og navnet på et notat: [[2 Skriv og lagre]]. mdHaus foreslår navn mens du skriver.

Du kan også velge teksten i lenken selv: [[4 Tabeller og diagrammer|se et diagram]].

Panelet til høyre viser hvilke notater som lenker til dette. Åpne det med {document.backlinks}.

## Tagger

En tagg er et ord med emneknagg foran: #eksempel #musikk

{folder.tags} viser alle tagger i mappen. Velg en for å se bare filene som har den.

## Søk

{document.searchAll} finner tekst i alle filene i mappen. Søk etter "trommer", og se hvilken side som kommer opp.

Neste: [[4 Tabeller og diagrammer]]

# Tabeller og diagrammer

## Oppgaver

- [x] Stem gitaren
- [ ] Sett opp trommer
- [ ] Skriv settlisten

## Tabell

| Låt | Toneart | Minutter |
| --- | --- | ---: |
| Åpning | A-moll | 4 |
| Ballade | G-dur | 6 |
| Ekstranummer | E-dur | 3 |

## Diagram

Endre et ord i diagrammet, og se tegningen følge med.

```mermaid
graph LR
  A[Idé] --> B[Øving]
  B --> C{Virker det?}
  C -->|Ja| D[Konsert]
  C -->|Nei| B
```

## Formel

Frekvensen til en tone, $n$ halvtoner over A:

$$
f = 440 \cdot 2^{n/12}
$$

#musikk

Neste: [[5 Farger]]

# Farger

En farge i kode får en fargeprikk: `#3b82f6` og `rgb(220 38 38)`.

## En palett

:::colors
#1e1b4b #4338ca #818cf8 #fbbf24 #fef3c7
:::

## En tabell med farger

:::colors
| Color | Token | Purpose |
| --- | --- | --- |
| #4338ca | scene | Knapper og lenker |
| #fbbf24 | spot | Det som skal synes først |
| #1e1b4b | natt | Bakgrunn |
:::

Endre en verdi, og se fargen skifte.

Neste: [[6 Git og AI]]

# Git og AI

## Send tekst til din AI

Marker noen linjer, og velg {ai.send}. Første gang spør mdHaus hvilken AI du bruker. mdHaus sender ikke noe selv: du limer inn teksten.

## Ta vare på versjoner med Git

Git tar vare på hver versjon av filene dine, og GitHub deler dem med andre. Denne mappen er ikke et Git-repo, så prøv det med en av dine egne:

- {folder.newDocs}: start et nytt repo for dokumentasjon.
- {folder.openFromGithub}: hent et du allerede har.
- {git.publish}: legg mappen du har åpen, på GitHub.

## Del en side

- {export.pdf}: lagre siden som PDF.
- {export.html}: lagre den som en nettside.

## Nå er det din tur

{folder.open} åpner en av dine egne mapper. Du kan alltid komme tilbake med {help.example}.
