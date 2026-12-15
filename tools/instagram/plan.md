# Plan operativo de Instagram · @heragine

**Pausa.** La presentación ya se publicó, según Noza. La siguiente pieza es [El viaje de un óvulo](reels/Hera-Documental-Acustico.mp4) con [su pie](reels/dentro-de-ti-01.txt). Después va [¿Cómo sé si estoy ovulando?](03-ovulacion/), con las siete láminas en orden 01–07 y [este texto](03-ovulacion/Texto-Instagram.txt). Ninguna tiene autorización de envío registrada.

El Reel 01 original se retiró por recorte. Para la nueva versión usar el MP4 actualizado y la [portada vertical v2](reels/dentro-de-ti-01-portada.jpg). Aplicar la [guía de encuadre y revisión](reels/guia-reels.md) antes de aprobar cualquier Reel.

## Qué consultar

[cola.json](cola.json) es la única fuente de orden, fechas, estado, autorizaciones y archivos. Las rutas se resuelven desde esta carpeta. El orden de la cuadrícula, las chinchetas, los números de los episodios, las carpetas de Drive y los números de lote no determinan el turno. Si la tabla y la cola difieren, detenerse y reconciliarlas.

## Secuencia de lanzamiento

Propuesta de las 12 primeras publicaciones de la simulación. S1 es la semana de la presentación. Los turnos son relativos y se cuentan en hora de Madrid. La fecha real de la primera publicación no consta. No deducir fechas absolutas del registro de Git ni de los ejemplos de pruebas.

| Orden | Turno propuesto | Pieza | Formato | Revisión |
|---|---|---|---|---|
| 01 | Ya publicada | Esto es Hera | carrusel | Equipo |
| 02 | S1 · miércoles | El viaje de un óvulo | reel | Gonzalo |
| 03 | S1 · viernes | ¿Cómo sé si estoy ovulando? | carrusel | Gonzalo |
| 04 | S1 · domingo | ¿Todos los ciclos duran 28 días? | reel | Gonzalo |
| 05 | S2 · lunes | Las personas detrás de Hera | carrusel | Equipo |
| 06 | S2 · miércoles | Cuando el espermatozoide encuentra al óvulo | reel | Gonzalo |
| 07 | S2 · viernes | ¿Cuándo hacerme un test de embarazo? | carrusel | Gonzalo |
| 08 | S2 · domingo | Otra vez un test negativo | foto | Equipo |
| 09 | S3 · lunes | ¿Puedo quedarme embarazada con la regla? | reel | Gonzalo |
| 10 | S3 · miércoles | La implantación | reel | Gonzalo |
| 11 | S3 · viernes | ¿Es normal sangrar al inicio del embarazo? | carrusel | Gonzalo |
| 12 | S3 · domingo | Cinco preguntas para tu primera visita a la matrona | reel | Marina |

La [04](04-ciclos/) tiene vídeo, portada vertical y pie en revisión. El contenido de 05 a 12 tiene [portadas de referencia](perfil/Portadas/) y aún necesita materiales finales en la cola. Las ideas posteriores sobre cómo consultar en Hera, dolor menstrual y cuándo consultar por el dolor quedan en reserva. Las Stories y las colaboraciones quedan fuera de esta cola. Fijar presentación, equipo y primer documental es una propuesta independiente de su publicación.

## Conflictos detectados el 14 de diciembre de 2026

- **Orden.** El [plan de nueve piezas](lote-1-historico.md) ponía jamón en tercer lugar. En esta sesión se aprobó y produjo ovulación para ese puesto. El antiguo 03 es sofocos. El 05 antiguo puede servir como material para el equipo, previa comparación con la propuesta actual. Conservar los demás temas como reserva. No enviar el lote antiguo en paralelo.
- **Ritmo y público.** La [estrategia](estrategia.md) plantea lunes, miércoles y viernes, un documental quincenal y prioridad a bebé. La simulación plantea cuatro publicaciones por semana y concentra tres documentales en fertilidad y embarazo. El piloto propuesto no cubre bebé ni menopausia. Confirmar con Noza el ritmo, el reparto y el uso de fotos y Reels cortos antes de activar. La estrategia sigue siendo la referencia para el objetivo de altas gratuitas y la medición por `https://hera-gine.com/?via=ig_hera`.
- **Pies de publicación.** El texto del Reel promete respuesta inmediata. Verificar a qué servicio se refiere. El pie de ovulación incluye un emoji, invita a escribir y carece del aviso general y de la invitación al correo semanal. Se han conservado los originales. Resolver los puntos pendientes con Noza y el revisor antes de autorizar.
- **Continuidad.** El primer Reel anuncia el encuentro. El episodio 02 es el sexto puesto del piloto. Falta producirlo y revisarlo. La tarea de producción anterior lo sitúa en la tercera semana. No convertir una portada en un episodio ni confundir una tarea de producción con una orden de envío.
- **Conexión.** Verificar la cuenta profesional y el estado real de la integración antes de activar. La tarea anterior de conexión sigue abierta. Contrastar con Instagram las publicaciones manuales y programadas, incluida la presentación. Guardar solo identificadores públicos en el repositorio.

## Procedimiento para otra sesión

1. Leer la última versión de `main`. Ejecutar desde la raíz `python3 tools/instagram/cola.py --lista` para revisar materiales y `python3 tools/instagram/cola.py` para consultar la siguiente pieza. Requiere Python 3.9 o posterior. El script no envía ni programa nada.
2. Confirmar calendario y hora con Noza. Registrar en `fecha` el instante de salida en ISO 8601 con desfase de Madrid y precisión de minutos. Un valor nulo nunca permite enviar. La cola solo considera la primera pieza no publicada. Nunca saltar huecos, reintentar a ciegas ni acumular publicaciones vencidas.
3. Pasar de `pendiente` a `revision` al completar medios y pie. Resolver `pendientes`. La persona indicada en `revisa` valida la versión final. Solo tras esa revisión registrar su huella de `--lista` en `revision_sha256`. Solo tras el «publica» explícito de Noza para esa pieza y fecha registrar la misma huella en `publica_sha256` y cambiar a `aprobada`. Las huellas identifican versiones, no demuestran consentimiento. Conservar la evidencia en el canal privado de aprobación. Cualquier cambio de fecha, materiales o pie exige actualizar la revisión y el permiso antes del envío.
4. Activar `activo` únicamente con calendario confirmado, cuenta verificada y proceso de envío configurado. Consultar cada minuto si se usa este modo de ejecución. Error, `esperar` o `fin` significan cero envíos. La única acción candidata es `verificar_en_instagram` durante el minuto previsto. Verificar cuenta, permisos y ausencia de duplicados en la plataforma. Confirmar accesibilidad de los archivos con el proveedor elegido. El JSON enumera archivos locales, no enlaces de subida de una API.
5. Antes de enviar, reservar la pieza en `main` como `en_envio` mediante actualización condicional sobre el commit leído. Si otro proceso ha actualizado la rama, abortar y releer. Usar la cuenta y el ID estable como clave de idempotencia. No enviar si no se ha podido reservar. Si ya hay programación externa, registrar `programada` y reconciliarla sin un segundo envío.
6. Tras comprobar el resultado, guardar `instagram_id`, enlace y hora real y marcar `publicada`. Si el resultado es incierto, mantener `en_envio` hasta verificarlo en Instagram. No guardar tokens ni claves en el repositorio público.

Pruebas locales desde la raíz con `python3 -B tools/instagram/test_cola.py`. Las horas de prueba son ficticias.
