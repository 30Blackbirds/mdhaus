## Kom igång

mdHaus är ett program för att skriva och läsa markdown. Öppna en mapp på din Mac, skriv i editorn och se resultatet bredvid.

- {folder.open}: välj en mapp med markdown-filer. Filerna visas till vänster.
- {file.open}: öppna en enskild fil. Du kan också dubbelklicka på en markdown-fil i Finder eller dra den till mdHaus i Dock. Om den öppnas i en annan app väljer du **Visa info** i Finder och sedan mdHaus under **Öppna med**.
- {folder.newDocs}: skapa ett repo för dokumentation på GitHub och börja skriva.
- {folder.openFromGithub}: hämta ett av dina repon till din Mac.
- {help.example}: gå tillbaka till exemplet från första starten. Dina ändringar finns kvar.

**Vänster sida är mappen.** Här hittar du {panels.files}, {panels.search}, {panels.git} och {panels.tags}. Klicka på en aktiv ikon igen för att dölja panelen.

**Höger sida är dokumentet.** Här hittar du {panels.outline}, {panels.links}, {panels.metadata} och {panels.syntax} för den öppna filen.

Tre kortkommandon är bra att kunna:

- {help.palette}: hitta alla funktioner och alla filer. Skriv några bokstäver av det du söker.
- {help.shortcuts}: se alla kortkommandon.
- {help.news}: se vad som är nytt i varje version. Texten är på engelska.
- {view.closePanel}: stäng det som är öppet.

Du hittar alltid den här sidan igen under {help.guide}.

## Skriv

Skriv i editorn. Förhandsgranskningen uppdateras medan du skriver, och de två sidorna rullar tillsammans. Klicka på en rubrik i förhandsgranskningen för att hoppa till den i editorn.

- **Förslag:** skriv `/` för all syntax, `[[` för anteckningar i mappen och tre grava accenter för kodspråk. Kommandot heter {settings.suggestSyntax}.
- **Bilder:** dra in en bild i editorn. mdHaus lägger den bredvid filen och infogar länken.
- **Länkar mellan anteckningar:** skriv `[[namn]]` och klicka på länken i förhandsgranskningen för att öppna anteckningen.
- **Uppgifter, tabeller, formler och diagram:** förhandsgranskningen visar uppgiftslistor, tabeller, formler med KaTeX och diagram med Mermaid.
- **Färger:** en färg i kod, till exempel `#3b82f6`, får en färgprick framför, och `:::colors` visar en hel palett. `:::colors-contrast` visar om två färger går att läsa tillsammans.
- {settings.spellcheck}: se stavfel i editorn.
- {view.syntax}: se de viktigaste tecknen i markdown bredvid texten. Länken längst ner öppnar hela guiden.

## Filer och mappar

- {file.new}: välj mellan en tom fil, en anteckning, mötesanteckningar och ett blogginlägg.
- {folder.new}: skapa en mapp i den öppna mappen.
- {file.rename}: skriv en ny mapp framför namnet för att flytta filen.
- {file.delete}: mdHaus frågar först och flyttar filen till papperskorgen. Du kan hämta tillbaka den i Finder.
- {file.favourite}: favoriter ligger överst i fillistan.
- {file.next} och {file.previous}: gå igenom filerna i mappen.
- {file.copyPath} och {file.copyFullPath}: få sökvägen till filen, så att du kan klistra in den någon annanstans.
- {folder.files}: visa fillistan.
- **Oläst:** filen är ny eller ändrad av en annan app, en AI eller {git.pull} sedan du senast öppnade den. Märket försvinner när du öppnar filen.
- {folder.close}: stäng mappen. Filerna finns kvar på din Mac.

Högerklicka på en fil för att se vad du kan göra med den. Högerklicka bredvid filerna för att skapa en ny.

Öppna filer ligger som flikar ovanför texten. Filer som `.gitignore` utelämnar visas inte.

## Sök och hitta

- {document.find}: sök och ersätt i den öppna filen.
- {document.searchAll}: sök i namn och text i hela mappen. Klicka på en rad för att öppna filen där.
- {folder.tags}: se alla taggar i mappen och välj en för att bara se filer med den taggen. En tagg är `#ord` i texten eller `tags:` överst i filen.
- {help.palette}: skriv en del av ett filnamn för att öppna filen.

## Om dokumentet

- {view.documentPanel}: visa eller dölj panelen till höger.
- {document.outline}: se rubrikerna och klicka för att hoppa till dem.
- {document.backlinks}: se de filer som länkar till den öppna filen.
- {document.metadata}: ändra titel, datum, författare och taggar utan att skriva YAML.

Längst ner i fönstret står antal ord och lästid. I ett Git-repo ser du också vem som senast ändrade filen.

## Spara och säkerhet

mdHaus sparar när du ber om det, och inte av sig självt.

- {file.save}: spara den öppna filen.
- {file.saveAs}: spara under ett annat namn.
- {document.diff}: se vad du har ändrat sedan du sparade eller committade. Ändringarna visas i fönstret; stäng dem för att komma tillbaka till dokumentet.
- {settings.autoBackup}: få en kopia i `.open-mdhaus-backup/` varje gång en fil skrivs över.

**Lamporna** visar om en fil är osparad, sparad eller committad. Förklaringen står under fillistan.

**Om du stänger med osparade ändringar** kan du spara, stänga utan att spara eller gå tillbaka.

**Om ett annat program ändrar en fil** hämtar mdHaus den nya versionen. Har du osparade ändringar i filen väljer du vad du vill behålla.

## AI

Ge en fil eller några rader vidare till den AI du använder. Markera text först om det bara gäller några rader.

Första gången frågar mdHaus vilken AI du använder. De som finns på din Mac står överst. Finns din inte i listan väljer du **{settings.aiOther}**

- **Kan din AI läsa mappen** får den en referens till filen och raderna. Det gäller kodprogram och AI i Terminal.
- **Är det en chatt** får den själva texten. Det gäller också chattar i webbläsaren och modeller på din egen Mac.

Det här kan du göra:

- {ai.send}: gör det du har valt i inställningarna: kopierar, eller kopierar och öppnar programmet.
- {ai.copy}: kopierar referensen, till exempel `anteckningar/mote.md lines 19-23`. Formen passar din AI.
- {ai.copyText}: kopierar texten med filens namn överst. Det fungerar i alla chattar.
- {ai.open}: kopierar och öppnar programmet.
- {ai.settings}: välj en annan AI.

mdHaus skickar inte själv din text någonstans. Det gör du när du klistrar in den.

## Git och GitHub

Är mappen ett Git-repo kan du spara versioner av filerna och dela dem.

- {git.changes}: se vilka filer som är ändrade och vilka som har bidragit.
- {git.commit}: välj filer, skriv ett meddelande och spara en version. Osparade filer sparas först.
- {git.push}: skicka dina commits till GitHub.
- {git.pull}: hämta det andra har gjort.
- {git.github}: se repot i webbläsaren.
- {git.publish}: lägg en mapp som bara finns på din Mac på GitHub. Du ser listan med filer innan något skickas.

**Anslut GitHub** under {settings.open}. Du skriver en kod i webbläsaren och väljer själv vilka repon mdHaus får använda. Åtkomsten ligger i nyckelringen på din Mac, och du kan ta bort den igen.

## VitePress

Öppna en mapp med en VitePress-webbplats och läs den som dokumentation i stället för lösa filer. Du behöver inte starta en server.

- {files.viewSite} visar sidorna i samma ordning som på webbplatsen. Sidor som inte finns i menyn ligger sist.
- {files.viewFolders} visar filerna som de ligger på disken. Öppnar du ett helt repo börjar mdHaus här.
- Rutor, flikar med kod och länkar mellan sidorna fungerar i förhandsgranskningen.

**Det här kan mdHaus inte:**

- Vue-komponenter körs inte. De visas som en ruta med namn och innehåll.
- Menyn måste stå i själva config-filen. Är den importerad eller genererad ser du mapparna.
- `{{ }}`, `[[toc]]`, `<<<`, radmarkering och flerspråkiga webbplatser stöds inte.

## Skriv ut och exportera

- {export.print}: skriv ut det du ser i förhandsgranskningen.
- {export.pdf}: mdHaus använder utskriftsdialogen i macOS. Välj **PDF › Spara som PDF** längst ner.
- {export.html}: spara dokumentet som en HTML-fil.
- {export.toc}: spara rubrikerna som en innehållsförteckning.

## Visning och inställningar

- {view.layout.split}, {view.layout.editor} och {view.layout.preview}: välj vad du vill se.
- {view.readOnly}: visa bara texten, stor och lugn, utan paneler och knappar. Dokumentet är låst under tiden. Tryck på Esc när du är klar.
- {view.readingAid}: läshjälpen tonar ned allt utom stycket du läser. Den följer med när du rullar. Pil upp och ned går ett stycke i taget, och ett klick väljer ett stycke. Knappen finns längst ned i läsläget.
- {view.focus}: skriv utan paneler och knappar runt texten.
- {view.leftPanel}: visa eller dölj panelen till vänster.
- {settings.fontSize.increase} och {settings.fontSize.decrease}: gör texten i editorn större eller mindre.
- {settings.open}: välj tema, språk, AI-app, stavningskontroll och säkerhetskopiering.

mdHaus finns på danska, svenska, norska, engelska, tyska och spanska, med ljust och mörkt tema.
