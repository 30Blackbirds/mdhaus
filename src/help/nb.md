## Kom i gang

mdHaus er et program for å skrive og lese markdown. Åpne en mappe på Mac-en din, skriv i editoren, og se resultatet ved siden av.

- {folder.open}: velg en mappe med markdown-filer. Filene vises til venstre.
- {file.open}: åpne en enkelt fil. Du kan også dobbeltklikke på en markdown-fil i Finder eller dra den til mdHaus i Dock. Hvis den åpnes i en annen app, velger du **Vis info** i Finder og deretter mdHaus under **Åpne med**.
- {folder.newDocs}: opprett et repo for dokumentasjon på GitHub, og begynn å skrive.
- {folder.openFromGithub}: hent et av repoene dine ned på Mac-en.
- {help.example}: gå tilbake til eksempelet fra første start. Endringene dine er der fortsatt.

**Venstre side er mappen.** Her finner du {panels.files}, {panels.search}, {panels.git} og {panels.tags}. Klikk på et aktivt ikon igjen for å skjule panelet.

**Høyre side er dokumentet.** Her finner du {panels.outline}, {panels.links}, {panels.metadata} og {panels.syntax} for den åpne filen.

Tre hurtigtaster er gode å kunne:

- {help.palette}: finn alle funksjoner og alle filer. Skriv noen bokstaver av det du leter etter.
- {help.shortcuts}: se alle hurtigtastene.
- {help.news}: se hva som er nytt i hver versjon. Teksten er på engelsk.
- {view.closePanel}: lukk det som er åpent.

Du finner alltid denne siden igjen under {help.guide}.

## Skriv

Skriv i editoren. Forhåndsvisningen oppdateres mens du skriver, og de to sidene ruller sammen. Klikk på en overskrift i forhåndsvisningen for å hoppe til den i editoren.

- **Forslag:** skriv `/` for all syntaks, `[[` for notater i mappen og tre grave aksenter for kodespråk. Kommandoen heter {settings.suggestSyntax}.
- **Bilder:** dra et bilde inn i editoren. mdHaus legger det ved siden av filen og setter inn lenken.
- **Lenker mellom notater:** skriv `[[navn]]`, og klikk på lenken i forhåndsvisningen for å åpne notatet.
- **Oppgaver, tabeller, formler og diagrammer:** forhåndsvisningen viser oppgavelister, tabeller, formler med KaTeX og diagrammer med Mermaid.
- **Farger:** en farge i kode, for eksempel `#3b82f6`, får en fargeprikk foran, og `:::colors` viser en hel palett. `:::colors-contrast` viser om to farger kan leses sammen.
- {settings.spellcheck}: se skrivefeil i editoren.
- {view.syntax}: se de viktigste tegnene i markdown ved siden av teksten. Lenken nederst åpner hele veiledningen.

## Filer og mapper

- {file.new}: velg mellom en tom fil, et notat, et møtenotat og et blogginnlegg.
- {folder.new}: opprett en mappe i den åpne mappen.
- {file.rename}: skriv en ny mappe foran navnet for å flytte filen.
- {file.delete}: mdHaus spør først og flytter filen til papirkurven. Du kan hente den tilbake i Finder.
- {file.favourite}: favoritter ligger øverst i fillisten.
- {file.next} og {file.previous}: gå gjennom filene i mappen.
- {file.copyPath} og {file.copyFullPath}: få stien til filen, så du kan lime den inn et annet sted.
- {folder.files}: vis fillisten.
- **Ulest:** filen er ny eller endret av en annen app, en AI eller {git.pull} siden du sist åpnet den. Merket forsvinner når du åpner filen.
- {folder.close}: lukk mappen. Filene blir liggende på Mac-en.

Høyreklikk på en fil for å se hva du kan gjøre med den. Høyreklikk ved siden av filene for å lage en ny.

Åpne filer ligger som faner over teksten. Filer som `.gitignore` utelater, vises ikke.

## Søk og finn

- {document.find}: søk og erstatt i den åpne filen.
- {document.searchAll}: søk i navn og tekst i hele mappen. Klikk på en linje for å åpne filen der.
- {folder.tags}: se alle tagger i mappen, og velg en for bare å se filer med den taggen. En tagg er `#ord` i teksten eller `tags:` øverst i filen.
- {help.palette}: skriv en del av et filnavn for å åpne filen.

## Om dokumentet

- {view.documentPanel}: vis eller skjul panelet til høyre.
- {document.outline}: se overskriftene, og klikk for å hoppe til dem.
- {document.backlinks}: se filene som lenker til den åpne filen.
- {document.metadata}: endre tittel, dato, forfatter og tagger uten å skrive YAML.

Nederst i vinduet står antall ord og lesetid. I et Git-repo ser du også hvem som sist endret filen.

## Lagring og sikkerhet

mdHaus lagrer når du ber om det, og ikke av seg selv.

- {file.save}: lagre den åpne filen.
- {file.saveAs}: lagre under et annet navn.
- {document.diff}: se hva du har endret siden du lagret eller committet. Endringene vises i vinduet; lukk dem for å komme tilbake til dokumentet.
- {settings.autoBackup}: få en kopi i `.open-mdhaus-backup/` hver gang en fil blir overskrevet.

**Lampene** viser om en fil er ulagret, lagret eller committet. Forklaringen står under fillisten.

**Lukker du med ulagrede endringer,** kan du lagre, lukke uten å lagre eller gå tilbake.

**Endrer et annet program en fil,** henter mdHaus den nye versjonen. Har du ulagrede endringer i filen, velger du hva du vil beholde.

## AI

Gi en fil eller noen linjer videre til AI-en du bruker. Marker tekst først hvis det bare gjelder noen linjer.

Første gang spør mdHaus hvilken AI du bruker. De som er på Mac-en din, står øverst. Er ikke din på listen, velger du **{settings.aiOther}**

- **Kan AI-en din lese mappen,** får den en referanse til filen og linjene. Det gjelder kodeprogrammer og AI i Terminal.
- **Er det en chat,** får den selve teksten. Det gjelder også chatter i nettleseren og modeller på din egen Mac.

Dette kan du gjøre:

- {ai.send}: gjør det du har valgt i innstillingene: kopierer, eller kopierer og åpner programmet.
- {ai.copy}: kopierer referansen, for eksempel `notater/mote.md lines 19-23`. Formen passer til AI-en din.
- {ai.copyText}: kopierer teksten med navnet på filen øverst. Det virker i alle chatter.
- {ai.open}: kopierer og åpner programmet.
- {ai.settings}: velg en annen AI.

mdHaus sender ikke selv teksten din noe sted. Det gjør du når du limer den inn.

## Git og GitHub

Er mappen et Git-repo, kan du ta vare på versjoner av filene og dele dem.

- {git.changes}: se hvilke filer som er endret, og hvem som har bidratt.
- {git.commit}: velg filer, skriv en melding, og ta vare på en versjon. Ulagrede filer blir lagret først.
- {git.push}: send commitene dine til GitHub.
- {git.pull}: hent det andre har laget.
- {git.github}: se repoet i nettleseren.
- {git.publish}: legg en mappe som bare er på Mac-en, på GitHub. Du ser listen med filer før noe blir sendt.

**Koble til GitHub** under {settings.open}. Du skriver en kode i nettleseren og velger selv hvilke repoer mdHaus får bruke. Tilgangen ligger i nøkkelringen på Mac-en, og du kan fjerne den igjen.

## VitePress

Åpne en mappe med et VitePress-nettsted, og les det som dokumentasjon i stedet for løse filer. Du trenger ikke å starte en server.

- {files.viewSite} viser sidene i samme rekkefølge som på nettstedet. Sider som ikke er med i menyen, ligger til slutt.
- {files.viewFolders} viser filene slik de ligger på disken. Åpner du et helt repo, starter mdHaus her.
- Bokser, faner med kode og lenker mellom sidene virker i forhåndsvisningen.

**Dette kan mdHaus ikke:**

- Vue-komponenter kjører ikke. De vises som en boks med navn og innhold.
- Menyen må stå i selve config-filen. Er den importert eller generert, ser du mappene.
- `{{ }}`, `[[toc]]`, `<<<`, linjemarkering og flerspråklige nettsteder støttes ikke.

## Skriv ut og eksporter

- {export.print}: skriv ut det du ser i forhåndsvisningen.
- {export.pdf}: mdHaus bruker utskriftsdialogen i macOS. Velg **PDF › Arkiver som PDF** nederst.
- {export.html}: lagre dokumentet som en HTML-fil.
- {export.toc}: lagre overskriftene som en innholdsfortegnelse.

## Visning og innstillinger

- {view.layout.split}, {view.layout.editor} og {view.layout.preview}: velg hva du vil se.
- {view.readOnly}: vis bare teksten, stor og rolig, uten paneler og knapper. Dokumentet er låst imens. Trykk Esc når du er ferdig.
- {view.readingAid}: lesehjelpen demper alt unntatt avsnittet du leser. Den følger med når du ruller. Pil opp og ned går ett avsnitt om gangen, og et klikk velger et avsnitt. Knappen er nederst i lesemodus.
- {view.focus}: skriv uten paneler og knapper rundt teksten.
- {view.leftPanel}: vis eller skjul panelet til venstre.
- {settings.fontSize.increase} og {settings.fontSize.decrease}: gjør teksten i editoren større eller mindre.
- {settings.open}: velg tema, språk, AI-app, stavekontroll og sikkerhetskopi.

mdHaus finnes på dansk, svensk, norsk, engelsk, tysk og spansk, med lyst og mørkt tema.
