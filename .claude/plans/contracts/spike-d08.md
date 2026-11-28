# Spike S2 / D-08: Rovo (docs consultadas 2026-11-28). [V]=verificado, [S]=supuesto o propuesta
Fuentes (D = https://developer.atlassian.com/platform/forge): A=D/manifest-reference/modules/rovo-action/ · G=D/manifest-reference/modules/rovo-agent/ · L=D/manifest-reference/modules/llm/
R=D/runtime-reference/forge-llms-api-reference/ · M=D/runtime-reference/forge-llms-models/ · P=D/runtime-reference/forge-llms-api-pricing/ · Q=D/limits-llm/ · T=D/limits-invocation/
B=D/apis-reference/ui-api-bridge/rovo/ · C=D/runtime-reference/custom-ui-resolver/ · GA=https://www.atlassian.com/blog/development/forge-llms-api-is-now-ga-heres-how-you-can-build-ai-native-apps-on-atlassian
F=https://community.developer.atlassian.com/t/paid-marketplace-app-using-the-forge-llms-api-eligibility-rate-limits-and-data-residency/104090 · X=https://community.developer.atlassian.com/t/rfc-159-rovo-agent-apis-for-forge/104167
## Reparto (recomendación [S])
- «Suggested by Rovo»: resolver. El backend busca y filtra evidencias (periodo, permisos, `asUser`) sin depender del LLM; LLM opcional solo para elegir/ordenar por pregunta.
- «Summary by Rovo»: resolver + Forge LLM. Entrada solo con comentarios etiquetados Peer A/B/C, sin notas, nombres ni accountId; salida validada en dominio y fallback si falla.
- Agente: solo chat, con acciones GET que reutilizan los mismos casos de uso. Un resolver no puede invocar al agente: la API es solo una propuesta sin fecha [V X]; `rovo.open()` devuelve `void` [V B].
## Manifest (estructura [V A,G,L]; claves, handlers e inputs propuestos [S]; fusionar con lo existente)
```yaml
modules:
  llm:                      # una sola vez por app
    - key: fairview-llm
      model:
        - claude
  rovo:agent:
    - key: fairview-agent   # conservar name, description, prompt, conversationStarters
      actions:
        - get-review-evidence
  action:
    - key: get-review-evidence
      name: Get review evidence
      function: fairview-evidence-action
      actionVerb: GET       # GET|CREATE|UPDATE|DELETE|TRIGGER
      description: Returns work evidence inside the review period for one question. Never ratings or authors.
      inputs:
        reviewId: { title: Review ID, type: string, required: true, description: Review identifier }
        questionKey: { title: Question, type: string, required: true, description: Question identifier }
  function:
    - key: fairview-evidence-action
      handler: rovo/actions.getReviewEvidence
```
- [V A] Tipos de input: `string|integer|number|boolean`. Se admite `endpoint` (Remote) en vez de `function`. Datos máx. 5 MB.
## Firmas y contexto
- Acción [V A]: `export function fn(payload, context)`; `payload` = inputs (+ `payload.context` de producto en ciertas vistas); `context` contiene el `accountId` del usuario. Devuelve string o JSON.
- [V A] No autorizar con valores de inputs: validar permisos sobre `reviewId` con el `accountId` del contexto. Timeout 55 s [V T].
- Resolver [V C]: `({ payload, context })`, `context.accountId` opcional. Timeout 25 s [V T].
- LLM [V R]: `import { chat } from '@forge/llm'`; `chat({ model, messages, max_completion_tokens?, tools?, tool_choice? })` devuelve `{ choices:[{ finish_reason, message }], usage? }`. No enviar `temperature` y `top_p` juntos; algunos modelos no admiten ninguno.
- [S] No hay salida estructurada documentada: pedir JSON (o usar tool) y validar. `asUser()` dentro de acciones: solo un hilo de comunidad lo muestra con `requestJira`.
## Forge LLM
- Estado: GA desde 2026-07-29 [V GA]; staff: «can be used by all apps» [V F]. Algunas páginas aún dicen Preview.
- Producción y terceros: Marketplace con apps públicas [V GA]. Añadir `llm` = versión major con aprobación del admin [V L,R].
- Modelos [V M]: Claude Haiku/Sonnet/Opus (p. ej. `claude-haiku-5-5`, `claude-sonnet-5-5`); solo texto; hay retiradas, consultar `list()`.
- Límites por instalación [V Q,F]: 100 req/min, 500k tokens/min; inferencia 5 min solo con Async events y timeout >= 5 min.
- Coste [V P]: sin cuota gratuita, lo paga el desarrollador. USD por millón (entrada/salida): Haiku 5.5 0,50/2,50; Sonnet 5.5 2/10.
- Datos: inferencia solo en EE. UU. [V F, staff]. Sin retención ni entrenamiento: dato de tercero en F, no política oficial.
## Scopes
- [S] `action` y `llm` no exigen scope propio (A y L no mencionan ninguno); confirmar con `forge lint`.
- [S] Evidencias: Jira probablemente `read:jira-work`; Confluence, Bitbucket y Goals sin determinar. Verificar por endpoint antes de añadir (cambia permisos: major).
- Multiproducto (Jira + Confluence) [V D/app-compatibility/]: `app.compatibility`, un solo site; no se puede quitar tras desplegar. G lo llama preview. Bitbucket/Goals: sin verificar. No activarlo en el MVP [S].
## Sin verificar (probar en dev antes de cerrar D-08)
- `chat()` dentro de un resolver (R dice «Forge runtime functions», no nombra resolvers) y latencia < 25 s; si no, cola + consumer + polling.
- Ruta exacta del `accountId` en el contexto de acción; `asUser` y Teamwork Graph en acciones (hilo sin respuesta: TWG falla con «User is not permitted to query this organization»).
- `rovo` bridge en `global:fullPage` (B no lo lista); versión de `@forge/llm`; forma de `message.content`.
- Disponibilidad de LLM en el site de demo; consumo de créditos Rovo de las acciones.
- Producto: la etiqueta «by Rovo» para texto generado con Forge LLM (Claude) no es Rovo: decidir si es aceptable (marca y transparencia).
