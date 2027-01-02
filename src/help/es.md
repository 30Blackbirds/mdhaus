## Primeros pasos

mdHaus es un programa para escribir y leer markdown. Abre una carpeta de tu Mac, escribe en el editor y mira el resultado al lado.

- {folder.open}: elige una carpeta con archivos markdown. Los archivos aparecen a la izquierda.
- {file.open}: abre un solo archivo. También puedes hacer doble clic en un archivo markdown en el Finder o arrastrarlo a mdHaus en el Dock. Si se abre en otra app, elige **Obtener información** en el Finder y luego mdHaus en **Abrir con**.
- {folder.newDocs}: crea un repositorio de documentación en GitHub y empieza a escribir.
- {folder.openFromGithub}: trae uno de tus repositorios a tu Mac.
- {help.example}: vuelve al ejemplo del primer inicio. Tus cambios se conservan.

**La izquierda es la carpeta.** Aquí encuentras {panels.files}, {panels.search}, {panels.git} y {panels.tags}. Haz clic otra vez en un icono activo para ocultar el panel.

**La derecha es el documento.** Aquí encuentras {panels.outline}, {panels.links}, {panels.metadata} y {panels.syntax} del archivo abierto.

Conviene conocer tres atajos:

- {help.palette}: encuentra cualquier función y cualquier archivo. Escribe unas letras de lo que buscas.
- {help.shortcuts}: mira todos los atajos.
- {help.news}: mira las novedades de cada versión. El texto está en inglés.
- {view.closePanel}: cierra lo que esté abierto.

Siempre puedes volver a esta página en {help.guide}.

## Escribir

Escribe en el editor. La vista previa se actualiza mientras escribes, y los dos lados se desplazan juntos. Haz clic en un título de la vista previa para ir a él en el editor.

- **Sugerencias:** escribe `/` para toda la sintaxis, `[[` para las notas de la carpeta y tres acentos graves para los lenguajes de código. El comando se llama {settings.suggestSyntax}.
- **Imágenes:** arrastra una imagen al editor. mdHaus la guarda junto al archivo e inserta el enlace.
- **Enlaces entre notas:** escribe `[[nombre]]` y haz clic en el enlace de la vista previa para abrir la nota.
- **Tareas, tablas, fórmulas y diagramas:** la vista previa muestra listas de tareas, tablas, fórmulas con KaTeX y diagramas con Mermaid.
- **Colores:** un color en código, como `#3b82f6`, lleva una muestra delante, y `:::colors` muestra una paleta completa. `:::colors-contrast` muestra si dos colores se leen bien juntos.
- {settings.spellcheck}: mira los errores de ortografía en el editor.
- {view.syntax}: mira lo más importante de markdown junto a tu texto. El enlace de abajo abre la guía completa.

## Archivos y carpetas

- {file.new}: elige entre un archivo en blanco, una nota, notas de reunión y una entrada de blog.
- {folder.new}: crea una carpeta dentro de la carpeta abierta.
- {file.rename}: escribe otra carpeta delante del nombre para mover el archivo.
- {file.delete}: mdHaus pregunta antes y mueve el archivo a la papelera. Puedes recuperarlo en el Finder.
- {file.favourite}: los favoritos están al principio de la lista de archivos.
- {file.next} y {file.previous}: recorre los archivos de la carpeta.
- {file.copyPath} y {file.copyFullPath}: copia la ruta del archivo para pegarla en otro sitio.
- {folder.files}: muestra la lista de archivos.
- **Sin leer:** el archivo es nuevo, o lo cambió otra app, una IA o {git.pull}, desde la última vez que lo abriste. La marca desaparece al abrir el archivo.
- {folder.close}: cierra la carpeta. Los archivos se quedan en tu Mac.

Haz clic derecho en un archivo para ver qué puedes hacer con él. Haz clic derecho junto a los archivos para crear uno nuevo.

Los archivos abiertos son pestañas encima del texto. Los archivos que excluye `.gitignore` no se muestran.

## Buscar y encontrar

- {document.find}: busca y reemplaza en el archivo abierto.
- {document.searchAll}: busca en los nombres y el texto de toda la carpeta. Haz clic en una línea para abrir el archivo ahí.
- {folder.tags}: mira todas las etiquetas de la carpeta y elige una para ver solo los archivos que la tienen. Una etiqueta es `#palabra` en el texto o `tags:` al principio del archivo.
- {help.palette}: escribe una parte del nombre de un archivo para abrirlo.

## Sobre el documento

- {view.documentPanel}: muestra u oculta el panel de la derecha.
- {document.outline}: mira los títulos y haz clic para ir a ellos.
- {document.backlinks}: mira los archivos que enlazan con el archivo abierto.
- {document.metadata}: cambia el título, la fecha, el autor y las etiquetas sin escribir YAML.

Al pie de la ventana están el número de palabras y el tiempo de lectura. En un repositorio Git también ves quién cambió el archivo por última vez.

## Guardar y seguridad

mdHaus guarda cuando se lo pides, no por su cuenta.

- {file.save}: guarda el archivo abierto.
- {file.saveAs}: guarda con otro nombre.
- {document.diff}: mira lo que has cambiado desde que guardaste o hiciste un commit. Los cambios se muestran en la ventana; ciérralos para volver al documento.
- {settings.autoBackup}: guarda una copia en `.open-mdhaus-backup/` cada vez que se sobrescribe un archivo.

**Las luces** muestran si un archivo está sin guardar, guardado o con commit. La explicación está debajo de la lista de archivos.

**Si cierras con cambios sin guardar,** puedes guardar, cerrar sin guardar o volver.

**Si otro programa cambia un archivo,** mdHaus carga la versión nueva. Si tienes cambios sin guardar en ese archivo, eliges qué conservar.

## IA

Pasa un archivo o unas líneas a la IA que usas. Selecciona antes el texto si solo se trata de unas líneas.

La primera vez, mdHaus pregunta qué IA usas. Las que están en tu Mac aparecen arriba. Si la tuya no está en la lista, elige **{settings.aiOther}**

- **Si tu IA puede leer la carpeta,** recibe una referencia al archivo y a las líneas. Es el caso de los programas de código y las IA en Terminal.
- **Si es un chat,** recibe el propio texto. También los chats en el navegador y los modelos en tu propio Mac.

Esto puedes hacer:

- {ai.send}: hace lo que has elegido en los ajustes: copia, o copia y abre el programa.
- {ai.copy}: copia la referencia, por ejemplo `notas/reunion.md lines 19-23`. La forma se adapta a tu IA.
- {ai.copyText}: copia el texto con el nombre del archivo encima. Funciona en cualquier chat.
- {ai.open}: copia y abre el programa.
- {ai.settings}: elige otra IA.

mdHaus no envía tu texto a ningún sitio. Eso lo haces tú al pegarlo.

## Git y GitHub

Si la carpeta es un repositorio Git, puedes conservar versiones de los archivos y compartirlas.

- {git.changes}: mira qué archivos han cambiado y quién ha contribuido.
- {git.commit}: elige archivos, escribe un mensaje y conserva una versión. Los archivos sin guardar se guardan antes.
- {git.push}: envía tus commits a GitHub.
- {git.pull}: trae lo que han hecho los demás.
- {git.github}: mira el repositorio en el navegador.
- {git.publish}: pon en GitHub una carpeta que solo está en tu Mac. Ves la lista de archivos antes de que se envíe nada.

**Conecta GitHub** en {settings.open}. Escribes un código en el navegador y eliges qué repositorios puede usar mdHaus. El acceso se guarda en el llavero de tu Mac, y puedes quitarlo cuando quieras.

## VitePress

Abre una carpeta con un sitio de VitePress y léelo como documentación en vez de como archivos sueltos. No hace falta iniciar un servidor.

- {files.viewSite} muestra las páginas en el mismo orden que el sitio web. Las páginas que no están en el menú van al final.
- {files.viewFolders} muestra los archivos como están en el disco. Si abres un repositorio entero, mdHaus empieza aquí.
- Los recuadros, las pestañas de código y los enlaces entre páginas funcionan en la vista previa.

**Lo que mdHaus no puede hacer:**

- Los componentes de Vue no se ejecutan. Se muestran como un recuadro con su nombre y su contenido.
- El menú tiene que estar en el propio archivo de configuración. Si se importa o se genera, ves las carpetas.
- `{{ }}`, `[[toc]]`, `<<<`, las líneas resaltadas y los sitios en varios idiomas no son compatibles.

## Imprimir y exportar

- {export.print}: imprime lo que ves en la vista previa.
- {export.pdf}: mdHaus usa el diálogo de impresión de macOS. Elige **PDF › Guardar como PDF** al pie.
- {export.html}: guarda el documento como archivo HTML.
- {export.toc}: guarda los títulos como tabla de contenidos.

## Vista y ajustes

- {view.layout.split}, {view.layout.editor} y {view.layout.preview}: elige qué quieres ver.
- {view.readOnly}: muestra solo el texto, grande y tranquilo, sin paneles ni botones. Mientras tanto, el documento está bloqueado. Pulsa Esc cuando termines.
- {view.readingAid}: la ayuda de lectura atenúa todo menos el párrafo que lees. Te sigue al desplazarte. Las flechas arriba y abajo avanzan párrafo a párrafo, y un clic elige un párrafo. El botón está abajo en el modo lectura.
- {view.focus}: escribe sin paneles ni botones alrededor del texto.
- {view.leftPanel}: muestra u oculta el panel de la izquierda.
- {settings.fontSize.increase} y {settings.fontSize.decrease}: haz el texto del editor más grande o más pequeño.
- {settings.open}: elige el tema, el idioma, la app de IA, el corrector y la copia de seguridad.

mdHaus está en danés, sueco, noruego, inglés, alemán y español, con un tema claro y otro oscuro.
