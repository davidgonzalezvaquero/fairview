# Spike S2 / D-08: Rovo (docs consulted 2026-11-28). [V]=verified, [S]=assumption or proposal
Sources (D = https://developer.atlassian.com/platform/forge): A=D/manifest-reference/modules/rovo-action/ · G=D/manifest-reference/modules/rovo-agent/ · L=D/manifest-reference/modules/llm/
R=D/runtime-reference/forge-llms-api-reference/ · M=D/runtime-reference/forge-llms-models/ · P=D/runtime-reference/forge-llms-api-pricing/ · Q=D/limits-llm/ · T=D/limits-invocation/
B=D/apis-reference/ui-api-bridge/rovo/ · C=D/runtime-reference/custom-ui-resolver/ · GA=https://www.atlassian.com/blog/development/forge-llms-api-is-now-ga-heres-how-you-can-build-ai-native-apps-on-atlassian
F=https://community.developer.atlassian.com/t/paid-marketplace-app-using-the-forge-llms-api-eligibility-rate-limits-and-data-residency/104090 · X=https://community.developer.atlassian.com/t/rfc-159-rovo-agent-apis-for-forge/104167
## Split of responsibilities (recommendation [S])
- "Suggested by Rovo": resolver. The backend searches and filters evidence (period, permissions, `asUser`) without depending on the LLM; the LLM is optional, only to pick/order per question.
- "Summary by Rovo": resolver + Forge LLM. Input only with comments labeled Peer A/B/C, without scores, names or accountId; output validated in the domain and a fallback if it fails.
- Agent: chat only, with GET actions that reuse the same use cases. A resolver cannot invoke the agent: the API is only a proposal with no date [V X]; `rovo.open()` returns `void` [V B].
## Manifest (structure [V A,G,L]; keys, handlers and inputs proposed [S]; merge with what exists)
```yaml
modules:
  llm:                      # once per app
    - key: fairview-llm
      model:
        - claude
  rovo:agent:
    - key: fairview-agent   # keep name, description, prompt, conversationStarters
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
- [V A] Input types: `string|integer|number|boolean`. An `endpoint` (Remote) is supported instead of `function`. Data max. 5 MB.
## Signatures and context
- Action [V A]: `export function fn(payload, context)`; `payload` = inputs (+ product `payload.context` in certain views); `context` contains the user's `accountId`. Returns a string or JSON.
- [V A] Do not authorize with input values: validate permissions on `reviewId` with the `accountId` from the context. Timeout 55 s [V T].
- Resolver [V C]: `({ payload, context })`, `context.accountId` optional. Timeout 25 s [V T].
- LLM [V R]: `import { chat } from '@forge/llm'`; `chat({ model, messages, max_completion_tokens?, tools?, tool_choice? })` returns `{ choices:[{ finish_reason, message }], usage? }`. Do not send `temperature` and `top_p` together; some models support neither.
- [S] There is no documented structured output: ask for JSON (or use a tool) and validate. `asUser()` inside actions: only one community thread shows it, with `requestJira`.
## Forge LLM
- Status: GA since 2026-07-29 [V GA]; staff: "can be used by all apps" [V F]. Some pages still say Preview.
- Production and third parties: Marketplace with public apps [V GA]. Adding `llm` = major version with admin approval [V L,R].
- Models [V M]: Claude Haiku/Sonnet/Opus (e.g. `claude-haiku-5-5`, `claude-sonnet-5-5`); text only; some are retired, check `list()`.
- Limits per installation [V Q,F]: 100 req/min, 500k tokens/min; 5 min inference only with Async events and timeout >= 5 min.
- Cost [V P]: no free quota, paid by the developer. USD per million (input/output): Haiku 5.5 0.50/2.50; Sonnet 5.5 2/10.
- Data: inference in the US only [V F, staff]. No retention or training: third-party claim in F, not an official policy.
## Scopes
- [S] `action` and `llm` do not require their own scope (A and L mention none); confirm with `forge lint`.
- [S] Evidence: Jira probably `read:jira-work`; Confluence, Bitbucket and Goals undetermined. Verify per endpoint before adding (it changes permissions: major).
- Multi-product (Jira + Confluence) [V D/app-compatibility/]: `app.compatibility`, a single site; it cannot be removed after deploying. G calls it preview. Bitbucket/Goals: unverified. Do not enable it in the MVP [S].
## Unverified (test in dev before closing D-08)
- `chat()` inside a resolver (R says "Forge runtime functions", it does not name resolvers) and latency < 25 s; if not, queue + consumer + polling.
- Exact path of the `accountId` in the action context; `asUser` and Teamwork Graph in actions (unanswered thread: TWG fails with "User is not permitted to query this organization").
- `rovo` bridge in `global:fullPage` (B does not list it); `@forge/llm` version; shape of `message.content`.
- LLM availability on the demo site; Rovo credit consumption of the actions.
- Product: the "by Rovo" label for text generated with Forge LLM (Claude) is not Rovo: decide whether it is acceptable (branding and transparency).
