# Block 2 contract: FV-4 and FV-6a (evidence suggestions)

Types: `@shared/types`. Ports: `src/evidence/domain/{entities,ports}.ts`, `src/rovo/domain/{entities,ports}.ts`. Decisions: D-03, D-08 (partial), D-12. Basis: `spike-d08.md` and `spike-d08b.md` (Bitbucket, Goals, `chat()`).

## Before W6 (orchestrator)

- Install `@forge/llm@1.1.0` at the root. In `static/frontend`, declare whatever is missing (`@atlaskit/checkbox`, `@atlaskit/link`, `@atlaskit/lozenge`, `@atlaskit/textfield`). No agent touches `package.json`.
- Resolve the questions at the end with the user.

## Rules

- Search, period and permissions (`asUser`) belong to the backend. The LLM only chooses and orders references to items that have already been filtered. It never scores or ranks people.
- Period: an item qualifies if any date in `activityDates` falls within `periodFrom..periodTo` (by day, endpoints included). No dates = out.
- Manual link: only the `JIRA` and `CONFLUENCE` sources are queried. `FOUND` outside the period or `UNVERIFIABLE`: rejected. All `NOT_RECOGNISED`: unchecked `LINK`, `title` = URL. Any other Jira/Confluence URL of this site that cannot be dated is `UNVERIFIABLE` (provisional, question 4).
- Suggested evidence (`suggestedByRovo: true`): all four sources are queried; if none recognizes it, it is rejected.
- `saveAnswer` only verifies new URLs; those already saved in that answer are kept without calls. Only http/https, URL ≤ 2048, title truncated to 500, no duplicates.
- `saveAnswer` saves even if a Peer 1/5 has no evidence (autosave). It is blocked by the UI (`Next question`) and by `submitAssignment` in the backend.
- D-03: no DTO, prompt or log carries accountId, reviewer or `answerId`. The LLM input is `EvidenceSelectionInput`: no names, accountId, URLs, scores or comments; participant names are redacted from the question and titles. If the names cannot be read, the LLM is not called (fallback).
- Logs: only the source type, name and error code (`logError`).

## 25 s budget (provisional constants)

| Step | Limit |
|---|---|
| Sources, in parallel, each with its own timeout (`allSettled`) | 8 s |
| LLM (`claude-haiku-5-5`, `max_completion_tokens` 600; the SDK does not abort, `Promise.race`) | 10 s |
| Identity, SQL, names and margin | 7 s |
| Candidates per source / shown | 10 / 5 (question 3) |
| Evidence per answer / new URLs per save | 20 / 5 (question 6) |

- If a source fails or times out: continue with the others. If all four fail: `err('INTERNAL_ERROR')`.
- Fallback (LLM down, timed out, invalid or empty output): round-robin across sources, each ordered by most recent activity. No candidates: `items: []`, without calling the LLM.
- The real latency of `chat()` has not been measured. Test in W8; if it does not fit, the alternative (Async events) changes this contract.

## W6 (in parallel, no shared files)

Backend paths are relative to `src/`. Each task includes its own `__tests__`. The use cases receive `filterByPeriod` injected, so no task waits for another.

| Task | Files it owns | Validates |
|---|---|---|
| E-D | `evidence/domain/services/**`, `answer/domain/services/**`, `insight/domain/services/anonymizePeerAnswers.ts` | `npx jest src/evidence src/answer/domain src/insight` |
| E-I | `evidence/infrastructure/**` | `npx jest src/evidence/infrastructure` |
| E-U | `static/frontend/src/features/answerForm/evidence/**`, `static/frontend/src/ports/EvidenceApi.ts` (new) | eslint of the folder |
| G-D | `rovo/domain/services/**` | `npx jest src/rovo/domain` |
| G-I | `rovo/infrastructure/**` | `npx jest src/rovo/infrastructure` |

Until W7, `npm run typecheck` may fail in `answer/resolvers` because of the new dependencies of `answer/domain/services`.

### E-D

```ts
// evidence/domain/services/filterEvidenceByPeriod.ts
export const filterEvidenceByPeriod: FilterEvidenceByPeriod;
// evidence/domain/services/validateEvidence.ts
export const ratingsRequiringEvidence: (type: AssignmentType) => readonly Rating[];
export const validateEvidence: (input: { assignmentType: AssignmentType; rating: Rating; evidenceCount: number }) => Result<true>;
export const parseEvidenceUrl: (url: unknown) => Result<string>;
// evidence/domain/services/resolveEvidence.ts
export type ResolvedEvidence = Omit<Evidence, 'id' | 'answerId'>;
export const resolveEvidence: (input: EvidenceInput & EvidencePeriod & { subjectAccountId: string },
  deps: { sources: readonly EvidenceSource[]; filterByPeriod: FilterEvidenceByPeriod }) => Promise<Result<ResolvedEvidence>>;
// evidence/domain/services/verifyEvidenceLink.ts
export const verifyEvidenceLink: (input: VerifyEvidenceLinkRequest & { actorAccountId: string },
  deps: { assignments: ReviewerAssignmentRepository; reviews: AssessmentReviewReader;
    sources: readonly EvidenceSource[]; filterByPeriod: FilterEvidenceByPeriod }) => Promise<Result<VerifyEvidenceLinkResponse>>;
// insight/domain/services/anonymizePeerAnswers.ts
export type AnonymizedPeerAnswers =
  | { hidden: true }
  | { hidden: false; peers: readonly { label: PeerLabel;
      answers: readonly { questionId: string; rating: Rating; comment?: string; evidence: readonly EvidenceView[] }[] }[] };
export const anonymizePeerAnswers: (input: { assignments: readonly Assignment[];
  answers: readonly Answer[]; evidence: readonly Evidence[] }) => AnonymizedPeerAnswers;
```

- `saveAnswer` adds deps `evidence: EvidenceRepository; sources; filterByPeriod` and returns `SaveAnswerResponse`; it resolves everything before writing (one rejected URL = nothing is saved). `getAssessment` adds the dep `evidence` and fills `evidence` and `evidenceRequiredRatings`. `submitAssignment` adds the dep `evidence` and rejects a Peer 1/5 without evidence. Ids with `IdProvider`; update `__fixtures__`.
- Access: reuse `loadOpenAssignment` (own, review Open, not submitted). Subject = `revieweeId`.
- `anonymizePeerAnswers`: hidden unless 3 PEER assignments are not removed and `SUBMITTED`; ordered by label; output built field by field, without `assignmentId`, `answerId` or answer ids.
- Required tests: 1 and 5 Peer without evidence; 2-4 and Self without the requirement; period limits; links (inside, outside, external, unverifiable, `javascript:`); `< 3 of 3` hidden; `findPeerAuthorLeak` with no findings.

### G-D

```ts
// rovo/domain/services/suggestEvidence.ts
export const suggestEvidence: (input: SuggestEvidenceRequest & { actorAccountId: string },
  deps: { assignments: ReviewerAssignmentRepository; reviews: AssessmentReviewReader; names: ParticipantNameReader;
    sources: readonly EvidenceSource[]; filterByPeriod: FilterEvidenceByPeriod; rovo: RovoEvidenceGateway;
    onFailure: (stage: SourcedEvidenceType | 'NAMES' | 'LLM', error: unknown) => void;
    timeouts?: { sourceMs: number; llmMs: number } }) => Promise<Result<SuggestEvidenceResponse>>;
// rovo/domain/services/guardrailRovoOutput.ts
export const guardrailRovoOutput: (raw: unknown, allowedRefs: readonly string[], maxItems: number) => Result<readonly string[]>;
// rovo/domain/services/redactNames.ts
export const redactNames: (text: string, names: Iterable<string>) => string;
```

- Self and Peer. `reviewId` must match the assignment and `questionId` the review. Response built field by field, without `activityDates`.
- Guardrail: only `{ refs: string[] }` (JSON string or object), no extra keys, known refs, no duplicates, ≤ `maxItems`. Anything else = error and fallback. This way no scores, rankings, people or out-of-period items get through. Free-text guardrails (summaries): W9.
- Tests: source down or slow; LLM down, slow or invalid; out-of-period never returned; LLM input without names or accountId.

### G-I

- `rovo/infrastructure/{jira,confluence,bitbucket,goal}EvidenceSource.ts`: export `jiraEvidenceSource`, `confluenceEvidenceSource`, `bitbucketEvidenceSource`, `goalEvidenceSource` (`EvidenceSource`).
- `rovo/infrastructure/evidenceSources.ts`: `export const evidenceSources: readonly EvidenceSource[]`.
- `rovo/infrastructure/forgeLlmRovoGateway.ts`: `export const forgeLlmRovoGateway: RovoEvidenceGateway`.
- **Change of 2026-11-29 (overrides the rest):** `list` of the four sources uses Teamwork Graph only. Jira: `atlassianUserAssignedJiraWorkItems` and `atlassianUserReportedJiraWorkItems`, with `activityDates` = `createdAt`, `resolvedAt`. Confluence: `atlassianUserWorkQuery` filtering pages, pending the test on the site. Jira and Confluence `findByUrl` still uses a one-off REST call for the pasted link.
- **Test on the site (2026-11-29, current user):** `atlassianUserWorkQuery` returns `JiraWorkItem` (66, only `createdAt`), `ConfluencePage` (7, `createdAt` and `lastUpdatedAt`) and `ConfluenceComment`; 3 pages of 25, 2.7 s in total (paginate until exhausted, with a cap, within the 8 s). Confirmed for Confluence. `reported` returns 22 issues; `assigned`, PRs and goals came back empty (it is not known whether for lack of data). `confluencePageContributors` and `confluencePageCreator` return users, without dates. Jira comments untested: the scope `read:graph:issue-comment:jira` is missing (without it the response is empty with no error); it exposes `author` and `createdAt`.
- **Second test (v7, with `read:graph:issue-comment:jira`):** `jiraWorkItemComments` over 22 issues, no errors and no results; the site has no comments or resolved issues among them (checked by JQL), so comments and `resolvedAt` remain unverified. `atlassianUserWorkQuery` **repeats items** (66 entries for 22 distinct issues): deduplicate by `id` in every source that uses it.
- **Comments confirmed (2026-11-29):** with a test comment, `jiraWorkItemComments` returns `JiraWorkItemComment` with `createdAt` and `author`; it also appears in `atlassianUserWorkQuery`, together with its issue even if someone else reported it. `since` is relative to today: filter `createdAt` in the backend. The author id is read with `author { ... on AtlassianUser { id } }` (verified). `resolvedAt` remains unverified.
- Everything `asUser`; validate the accountId before JQL/CQL/ARI; compare the exact host of the site before querying a URL (never `fetch` the pasted URL). `externalId`: Jira key, page id, PR id, goal id. `detail` absent (question 1).
- Bitbucket: TWG `atlassianUserPullRequests`; `activityDates` = `createdAt`, `lastUpdatedAt`; only `provider` Bitbucket and PRs where the subject is author or reviewer as far as introspection allows. Goals: `atlassianUserGoalsAndProjects` + `atlassianGoalUpdates` (max. ~10 goals, only those the subject owns or updates); `activityDates` = `createdAt` of the goal and of its updates, not `updatedAt`; URL of the update in the period or of the goal.
- Bitbucket and Goals `findByUrl`: search among the subject's items and compare the URL; if it is not there, `NOT_RECOGNISED`.
- Updated in Jira/Confluence/PR is only the last modification: an item touched in the period and afterwards may fall out (limitation; report it).
- If a source is not viable on the site: return `[]` with `TODO(D-08)` and report it. Do not modify `assignment/infrastructure`.

### E-I

- `evidence/infrastructure/sqlEvidenceRepository.ts`: `export const sqlEvidenceRepository: EvidenceRepository`. The `evidence` table already exists (no new DDL). `replaceForAnswer` = delete + inserts, one query per statement (not atomic).

### E-U

```ts
// ports/EvidenceApi.ts
export interface EvidenceApi {
  suggestEvidence(request: SuggestEvidenceRequest): Promise<Result<SuggestEvidenceResponse>>;
  verifyEvidenceLink(request: VerifyEvidenceLinkRequest): Promise<Result<VerifyEvidenceLinkResponse>>;
}
// features/answerForm/evidence/EvidencePanel.tsx
export interface SelectedEvidence extends EvidenceCandidateView { readonly suggestedByRovo: boolean }
EvidencePanel(props: { api: EvidenceApi; reviewId: string; assessment: AssessmentFormView;
  question: AssessmentQuestionView; selected: readonly SelectedEvidence[]; isDisabled: boolean;
  onChange: (next: readonly SelectedEvidence[]) => void })
// features/answerForm/evidence/EvidenceStatus.tsx
EvidenceStatus(props: { rating?: Rating; requiredRatings: readonly Rating[]; attachedCount: number })
// features/answerForm/evidence/needsEvidence.ts
needsEvidence(rating: Rating | undefined, requiredRatings: readonly Rating[], attachedCount: number): boolean
```

- Texts from PNG 07 (not from the OCR): `Suggested by Rovo`, `from Teamwork Graph`, `Evidence for this question`, `Lucía's work between Jul 1 and Dec 31 related to delivery. Tick what supports your rating. Open any item to check it.`, `+ Add evidence by link`, `A 5 needs evidence. 2 items attached — you can submit this answer.` Labels `Jira · KEY`, `Confluence page`, `Bitbucket · PR #n`, `Goal`. What is not visible in the PNG: question 2.
- Saved or pasted items that are not among the suggestions are also shown ticked. Violet only on the Rovo label. Links `target="_blank" rel="noopener noreferrer"`.
- `reviewId` is a prop: `AssessmentFormView` does not carry it (question 9).

## W7 (in parallel)

| Task | Files it owns |
|---|---|
| R2 | `src/{evidence,rovo,answer}/resolvers/**`, `src/app/resolvers.ts`, `manifest.yml` |
| U2 | `static/frontend/src/{ports,adapters,app}/**`, `static/frontend/src/features/answerForm/{AssessmentForm.tsx,components/**,hooks/**,use-cases/**}`, `static/frontend/src/features/myReviews/**`, `static/frontend/src/pages/**` |

### R2

| File (`functionKey` = name) | Permission | Signature |
|---|---|---|
| `rovo/resolvers/suggestEvidence.ts` | `guardReviewer` + reviewer in the use case | `<SuggestEvidenceRequest, Result<SuggestEvidenceResponse>>` |
| `evidence/resolvers/verifyEvidenceLink.ts` | same | `<VerifyEvidenceLinkRequest, Result<VerifyEvidenceLinkResponse>>` |
| `answer/resolvers/{saveAnswer,getAssessment,submitAssignment}.ts` | same | pass `evidence`, inject deps, validate the payload shape |
| `rovo/resolvers/suggestEvidenceAction.ts` | see below | `handler(payload, context): Promise<Result<SuggestEvidenceResponse>>` |

Rovo action (merge into `manifest.yml`; confirm keys and scopes with the Forge MCP and `forge lint`):

```yaml
modules:
  llm:
    - key: fairview-llm
      model: [claude]
  rovo:agent:        # keep what exists
    - key: fairview-agent
      actions: [suggest-evidence]
  action:
    - key: suggest-evidence
      name: Suggest evidence
      function: fairview-suggest-evidence
      actionVerb: GET
      description: Returns work evidence inside the review period for one question. Never ratings or authors.
      inputs:
        reviewId: { title: Review ID, type: string, required: true, description: Review identifier }
        questionId: { title: Question ID, type: string, required: true, description: Question identifier }
        assignmentId: { title: Assignment ID, type: string, required: false, description: Own assignment. Defaults to the self-review }
  function:
    - key: fairview-suggest-evidence
      handler: rovo/resolvers/suggestEvidenceAction.handler
```

- New scopes expected: `read:graph:pull-request:external`, `read:graph:goal-update:atlassian` (perhaps `read:graph:project:atlassian`).
- The action takes the actor from the `context` (path unverified), never from inputs; with no actor: `FORBIDDEN`. It runs `runMigrations`, resolves the assignment (the given one or the actor's `SELF` in `reviewId`) and calls the same use case. It returns `Result`, does not throw, and adds no names or subject data.
- Tests: someone else's reviewer = `FORBIDDEN` in the resolvers and the action; audit with `findPeerAuthorLeak` and a search for the accountId in all responses and in `console.error`.

### U2

`@forge/bridge` adapter for `EvidenceApi` and mounting of the panel. `AnswerDraft` includes the evidence and each save sends it complete (the saver replaces per question); without a rating it stays local, like the comment; if the backend rejects a URL, show the error and remove it from the queue. Block `Next question` and `Submit` with `needsEvidence`.

## Anonymity risks

- A link chosen or pasted by a peer can identify them when FV-5 displays it (own document, URL with personal data). Resolved on 2026-11-30 (question 7): FV-5 does not show peers' evidence one by one, only how many answers carry it.
- Redaction does not cover nicknames or names of non-participants present in titles.
- The search uses the reviewer's permissions: what is attached may be invisible to whoever reads it later (the saved title remains).

## Resolved on 2026-11-29 (confirmed by the user; overrides questions 1-6, 8, 9 and 11)

1. Cards show no detail line in the MVP.
2. Texts:
   - Warning: `A 5 needs evidence. Attach at least one item to continue.`
   - Rejected link: `This link can't be added. It's outside the review period or can't be checked.`
   - Link form: field `Link`, buttons `Add` and `Cancel`.
   - Panel: `Looking for evidence…`, `No suggestions found.`, `Suggestions couldn't be loaded.`
   - Self sentence: `Your work between Jul 1 and Dec 31 related to delivery. Tick what supports your rating.` (dates and competency according to the review and the question).
3. Maximum 5 suggestions. If the LLM fails, the list without AI ordering is shown under the same title `Suggested by Rovo`. **Superseded on 2026-11-30:** with `selectedByRovo: false` the label is `Recent activity` (see `docs/DECISIONS.md`).
4. Site links that cannot be dated are rejected.
5. Title of an external link: the URL.
6. Maximum 20 evidence items per answer.
8. A 1/5 without evidence counts as answered, but does not allow submitting.
9. `reviewId` is added to `AssessmentFormView`.
11. PR: last update instead of merge. Goal: created or updated in the period.

Confirmed after W6: label `Link` for external links; the subject's Jira comments count in `activityDates` (changes the "Change of 2026-11-29" in G-I; W7 adds `read:graph:issue-comment:jira`).

The texts `1 item attached` and `A 1 needs evidence. …` are also confirmed.

10 (resolved, overrides the Rovo action section in W7): `reviewId` and `questionId` are optional. The actor comes from the `context`, never from inputs. If there is only one pending own assignment and one possible question, they are used; if there are several, the action returns the list (review name, reviewee and competency), only of the actor's own assignments. The reviewee's name is allowed here. Final prompts pending.

Added to 10 on 2026-11-30: identifiers that do not correspond to anything belonging to the actor (nonexistent, made up or someone else's) are ignored and the list of their pending assignments is returned, even if there is only one option; the response is identical for nonexistent and someone else's. With nothing pending, `NOT_FOUND`; with no actor, `FORBIDDEN`; an internal failure is not turned into a list. This overrides the `FORBIDDEN` for someone else's reviewer in the action.

7 (resolved on 2026-11-30, D-03): in FV-5 peers' evidence is not shown one by one, only how many answers carry it.

## Open questions (`TODO(D-08)`, `docs/DECISIONS.md`)

1. Detail line of each card (`Done Sep 14 · …`): what data and texts per source. Until then it is not drawn.
2. Undefined texts: warning with a 1/5 without evidence (and variants of `A 5` and the singular), rejection of a link, field and buttons of `+ Add evidence by link`, panel loading, empty or with an error, the panel sentence in Self.
3. Maximum number of suggestions (proposal: 5, as in the PNG) and whether the fallback without LLM may be shown under `Suggested by Rovo`.
4. Site links that are neither an issue nor a page (boards, spaces, goals, blogs) or that the user cannot see: proposal, reject.
5. Title of an external link: proposal, the URL.
6. Limit of evidence per answer (technical proposal: 20).
7. Peer evidence that identifies the author when displayed in FV-5: warning, filter or accepted risk.
8. Does a 1/5 without evidence count as answered when resuming and in `x of 5`? Today yes.
9. Is `reviewId` added to `AssessmentFormView`? (It is not sensitive.)
10. Rovo action: how the chat user obtains `reviewId` and `questionId`. Final prompts pending.
11. Period approximations: PR without `mergedAt` (`lastUpdatedAt` is used); goal valid by creation or update in the period.
