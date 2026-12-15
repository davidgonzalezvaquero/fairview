# Block 1 contract: FV-2 and FV-3

Types: `@shared/types` (`api.ts`, `domain.ts`). Ports: `src/{assignment,review,answer}/domain/ports.ts`. Decisions: `docs/DECISIONS.md`.

## Before W2 (orchestrator)

- Install in `static/frontend` any missing ADS dependencies: `@atlaskit/modal-dialog`, `@atlaskit/tooltip` (A-U), `@atlaskit/radio`, `@atlaskit/textarea` (B-U) and `@atlaskit/lozenge` / `@atlaskit/avatar` if they are not declared. No `ui-impl` touches `package.json`.
- Done: product points resolved (see "Product decisions").

## Common rules

- No evaluation DTO carries `accountId`. The actor comes from `jiraIdentityProvider`, never from the payload.
- If a display name is missing: `err('INTERNAL_ERROR', …)`. Never use the accountId as a name.
- Use cases: `(input, dependencies) => Promise<Result<T>>`.
- Manager without a resolver (D-04); the exclusion rule is kept and tested.

## Ports: who implements them (all already defined by C1)

| Port | Defined in | Implemented by | Export |
|---|---|---|---|
| `CollaborationSignalsGateway` (`TeamworkGraphGateway` is an alias) | assignment/domain/ports.ts | A-I `assignment/infrastructure/collaboratorsGateway.ts` | `teamworkGraphCollaboratorsGateway` (same name) |
| `ReviewLaunchRepository` | review/domain/ports.ts | A-I `review/infrastructure/sqlReviewRepository.ts` | `sqlReviewLaunchRepository` |
| `Clock` (review and answer) | ports.ts of each entity | R1, in the composition | `{ now: () => new Date().toISOString() }` |
| `AnswerRepository` | answer/domain/ports.ts | B-I `answer/infrastructure/sqlAnswerRepository.ts` | `sqlAnswerRepository` |
| `ReviewerAssignmentRepository` | answer/domain/ports.ts | B-I `answer/infrastructure/sqlReviewerAssignmentRepository.ts` | `sqlReviewerAssignmentRepository` |
| `ParticipantNameReader` | answer/domain/ports.ts | B-I `answer/infrastructure/participantNameReader.ts` | `participantNameReader` |
| `AssessmentReviewReader` | answer/domain/ports.ts | already satisfied by `sqlReviewRepository` | R1 injects it |

## W2 (in parallel, no shared files)

Backend paths are relative to `src/`; frontend paths, to `static/frontend/src/`. Each task includes its own `__tests__`.

| Task | Files it owns | Signatures and rules |
|---|---|---|
| A-D | `assignment/domain/services/**`, `review/domain/services/launchReview.ts` (+ test) | `assignPeers` keeps its signature. A/B/C labels by deterministic shuffle seeded with `reviewId+revieweeId`. Reason: signals > 0 joined with ` · ` (see decision 1). `launchReview(input: LaunchReviewRequest, deps: { reviews: ReviewLaunchRepository; clock: Clock }): Promise<Result<Review>>`; `NOT_FOUND` if it does not exist, `VALIDATION_ERROR` if it is not Draft or `markLaunched` returns false |
| A-I | `assignment/infrastructure/**`, `review/infrastructure/{sqlReviewRepository,sqlReviewPeopleRepository,reviewViewBuilder}.ts`, `participant/infrastructure/**` | Gateway per `spike-d10.md`. `sqlReviewLaunchRepository`: `UPDATE … WHERE id = ? AND status = 'DRAFT'`. `sqlReviewPeopleRepository` copies `reason` to `AssignedPeerView`; `reviewViewBuilder` copies it to `ReviewPeerView` only if the review is Draft (with a test). `listManagers` with no persisted query (D-04) |
| A-U | `features/reviewDetail/**`, `features/reviews/hooks/useReviewDetail.ts`, `ports/ReviewLaunchApi.ts` (new) | `interface ReviewLaunchApi { launchReview(request: LaunchReviewRequest): Promise<Result<LaunchReviewResponse>> }`. `ReviewDetail` receives an optional prop `launchApi?: ReviewLaunchApi`; without it the button stays disabled. After launching: update the review and open Insights (`No insights yet`). `reason` in the chip tooltip |
| B-D | `answer/domain/services/**` | See signatures below |
| B-I | `answer/infrastructure/**`, `review/infrastructure/sqlReviewCompletionRepository.ts` | The three adapters in the port table. Upsert: look up by `assignment_id` + `question_id`, then update or insert (the table has no unique index). **Fix completeness**: today any assignment with answers counts as submitted; it must count `status = 'SUBMITTED' AND removed_at IS NULL` (with a test) |
| B-U | `features/{myReviews,answerForm}/**`, `pages/{MyReviewsPage,AssessmentPage}.tsx`, `ports/AssessmentApi.ts` (new) | Port and props below. Fake adapter in `features/myReviews/fakeAssessmentApi.ts` |

### B-D

```ts
// buildMyAssignments.ts
buildMyAssignments(input: { actorAccountId: string; reviewId?: string },
  deps: { assignments; reviews; answers; names }): Promise<Result<MyAssignmentsView>>
// getAssessment.ts
getAssessment(input: { actorAccountId: string; assignmentId: string },
  deps: { assignments; reviews; answers; names }): Promise<Result<AssessmentFormView>>
// saveAnswer.ts
saveAnswer(input: SaveAnswerRequest & { actorAccountId: string },
  deps: { assignments; reviews; answers; ids; clock }): Promise<Result<Answer>>
// submitAssignment.ts
submitAssignment(input: SubmitAssignmentRequest & { actorAccountId: string },
  deps: { assignments; reviews; answers }): Promise<Result<SubmitAssignmentResponse>>
// resumeAtFirstUnanswered.ts
resumeAtFirstUnanswered(questions: readonly Question[], answers: readonly Answer[]): number
```

- `deps` types: `assignments: ReviewerAssignmentRepository`, `reviews: AssessmentReviewReader`, `answers: AnswerRepository`, `names: ParticipantNameReader`, `ids: IdProvider`, `clock: Clock`.
- Nonexistent or removed assignment: `NOT_FOUND`. Belonging to another reviewer: `FORBIDDEN`. Review not Open or assignment already submitted (get, save, submit): `VALIDATION_ERROR`.
- `saveAnswer`: integer rating 1–5, a question of that review, empty comment = absent; the first answer moves the assignment to `IN_PROGRESS`.
- `submitAssignment`: all questions answered.
- Cards: only Open reviews with pending items; Self first; `status` is `NOT_STARTED` if `answeredCount` is 0.
- `anonymousToName`: the reviewee's first name (wireframe 07, `Anonymous to Lucía`).

### B-U: port and pages

```ts
// ports/AssessmentApi.ts
export interface AssessmentApi {
  getMyAssignments(request?: GetMyAssignmentsRequest): Promise<Result<GetMyAssignmentsResponse>>;
  getAssessment(request: GetAssessmentRequest): Promise<Result<GetAssessmentResponse>>;
  saveAnswer(request: SaveAnswerRequest): Promise<Result<SaveAnswerResponse>>;
  submitAssignment(request: SubmitAssignmentRequest): Promise<Result<SubmitAssignmentResponse>>;
}
// pages
MyReviewsPage(props: { api: AssessmentApi; onOpenAssessment: (assignmentId: string) => void })
AssessmentPage(props: { api: AssessmentApi; assignmentId: string; onBack: () => void })
```

- A comment cannot be saved without a rating (`Answer.rating` is required): it stays in local state until a score is chosen.
- `Start` button if `NOT_STARTED`, `Continue` if `IN_PROGRESS`.
- Out of scope for this block: `My results` table (FV-8), evidence panel and `+ Add evidence by link` (block 2).

## W3 (R1 and U1 in parallel)

| Task | Files it owns | Content |
|---|---|---|
| R1 | `{assignment,review,answer}/resolvers/**`, `app/resolvers.ts`, `manifest.yml` | `review/resolvers/launchReview.ts` (`guardHrAdmin`, use case, returns `reviewViews.buildDetail`); `answer/resolvers/{getMyAssignments,getAssessment,saveAnswer,submitAssignment}.ts` and `guardReviewer.ts` (`runMigrations` + identity). `functionKey` = file name. Scopes from `spike-d10.md` |
| U1 | `static/frontend/src/{ports,adapters,app}/**`, `pages/ReviewsPage.tsx`, deletion of `features/myReviews/fakeAssessmentApi.ts` | `@forge/bridge` adapters for `ReviewLaunchApi` and `AssessmentApi`; pass `launchApi` to `ReviewDetail`; `My reviews` and form routes in `App.tsx` |

## Product decisions (confirmed by the user, 2026-11-28)

Leave no `TODO` for these points.

1. Reason (A-D): `N shared work items · M comments · N co-edited pages · N shared goals`, omitting signals at 0. Texts in a constant. `Same team` is kept for the fallback.
2. Launch modal (A-U): title `Launch review?`, text `Reviews will appear in My reviews. This can't be undone.`, buttons `Cancel` and `Launch review`.
3. A-U removes the subtitle `Launch emails each person…` from `features/reviewDetail/ReviewDetail.tsx` (D-01).
4. Final submit button of the form (B-U): `Submit`.
5. Self form (B-U): the same as Peer, with a `Self` label and no `Anonymous to X`. The label next to the period uses `reviewName`.
6. Answering only requires the review to be Open; `windowOpens`/`windowCloses` are not validated (closing by date arrives in FV-5).
7. After submitting it cannot be edited. `reason` is exposed only in Draft (D-03).
8. Insights empty state in Draft: `Launch the review to add each self-review and assigned peer review to My reviews.` (already applied).
9. Texts added by B-U (`No pending reviews`, `Saving…`, `Saved`, errors and loading states) are kept; buttons as in the PNG (`Save`, `Next question`).
10. R1: if a signal source fails when saving the draft, the resolver returns a clear error and the user can retry by saving again; old assignments must not remain as if they were valid. Today `saveReviewWithPeople` has already saved the review and participants when the gateway fails.

## W2 notes for W3 and W4

- R1: add scopes `read:jira-work`, `search:confluence`, `read:graph:goal:atlassian` (not verified with the Forge MCP); `read:graph:{worker,position}:external` are no longer used.
- R1: the `answer` use cases do not catch adapter exceptions; the resolvers must. `ParticipantNameReader` queries Teamwork Graph `asUser` as the reviewer.
- W4: test signals and timings on the site (goals query not executed; 25 s limit); a double autosave without a unique index can duplicate answers; `listTeamMembers` requests 25 with no pagination; a participant without a name makes both the list and the detail fail.
- W4 (visual): the scale radio goes next to the number, not above it (wireframe 07); a comment without a score is lost on leaving.

## Risks and gaps

- Assignment runs in `saveDraftReview` (not in launch): with REST/CQL it can exceed the resolver's 25 s. Measure in W4.
- FV-3 "optional evidence with URL" is not met in block 1; it arrives in block 2.
- Until block 2, a Peer evaluation with 1 or 5 can be submitted without evidence (FV-4).
- `sqlReviewPeopleRepository` today uses the accountId as the name if it is missing (`?? participant.accountId`): A-I must review it without inventing text.
