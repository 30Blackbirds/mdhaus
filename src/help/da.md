## Kom i gang

mdHaus er et program til at skrive og læse markdown. Åbn en mappe på din Mac, skriv i editoren, og se resultatet ved siden af.

- {folder.open}: vælg en mappe med markdown-filer. Filerne vises til venstre.
- {file.open}: åbn en enkelt fil. Du kan også dobbeltklikke på en markdown-fil i Finder eller trække den til mdHaus i Dock. Åbner den i en anden app, så vælg **Vis info** i Finder og derefter mdHaus under **Åbn med**.
- {folder.newDocs}: opret et repo til dokumentation på GitHub, og begynd at skrive.
- {folder.openFromGithub}: hent et af dine repos ned på din Mac.
- {help.example}: kom tilbage til eksemplet fra første start. Dine ændringer er der stadig.

**Venstre side er mappen.** Her finder du {panels.files}, {panels.search}, {panels.git} og {panels.tags}. Klik på et aktivt ikon igen for at skjule panelet.

**Højre side er dokumentet.** Her finder du {panels.outline}, {panels.links}, {panels.metadata} og {panels.syntax} for den åbne fil.

Der er tre genveje, som er gode at kunne:

- {help.palette}: find enhver funktion og enhver fil. Skriv et par bogstaver af det, du leder efter.
- {help.shortcuts}: se alle genvejstaster.
- {help.news}: se, hvad der er nyt i hver version. Teksten er på engelsk.
- {view.closePanel}: luk det, der er åbent.

Du finder altid denne side igen under {help.guide}.

## Skriv

Skriv i editoren. Preview opdateres, mens du skriver, og de to sider ruller sammen. Klik på en overskrift i preview for at hoppe til den i editoren.

- **Forslag:** skriv `/` for al syntaks, `[[` for noter i mappen og tre accenter for kodesprog. Kommandoen hedder {settings.suggestSyntax}.
- **Billeder:** træk et billede ind i editoren. mdHaus lægger det ved siden af filen og indsætter linket.
- **Links mellem noter:** skriv `[[navn]]`, og klik på linket i preview for at åbne noten.
- **Opgaver, tabeller, formler og diagrammer:** preview viser opgavelister, tabeller, formler med KaTeX og diagrammer med Mermaid.
- **Farver:** en farve i kode, f.eks. `#3b82f6`, får en farveprik foran, og `:::colors` viser en hel palet. `:::colors-contrast` viser, om to farver kan læses sammen.
- {settings.spellcheck}: få stavefejl vist i editoren.
- {view.syntax}: se de vigtigste tegn i markdown ved siden af teksten. Linket nederst åbner hele vejledningen.

## Filer og mapper

- {file.new}: vælg mellem en tom fil, en note, et mødenotat og et blogindlæg.
- {folder.new}: opret en mappe i den åbne mappe.
- {file.rename}: skriv en ny mappe foran navnet for at flytte filen.
- {file.delete}: mdHaus spørger først og flytter filen til papirkurven. Du kan hente den tilbage i Finder.
- {file.favourite}: favoritter ligger øverst i fillisten.
- {file.next} og {file.previous}: gå gennem filerne i mappen.
- {file.copyPath} og {file.copyFullPath}: få stien til filen, så du kan sætte den ind et andet sted.
- {folder.files}: vis fillisten.
- **Ulæst:** filen er ny eller ændret af en anden app, en AI eller {git.pull}, siden du sidst åbnede den. Mærket forsvinder, når du åbner filen.
- {folder.close}: luk mappen. Filerne bliver på din Mac.

Højreklik på en fil for at se, hvad du kan gøre med den. Højreklik ved siden af filerne for at lave en ny.

Åbne filer ligger som faner over teksten. Filer, som `.gitignore` udelader, vises ikke.

## Søg og find

- {document.find}: søg og erstat i den åbne fil.
- {document.searchAll}: søg i navne og tekst i hele mappen. Klik på en linje for at åbne filen dér.
- {folder.tags}: se alle tags i mappen, og vælg et for kun at se filer med det tag. Et tag er `#ord` i teksten eller `tags:` øverst i filen.
- {help.palette}: skriv en del af et filnavn for at åbne filen.

## Om dokumentet

- {view.documentPanel}: vis eller skjul panelet til højre.
- {document.outline}: se overskrifterne, og klik for at hoppe til dem.
- {document.backlinks}: se de filer, der linker til den åbne fil.
- {document.metadata}: ret titel, dato, forfatter og tags uden at skrive YAML.

Nederst i vinduet står antal ord og læsetid. I et Git-repo ser du også, hvem der sidst ændrede filen.

## Gem og sikkerhed

mdHaus gemmer, når du beder om det, og ikke af sig selv.

- {file.save}: gem den åbne fil.
- {file.saveAs}: gem under et andet navn.
- {document.diff}: se, hvad du har ændret, siden du gemte eller committede. Ændringerne vises i vinduet; luk dem for at komme tilbage til dokumentet.
- {settings.autoBackup}: få en kopi i `.open-mdhaus-backup/`, hver gang en fil bliver overskrevet.

**Lamperne** viser, om en fil er ugemt, gemt eller committet. Forklaringen står under fillisten.

**Lukker du med ugemte ændringer,** kan du gemme, lukke uden at gemme eller gå tilbage.

**Ændrer et andet program en fil,** henter mdHaus den nye udgave. Har du ugemte ændringer i filen, vælger du, hvad du vil beholde.

## AI

Giv en fil eller nogle linjer videre til den AI, du bruger. Marker tekst først, hvis det kun gælder nogle linjer.

Første gang spørger mdHaus, hvilken AI du bruger. Dem, der er på din Mac, står øverst. Er din ikke på listen, så vælg **{settings.aiOther}**

- **Kan din AI læse mappen,** får den en henvisning til filen og linjerne. Det gælder kodeprogrammer og AI'er i Terminal.
- **Er det en chat,** får den selve teksten. Det gælder også chats i browseren og modeller på din egen Mac.

Det kan du gøre:

- {ai.send}: gør det, du har valgt i indstillingerne: kopierer, eller kopierer og åbner programmet.
- {ai.copy}: kopierer henvisningen, for eksempel `noter/moede.md lines 19-23`. Formen passer til din AI.
- {ai.copyText}: kopierer teksten med filens navn øverst. Det virker i alle chats.
- {ai.open}: kopierer og åbner programmet.
- {ai.settings}: vælg en anden AI.

mdHaus sender ikke selv din tekst nogen steder hen. Det gør du, når du sætter den ind.

## Git og GitHub

Er mappen et Git-repo, kan du gemme udgaver af filerne og dele dem.

- {git.changes}: se, hvilke filer der er ændret, og hvem der har bidraget.
- {git.commit}: vælg filer, skriv en besked, og gem en udgave. Ugemte filer bliver gemt først.
- {git.push}: send dine commits til GitHub.
- {git.pull}: hent det, andre har lavet.
- {git.github}: se repoet i browseren.
- {git.publish}: læg en mappe, der kun er på din Mac, på GitHub. Du ser listen med filer, før noget bliver sendt.

**Forbind GitHub** under {settings.open}. Du skriver en kode i browseren og vælger selv, hvilke repos mdHaus må bruge. Adgangen ligger i nøgleringen på din Mac, og du kan fjerne den igen.

## VitePress

Åbn en mappe med en VitePress-side, og læs den som dokumentation i stedet for løse filer. Du skal ikke starte en server.

- {files.viewSite} viser siderne i samme rækkefølge som på webstedet. Sider, der ikke er med i menuen, ligger til sidst.
- {files.viewFolders} viser filerne, som de ligger på disken. Åbner du et helt repo, starter mdHaus her.
- Bokse, faner med kode og links mellem siderne virker i preview.

**Det kan mdHaus ikke:**

- Vue-komponenter kører ikke. De vises som en boks med navn og indhold.
- Menuen skal stå i selve config-filen. Er den importeret eller genereret, ser du mapperne.
- `{{ }}`, `[[toc]]`, `<<<`, linjemarkering og flersprogede sider er ikke med.

## Udskriv og eksporter

- {export.print}: udskriv det, du ser i preview.
- {export.pdf}: mdHaus bruger printdialogen i macOS. Vælg **PDF › Gem som PDF** nederst.
- {export.html}: gem dokumentet som en HTML-fil.
- {export.toc}: gem overskrifterne som en indholdsfortegnelse.

## Visning og indstillinger

- {view.layout.split}, {view.layout.editor} og {view.layout.preview}: vælg, hvad du vil se.
- {view.readOnly}: vis kun teksten, stor og rolig, uden paneler og knapper. Dokumentet er låst imens. Tryk Esc, når du er færdig.
- {view.readingAid}: læsehjælpen dæmper alt undtagen det afsnit, du læser. Den følger med, når du scroller. Pil op og ned går et afsnit ad gangen, og et klik vælger et afsnit. Knappen er nederst i læsetilstand.
- {view.focus}: skriv uden paneler og knapper omkring teksten.
- {view.leftPanel}: vis eller skjul panelet til venstre.
- {settings.fontSize.increase} og {settings.fontSize.decrease}: gør teksten i editoren større eller mindre.
- {settings.open}: vælg tema, sprog, AI-app, stavekontrol og backup.

mdHaus findes på dansk, svensk, norsk, engelsk, tysk og spansk, i lyst og mørkt tema.
