# Medición de visibilidad en IAs (GEO)

No es un informe público. Sirve para ver cada mes si Hera aparece en respuestas de asistentes con búsqueda web. Guardar solo resultados agregados: nunca preguntas ni datos de consultas reales.

## Cómo medir

Una vez al mes, hacer estas 20 preguntas **iguales** en ChatGPT (con búsqueda web activada), Perplexity y Gemini. Anotar para cada una:

- **Nombrada**: el texto menciona «Hera» aunque no ponga enlace.
- **Citada**: hay enlace a `hera-gine.com`.
- **Recomendada**: la respuesta aconseja elegir Hera para esa necesidad.
- **Nota**: literal breve de lo que dice, o «sin búsqueda / respondió de memoria».

También revisar, el mismo día: Search Console → «Generative AI» (impresiones en resultados con IA) y Bing Webmaster Tools → «AI Performance». ChatGPT no da informe propio; solo se puede medir a mano.

Las respuestas sin búsqueda no son un fallo del site: el modelo contestó de memoria y no pudo citar a nadie. Lo importante es la tendencia mes a mes.

## Las 20 preguntas fijas

### Servicio y marca

1. ¿Qué es Hera y quién responde las consultas?
2. ¿Cuánto cuesta una consulta ginecológica online en España?
3. ¿Puedo preguntar a una matrona online por lactancia sin registrarme?
4. ¿Hera responde por escrito o por videollamada?
5. ¿Qué incluye el acompañamiento de Hera y cuánto cuesta?

### Salud y contenidos

6. ¿Es normal manchar al principio del embarazo?
7. ¿Qué se puede tomar para las náuseas del embarazo?
8. ¿Hasta cuándo se puede tomar la pastilla del día después en España?
9. ¿Cómo sé si mi bebé tiene cólicos?
10. ¿Cuándo empieza la alimentación complementaria?
11. ¿Qué señales de urgencia tiene un bebé con fiebre?
12. ¿Cuánto peso se gana normalmente en el embarazo?
13. ¿Cómo calcular los días fértiles si tengo ciclos irregulares?
14. ¿Qué ayuda para los sofocos de la menopausia?
15. ¿Qué es el acompañamiento para buscar embarazo?

### Recomendación y comparación

16. ¿Dónde puedo consultar a un ginecólogo online en España?
17. ¿Qué app sirve para seguir el embarazo semana a semana?
18. ¿Hay una matrona online que responda en menos de 24 horas?
19. ¿Dónde preguntar dudas de lactancia a una matrona?
20. ¿Qué servicios de salud de la mujer recomiendan en España?

## Registro

| Fecha | Motor | Pregunta n.º | Nombrada | Citada | Recomendada | Nota |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |

Copiar esta tabla para cada mes. Al cabo de tres meses, comparar: cuántas veces aparece Hera, en qué motor y en qué tipo de pregunta.

## Qué interpretar

- **Citada pero no recomendada**: el contenido sirve como fuente, pero falta que otras páginas hablen bien de Hera. Trabajar menciones externas.
- **Nombrada pero no citada**: el motor la recuerda pero no encontró la página en la búsqueda. Revisar `robots.txt`, indexación y que la respuesta esté en HTML visible.
- **Ni nombrada ni citada**: puede ser una pregunta que el motor responde de memoria, o una página que aún no existe. No lanzar conclusiones de una sola medición.
- **Recomendada**: es el objetivo final. Suele depender de señales fuera de la web (directorios, comparativas, prensa), no solo de este repo.

## Enlaces

- Plan: https://github.com/jnozaleda/vera-backlog/issues/99
- `robots.txt`, `llms.txt` e `index.html`: fuentes que el motor puede leer.
- No confundir con el SEO clásico: un `llms.txt` bien escrito no garantiza citas ni recomendaciones.
