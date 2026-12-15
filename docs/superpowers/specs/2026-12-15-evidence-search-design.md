# Evidence search and Loom from the Teamwork Graph — design

Date: 2026-12-15. Status: **approved by the user on 2026-12-15** (the draft-the-comment button stays out, pending its own decision). Plan: `docs/superpowers/plans/2026-12-15-evidence-search.md`. Slice: evidence in the peer and self form (FV-4 / FV-6), extended by user decision (see `DECISIONS.md`, "Evidence from the whole Teamwork Graph", 2026-12-12). Deadline for the demo: 2026-12-22 12:00 PST.

## Intent and why

A reviewer sees the evidence panel as a short list of five items chosen by title. Álvaro shared a Loom that never appears as a suggestion, and there is no way to look for a better item. The user wants the reviewer to be able to find and attach the best evidence of the reviewee's real work, wherever the Teamwork Graph has it, including Loom. Evidence is what sets the product apart (user, 2026-12-12).

## Goals

1. One search box in the "Suggested by Rovo" panel that finds items of the reviewee's work in the review period, by words in the title or description.
2. Filters by type (`All`, `Jira`, `Confluence`, `Loom`, `PRs`, `Goals`) with counts.
3. **Loom** as a new evidence source, read from the Teamwork Graph (videos created by or linked to the reviewee).
4. The graph is read **once per reviewer, reviewee and period**, not once per question and not once per keystroke (this also fixes the `RATE_LIMIT_EXCEEDED` defect in `PENDING.md` §5).
5. Everything stays inside the period and inside what the reviewer is allowed to see.

## Non-goals and anti-goals

- **Not in this design:** the "draft the comment with Rovo" button. The Definition's AI table does not list it, and `DECISIONS.md` says the AI does not write a peer's opinion. It needs its own decision and design (see "Open for the user").
- No relationships between items, no Loom transcripts, no meeting recordings (`atlassianUserLinkedLoomMeetings` came back empty), no new Bitbucket or Goals verification.
- Anti-goals: a search that calls the LLM on every keystroke; any text of the search or any item title in logs; anything that lets the reviewer see items outside the period or that the graph would not show them; anything that links a reviewer with their answer (D-03).

## What was verified (2026-12-15, `david-dev`, `one-atlas-aklz`)

- The graph has `atlassianUserCreatedLoomVideos(userId, first ≤ 25, after)`, `atlassianUserLinkedLoomVideos(userId, since, first, after)` and `atlassianUserLinkedLoomMeetings(userId, window, first, after)`. `since` and `window` are ISO-8601 **durations** (`P730D`), not dates. Operation names must look like `Fairview_Xxx`.
- After the user joined the Loom groups, Álvaro's video came back in both video queries with `id`, `name`, `description`, `createdAt`, `url`, `playableDuration` and `archived` (`updatedAt`, `owner`, `transcript` and `collaborators` exist but were not read).
- Before that, the same query failed with `No Loom workspace for site data`: Loom reads depend on the reviewer having access to a Loom workspace linked to the site. The source must treat that failure like any other source failure (isolated, code logged, other sources still shown).
- The existing Jira, Confluence, Bitbucket and Goals sources already list the subject's work from the graph; the keyword search can run on those lists.

## Approaches considered

| | A. One collection per reviewer, person and period, searched in the backend | B. A graph query per search text | C. Search only the 5 items Rovo already picked |
| --- | --- | --- | --- |
| How | Read all sources once, keep the result for a short time, filter and rank in the backend. | Ask the graph to search by text on each search. | Filter the five suggestions in the browser. |
| Trade-off | Works with verified queries; deterministic; no LLM cost; fixes the rate limit. Needs a cache. | Not verified that the graph searches by text; many more calls; the rate limit already fails 3 in 13 loads. | Does not find anything new; does not solve Loom. |

**Chosen by the user (2026-12-15): A.**

## Design

### Backend

- **New source** `src/rovo/infrastructure/loomEvidenceSource.ts` implementing `EvidenceSource` (type `LOOM`). It reads created and linked videos with `since = P<days from periodFrom to today>` and merges them by video id. `activityDates = [createdAt, updatedAt]`; `archived` videos are dropped. `findByUrl` matches the `url` against the same list (used to verify a pasted Loom link that belongs to the reviewee; a pasted link that is not in the list stays a `LINK` as today).
- `SourcedEvidenceType` and `EvidenceType` gain `'LOOM'` (`src/shared/types/domain.ts`). The `evidence.type` column is `VARCHAR(16)`: no migration.
- `EvidenceCandidate` gains an optional `description` (Jira, Loom, Goals when the graph gives it). It is used only to search and is never sent to the client or to logs.
- **One collection per request key** `(reviewerId, revieweeId, periodFrom, periodTo)`: `searchEvidenceSources` already searches every source in parallel with isolated failures; it runs once and its candidates are cached. Where and for how long is a builder call (see below).
- **Two resolvers, one use case each** (`src/rovo/domain/services/`):
  - `suggestEvidence` (existing): same behaviour, now fed by the cached collection; the LLM still picks up to 5 per question; the response gains `counts` per type and `total`.
  - `searchEvidence` (new): input `{ reviewId, assignmentId, questionId, text, types?, offset? }`. Same permission rule as `suggestEvidence` (`guardReviewer`, the actor owns an open assignment). Matching is lexical: lower-case, accent-insensitive, every word of `text` must appear in `title` or `description`; ranked by number of matches in the title, then most recent activity. No LLM. Page size 10, `offset` for "Show more". Empty `text` returns the filtered list by recency.
- Resolvers return `Result<T>` and call `console.error` before returning an error. They never log `text`, titles, URLs or `accountId`.
- Anonymity: items belong to the reviewee's work; nothing returned identifies the reviewer, and the cache key is never returned. `description` never leaves the backend.

### Frontend (`static/frontend/src/features/answerForm/evidence/`)

Panel layout (proposed copy in English, to be approved):

```
Suggested by Rovo · <competency>
Evidence from <Name>'s work, <periodFrom> – <periodTo>
[ 🔍 Search <Name>'s work…                          ✕ ]
[All 18] [Jira 9] [Confluence 4] [Loom 2] [PRs 2] [Goals 1]

☑ ▶ Loom video · Improve Communication with Bridge · 1 min · Dec 10
☐ 📄 Confluence page · …
Showing 5 of 18 · Show more
+ Add evidence by link
```

- With no text, the five Rovo suggestions show first. With text (debounced ~300 ms) the panel shows the backend results, with a count.
- Empty result: `Nothing in <Name>'s work matches "<text>". You can add a link.`
- Selected items stay selected while searching and filtering; the existing `buildRows` merge by URL still applies.
- Loom rows use a Loom icon and the label `Loom video · <m> min · <Mon d>`. This fills `EvidenceCandidateView.detail`, which is absent today (TODO(D-08)); the same field can later carry `Done Nov 28` for Jira.
- Styles in the same `.tsx` with `cssMap`, ADS tokens, the existing AI-style panel. The search box and the type filter use ADS components.

### Texts and rules to update

- `Review rules` → "Evidence and AI" (D-11): evidence types now include Loom videos, and the reviewer can search the reviewee's work. Review the accordion copy against the D-11 table.
- `DECISIONS.md`: record Loom as an extension of the Definition's evidence types (user decision 2026-12-12), the search box, and the `LOOM` type. `PENDING.md` §4: update the parked item.

## Constraints

- Forge: 25 s per resolver call; one graph read per source per collection; no `Promise.all` with one SQL query per item (`CLAUDE.md`).
- Teamwork Graph rate limit: sources are read at most once per collection; a failed source never blocks the others.
- Evidence stays inside `periodFrom..periodTo` (the shared `filterByPeriod`), with the existing sample-data exception only for sample reviews.
- Frontend renders only; no filtering rules, thresholds or counts computed in the UI beyond what the backend returns.
- Permissions are decided in the resolver. UI in English. No new `any`. `domain` imports nothing from Forge, SQL or React.

## Tests (minimum)

- `loomEvidenceSource`: maps graph nodes, merges created and linked by id, drops archived, isolates the `No Loom workspace` failure.
- `searchEvidence` use case: accent- and case-insensitive match on title and description; ranking; type filter; `offset`; period filter; the reviewer must own an open assignment; another user gets `FORBIDDEN`.
- No `accountId`, description or cache key in any response (anonymity test, as in FV-4).
- `suggestEvidence` reads the graph once for several questions of the same assignment.
- Frontend: typing filters, selection survives a search, empty state, type counts.
- Visual check in `david-dev` against the layout above (rule "UI is checked by looking at it").

## Calls left to the builder (marked as my proposals)

1. **Where the collection is cached.** Proposal: a small Forge SQL table `evidence_collection` keyed by `(reviewer_id, reviewee_id, period_from, period_to)` with a JSON payload and `fetched_at`, valid for 15 minutes; or, if simpler, an in-memory cache per invocation plus the browser sending the question list in one call. The reviewer–reviewee pair is already in `assignments`, so the table adds no new link, but it must not be returned or logged.
2. **Page size and default window** of the Loom read (`since`): proposal 10 per page, `P` equal to the days since `periodFrom`, up to 25 items per query and at most 3 pages.
3. **Filter component** (tabs, tag buttons or select): ADS choice by the implementer.

## Open for the user

1. **Approve this design** (or tell me what to change).
2. **Draft-the-comment button:** it needs a decision first. The Definition's "Role of AI" table has no entry for it and `DECISIONS.md` says the AI does not write a peer's opinion. Proposal: a separate small design after this one, where the button only fills an editable draft from the question, the rating and the titles of the selected evidence, never changes the rating, and the reviewer signs the text.
3. **Demo data:** Álvaro's Loom is from 2026-12-10, so the review period must include that date. Also, readers need access to the Loom workspace linked to the site (the user had to join the Loom groups).
