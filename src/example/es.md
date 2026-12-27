# Empieza aquí

Esta es una carpeta de tu Mac con seis páginas cortas. Cambia lo que quieras: aquí no se puede romper nada.

**A la izquierda ves los archivos, en el centro escribes y al lado ves el resultado.** Pruébalo: escribe tu nombre después de los dos puntos.

Me llamo:

## Las páginas

- [[2 Escribir y guardar]]
- [[3 Enlaces y etiquetas]]
- [[4 Tablas y diagramas]]
- [[5 Colores]]
- [[6 Git e IA]]

Haz clic en un enlace de la vista previa para abrir la página.

## Cuando quieras seguir

- {folder.open}: abre una carpeta tuya.
- {help.palette}: encuentra cualquier función o archivo.
- {help.guide}: lee todo lo que puede hacer mdHaus.
- {help.example}: vuelve aquí. Tus cambios se conservan. Si eliminas una página, vuelve como estaba.

# Escribir y guardar

Markdown es texto normal con unos pocos signos. En la vista previa los signos desaparecen.

## Los signos más usados

- `**negrita**` se convierte en **negrita**
- `*cursiva*` se convierte en *cursiva*
- `## Título` crea un título
- `- ` empieza una lista

> Una línea que empieza con `>` es una cita.

## Pruébalo

1. Escribe `/` en la línea vacía de abajo y elige algo de la lista.
2. Mira la luz junto al nombre del archivo. Muestra que el archivo no está guardado.
3. Guarda con {file.save}.

Escribe aquí:

## Mira qué has cambiado

{document.diff} muestra tus cambios desde la última vez que guardaste.

Siguiente: [[3 Enlaces y etiquetas]]

# Enlaces y etiquetas

## Enlaces entre notas

Escribe dos corchetes y el nombre de una nota: [[2 Escribir y guardar]]. mdHaus sugiere nombres mientras escribes.

También puedes elegir el texto del enlace: [[4 Tablas y diagramas|mira un diagrama]].

El panel de la derecha muestra qué notas enlazan a esta. Ábrelo con {document.backlinks}.

## Etiquetas

Una etiqueta es una palabra con una almohadilla delante: #ejemplo #música

{folder.tags} muestra todas las etiquetas de la carpeta. Elige una para ver solo los archivos que la tienen.

## Buscar

{document.searchAll} encuentra texto en todos los archivos de la carpeta. Busca "batería" y mira qué página aparece.

Siguiente: [[4 Tablas y diagramas]]

# Tablas y diagramas

## Tareas

- [x] Afinar la guitarra
- [ ] Montar la batería
- [ ] Escribir el repertorio

## Tabla

| Canción | Tonalidad | Minutos |
| --- | --- | ---: |
| Apertura | La menor | 4 |
| Balada | Sol mayor | 6 |
| Bis | Mi mayor | 3 |

## Diagrama

Cambia una palabra del diagrama y mira cómo cambia el dibujo.

```mermaid
graph LR
  A[Idea] --> B[Ensayo]
  B --> C{¿Funciona?}
  C -->|Sí| D[Concierto]
  C -->|No| B
```

## Fórmula

La frecuencia de un tono, $n$ semitonos por encima de La:

$$
f = 440 \cdot 2^{n/12}
$$

#música

Siguiente: [[5 Colores]]

# Colores

Un color en código recibe una muestra: `#3b82f6` y `rgb(220 38 38)`.

## Una paleta

:::colors
#1e1b4b #4338ca #818cf8 #fbbf24 #fef3c7
:::

## Una tabla de colores

:::colors
| Color | Token | Purpose |
| --- | --- | --- |
| #4338ca | escenario | Botones y enlaces |
| #fbbf24 | foco | Lo que debe destacar |
| #1e1b4b | noche | Fondo |
:::

Cambia un valor y mira cómo cambia el color.

Siguiente: [[6 Git e IA]]

# Git e IA

## Envía texto a tu IA

Selecciona unas líneas y elige {ai.send}. La primera vez, mdHaus pregunta qué IA usas. mdHaus no envía nada por sí mismo: tú pegas el texto.

## Conserva versiones con Git

Git conserva cada versión de tus archivos y GitHub los comparte con otros. Esta carpeta no es un repositorio de Git, así que pruébalo con una tuya:

- {folder.newDocs}: empieza un repositorio nuevo de documentación.
- {folder.openFromGithub}: trae uno que ya tengas.
- {git.publish}: pon en GitHub la carpeta que tienes abierta.

## Comparte una página

- {export.pdf}: guarda la página como PDF.
- {export.html}: guárdala como página web.

## Ahora te toca a ti

{folder.open} abre una carpeta tuya. Siempre puedes volver con {help.example}.
