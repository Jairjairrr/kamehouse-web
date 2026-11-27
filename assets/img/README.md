# Imágenes

Esta carpeta contiene los archivos de imagen que usa el sitio.

| Archivo | Dónde se usa | Qué poner en su lugar |
| --- | --- | --- |
| `logo.png` | Favicon (la cabecera y el pie de página ya usan el emblema 3D blanco) | Logo real de Kamehouse. Versión optimizada a 512 × 512 px a partir del archivo enviado. Si quieres cambiarlo, conserva el mismo nombre. |
| `kame-mark-white.svg` | Emblema de la cabecera y del pie de página, junto a “Kamehouse · Artes Marciales” | El mismo trazo del kanji del emblema rojo del hero, pero en seis capas blanco → gris para dar grosor 3D. La capa frontal lleva un delineado gris para que se aprecien los huecos a 42 px. No lleva fondo, sombra ni desenfoque. |
| `hero-background.jpg` | Fondo del hero en la portada | Foto HD del torii enviada por ti (1672 × 941 px, JPEG 206 KB). Centrada y a todo lo ancho; termina donde empieza la sección blanca. |
| `photo-placeholder.svg` | Disciplinas y equipo | Se reutiliza en esas tarjetas hasta que tengas fotos reales. La galería ya usa fotos del equipo, no este placeholder. |
| `equipo-01.jpg` | Galería · El equipo | Foto del equipo enviada por ti, convertida a JPEG (1280 × 721 px, 170 KB). |
| `equipo-02.jpg` | Galería · Cabecillas | Segunda foto del equipo enviada por ti, convertida a JPEG (1600 × 858 px, 273 KB). |
| `director-danny.jpg` | Equipo · Daniel Albuja | Foto del chico enviada por ti, recortada a 3:4 y optimizada (560 × 747 px, 82 KB). |
| `profesora-andrea.jpg` | Equipo · Andrea Cornejo | Foto de tu hermana enviada por ti, optimizada a JPEG (896 × 1195 px, 116 KB). |
| `fekb-logo.png` | Insignia “Acreditados por FEKB” en el hero del inicio | Logo de la FEKB enviado por ti, con fondo gris convertido a transparente y recortado (329 × 324 px). El logo se muestra sin alterar colores ni proporciones; la profundidad 3D se hace con copias detrás en CSS. El emblema rojo del hero no se ha modificado. |
| `kickboxing-model-3d.png` | Tarjeta de Kickboxing en Inicio y Disciplinas | Modelo 3D original enviado por ti (592 × 552 px), sin pintar. Es el estado base al que se volvió para decidir después cómo decorarlo. |
| `kickboxing-uniform-3d.png` | Sin uso por ahora | Versión pintada a mano con la paleta negra/roja/blanca. Se conserva guardada por si se retoma más adelante. |

## Consejos

- Usa fotos reales del dojo: entrenamientos, profesores, alumnos y el espacio. La gente decide si se apunta viendo caras reales, no ilustraciones.
- Nombres descriptivos: `clase-kickboxing.jpg`, `profesora-laura.jpg`, `dojo-principal.jpg`.
- El emblema 3D rojo del hero no es un archivo: está dibujado en SVG dentro de `index.html` (busca `kame-mark`). Es el trazo del kanji del centro del logo enviado, sin las letras exteriores y con los agujeros (contadores) del caracter original; para cambiar la forma o el rojo, edita el `<symbol>` y los colores de las seis capas.
- Tamaño recomendado: 1200 × 800 px para tarjetas. Comprime con https://squoosh.app antes de subirlas.
- Mantén el mismo nombre de archivo si quieres evitar tocar el HTML.
- Los datos de contacto y horarios son placeholders: busca `placeholder`, `example` y `000` en los HTML para reemplazarlos.
