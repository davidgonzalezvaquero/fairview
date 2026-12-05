# Mejoras propuestas — revisión del 2026-12-02

Complementa a [PENDIENTE.md](PENDIENTE.md). Aquí no hay nada decidido: son **propuestas** para contrastar con producto (Elena y Leo) antes de tocar código, como exige `CLAUDE.md`. Cada una dice qué dice hoy la fuente, qué falta y qué se propone.

Prioridad: **A** antes de la demo · **B** si hay tiempo · **C** después del concurso.

---

## 1. Mejoras a la Definición (Confluence 3964929)

### 1.1 Huecos y contradicciones que conviene cerrar por escrito

| # | Sección | Qué dice hoy | Problema | Propuesta | Prio |
| --- | --- | --- | --- | --- | --- |
| D1 | 04 Asignación y Anonimato | Candidatos: personas de la review menos uno mismo y su manager. Resultados peer solo con 3 de 3. | **Con menos de 5 personas (o 4 sin manager) nadie puede tener 3 compañeros**, así que nadie ve nunca resultados peer. Tampoco quien pierde un compañero en Draft al quitarlo (regla 7). Hoy pasa en `Draft check (simulated)`: una persona tiene 2 compañeros y no hay ningún aviso. | Añadir una regla: «Una persona con menos de 3 compañeros asignados no tendrá resultados de compañeros». En Draft, mostrar un aviso por fila. Esto contradice «Sin alertas» de la sección 06; hay que cambiar esa frase. | A |
| D2 | 04 Fechas, 06 Draft | «Al lanzar se envían las invitaciones». El wireframe 02 dice «Invitations are emailed when you launch» y el 03 «Launch emails each person…». | D-01 decidió no enviar correos. Sin recordatorios (fuera de alcance), **nadie se entera de que tiene tareas** salvo que abra la app. | Escribir el recorte en la Definición. Valorar un mínimo: notificación de Jira o un mensaje del agente Rovo («You have 3 pending reviews»). | A |
| D3 | 04 Anonimato · comentario abierto en la imagen 03 | El wireframe 03 muestra los nombres de los evaluadores en Draft. | Comentario sin resolver (Elena, 2-dic: «Investigo»). D-12 los muestra en Draft y no después. | Cerrar el comentario con D-12 tal como está implementado, o cambiarlo. Si cambia, hay que revisar `Review rules` (D-11). | A |
| D4 | 04 Anonimato | «…salvo a la propia persona en My reviews». | Es ambiguo: ¿quién es «la propia persona», el autor o el evaluado? La implementación entiende que el evaluador ve a quién evalúa y nunca al revés. | Reescribir: «Quien evalúa ve a quién evalúa; la persona evaluada nunca ve quién la evaluó». | B |
| D5 | 03 Roles | HR admin = «grupo de Jira configurado en la app (por defecto: administradores del sitio)». | No describe la pantalla `Settings` ni quién la ve (D-06: administradores de Jira con `ADMINISTER`). En sites nuevos el grupo «administradores del sitio» no existe con ese nombre. | Añadir `Settings` a 03 y a 05 (Navegación), con su texto. | A |
| D6 | 03 Roles, 07 Modelo | Manager = «campo manager de cada persona en la review». | No dice de dónde sale. D-04 lo resolvió con elección manual en Draft. | Añadir «HR lo elige en People (Draft); se puede quitar; nunca es compañero de esa persona». | A |
| D7 | 06 Respuestas de una persona | «Comentarios con evidencias clicables». | Contradice D-03 tal como se implementó: las evidencias de compañeros solo se muestran como recuento («2 of 3 peer answers include evidence»), porque un enlace concreto puede identificar al autor. | Anotar la desviación o decidir mostrarlas sin vincular a la etiqueta `Peer`. | A |
| D8 | 04 Evidencias | Rovo busca lo «creado, actualizado o resuelto» en el periodo. | Teamwork Graph no expone la fecha de actualización de Jira (D-08). Los enlaces de Confluence pegados se aceptan sin comprobar el periodo. | Anotar ambas limitaciones. | B |
| D9 | 06 Insights | «Mapa de calor por proyecto o cliente». | No existe el concepto «cliente» (D-13). La pantalla se titula `Projects and clients`. | Quitar «cliente» de la Definición y de la UI («Projects»), o definir de dónde sale el cliente (p. ej. categoría de proyecto). | B |
| D10 | 06 Insights, señal de contexto | «Señal de posible problema de contexto». | La regla (D-13: más de la mitad con media < 3) **marca todos los proyectos** en `Q4 2026 results (simulated)`, y el resumen dice «Possible context issues were flagged for the Legal Team, Marketing Content and Sales». Si todo es señal, no informa. | Definir la señal en relativo: la misma gente puntúa claramente mejor en otros proyectos, como sugiere el texto del wireframe 04 («Same people score 3.6 on other work»). | B |
| D11 | 06 Wizard, Questions | «Plantilla de 5 competencias». | No da los textos. D-09 usa los nombres (`Execution`…) como título y sin `helpText`. El wireframe 07 tiene un título descriptivo («Delivers quality work on time») y una ayuda. El formulario queda pobre. | Que producto escriba las 5 preguntas con título y ayuda; el modelo ya tiene `helpText`. | A |
| D12 | 06 Reviews | No hay forma de borrar o archivar. | Una Draft de prueba se queda para siempre. Hoy hay 17 reviews y nombres repetidos. | Añadir «Delete draft» (solo Draft, con confirmación) y nombre único o aviso de duplicado. | B |
| D13 | 04 Fechas | `windowOpens` define cuándo se puede responder. | Se acepta responder con la review Open aunque no se haya llegado a `windowOpens` (decisión de FV-3). La Definición no lo dice. | Escribir la regla: «Se puede responder desde el lanzamiento hasta el cierre» o validar la ventana. | B |
| D14 | 04 Asignación | Puntuación sobre el Teamwork Graph del periodo. | Límite técnico de 30 personas por cálculo (D-10), con un corte arbitrario. En equipos grandes, alguien puede quedar sin señales. | Escribir el límite y el comportamiento (aviso al guardar), o elegir el corte por equipo de la persona evaluada. | A |
| D15 | 06 My results | Columna `Evidence`. | No define qué cuenta (D-19 lo resolvió). Hoy salen filas con todo `—` (`Test 2`, `Q4 check-in`) sin explicación. | Definir la fórmula y el texto cuando no hay datos. | B |
| D16 | 08 Arquitectura | «App Forge de página completa». | D-20 cambió a `global:ui` con menú nativo y `Frame`. | Actualizar. | B |
| D17 | 09 Guía, DoD | «Sin errores en consola…». | No pide accesibilidad, y el jurado puntúa Diseño al 20 %. | Añadir «WCAG 2.2 AA en formulario, wizard y tablas». | B |
| D18 | 09 Guía | El texto acaba en «…se puede mostrar en la demo.**Eval**». | Hay un resto de texto suelto. | Borrar «Eval». | C |
| D19 | 05 Navegación | La app abre en `Insights` para HR. | Con el rango por defecto (`Last 3 reviews`), la portada muestra `Average peer rating —`, `Completion 0%` y `−29% vs. previous review`, porque la última review cerrada (`Test 2`) no tiene respuestas. Es lo primero que vería el jurado. | Definir que solo cuentan reviews cerradas con datos, o que HR aterriza en `Reviews`. | A |

### 1.2 Comentarios abiertos en la página

- **«01 Contexto»** (Elena → Leo: ¿simplificar o prescindir de algo?). Leo respondió «Reviso» el 30-nov. Propuesta para la respuesta: con la entrega el 22-dic, congelar alcance; las NICE TO HAVE ya están hechas. Quedaría pendiente producto: D1, D2, D11 y D19.
- **Anonimato en la imagen 03:** ver D3.

### 1.3 Desviaciones ya decididas que la Definición aún no recoge

Pendiente desde el 30-nov (`DECISIONS.md`, «Desviaciones conocidas»): D-01 (sin invitaciones), D-04 (manager a mano), D-06 (`Settings`, HR por defecto = `ADMINISTER`), D-12 (peers sin nombres en Open/Closed), D-13 (sin cliente), D-14 (calibración solo con participación), D-19 (`Context` fuera de My results) y D-20 (`global:ui`). Recomendación: un apartado «Decisiones de implementación» al final de la Definición, con una línea por cada una.

---

## 2. Mejoras visuales (wireframe frente a lo que se ve en `david-dev`)

Capturas en `.playwright-mcp/audit-*.png`. El wireframe es «inspiración», así que solo se listan diferencias que **pierden información** o **se ven peor en vídeo**.

### 2.1 Lista de Reviews (wireframe 01)

- `Completed`: el % va **debajo** de la barra y la barra es gris oscura. En el wireframe va al lado y en azul. Al lado, en una línea, la tabla respira mejor y las filas quedan del mismo alto. **B**
- El nombre de la review es un `button` con aspecto de enlace: no se puede abrir en otra pestaña ni copiar el enlace. Hace poco se le dio una URL propia (`/reviews/<id>`): valorar un enlace real. **C**
- Sin estado vacío: con 0 reviews se pinta una tabla solo con cabeceras. Mejor «No reviews yet» con `+ Create review` (`ReviewsPage.tsx:93-128`). **B**

### 2.2 Wizard (wireframe 02)

- **Fechas con `<input type=date>` nativo:** el formato depende del navegador (`01/01/2027` en español), mientras el resto de la app usa `Jan 1, 2027`. Usar `DatePicker` de ADS. **A** (se ve en el vídeo).
- El título `Period under review` está 2 px más a la derecha que los campos. El wireframe separa los bloques con una línea fina. **C**
- Pasos: el paso visitado no indica «completado» (✓). **C**

### 2.3 Detalle Draft (wireframe 03)

- **Sin equipo bajo el nombre** de la persona; el wireframe lo pone («Delivery»). Daría contexto y explicaría el orden de las tablas. **B**
- Chips de peers cuadrados (`Tag`), frente a los redondeados del wireframe. Es cuestión de gusto; el `Tag` de ADS está bien. —
- El motivo de cada asignación («14 shared work items · 22 comments») solo sale con un tooltip al pasar el ratón sobre el chip. Es el argumento estrella de Teamwork Graph para el jurado y apenas se ve. Mostrarlo en una línea pequeña bajo cada chip o en un panel. **A**
- Aviso por fila cuando alguien tiene menos de 3 compañeros (ver D1). **A**

### 2.4 Insights de una review (wireframe 04)

- **Sin equipo bajo el nombre** en `Ratings by person` (como en 2.3).
- **Temas:** todos con el mismo fondo ámbar. El wireframe distingue los positivos (verde) de los de mejora (ámbar). Con datos reales mezclados se lee mejor. Pide que el LLM clasifique cada tema, sin puntuar. **B**
- **Heatmap:** la señal es solo un lozenge. El wireframe añade la frase que la explica («3 of 5 people below 3, all on this project…»). Sin ella, «Possible context issue» no se entiende. **A**
- **Calibración:** no aparece y no dice por qué (ver PENDIENTE §3). **B**
- Spinner de más de 6 s sin texto: un skeleton de KPIs y tabla haría la espera más corta en el vídeo. **B**

### 2.5 Respuestas de una persona (wireframe 05)

- Muy fiel. Falla el **paginador** (PENDIENTE §3).
- `Summary by Rovo` → `Strengths`: con comentarios solo negativos, el LLM escribe «The comments do not name specific strengths». Es honesto, pero en la demo queda raro. Hay dos opciones: que el resumen use también las evidencias y las notas altas para fortalezas, o que no muestre el apartado si no hay nada. Cambiar el prompt requiere aprobación (D-08). **B**

### 2.6 My reviews (wireframe 06)

- Las cards no siguen un orden visible. Propuesta: por fecha límite más próxima. **B**
- `My results` muestra reviews con `— — —`, sin explicar si faltan datos o se ocultan por anonimato. **B**

### 2.7 Formulario (wireframe 07)

- **Pregunta sin texto descriptivo ni ayuda** (ver D11): solo «Execution». Es la pantalla que más se verá en el vídeo. **A**
- **Panel vacío** («No suggestions found.», etiqueta `Recent activity`). Se resuelve con los datos semilla (D-07). Sin sugerencias, la propuesta de valor «Suggested by Rovo» no se ve. **A**
- A 420 px se ve bien: la escala envuelve y los botones caben. «Far below» parte en dos líneas; es aceptable.

### 2.8 Insights entre periodos (sin wireframe)

- La portada de HR (ver D19): KPIs a `—` y `Completion 0%` con `−29%` en rojo implícito. Es mala primera impresión. **A**
- Falta el bloque «temas a lo largo del tiempo» en la captura (D-18 lo limita a las dos últimas reviews; con `Test 2` vacía quizá no sale). Comprobarlo con datos semilla.

---

## 3. Mejoras funcionales, UX y accesibilidad

### 3.1 Funcionales

| # | Mejora | Por qué | Prio |
| --- | --- | --- | --- |
| F1 | Validar cada paso del wizard al pulsar `Next` | Hoy se descubre el error al final (`Save review`). | B |
| F2 | Avisar en Draft de las personas con < 3 compañeros (D1) | Sin aviso, HR lanza reviews que nunca darán resultados para esa persona. | A |
| F3 | Avisar a los participantes al lanzar (D2) | Sin correo ni notificación, la tasa de respuesta depende de que entren solos. | B |
| F4 | `Delete draft` (D12) | Limpieza y menos errores. | B |
| F5 | Caché de `listTeams` (minutos) y `timeoutSeconds` en el manifest | Se llama en cada guardado y en Insights, hasta 40 páginas; riesgo de pasar de 25 s. | A |
| F6 | Cachear o persistir los temas del LLM por review cerrada | Hoy se recalculan en cada visita, también desde managers: coste y latencia. En Closed no cambian. | B |
| F7 | Trigger horario de migraciones: pasarlo a diario o quitarlo | Los resolvers ya ejecutan `runMigrations`; ahorra unas 24 invocaciones al día por instalación. | C |
| F8 | Aviso al escribir un comentario peer: «Avoid details that identify you» | El texto libre puede autoidentificar al autor (D-03). | B |
| F9 | Estados de error con `Try again` en todas las cargas | Solo el selector de equipos lo tiene (`ReviewsPage.tsx:92`, `MyReviewsPage:40`, detalle); `ReviewLoadError.tsx` ya existe. | B |
| F10 | Que un fallo de temas no oculte el bloque en silencio | `RecurringThemes.tsx:20` y `ThemesOverTime.tsx:26`: no se distingue «sin datos» de «error». | C |
| F11 | `React.lazy` en Insights | Bundle de 1,07 MB (309 kB gzip). | C |
| F12 | Mostrar el motivo de asignación sin hover (2.3) | Es la prueba visible de que se usa Teamwork Graph, que puntúa en el premio de TWG. | A |

### 3.2 Accesibilidad, impacto medio y bajo

Los altos están en [PENDIENTE.md §4](PENDIENTE.md#4-accesibilidad-wcag-22-aa-con-impacto-alto).

- `WizardSteps.tsx:61-66`: dentro del `nav`, usar `<ol>`. Añadir texto oculto «Completed» o «Not available yet» en cada paso.
- `AssessmentForm.tsx:44-52`: al cambiar de pregunta, el foco cae a `body`. Llevarlo al título de la pregunta. `QuestionProgress.tsx:49-55` usa `progressbar` para una posición: añadir `aria-valuetext`.
- `HeatCell.tsx:11-21`: la banda solo se ve por color (1.4.1). Añadir texto oculto («2.1, low») y una leyenda visible.
- `DataTable.tsx:61`: la primera celda debería ser `th scope="row"`. `ScrollArea.tsx:6-8` necesita `tabIndex=0`, `role="region"` y `aria-label`.
- `DistributionBar.tsx:32`: el lector lee «4 3». Debería leer «Rating 3: 4 people».
- `TeamCard.tsx` y `PeopleStep.tsx:84`: agrupar con `role="group"` y comprobar el foco visible de `Pressable`.
- `PeerChip.tsx:19-21`: el motivo solo está en un tooltip sobre el chip y no llega por teclado.
- Spinners con texto genérico «Loading» (`App.tsx:49`, `MyResultDetail.tsx:33`, `SettingsPage.tsx:23`).
- Modales: el error no está en una región `alert` siempre montada (`CloseReviewModal.tsx:28`).
- `ContextSignal.tsx:12` y los `—`: añadir texto oculto «No data».
- `FormActions.tsx:8`: falta «Couldn't save» en el estado de guardado.

### 3.3 Ideas para puntuar en el jurado

Criterios: técnica, diseño, impacto, innovación y presentación, al 20 % cada uno.

- **Teamwork Graph visible** (premio TWG): motivo de asignación a la vista (F12) y, en el panel de evidencias, el tipo de fuente con su icono (Jira, Confluence, PR, Goal), como en el wireframe 07.
- **Agente Rovo** (premio Agents): mostrar en el vídeo las 4 preguntas de CID-26, sobre todo «¿Hay algún proyecto donde se concentren las notas bajas?», que conecta con el heatmap. Comprobar que el agente responde bien como participante, no solo como HR.
- **Impacto:** en Insights entre periodos, una frase resumen arriba («Ratings with evidence rose from 40 % to 67 %») cuenta la historia de «decisiones con pruebas» mejor que la tabla.
- **Diseño:** icono propio de app y agente (tarea I; hecho el 2026-12-05, ver `SLICES.md`), fechas ADS (2.2) y textos de pregunta reales (D11).
