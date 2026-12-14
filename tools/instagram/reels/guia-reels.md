# Guía de encuadre y revisión de Reels de Hera

Aplicar a todas las series de vídeo, incluidas «Dentro de ti» y «Verdadero o falso». Mantener la [identidad visual](../perfil/) y la [dirección sonora](identidad-sonora.md). Esta guía recoge criterios internos de Hera. Instagram puede presentar otras vistas según el dispositivo.

## Componer en vertical

Entregar un MP4 vertical de 1080 × 1920 y una portada vertical independiente con el mismo encuadre seguro. Mantener la imagen a sangre. Componer desde el principio para que el centro se entienda por sí solo.

| Vista de prueba | Tamaño | Filas visibles desde arriba, empezando en 0 |
|---|---|---|
| 9:16 | 1080 × 1920 | 0–1919 |
| 4:5 centrado | 1080 × 1350 | 285–1634 |
| 1:1 centrado | 1080 × 1080 | 420–1499 |

El primer Reel se retiró porque la vista cuadrada cortaba «un óvulo». Como margen de trabajo, colocar el texto esencial, el logotipo, la numeración, los rótulos y la llamada final entre x = 90–920 e y = 470–1410. Medir las letras completas y sus movimientos de entrada y salida. Mantener libre el lateral derecho para los controles. Si hay demasiado texto, dividir la escena.

## Antes de entregar

1. Revisar la portada por separado y reproducir el MP4 exportado. Comprobar el primer fotograma, las transiciones, los rótulos en movimiento, el cierre y el audio.
2. Generar vistas de los tres formatos y abrirlas al tamaño de un móvil. Si algo esencial queda fuera o se solapa, corregir la composición y repetir. Un cambio de portada por sí solo no corrige el vídeo.
3. Revisar también el borrador en la cuenta de destino, con los controles y el pie visibles, antes de publicar. Las simulaciones locales no reproducen la interfaz real.
4. Vincular en [cola.json](../cola.json) el MP4 y la portada vertical definitivos. Las imágenes de perfil son maquetas. Si cambia un archivo, renovar las validaciones conforme al [plan](../plan.md). Nunca enviar las hojas de prueba como carruseles.

## Repetir la simulación

Desde esta carpeta, con Python 3, FFmpeg y ffprobe instalados, ejecutar el ejemplo. Para otro Reel, cambiar las rutas, el directorio de salida y los segundos según sus escenas. Sin el argumento opcional se toman ocho muestras uniformes. La herramienta genera vistas de inspección, no decide si los textos son legibles.

```sh
python3 recortes.py Hera-Documental-Acustico.mp4 dentro-de-ti-01-portada.jpg revision-01 --segundos 0 5 9 15 20 25 28 33 38 39.9
```

## Dentro de ti · 01 · El viaje de un óvulo

[MP4 v2](Hera-Documental-Acustico.mp4) · [Portada v2](dentro-de-ti-01-portada.jpg) · [Pie](dentro-de-ti-01.txt)

La primera celda de cada hoja es la portada. Las siguientes muestran el MP4 por orden de reproducción.

[Vertical 9:16](revision-01/9x16.jpg) · [Recorte 4:5](revision-01/4x5.jpg) · [Recorte cuadrado 1:1](revision-01/1x1.jpg)
