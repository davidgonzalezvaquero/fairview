# Evidence search and Loom — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A search box and type filters in the evidence panel, plus Loom videos as a new evidence source, all read from the Teamwork Graph once per reviewer, reviewee and period.

**Architecture:** Every evidence source is read once into a "collection" (cached 15 minutes in Forge SQL, key includes the reviewer because the graph runs with the reviewer's permissions). `suggestEvidence` (Rovo picks 5) and the new `searchEvidence` (lexical, no LLM) both read that collection. Loom is a new `EvidenceSource`.

**Tech Stack:** Forge (Node, `@forge/api` `requestTeamworkGraph`, `@forge/sql`), TypeScript, hexagonal `domain/infrastructure/resolvers`, Jest, React + Atlaskit (Forge Custom UI).

**Spec:** `docs/superpowers/specs/2026-12-15-evidence-search-design.md` (approved 2026-12-15). Read it and `AGENTS.md` first.

## Global Constraints

- Work only on this feature. Do not touch other slices. Do not run `forge deploy`, `forge install` or `forge register` without the user's explicit confirmation. Commit steps below are suggested messages: commit only if the user has asked.
- `npm run validate` and `forge lint` must pass before a task is called done.
- Resolvers return `Result<T>`, never throw, and call `console.error` before returning an error. Permissions are decided in the resolver (`guardReviewer`).
- No `accountId` of a peer author in any DTO, log or screen (D-03). Never log the search text, titles, descriptions or URLs. `description` and `activityDates` never reach the client.
- Evidence stays inside `periodFrom..periodTo` (`filterEvidenceByPeriod`).
- Forge SQL: no per-item queries or `Promise.all` of queries. One graph read per source per collection.
- UI in English; ADS tokens; `cssMap` defined in the same `.tsx` that uses it; no new `any`; `domain` imports nothing from Forge, SQL or React.
- Loom graph facts (verified 2026-12-15): `atlassianUserCreatedLoomVideos(userId, first ≤ 25, after)` and `atlassianUserLinkedLoomVideos(userId, since, first, after)`; `since` is an ISO-8601 **duration** (`P730D`), not a date; operation names must look like `Fairview_Xxx`; fields used: `id name description createdAt updatedAt url playableDuration archived`; node type `LoomVideo` (use `... on LoomVideo`); a site without a readable Loom workspace fails with `No Loom workspace for site data`.

## Review Focus

- Loom workspace unreadable (error or `null` node) → the source fails alone, the other sources still show, and nothing is cached from that load.
- Search text with capitals, accents, regex characters (`.*(`), only spaces, or 500 characters → same results as the plain word, no crash, text capped at 100 characters.
- A pasted Loom link with a tracking parameter (`?sid=…`) of a video already in the collection → one row, typed `LOOM`.
- Moving fast between questions or typing while a request is in flight → a late response never overwrites a newer one, and ticked items stay ticked.
- A collection cached for reviewer A is never served to reviewer B for the same reviewee, and an entry older than 15 minutes is not served.

---

### Task 1: Shared types, candidate description, Loom label

**Files:**
- Modify: `src/shared/types/domain.ts`, `src/shared/types/api.ts`, `src/evidence/domain/entities.ts`
- Modify: `static/frontend/src/features/answerForm/evidence/evidenceTypeLabel.ts`
- Test: `static/frontend/src/features/answerForm/evidence/__tests__/evidenceTypeLabel.test.ts`

**Interfaces:**
- Produces (all in `@shared/types`):
  - `EvidenceType` gains `'LOOM'`; `SourcedEvidenceType` follows (`Exclude<…, 'LINK'>`).
  - `EvidenceCandidate.description?: string` (backend-only, `src/evidence/domain/entities.ts`).
  - `SuggestEvidenceResponse` gains `total: number` and `counts: EvidenceCounts`, where `type EvidenceCounts = Readonly<Partial<Record<SourcedEvidenceType, number>>>`.
  - `SearchEvidenceRequest { reviewId: string; assignmentId: string; questionId: string; text: string; types?: readonly SourcedEvidenceType[]; offset?: number }` and `SearchEvidenceResponse { items: readonly EvidenceSuggestionView[]; total: number; counts: EvidenceCounts }`.

- [ ] **Step 1: Write the failing test** in `evidenceTypeLabel.test.ts`: `evidenceTypeLabel({type:'LOOM', title:'x', url:'https://www.loom.com/share/abc'})` equals `{ text: 'Loom video', icon: 'loom' }`; a `LINK` to loom.com keeps the same result.
- [ ] **Step 2: Run** `npm --prefix static/frontend test -- evidenceTypeLabel` → FAIL (type error / no case).
- [ ] **Step 3: Add the types above and the `'LOOM'` case** in `evidenceTypeLabel` (same return as the Loom `LINK`). Fix every exhaustive `switch`/`Record` the compiler flags (`npm run typecheck`).
- [ ] **Step 4: Run** the same test and `npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `Add the LOOM evidence type and the search DTOs`.

### Task 2: Loom evidence source

**Files:**
- Create: `src/rovo/infrastructure/loomEvidenceSource.ts`
- Modify: `src/rovo/infrastructure/evidenceSources.ts`
- Test: `src/rovo/infrastructure/__tests__/loomEvidenceSource.test.ts` (mock `listNodes` from `../../shared/infrastructure/teamworkGraph` the way `evidenceSources.test.ts` mocks it)

**Interfaces:**
- Consumes: `listNodes<T>(query, variables, field, …)`, `toUserAri` (`src/shared/infrastructure/teamworkGraph.ts`); `compactDates`, `selectCandidates`, `found`, `parseWebUrl` (`candidates.ts`).
- Produces: `export const loomEvidenceSource: EvidenceSource` with `type: 'LOOM'`, added to `evidenceSources`.

- [ ] **Step 1: Write failing tests**, with these names and assertions:
  - `maps a video`: node `{id, name:'Improve Communication with Bridge', description:'d', createdAt:'2026-12-10T15:08:41.237Z', url:'https://www.loom.com/share/1de523c6ab264c68b9b77f7899ae3e16', playableDuration:56.039, archived:false}` → one candidate `{type:'LOOM', externalId:'1de523c6ab264c68b9b77f7899ae3e16', title, url, description:'d', detail:'1 min · Dec 10', activityDates:['2026-12-10T15:08:41.237Z']}` (`externalId` is the last path segment of `/share/<id>`; `detail` is `<max(1, round(seconds/60))> min · <Mon d>` with an English month table, not `Intl`).
  - `merges created and linked by video id` (same id in both queries → one item).
  - `drops archived videos and nodes without a name or url`.
  - `queries a window that covers the period` (the `since` variable is `P<n>D`, `n` = whole days from `periodFrom` to today, minimum 1).
  - `findByUrl matches by video id` (`https://loom.com/share/<id>?sid=zzz` finds the item whose url is `https://www.loom.com/share/<id>`; an unrelated Loom url returns `NOT_RECOGNISED`; a non-Loom url returns `NOT_RECOGNISED`).
  - `propagates a graph failure` (`listNodes` rejects → `searchItems` rejects, so the caller isolates it).
- [ ] **Step 2: Run** `npx jest src/rovo/infrastructure/__tests__/loomEvidenceSource.test.ts` → FAIL.
- [ ] **Step 3: Implement `loomEvidenceSource`** with two operations named `Fairview_ListCreatedLoomVideos` and `Fairview_ListLinkedLoomVideos` (fragment `... on LoomVideo { id name description createdAt updatedAt url playableDuration archived }`), reading both through `listNodes`; `searchItems` returns `selectCandidates(merged, query)`. Register it last in `evidenceSources`.
- [ ] **Step 4: Run** the test file and `src/rovo/infrastructure/__tests__/evidenceSources.test.ts` → PASS.
- [ ] **Step 5: Commit** `Read Loom videos from the Teamwork Graph as evidence`.

### Task 3: Lexical search over a collection

**Files:**
- Create: `src/evidence/domain/services/searchCandidates.ts`
- Test: `src/evidence/domain/services/__tests__/searchCandidates.test.ts`

**Interfaces:**
- Produces: `searchCandidates(candidates: readonly EvidenceCandidate[], options: { text: string; types?: readonly SourcedEvidenceType[]; offset?: number; pageSize?: number }): { items: readonly EvidenceCandidate[]; total: number; counts: EvidenceCounts }`. `counts` is over the items matching the text **ignoring** `types`; `total` is after `types`; `pageSize` defaults to 10, `offset` to 0; `text` is trimmed and capped at 100 characters.

- [ ] **Step 1: Write failing tests**: `matches title and description` ; `is case- and accent-insensitive` ("comunicacion" finds "Comunicación"); `requires every word` ; `treats regex characters literally` ("a.*(" does not throw and matches nothing unless present); `empty or blank text keeps everything, newest activity first`; `ranks title matches before description-only matches, then newest`; `counts ignore the type filter, total respects it`; `offset and pageSize slice the page`.
- [ ] **Step 2: Run** `npx jest src/evidence/domain/services/__tests__/searchCandidates.test.ts` → FAIL.
- [ ] **Step 3: Implement** by normalizing with `String.prototype.normalize('NFD')` minus combining marks and `toLowerCase`, splitting the text on whitespace, and using plain `includes` (no regex).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `Add the lexical evidence search`.

### Task 4: One cached collection per reviewer, person and period

**Files:**
- Create: `src/rovo/domain/services/loadEvidenceCollection.ts`, `src/rovo/infrastructure/sqlEvidenceCollectionCache.ts`
- Modify: `src/rovo/domain/ports.ts`, `src/shared/infrastructure/sql/schema.ts`, `src/shared/infrastructure/sql/migration.ts`, `src/rovo/domain/services/suggestEvidence.ts`, `src/rovo/resolvers/dependencies.ts`
- Test: `src/rovo/domain/services/__tests__/loadEvidenceCollection.test.ts`, extend `suggestEvidence.test.ts`, `src/rovo/infrastructure/__tests__/sqlEvidenceCollectionCache.test.ts`

**Interfaces:**
- Produces in `src/rovo/domain/ports.ts`:
  - `EvidenceCollectionKey { reviewerId: string; revieweeId: string; periodFrom: IsoDateTime; periodTo: IsoDateTime }`
  - `EvidenceCollectionCache { get(key: EvidenceCollectionKey, now: Date): Promise<readonly EvidenceCandidate[] | undefined>; put(key: EvidenceCollectionKey, items: readonly EvidenceCandidate[], now: Date): Promise<void> }` (an entry is fresh for 15 minutes).
- Produces: `loadEvidenceCollection(key: EvidenceCollectionKey, dependencies: { sources; filterByPeriod; onFailure; timeoutMs; cache?: EvidenceCollectionCache; now?: () => Date }): Promise<readonly EvidenceCandidate[] | null>` — returns the cached list if fresh; otherwise runs `searchEvidenceSources` with `limit: 50` per source and, **only if no source failed**, stores it. `null` when every source failed.
- `SuggestEvidenceDependencies` gains `readonly cache?: EvidenceCollectionCache`. `suggestEvidence` uses `loadEvidenceCollection`, gives the LLM `collection.slice(0, 40)` (previous behaviour: 10 per source), and returns `total` and `counts` computed from the whole collection.
- SQL table `evidence_collection(reviewer_id VARCHAR(255), reviewee_id VARCHAR(255), period_from VARCHAR(32), period_to VARCHAR(32), payload MEDIUMTEXT NOT NULL, fetched_at DATETIME NOT NULL, PRIMARY KEY (reviewer_id, reviewee_id, period_from, period_to))`, migration `v016_create_evidence_collection_table`; `put` is an upsert.

- [ ] **Step 1: Write failing tests**: `serves a fresh cached collection without calling the sources` ; `ignores an entry older than 15 minutes` ; `does not cache when a source failed` (onFailure called → `put` not called) ; `caches when all sources succeed` ; `returns null when every source failed` ; `a cache entry of another reviewer is not used` (cache fake keyed by the full key) ; `suggestEvidence asks the sources once for two questions of one assignment` ; `suggestEvidence response carries total and counts per type and no description`; SQL adapter: `round-trips a payload`, `upserts the same key`, `get ignores an expired row` (mock `@forge/sql` the way `sqlAppConfigStore` tests do).
- [ ] **Step 2: Run** `npx jest src/rovo` → FAIL.
- [ ] **Step 3: Implement** the port, service, adapter and migration; wire `cache: sqlEvidenceCollectionCache` in `dependencies.ts`. Payload is `JSON.stringify(items)`; parse defensively and treat a corrupt payload as a miss.
- [ ] **Step 4: Run** `npx jest src/rovo src/shared/infrastructure` and `npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `Read the evidence sources once per reviewer, person and period`.

### Task 5: `searchEvidence` use case and resolver

**Files:**
- Create: `src/rovo/domain/services/searchEvidence.ts`, `src/rovo/resolvers/searchEvidence.ts`
- Modify: `src/app/resolvers.ts`
- Test: `src/rovo/domain/services/__tests__/searchEvidence.test.ts`, `src/rovo/resolvers/__tests__/searchEvidence.test.ts` (same style as the existing `suggestEvidence` resolver tests)

**Interfaces:**
- Consumes: `loadOpenAssignment` (`src/answer/domain/services/loadOpenAssignment`), `loadEvidenceCollection`, `searchCandidates`, `suggestEvidenceDependencies`.
- Produces: `searchEvidence(input: SearchEvidenceRequest & { actorAccountId: string }, dependencies: SuggestEvidenceDependencies): Promise<Result<SearchEvidenceResponse>>`; resolver `searchEvidence` registered in `handlers` of `src/app/resolvers.ts`.

- [ ] **Step 1: Write failing tests**: `returns matching items, total and counts` ; `applies the type filter and offset` ; `only the reviewer who owns an open assignment can search` (another account → `FORBIDDEN` or `NOT_FOUND`, same as `suggestEvidence`); `rejects a question that is not in the review` ; `rejects a non-string text and caps it at 100 characters` ; `every source failed returns INTERNAL_ERROR 'Unable to load evidence'` ; `response items carry no description, activityDates, accountId or cache key` (use `findPeerAuthorLeak` like the existing test); `never logs the search text` (spy on `console.error`/`console.warn`).
- [ ] **Step 2: Run** `npx jest src/rovo` → FAIL.
- [ ] **Step 3: Implement** both files following `suggestEvidence` and its resolver (`guardReviewer`, `logRejection`, `logFailure`, validation of `reviewId`, `assignmentId`, `questionId`, `text` strings and `types`/`offset`). Map candidates to `EvidenceSuggestionView` field by field (`type, externalId, title, url, detail`).
- [ ] **Step 4: Run** `npx jest src/rovo` and `npm run typecheck` → PASS.
- [ ] **Step 5: Commit** `Add the searchEvidence resolver`.

### Task 6: Frontend port, adapter and hook

**Files:**
- Modify: `static/frontend/src/ports/EvidenceApi.ts`, `static/frontend/src/adapters/forgeBridgeEvidenceApi.ts`, any in-memory/fake `EvidenceApi` used by frontend tests (search with `grep -rn "EvidenceApi" static/frontend/src`)
- Create: `static/frontend/src/features/answerForm/evidence/useEvidenceSearch.ts`
- Test: `static/frontend/src/features/answerForm/evidence/__tests__/useEvidenceSearch.test.ts`

**Interfaces:**
- Produces: `EvidenceApi.searchEvidence(request: SearchEvidenceRequest): Promise<Result<SearchEvidenceResponse>>`; `useEvidenceSearch(api: EvidenceApi, target: { reviewId; assignmentId; questionId }, query: { text: string; type?: SourcedEvidenceType; page: number }): { status: 'idle' | 'loading' | 'ready' | 'error'; items: readonly EvidenceSuggestionView[]; total: number; counts: EvidenceCounts }`. `status` is `idle` while `text` is blank and `type` is undefined. The request fires 300 ms after the last change (use fake timers in tests); `page` maps to `offset = page * 10` and pages accumulate.

- [ ] **Step 1: Write failing tests**: `stays idle with no text and no type` ; `debounces typing into one request` ; `a late response of an old text does not overwrite a newer one` ; `changing question resets items` ; `an error result sets status error`.
- [ ] **Step 2: Run** `npm --prefix static/frontend test -- useEvidenceSearch` → FAIL.
- [ ] **Step 3: Implement** the adapter call (`invoke('searchEvidence', request)` with `unwrapResponse`, same as `suggestEvidence`) and the hook with a cancel flag like `useEvidenceSuggestions`.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `Add the evidence search to the frontend port`.

### Task 7: Panel UI

**Files:**
- Create: `static/frontend/src/features/answerForm/evidence/EvidenceSearchBar.tsx` (search box and `✕`), `EvidenceTypeFilter.tsx` (type chips with counts)
- Modify: `EvidencePanel.tsx`, `useEvidenceRows.ts` only if needed, `EvidenceItem.tsx` (show `detail` as the secondary line if it does not yet)
- Test: `static/frontend/src/features/answerForm/evidence/__tests__/EvidencePanel.test.tsx`

**Interfaces:**
- Consumes: `useEvidenceSearch`, `useEvidenceSuggestions` (now also returns `total` and `counts`; extend its state type), `buildRows`.
- Produces: the panel of the spec: with no text and `All`, the Rovo suggestions plus the type counts from `suggestEvidence`; with text or a type, the rows from `searchEvidence`; `Show more` appends the next page while `items.length < total`. Copy (English, as in the spec): placeholder `Search <Name>'s work…`; empty state `Nothing in <Name>'s work matches "<text>". You can add a link.`; counter `Showing <n> of <total>`.

- [ ] **Step 1: Write failing tests** (React Testing Library, fake `EvidenceApi`): `shows the Rovo suggestions and type counts first` ; `typing shows the search results and the count` ; `a type chip filters` ; `ticked items stay ticked after searching and clearing` ; `shows the empty state with the typed text` ; `Show more appends the next page` ; `a Loom row shows the Loom icon, its detail line and a link that opens in a new tab`.
- [ ] **Step 2: Run** `npm --prefix static/frontend test -- EvidencePanel` → FAIL.
- [ ] **Step 3: Implement** the two small components and wire them into `PanelContent`; styles with `cssMap` in each `.tsx` and ADS tokens; the panel keeps the AI-style border and background; the search `Textfield` and the filter use Atlaskit components (implementer's choice between `Tag`-like buttons and tabs, keyboard accessible, counts announced in the accessible name).
- [ ] **Step 4: Run** the frontend tests, `npm run validate`, `forge lint` → PASS. Then build and **look at it** with the tunnel as in `CLAUDE.md` rule "UI is checked by looking at it" (Playwright against `one-atlas-aklz`, Álvaro's Loom attached, no console errors) — ask the user before any `forge deploy`.
- [ ] **Step 5: Commit** `Add the search and type filters to the evidence panel`.

### Task 8: Docs and rules

**Files:**
- Modify: `docs/DECISIONS.md`, `docs/PENDING.md`, `docs/SLICES.md`, the `Review rules` accordion copy (find it with `grep -rn "Evidence and AI" static/frontend/src`) and its D-11 table

- [ ] **Step 1:** In `DECISIONS.md` add a short entry under "Evidence from the whole Teamwork Graph": Loom type `LOOM` approved (design 2026-12-15), search box, collection cache (15 min, SQL table `evidence_collection`), draft-comment button still pending a decision.
- [ ] **Step 2:** Update `PENDING.md` §4 (parked item resolved) and the Loom row of the table (07), and `SLICES.md` FV-4/FV-6 notes.
- [ ] **Step 3:** Update the "Evidence and AI" accordion copy and its D-11 row: evidence types include Loom videos and the reviewer can search the reviewee's work. Get the user's approval of the new sentence before keeping it.
- [ ] **Step 4:** Run `npm run validate`.
- [ ] **Step 5: Commit** `Document the evidence search and Loom`.
