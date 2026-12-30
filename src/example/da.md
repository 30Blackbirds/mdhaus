# Start her

Det her er en mappe på din Mac med seks korte sider. Ret i dem, som du vil: intet kan gå i stykker her.

**Til venstre ser du filerne, i midten skriver du, og ved siden af ser du resultatet.** Prøv det: skriv dit navn efter kolonet.

Jeg hedder:

## Siderne

- [[2 Skriv og gem]]
- [[3 Links og tags]]
- [[4 Tabeller og diagrammer]]
- [[5 Farver]]
- [[6 Git og AI]]

Klik på et link i preview for at åbne siden.

## Når du er klar

- {folder.open}: åbn en af dine egne mapper.
- {help.palette}: find enhver funktion og enhver fil.
- {help.guide}: læs om alt, hvad mdHaus kan.
- {help.example}: kom tilbage hertil. Dine ændringer er der stadig. Sletter du en side, kommer den tilbage, som den var.

# Skriv og gem

Markdown er almindelig tekst med nogle få tegn. I preview er tegnene væk.

## De mest brugte tegn

- `**fed**` bliver til **fed**
- `*kursiv*` bliver til *kursiv*
- `## Overskrift` laver en overskrift
- `- ` starter en liste

> En linje, der starter med `>`, er et citat.

## Prøv det

1. Skriv `/` på den tomme linje herunder, og vælg noget fra listen.
2. Se på lampen ved filnavnet. Den viser, at filen ikke er gemt.
3. Gem med {file.save}.

Skriv her:

## Se, hvad du har ændret

{document.diff} viser dine ændringer, siden du sidst gemte.

Næste: [[3 Links og tags]]

# Links og tags

## Links mellem noter

Skriv to firkantede parenteser og navnet på en note: [[2 Skriv og gem]]. mdHaus foreslår navne, mens du skriver.

Du kan også selv vælge linkets tekst: [[4 Tabeller og diagrammer|se et diagram]].

Panelet til højre viser, hvilke noter der linker til denne. Åbn det med {document.backlinks}.

## Tags

Et tag er et ord med havelåge foran: #eksempel #musik

{folder.tags} viser alle tags i mappen. Vælg et for kun at se de filer, der har det.

## Søg

{document.searchAll} finder tekst i alle mappens filer. Søg efter "trommer", og se, hvilken side der kommer frem.

Næste: [[4 Tabeller og diagrammer]]

# Tabeller og diagrammer

## Opgaver

- [x] Stem guitaren
- [ ] Stil trommer op
- [ ] Skriv sætlisten

## Tabel

| Sang | Toneart | Minutter |
| --- | --- | ---: |
| Åbning | A-mol | 4 |
| Ballade | G-dur | 6 |
| Ekstranummer | E-dur | 3 |

## Diagram

Ret et ord i diagrammet, og se tegningen følge med.

```mermaid
graph LR
  A[Idé] --> B[Øver]
  B --> C{Virker det?}
  C -->|Ja| D[Koncert]
  C -->|Nej| B
```

## Formel

Frekvensen af en tone, $n$ halvtoner over A:

$$
f = 440 \cdot 2^{n/12}
$$

#musik

Næste: [[5 Farver]]

# Farver

En farve i kode får en farveprik: `#3b82f6` og `rgb(220 38 38)`.

## En palet

:::colors
#1e1b4b #4338ca #818cf8 #fbbf24 #fef3c7
:::

## En tabel med farver

:::colors
| Color | Token | Purpose |
| --- | --- | --- |
| #4338ca | scene | Knapper og links |
| #fbbf24 | spot | Det, der skal ses først |
| #1e1b4b | nat | Baggrund |
:::

Ret en værdi, og se farven skifte.

Næste: [[6 Git og AI]]

# Git og AI

## Send tekst til din AI

Marker nogle linjer, og vælg {ai.send}. Første gang spørger mdHaus, hvilken AI du bruger. mdHaus sender ikke selv noget: du sætter teksten ind.

## Gem udgaver med Git

Git gemmer hver udgave af dine filer, og GitHub deler dem med andre. Denne mappe er ikke et Git-repo, så prøv det med en af dine egne:

- {folder.newDocs}: start et nyt repo til dokumentation.
- {folder.openFromGithub}: hent et, du allerede har.
- {git.publish}: læg den mappe, du har åben, på GitHub.

## Del en side

- {export.pdf}: gem siden som PDF.
- {export.html}: gem den som en webside.

## Nu er det din tur

{folder.open} åbner en af dine egne mapper. Du kan altid komme tilbage med {help.example}.
