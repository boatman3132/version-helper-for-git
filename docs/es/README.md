# Version Helper for Git

[繁體中文](../../README.md) · [简体中文](../zh-CN/README.md) · [English](../en/README.md) · [日本語](../ja/README.md) · [한국어](../ko/README.md) · [Deutsch](../de/README.md) · **Español** · [Français](../fr/README.md) · [Italiano](../it/README.md) · [Português (Brasil)](../pt-BR/README.md) · [Русский](../ru/README.md) · [Tiếng Việt](../vi/README.md) · [ไทย](../th/README.md) · [Bahasa Indonesia](../id/README.md) <!-- languages -->

Conserva todas las versiones de tu carpeta y vuelve al pasado cuando quieras. Está pensado para quien no sabe nada de programación: todo se hace con el ratón, sin escribir comandos.

Se acabaron los “final”, “final 2” y “final de verdad”. Si algo sale mal, vuelves a como estaba. Y puedes probar otra forma de hacerlo sin miedo a desordenar los archivos originales.

## Descarga

| Tu ordenador | Instalador |
| --- | --- |
| Mac (chip de Apple M1 o posterior, macOS 13 o posterior) | **[Descargar para Mac](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-mac-arm64.dmg)** (185 MB) |
| Windows 10 u 11 (64 bits) | **[Descargar para Windows](https://github.com/boatman3132/version-helper-for-git/releases/download/v0.6.0/VersionHelper-0.6.0-win-x64.exe)** (153 MB) |

Es gratis y no hace falta instalar Git aparte. Los Mac con chip de Intel no son compatibles por ahora.

La app está disponible en 14 idiomas: 繁體中文, 简体中文, English, 日本語, 한국어, Deutsch, Español, Français, Italiano, Português (Brasil), Русский, Tiếng Việt, ไทย, Bahasa Indonesia. La primera vez usa el idioma de tu ordenador, y después puedes cambiarlo en “Ajustes”.

**¿Es la primera vez?** Sigue la [guía ilustrada](guide.md) paso a paso, empezando por la instalación. También puedes [descargarla en PDF](https://github.com/boatman3132/version-helper-for-git/raw/main/docs/es/VersionHelper-guide.pdf) para imprimirla o compartirla.

> **Esta es una versión de prueba.** Pruébala primero con una carpeta de práctica. En Windows se ha comprobado en un ordenador real que la instalación y la actualización automática funcionan, pero las demás funciones aún no se han probado por completo. Si tienes algún problema, [cuéntanoslo](https://github.com/boatman3132/version-helper-for-git/issues).

![Historial: aquí están todas las versiones guardadas y puedes volver a cualquiera de ellas](history.webp)

### Instalar en un Mac

1. Abre el archivo descargado y arrastra “Version Helper for Git” a “Aplicaciones”.
2. Ábrelo desde “Aplicaciones”. El Mac dirá que no se ha abierto la app. Haz clic en **“Aceptar”**, no en “Mover a la Papelera”.
3. Abre “Ajustes del Sistema”, entra en “Privacidad y seguridad”, baja hasta “Seguridad” y haz clic en **“Abrir igualmente”**. Si te vuelve a preguntar, haz clic otra vez en **“Abrir igualmente”** y escribe la contraseña de este Mac.

Solo hace falta la primera vez que abres la app después de cada instalación.

### Instalar en Windows

1. Haz doble clic en el archivo descargado. La app se instala y se abre sola. Si el navegador avisa de que el archivo no se descarga con frecuencia, elige conservarlo.
2. Si aparece una pantalla azul de protección, haz clic en **“Más información”** y después en **“Ejecutar de todas formas”**.
3. Más adelante también podrás hacer clic con el botón derecho en cualquier carpeta y elegir “Abrir con Version Helper” (en Windows 11, dentro de “Mostrar más opciones”).

Algunos ordenadores con Windows 11 tienen activado el control inteligente de aplicaciones (Smart App Control). Bloquea por completo el software sin firma y no ofrece **“Ejecutar de todas formas”**. Por ahora no se puede instalar la app en esos ordenadores.

### ¿Por qué sale un aviso de seguridad?

Solo se abre sin avisos el software cuyo desarrollador ha pagado una firma de Apple y Microsoft. Esta versión de prueba gratuita todavía no está firmada. Descárgala solo desde esta página. Todo el código está publicado aquí: si tienes dudas, puedes pedirle a alguien que sepa programar que le eche un vistazo.

### Actualizaciones

Cuando hay una versión nueva, la app te pregunta al abrirla. Haz clic en “Actualizar” y se descargará e instalará sola. Tus proyectos y ajustes se conservan. También puedes elegir que se actualice siempre automáticamente o desactivar la comprobación en “Ajustes”.

La versión 0.3.1 y las anteriores no tienen esta función. Descarga el instalador nuevo y vuelve a instalar la app.

## Primeros pasos

1. Elige una carpeta o arrástrala a la ventana y haz clic en “Empezar”.
2. Después de cambiar tus archivos, mira qué ha cambiado en “Guardar versiones”, escribe una descripción corta y haz clic en “Guardar esta versión”. La primera vez se te pedirá tu nombre, que podrás cambiar en “Ajustes”.
3. Para volver al pasado, elige una versión en “Historial” y haz clic en “Ir a esta versión” para ver cómo estaba todo. Cuando termines, puedes volver a la versión más reciente. Si quieres usar de nuevo el contenido de entonces, haz clic en “Restaurar esta versión”.
4. Puedes poner etiquetas a las versiones importantes. Cuando tengas muchas, busca en “Historial”: encuentra etiquetas, descripciones, nombres de archivos, fechas y texto cambiado, incluido el de los archivos de Word, Excel y PDF.

En la [guía](guide.md) hay imágenes de cada paso y también se explican las ramas, cómo deshacer cambios y la copia en la nube.

![Guardar versiones: a la izquierda, los archivos cambiados; a la derecha, los cambios](save.webp)

En los archivos de texto, las imágenes, Word (.docx), Excel (.xlsx) y PDF puedes ver directamente qué ha cambiado. En Word y PDF se marcan las palabras cambiadas, y en Excel se ve qué celda ha cambiado y de qué valor a cuál:

<img src="guide/excel.webp" width="464" alt="Cambios en presupuesto.xlsx: el precio del alojamiento pasó de 3600 a 3200 y se añadió una fila para el seguro">

Tus archivos se quedan en tu ordenador y la app no recopila ningún dato. El contenido solo se sube si configuras tú la “Copia en la nube”, y únicamente al lugar que indiques. La app consulta en GitHub si hay una versión nueva, pero solo lee los datos de la versión. Puedes desactivarlo en “Ajustes”.

## Dos modos

Haz clic en “Ajustes”, abajo a la izquierda, para cambiar de modo (atajo: Comando + coma en Mac, Ctrl + coma en Windows). Los dos modos usan el mismo historial, así que puedes cambiar cuando quieras sin que afecte a tus archivos.

- **Modo sencillo** (predeterminado): solo las funciones más habituales, sin necesidad de conocer Git.
- **Modo Git completo**: todo lo del modo sencillo y, además, funciones avanzadas como preparar archivos, guardar cambios aparte o el rebase, también con el ratón.

![Ajustes: cambiar el nombre, elegir el modo y decidir cómo actualizar cuando hay una versión nueva](modes.webp)

<details>
<summary>Lista de funciones (con los términos de Git)</summary>

En los dos modos:

| En la app | En Git |
| --- | --- |
| Empezar (la rama principal se llama main) | init（主分支為 main） |
| Guardar esta versión (puedes elegir los archivos) | add + commit |
| Descartar cambios (el contenido va antes a la Papelera) | restore |
| Deshacer el último guardado | reset --soft |
| Ir a esta versión | checkout |
| Restaurar esta versión (como versión nueva, sin borrar el historial) | restore + commit |
| Crear, cambiar, renombrar y eliminar ramas | branch / switch |
| Fusionar ramas y elegir, parte por parte, qué conservar | merge |
| Historial como línea de tiempo y como gráfico | log --graph |
| Buscar en el historial (etiquetas, descripciones, nombres, fechas, contenido cambiado) | log --grep / -S |
| Guardar una copia de un archivo antiguo | show |
| Añadir y eliminar etiquetas (también en la nube al sincronizar) | tag / tag -d |
| Ignorar archivos | .gitignore |
| Copia en la nube, sincronizar, descargar un proyecto | remote / fetch / merge / push / clone |

Solo en el modo Git completo:

| En la app | En Git |
| --- | --- |
| Preparar y quitar de preparados (un archivo entero o una parte) | stage / unstage / hunk |
| Añadir al último commit | commit --amend |
| Guardar cambios aparte y recuperarlos | stash |
| Elegir cómo fusionar (también en un solo commit) | merge --no-ff / --ff / --squash |
| Rebase de una rama | rebase |
| Ordenar los commits: cambiar la descripción, reordenar, juntar, quitar | rebase -i |
| Aplicar a la rama actual | cherry-pick |
| Revertir este commit | revert |
| Restablecer hasta aquí (tres formas) | reset --soft / --mixed / --hard |
| Fetch, pull, push, forzar push | fetch / pull / push / push --force-with-lease |
| Varios remotos, enviar etiquetas, eliminar ramas y etiquetas del remoto | remote / push --tags / push --delete |
| Registro de actividad (recupera commits que ya no están en ninguna rama) | reflog |
| Ver quién cambió cada línea, historial de un solo archivo | blame / log |

No incluye: submódulos (submodule), varias carpetas de trabajo (worktree), búsqueda binaria (bisect), preparar líneas sueltas ni una ventana de comandos.

</details>

## Problemas y sugerencias

Ve a la [página de incidencias](https://github.com/boatman3132/version-helper-for-git/issues), haz clic en “New issue” y cuenta qué hiciste y qué mensaje viste (necesitas una cuenta de GitHub). Antes de hacer una captura de pantalla, comprueba que no se vea nada privado.

## Licencia

El código tiene la [licencia MIT](../../LICENSE): cualquiera puede usarlo, modificarlo y redistribuirlo. Git y los demás programas incluidos en los instaladores tienen sus propias licencias. Consulta las [licencias de terceros](../../THIRD-PARTY-NOTICES.md).

Este software no es oficial de Git ni tiene relación con el proyecto Git. Git and the Git logo are either registered trademarks or trademarks of Software Freedom Conservancy, Inc., corporate home of the Git Project, in the United States and/or other countries.

## Para desarrolladores

- `npm install`, `npm start`: modo de desarrollo (la primera vez descarga Electron automáticamente)
- `npm test`: pruebas de las funciones principales
- `npm run test:ui`: pruebas que manejan la ventana real con el ratón (con `APP` se prueba una app ya empaquetada)
- `npm run test:random`: cambia archivos y usa funciones al azar, y comprueba que no desaparece contenido ni se bloquea nada
- `npm run docs`: sigue la guía en la ventana real en los 14 idiomas, vuelve a hacer las imágenes de los README y las guías y genera los PDF. Añade códigos de idioma para hacer solo algunos, por ejemplo `npm run docs -- en ja`
- Con `LIKE_WINDOWS=1`, las tres pruebas anteriores usan los valores predeterminados del Git incluido en la versión de Windows
- `npm run test:update`: actualiza de verdad una vez la app de Mac empaquetada (hay que empaquetarla antes)
- `npm run build`: hace las pruebas, empaqueta las versiones de Mac y Windows en `dist/`, comprueba que las dos contienen el mismo código y ejecuta una actualización automática (requiere un Mac con chip de Apple)
- Después de iniciarla una vez, en un Mac puedes hacer doble clic en `開啟測試版.command` para probar mientras editas. La app se actualiza cuando cambia el código y vuelve a la misma carpeta. Las carpetas que abras son reales, así que usa una de práctica

`src/core` contiene las operaciones de Git, la búsqueda y la actualización automática; `src/main`, las ventanas y las funciones del sistema; `src/renderer`, las pantallas. En `src/lang` están las traducciones, un archivo por idioma, con el original a la izquierda y la traducción a la derecha. Después de cambiarlas, ejecuta `npm test` para comprobar que no falta nada. Los archivos `full.js` de `core` y `renderer` son la parte adicional del modo Git completo. Las versiones de Mac y Windows comparten todo el código.
