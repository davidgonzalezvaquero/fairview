# Plan: Improvements v3 + reunión 2026-12-14

**Fuentes**: Confluence [Improvements v3](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/22085636/Improvements+v3) (Leo, 2026-12-14; capturas en el scratchpad, se copiarán a `docs/wireframes/v4/`) y reunión del 2026-12-14 (mensajes del usuario).
**Complejidad**: Media-alta (lo que más pesa: sample data, la tarjeta del punto 00 y la referencia de empresa).
**Estado**: decisiones en curso; no se ha escrito código.

## Decisiones tomadas (registrar en `docs/DECISIONS.md` al implementar)

### Improvements v3 (Leo)
| # | Decisión | Fuente |
|---|---|---|
| 01 | `Themes over time` → `Recommended focus areas`: **solo cambia el título**; el contenido (temas Rising/Falling de Rovo) se queda igual | Usuario, 2026-12-14 |
| 03 | `Teams over time` → `Teams vs. Company Average`. La referencia de cada celda se calcula **sobre toda la empresa para todos los roles**, no sobre el alcance del que mira (hoy `aggregateAcrossReviews.ts:106`) | Usuario, 2026-12-14 |
| 06 | Jira ahora dice «Space», no «Project»: **cambiar todos los textos de la UI** (título `Spaces and clients`, columna, subtítulo, filtro `Project` de Insights, tooltips y textos accesibles). Los nombres internos (tipos, campos, SQL) se quedan | Usuario, 2026-12-14 |
| 07 | Quitar `Peer rating distribution` (UI y campo `distribution` del DTO); `Recurring themes` ocupa la fila | Página |

### Reunión
| Tema | Decisión |
|---|---|
| Modal de Rovo | Título y botón: `Suggest questions with Rovo`. `Ask for changes` va encima de las sugerencias |
| Estilo de IA | Borde Rovo de 4 colores (`color.rovo.border.blue/purple/saffron/lime`, colores planos, en sentido horario) **solo mientras Rovo genera** (spinners de temas, focus areas, resumen y modal). El contenido terminado conserva `Card tone="rovo"` |
| Icono | Cambiar `RovoSparkle` por `@atlaskit/icon/core/ai-sparkle` en todas partes (`RovoLabel`, `SummaryByRovo`, `EvidenceSourceLabel`, título del modal) |
| Etiquetas de periodo | `Q2 '26` en ejes y cabeceras; `Q2 2026` en tooltips y textos. Review anual: `2025` en ejes y `Year 2025` en tooltips |
| Gráficos | Que ocupen más de la tarjeta (MiniBars más altas, gráficas con más alto y menos margen). Se comprueba en el navegador |
| Sample: evidencias | En cada review, cada pregunta tiene al menos una respuesta con evidencia. Objetivo en rampa por review: 40–50 % en la más antigua y 80–90 % en la última. Los links se pueden repetir entre reviews (se acepta que una review tenga evidencias de fuera de su periodo; antes D-07 lo evitaba) |
| Sample: calendario | Año pasado: 1 review **anual** solo con el equipo A y 3 trimestrales (Q2–Q4 2025), una por trimestre con los equipos B–E juntos. Este año: 4 trimestrales con los 5 equipos. Más la Open actual. En total 8 Closed y 1 Open |
| Sample: tamaño | Hasta 5 equipos (antes 3, D-07 punto 15) y 20 personas (antes 12). Medir que el Add cabe en 25 s; si no, partirlo |

## Pendiente de respuesta
- **Leo**
  - 00: qué tarjeta sustituye, qué es «tu media», si se agrupa por trimestre o por review, y qué quiere decir la captura de −100…100.
  - 02: qué pasa con la gráfica grande de evidencias.
  - 04: si se ordena por |gap| de mayor a menor, si el aviso salta con |gap| > 1 y qué se hace con el texto «No rankings».
  - 05: dónde va «AVG».

## Decisiones añadidas (2026-12-14)
- **F**: el rango de las tarjetas KPI dice `Last 3 reviews · Q2 '26 → Q4 '26`, según el rango elegido. Se revisará al verlo.
- **06**: se mantiene el título de Leo, `Spaces and clients`, aunque D-13 diga que el concepto «cliente» no existe. Se deja anotado.
- **Media de empresa**: el manager compara su equipo con la empresa, igual que en las encuestas de las empresas grandes. Se mantiene la guarda «personas fuera del alcance 0 o ≥ 3», que en una empresa grande no oculta nada.

## Respuestas de Leo (comentarios de la página, 2026-12-14)
- **00:** `Average peer rating` se sustituye por la tarjeta «tu media frente a la de la empresa» y `Ratings with evidence` pasa a la izquierda. «Tu media» es siempre la de tu equipo. La de empresa, sobre todo (lo que ves y lo que no); ya se calcula así, con la guarda de 1–2 personas.
- **02:** dejar solo una de evidencias, la pequeña: se quita la gráfica `Ratings with evidence by review`.
- **04:** `Ratings by user` al final, ordenada por gap; aviso solo cuando la persona se valora por encima de sus compañeros y la diferencia es grande (gap > +1).
- **05:** `AVG` junto al valor.
- **Sin responder:** la captura de −100 a 100 y el texto «No rankings».
- **Usuario (2026-12-14):** HR admin sin filtro de equipo ve solo la media de empresa; la captura se toma como inspiración y se le enseñará a Leo. 00, 02, 04 y 05 implementados.

## Riesgos
| Riesgo | Mitigación |
|---|---|
| Media de empresa visible para managers (03, y quizá 00): si fuera de su alcance quedan 1–2 personas, la media de esas personas se puede deducir de la de empresa (rompe el umbral de 3, D-15) | Dar la referencia solo si las personas fuera del alcance son 0 o ≥ 3. Revisar con el agente `security` |
| Add de sample data por encima de 25 s con unas 10 reviews | Medir en `david-dev`; si hace falta, partirlo en fases |
| `Review rules` (D-11) desactualizado | Revisar los textos del acordeón: alcance de la referencia (03) y evidencias |
| Reviews anuales y trimestrales mezcladas en Insights generales | Etiquetas por review (`2025` / `Q1 '26`); el punto 00 por trimestre depende de Leo |

## Fases
1. **Docs:** decisiones en `DECISIONS.md`, capturas en `docs/wireframes/v4/` y tarea en `SLICES.md`.
2. **Sin dudas pendientes:** modal, icono `ai-sparkle`, borde mientras genera, etiquetas con año, tamaño de gráficos, 01 (título), 06 (Spaces), 07.
3. **Backend:** 03 (referencia de empresa con su guarda), con tests.
4. **Sample data:** calendario, equipos y personas, rampa de evidencias, con tests y medida del Add.
5. **Cuando conteste Leo:** 00, 02, 04 y 05.
6. **Validación:** `npm run validate` y `forge lint`; Playwright en `david-dev` como HR admin y como manager; agentes `reviewer` y `security`.
