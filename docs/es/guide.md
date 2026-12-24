# Guía de uso de Version Helper

[繁體中文](../guide.md) · [简体中文](../zh-CN/guide.md) · [English](../en/guide.md) · [日本語](../ja/guide.md) · [한국어](../ko/guide.md) · [Deutsch](../de/guide.md) · **Español** · [Français](../fr/guide.md) · [Italiano](../it/guide.md) · [Português (Brasil)](../pt-BR/guide.md) · [Русский](../ru/guide.md) · [Tiếng Việt](../vi/guide.md) · [ไทย](../th/guide.md) · [Bahasa Indonesia](../id/guide.md) <!-- languages -->

Esta guía es para quien usa Version Helper por primera vez. No hace falta saber programar ni conocer Git, y todo se hace con el ratón.

Los textos como **“Guardar esta versión”** son botones o rótulos que verás en la pantalla. En Windows, la pantalla es casi igual que en estas imágenes.

> **¿Solo quieres lo básico?** Lee los capítulos del 1 al 4 y ya podrás empezar. Deja el resto para cuando lo necesites.

1. [Para qué sirve](#1-para-qué-sirve)
2. [Instalación](#2-instalación)
3. [La primera vez](#3-la-primera-vez)
4. [El día a día](#4-el-día-a-día)
5. [Volver al pasado](#5-volver-al-pasado)
6. [Cuando algo sale mal](#6-cuando-algo-sale-mal)
7. [Probar otra forma de hacerlo](#7-probar-otra-forma-de-hacerlo)
8. [Copia de seguridad en la nube](#8-copia-de-seguridad-en-la-nube)
9. [Preguntas frecuentes](#9-preguntas-frecuentes)
10. [Todo en una página](#10-todo-en-una-página)

## 1. Para qué sirve

¿En tu carpeta también hay un “Informe”, un “Informe final”, un “Informe final 2” y un “Informe final de verdad”?

Con Version Helper basta con un solo archivo. Cada vez que termines una parte del trabajo, haz clic en **“Guardar esta versión”** y quedará guardado cómo estaba toda la carpeta. Si luego algo sale mal o cambias de idea, puedes volver atrás cuando quieras.

Es como un punto de guardado en un videojuego: una vez guardado, puedes probar lo que quieras sin miedo.

| Palabras que verás | Qué significan |
| --- | --- |
| Carpeta | El lugar donde tienes tus archivos. Version Helper se ocupa de todos los que hay dentro. |
| Versión, también llamada commit | Un punto de guardado: cómo estaba toda la carpeta en ese momento. |
| Rama (Branch) | Un camino aparte para el mismo contenido, donde puedes probar cosas con tranquilidad. No la necesitarás hasta el capítulo 7. |

**¿En qué se diferencia de guardar como siempre?** Cuando guardas en Word, solo queda el último estado. Cuando guardas una versión en Version Helper, quedan todos. Por eso hay que hacer las dos cosas: primero guarda en Word y después guarda una versión en Version Helper.

## 2. Instalación

Ve a la [página de descarga](https://github.com/boatman3132/version-helper-for-git/blob/main/docs/es/README.md#descarga) y descarga el instalador para tu ordenador.

### Mac

Necesitas un chip M1 o posterior y macOS 13 o posterior. Si no estás seguro, abre el menú Apple, arriba a la izquierda, y elige “Acerca de este Mac”. Si pone “Chip”, puedes usarlo. Si pone “Procesador”, por ahora ese Mac no es compatible.

1. Abre el archivo descargado y arrastra “Version Helper for Git” a “Aplicaciones”.
2. Ábrelo desde “Aplicaciones”. El Mac dirá que no se ha abierto la app. Haz clic en **“Aceptar”**, no en “Mover a la Papelera”.
3. Abre “Ajustes del Sistema”, entra en “Privacidad y seguridad”, baja hasta “Seguridad” y haz clic en **“Abrir igualmente”**. Si te vuelve a preguntar, haz clic otra vez en **“Abrir igualmente”** y escribe la contraseña de este Mac.

### Windows 10 u 11

1. Haz doble clic en el archivo descargado. La app se instala y se abre sola. Si el navegador avisa de que el archivo no se descarga con frecuencia, elige conservarlo.
2. Si aparece una pantalla azul de protección, haz clic en **“Más información”** y después en **“Ejecutar de todas formas”**. Si no aparece **“Ejecutar de todas formas”**, la configuración de ese ordenador no lo permite y por ahora no se puede instalar.

> **¿Por qué sale un aviso de seguridad?** Solo se abre sin avisos el software que ha pagado una firma de Apple y Microsoft. Esta versión de prueba gratuita todavía no está firmada, así que hay que hacer esto cada vez que la instales. Descárgala solo desde la página indicada arriba.

## 3. La primera vez

Prueba primero con una carpeta de práctica. Cuando te acostumbres, úsalo con tus archivos importantes.

### Paso 1: elegir una carpeta

Abre Version Helper y haz clic en **“Elegir carpeta”**, o arrastra una carpeta a la ventana.

<img src="guide/start.webp" width="760" alt="La pantalla de inicio, con “Elegir carpeta” en el centro">

> Elige una carpeta que contenga un solo proyecto, como el folleto de un viaje. No elijas toda la carpeta “Documentos” ni el “Escritorio”.

### Paso 2: empezar

Haz clic en **“Empezar”**. Este paso no cambia ninguno de tus archivos.

<img src="guide/begin.webp" width="405" alt="La pregunta de si quieres empezar, con “Empezar” abajo a la derecha">

### Paso 3: guardar la primera versión

Ahora verás esta pantalla. Sigue los números de la imagen:

<img src="guide/first.webp" width="760" alt="La pantalla para guardar una versión, con la lista de archivos, el cuadro de descripción y “Guardar esta versión” señalados">

- ① Aquí aparecen todos los archivos de la carpeta, ya marcados.
- ② Escribe una descripción corta. También puedes dejarla vacía y se rellenará sola.
- ③ Haz clic en **“Guardar esta versión”**.

La primera vez se te pedirá tu nombre, para que quede constancia de quién guardó cada versión. El correo electrónico puedes dejarlo vacío. Haz clic en **“Aceptar”** y listo. No se te volverá a preguntar, y podrás cambiar el nombre en **“Ajustes”**.

Ya tienes tu primer punto de guardado.

## 4. El día a día

Cada vez son solo tres cosas:

1. Abre un archivo como siempre, cámbialo y guárdalo.
2. Vuelve a Version Helper. Los archivos que has cambiado aparecen solos.
3. Escribe una descripción corta y haz clic en **“Guardar esta versión”**.

<img src="guide/save.webp" width="760" alt="La pantalla después de cambiar archivos, con los archivos cambiados, los cambios, el cuadro de descripción y “Guardar esta versión” señalados">

- ① Los archivos que has cambiado. Desmarca los que no quieras incluir esta vez.
- ② Qué ha cambiado. En verde, lo añadido; en rojo, lo eliminado.
- ③ Describe lo que has cambiado. Si está claro, luego será más fácil encontrar la versión.
- ④ Haz clic aquí y tendrás un nuevo punto de guardado. Si has desmarcado algún archivo, el botón dirá algo como **“Guardar 1 archivo seleccionado”**. Haz clic igualmente.

**También puedes ver qué ha cambiado en Word, Excel y PDF.** En los archivos de Word se marcan las palabras cambiadas:

<img src="guide/word.webp" width="464" alt="Cambios en propuesta.docx: el precio pasó de 5650 NT$ a 5450 NT$ y se añadió un párrafo sobre la inscripción">

En los archivos de Excel se marcan las celdas cambiadas. Las celdas grises no las has cambiado tú: son resultados de fórmulas que han cambiado como consecuencia:

<img src="guide/excel.webp" width="464" alt="Cambios en presupuesto.xlsx: el precio del alojamiento pasó de 3600 a 3200 y se añadió una fila para el seguro">

En los PDF también se marcan las palabras cambiadas y se indica la página:

<img src="guide/pdf.webp" width="464" alt="Cambios en la página 2 de información.pdf: la hora de encuentro pasó de las 7:30 a las 7:10 y se añadió que hay que traer la tarjeta sanitaria">

Solo se comparan el texto y los números. Si únicamente has cambiado el tipo de letra, los colores o el diseño, verás **“El texto no ha cambiado”**.

Si añades una página al principio de un Word o un PDF, se desplazan todos los números de página del índice. Si añades una referencia, un [3] posterior pasa a ser [4]. Esos números no los has cambiado tú, así que no se marcan uno por uno: solo verás una línea arriba del todo, como **“Se han desplazado 5 números de página del índice.”**

En algunos archivos todavía no se puede ver qué ha cambiado, pero también se guardan completos: los .doc y .xls antiguos, los archivos con contraseña y los PDF hechos con un escáner o con fotos (cada página es una sola imagen, sin texto).

**¿Cuándo conviene guardar una versión?** Al terminar una parte, antes de un cambio grande, antes de entregar el trabajo a alguien y al acabar el día. No pasa nada por guardar de más.

**¿Tiene que estar siempre abierto?** No. Ábrelo cuando quieras guardar una versión. Haz clic en tu carpeta en **“Recientes”** y volverás a ella.

## 5. Volver al pasado

Haz clic en **“Historial”**, a la izquierda. Ahí están todas las versiones guardadas, con la más reciente arriba. Haz clic en una versión y verás a la derecha qué archivos cambió. Haz clic en el nombre de un archivo para ver los cambios:

<img src="guide/history.webp" width="760" alt="La pantalla del historial, con “Ir a esta versión” y “Guardar una copia” señalados">

- Para ver cómo estaba toda la carpeta entonces, haz clic en ① **“Ir a esta versión”**.
- Para recuperar un solo archivo, haz clic primero en su nombre y después en ② **“Guardar una copia”**. El archivo de entonces se guarda aparte y el actual no cambia.

> **Antes de ir a otra versión**, guarda y cierra los archivos que estés editando. Si hay cambios que aún no has guardado como versión, Version Helper te preguntará primero qué quieres hacer con ellos.

### Una vez allí, decide qué hacer

Toda la carpeta vuelve temporalmente a como estaba. Abre los archivos y míralos con calma. Cuando termines, elige una de estas tres opciones:

<img src="guide/travel.webp" width="760" alt="La pantalla después de ir a una versión anterior, con “Volver a la más reciente”, “Restaurar esta versión” y “Crear rama desde aquí” señalados">

| Lo que quieres | Haz clic en | Qué pasa |
| --- | --- | --- |
| Ya lo has visto y quieres volver al presente | ① **“Volver a la más reciente”** | La carpeta vuelve a su estado más reciente. |
| Volver a usar el contenido de entonces | ② **“Restaurar esta versión”** | La carpeta recibe el contenido de entonces y se guarda como una versión nueva. |
| Empezar algo aparte desde ahí | ③ **“Crear rama desde aquí”** | Tendrás un camino nuevo y el contenido original no se verá afectado. En el capítulo 7 se explican las ramas. |

Con ninguna de las tres se pierden las versiones posteriores, así que puedes probar sin miedo.

### Encontrar la versión que buscas

Aunque tengas muchas versiones, no hace falta recorrerlas una a una. En el historial, escribe en el cuadro de búsqueda ① una palabra que recuerdes y aparecerán las versiones que coinciden. Haz clic en una ② y a la derecha se abrirá el archivo con la palabra marcada:

<img src="guide/find.webp" width="760" alt="Búsqueda de “Taroko”, con el cuadro de búsqueda y una versión encontrada señalados">

- **¿Qué se puede buscar?** Etiquetas, descripciones, nombres de archivos, quién guardó la versión y el texto añadido o eliminado en cada una, incluido el de los archivos de Word, Excel y PDF.
- **¿Solo recuerdas la fecha?** Escribe “24/12”, “diciembre” o “la semana pasada”.
- **¿Demasiados resultados?** Deja un espacio y escribe otra palabra. Solo aparecerán las versiones que coincidan con todo.

Las imágenes, los PDF escaneados, las presentaciones y los .doc y .xls antiguos se buscan por el nombre del archivo.

### Poner etiquetas a las versiones importantes

Una etiqueta (Tag) es como un marcapáginas: te permite reconocer una versión importante de un vistazo. Después de guardar, haz clic en la primera versión del historial y luego en ① **“Añadir etiqueta”**. Escribe un nombre, como “para-la-profesora”, y vuelve a hacer clic en **“Añadir etiqueta”**.

<img src="guide/tag.webp" width="307" alt="Una versión con etiqueta, con “Añadir etiqueta” y “Eliminar”, a la derecha de la etiqueta, señalados">

Para etiquetar una versión anterior, haz clic primero en **“Ir a esta versión”** y aparecerá **“Añadir etiqueta”**.

Más adelante podrás encontrarla escribiendo el nombre de la etiqueta en el cuadro de búsqueda o eligiendo **“Versiones con etiqueta”** en **“Mostrar”**.

Si ya no necesitas una etiqueta, haz clic en ② **“Eliminar”**. Solo se quita la etiqueta; la versión y tus archivos no cambian.

## 6. Cuando algo sale mal

Antes de cada uno de estos pasos, Version Helper te pide confirmación, así que no te preocupes por si te equivocas de botón.

### Has estropeado un archivo y quieres dejarlo como lo guardaste

Haz clic en **“Guardar versiones”**, a la izquierda. A la derecha de ese archivo, haz clic en ① **“⋯”** y después en ② **“Descartar los cambios de este archivo…”**.

<img src="guide/undo.webp" width="443" alt="El menú que se abre con “⋯” a la derecha de un archivo, con “Descartar los cambios de este archivo…”">

El contenido descartado va primero a la Papelera, así que puedes recuperarlo si cambias de idea.

### Has eliminado un archivo sin querer

Se hace igual. El archivo eliminado aparece con la marca **“Eliminado”**. Haz clic en **“⋯”**, después en **“Descartar los cambios de este archivo…”**, y el archivo volverá.

### La versión que acabas de guardar está mal

Haz clic en **“Historial”**, a la izquierda, en la primera versión y después en **“Deshacer este guardado”**. El contenido de tus archivos se conserva. Corrige lo que haga falta y vuelve a guardar.

Una versión que ya se ha sincronizado con la nube no se puede deshacer así. En ese caso, ve a la versión anterior como se explica en el capítulo 5 y haz clic en **“Restaurar esta versión”**.

## 7. Probar otra forma de hacerlo

Si quieres probar otra redacción sin desordenar lo que ya tienes, crea una rama (Branch).

Imagina una bifurcación. El camino original se llama main. Cambies lo que cambies en el otro camino, main sigue igual. Si sale bien, te traes el resultado; si no te convence, vuelves a main.

### Crear una rama

Haz clic en **“Rama nueva”**, arriba a la derecha, escribe un nombre y haz clic en **“Crear y cambiar a ella”**.

<img src="guide/branch.webp" width="405" alt="La ventana de rama nueva, con el nombre de la rama y “Crear y cambiar a ella” señalados">

Después, edita tus archivos y guarda versiones como siempre.

### Cambiar de camino

Haz clic en **“Ramas”**, a la izquierda, y después en **“Cambiar”** (Switch) en la rama a la que quieras ir.

Los archivos de la carpeta pasan a tener el contenido de esa rama. Si parece que ha desaparecido algo que acabas de escribir, mira qué rama aparece en **“Rama actual”**, en la parte de arriba. Al volver a ella, aparecerá de nuevo.

### ¿Te gusta el resultado? Fusiónalo

Haz clic en **“Ramas”**, a la izquierda:

<img src="guide/merge.webp" width="760" alt="La pantalla de ramas, con la dirección de la fusión y “Fusionar” señalados">

- ① Comprueba la dirección: el trabajo de la rama nueva pasa a main.
- ② Haz clic en **“Fusionar”** (Merge).

### Los dos lados han cambiado el mismo sitio

En ese caso, Version Helper te pregunta con cuál quieres quedarte:

<img src="guide/conflict.webp" width="760" alt="La pantalla para elegir con qué contenido quedarse, con los dos contenidos, “Aplicar lo elegido” y “Terminar la fusión” señalados">

- ① Haz clic en el que quieras conservar.
- ② Haz clic en **“Aplicar lo elegido”**.
- ③ Haz clic en **“Terminar la fusión”**.

Si no sabes cuál elegir, haz clic en **“Cancelar la fusión y volver a como estaba”**. El contenido de los dos lados seguirá ahí.

## 8. Copia de seguridad en la nube

Este capítulo puedes dejarlo para cuando quieras. Con una copia de seguridad, aunque se estropee el ordenador, podrás recuperar tus archivos y todas las versiones.

1. Crea una cuenta gratuita en [GitHub](https://github.com/signup).
2. Haz clic en **“Copia en la nube”**, a la izquierda, y después en **“Hacer copia con GitHub”**.
3. Escribe un nombre con letras inglesas, sin tildes ni eñes, y haz clic en **“Crear y subir”**. Después inicia sesión en GitHub en el navegador que se abre.

<img src="guide/cloud.webp" width="760" alt="La pantalla de copia en la nube, con “Hacer copia con GitHub” señalado">

A partir de entonces, cuando guardes una versión o añadas o elimines una etiqueta, haz clic en **“Sincronizar”**, arriba a la derecha, para actualizar la nube.

> **¿Pueden verlo otras personas?** No, salvo que marques **“Hacerlo público para todos”**. Si lo haces público, otras personas podrán ver todas las versiones anteriores y también los nombres y correos electrónicos que hayas escrito.

**Seguir en otro ordenador:** instala Version Helper en el ordenador nuevo, haz clic en **“Descargar un proyecto de la nube”** y pega la dirección de tu proyecto. Si hace falta, se te pedirá que inicies sesión en GitHub. La dirección aparece en **“Copia en la nube”**, en el ordenador original.

## 9. Preguntas frecuentes

### ¿Se envían mis archivos a internet?

No. Tu contenido solo se sube si configuras tú mismo una copia en la nube. La app consulta en internet si hay una versión nueva, pero solo lee los datos de la versión y nunca envía los tuyos.

### ¿Cómo actualizo a una versión nueva?

Cuando hay una versión nueva, la app te pregunta al abrirla:

<img src="guide/update.webp" width="405" alt="El aviso de una versión nueva, con la casilla de actualización automática y el botón “Actualizar” señalados">

Haz clic en ② **“Actualizar”**. Puedes seguir trabajando mientras se descarga. Cuando esté lista, haz clic en **“Reiniciar y actualizar”** para pasar a la versión nueva. Tus archivos, versiones y ajustes no cambian.

Si no quieres que te pregunte cada vez, marca ① antes de hacer clic en ② y la app se actualizará sola en adelante. Para cambiarlo, o para buscar una versión nueva al momento, ve a **“Actualizaciones”**, al final de **“Ajustes”**.

Después de actualizar en un Mac, puede que te vuelva a preguntar si la app puede usar carpetas como “Documentos”. Permítelo.

### ¿Qué archivos puedo usar?

Todos. En los archivos de texto, las imágenes, Word, Excel y PDF puedes ver los cambios directamente en la app. Los demás archivos también se guardan completos. Los archivos muy grandes, como los vídeos, son menos adecuados, porque cada cambio vuelve a ocupar el mismo espacio. Además, los archivos de más de 100 MB no se pueden copiar en GitHub.

### ¿Puedo cambiar el nombre de la carpeta, moverla o copiarla a una memoria USB?

Sí, todas las versiones van con ella. Después, solo tienes que volver a elegir la carpeta. Las versiones se guardan dentro de ella, en una carpeta oculta llamada “.git”. No la elimines.

### ¿Puedo tenerla en iCloud, OneDrive o Dropbox?

Mejor no, sobre todo si la usas en dos ordenadores. Esos servicios mueven archivos por su cuenta y a veces dañan el historial de versiones. Para hacer una copia, usa el método del capítulo 8.

### He escrito mal mi nombre. ¿Puedo cambiarlo?

Sí. Haz clic en **“Ajustes”**, abajo a la izquierda, cambia **“Tu nombre”** y haz clic en **“Aplicar”**. Las versiones que guardes a partir de ahora llevarán el nombre nuevo. Las anteriores no cambian.

Si solo está mal la versión más reciente, retírala con **“Deshacer este guardado”**, como en el capítulo 6, y vuelve a guardarla. Entonces llevará el nombre nuevo.

### ¿Puedo usar otro idioma?

Sí: chino tradicional, chino simplificado, inglés, japonés, coreano, alemán, español, francés, italiano, portugués (Brasil), ruso, vietnamita, tailandés e indonesio. Haz clic en **“Ajustes”**, abajo a la izquierda, elige uno en **“Idioma”**, arriba del todo, y haz clic en **“Aplicar”**. La pantalla cambia al instante. Si aún no has elegido una carpeta, también puedes cambiarlo en la parte de abajo de la pantalla de inicio.

Solo cambia el texto de la pantalla. Tus archivos, tus etiquetas y las descripciones que hayas escrito siguen igual. Esta guía está disponible en los mismos idiomas: los enlaces están al principio de la versión web.

### ¿Qué es “Modo Git completo”?

Es para quien ya conoce Git y añade muchas funciones avanzadas. Si de repente la pantalla se ve complicada, haz clic en **“Ajustes”**, abajo a la izquierda, elige **“Modo sencillo”** y haz clic en **“Aplicar”** para volver a como estaba. Tus archivos no se ven afectados.

### ¿Y si ya no quiero usarlo?

Desinstala la app. Todos tus archivos se quedan donde están.

### ¿A quién pido ayuda?

Cuéntanos en la [página de incidencias](https://github.com/boatman3132/version-helper-for-git/issues) qué hiciste y qué mensaje viste (necesitas una cuenta de GitHub).

## 10. Todo en una página

| Quiero | Dónde | Haz clic en | En Git |
| --- | --- | --- | --- |
| Guardar cómo está todo ahora | Guardar versiones | **“Guardar esta versión”** | Commit |
| Ver cómo estaba antes | Historial | **“Ir a esta versión”** | Checkout |
| Volver al presente | El aviso amarillo de arriba | **“Volver a la más reciente”** | Switch |
| Volver a usar contenido anterior | Historial, tras ir a esa versión | **“Restaurar esta versión”** | Restore |
| Empezar aparte desde una versión antigua | Historial, tras ir a esa versión | **“Crear rama desde aquí”** | Branch |
| Recuperar un solo archivo antiguo | Historial, tras hacer clic en su nombre | **“Guardar una copia”** | Show |
| Recuperar un archivo estropeado o eliminado | Guardar versiones, ⋯ a la derecha del archivo | **“Descartar los cambios de este archivo…”** | Restore |
| Deshacer la versión que acabo de guardar | Historial, la primera versión | **“Deshacer este guardado”** | Undo |
| Encontrar una versión | Historial | El cuadro de búsqueda de arriba | Log |
| Poner nombre a una versión importante | Historial | **“Añadir etiqueta”** | Tag |
| Quitar una etiqueta | Historial, a la derecha de la etiqueta | **“Eliminar”** | Tag |
| Abrir un camino para probar otra cosa | Arriba a la derecha | **“Rama nueva”** | Branch |
| Cambiar de camino | Ramas | **“Cambiar”** | Switch |
| Traer el resultado | Ramas | **“Fusionar”** | Merge |
| Actualizar la copia en la nube | Arriba a la derecha | **“Sincronizar”** | Sync |
| Cambiar mi nombre o el idioma | Abajo a la izquierda | **“Ajustes”** | Config |
