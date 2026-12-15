# Plan: Improvements v3 + meeting of 2026-12-14

**Sources**: Confluence [Improvements v3](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/22085636/Improvements+v3) (Leo, 2026-12-14; screenshots in the scratchpad, to be copied to `docs/wireframes/v4/`) and the meeting of 2026-12-14 (the user's messages).
**Complexity**: Medium-high (the heaviest parts: sample data, the card for point 00 and the company reference).
**Status**: decisions in progress; no code has been written.

## Decisions made (record in `docs/DECISIONS.md` when implementing)

### Improvements v3 (Leo)
| # | Decision | Source |
|---|---|---|
| 01 | `Themes over time` → `Recommended focus areas`: **only the title changes**; the content (Rovo's Rising/Falling themes) stays the same | User, 2026-12-14 |
| 03 | `Teams over time` → `Teams vs. Company Average`. The reference of each cell is calculated **over the whole company for all roles**, not over the viewer's scope (today `aggregateAcrossReviews.ts:106`) | User, 2026-12-14 |
| 06 | Jira now says "Space", not "Project": **change all UI texts** (title `Spaces and clients`, column, subtitle, the Insights `Project` filter, tooltips and accessible texts). Internal names (types, fields, SQL) stay | User, 2026-12-14 |
| 07 | Remove `Peer rating distribution` (UI and the DTO's `distribution` field); `Recurring themes` takes up the row | Page |

### Meeting
| Topic | Decision |
|---|---|
| Rovo modal | Title and button: `Suggest questions with Rovo`. `Ask for changes` goes above the suggestions |
| AI style | 4-color Rovo border (`color.rovo.border.blue/purple/saffron/lime`, flat colors, clockwise) **only while Rovo is generating** (spinners for themes, focus areas, summary and modal). Finished content keeps `Card tone="rovo"` |
| Icon | Replace `RovoSparkle` with `@atlaskit/icon/core/ai-sparkle` everywhere (`RovoLabel`, `SummaryByRovo`, `EvidenceSourceLabel`, modal title) |
| Period labels | `Q2 '26` on axes and headers; `Q2 2026` in tooltips and texts. Annual review: `2025` on axes and `Year 2025` in tooltips |
| Charts | They should fill more of the card (taller MiniBars, charts with more height and less margin). Checked in the browser |
| Sample: evidence | In each review, every question has at least one answer with evidence. Target ramp per review: 40–50% in the oldest and 80–90% in the latest. Links may be repeated between reviews (it is accepted that a review has evidence from outside its period; D-07 used to prevent this) |
| Sample: calendar | Last year: 1 **annual** review with team A only and 3 quarterly ones (Q2–Q4 2025), one per quarter with teams B–E together. This year: 4 quarterly with the 5 teams. Plus the current Open one. In total 8 Closed and 1 Open |
| Sample: size | Up to 5 teams (before 3, D-07 point 15) and 20 people (before 12). Measure that the Add fits in 25 s; if not, split it |

## Pending an answer
- **Leo**
  - 00: which card it replaces, what "your average" is, whether it is grouped by quarter or by review, and what the −100…100 screenshot means.
  - 02: what happens with the big evidence chart.
  - 04: whether it is sorted by |gap| from largest to smallest, whether the warning triggers at |gap| > 1 and what to do with the text "No rankings".
  - 05: where "AVG" goes.

## Decisions added (2026-12-14)
- **F**: the range of the KPI cards reads `Last 3 reviews · Q2 '26 → Q4 '26`, according to the chosen range. It will be reviewed once seen.
- **06**: Leo's title, `Spaces and clients`, is kept, even though D-13 says the concept "client" does not exist. Noted.
- **Company average**: the manager compares their team with the company, as in large companies' surveys. The guard "people outside the scope 0 or ≥ 3" is kept, which in a large company hides nothing.

## Leo's answers (page comments, 2026-12-14)
- **00:** `Average peer rating` is replaced by the card "your average versus the company's" and `Ratings with evidence` moves to the left. "Your average" is always that of your team. The company one, over everything (what you see and what you do not); it is already calculated this way, with the guard for 1–2 people.
- **02:** keep only one evidence chart, the small one: the `Ratings with evidence by review` chart is removed.
- **04:** `Ratings by user` at the end, sorted by gap; the warning only when the person rates themselves above their peers and the difference is large (gap > +1).
- **05:** `AVG` next to the value.
- **Unanswered:** the −100 to 100 screenshot and the text "No rankings".
- **User (2026-12-14):** an HR admin without a team filter sees only the company average; the screenshot is taken as inspiration and will be shown to Leo. 00, 02, 04 and 05 implemented.

## Risks
| Risk | Mitigation |
|---|---|
| Company average visible to managers (03, and perhaps 00): if 1–2 people remain outside their scope, the average of those people can be deduced from the company's (breaks the threshold of 3, D-15) | Give the reference only if the people outside the scope are 0 or ≥ 3. Review with the `security` agent |
| Sample data Add above 25 s with about 10 reviews | Measure on `david-dev`; if needed, split it into phases |
| `Review rules` (D-11) out of date | Review the accordion texts: scope of the reference (03) and evidence |
| Annual and quarterly reviews mixed in general Insights | Labels per review (`2025` / `Q1 '26`); point 00 per quarter depends on Leo |

## Phases
1. **Docs:** decisions in `DECISIONS.md`, screenshots in `docs/wireframes/v4/` and task in `SLICES.md`.
2. **No pending doubts:** modal, `ai-sparkle` icon, border while generating, labels with the year, chart size, 01 (title), 06 (Spaces), 07.
3. **Backend:** 03 (company reference with its guard), with tests.
4. **Sample data:** calendar, teams and people, evidence ramp, with tests and measurement of the Add.
5. **When Leo answers:** 00, 02, 04 and 05.
6. **Validation:** `npm run validate` and `forge lint`; Playwright on `david-dev` as HR admin and as manager; `reviewer` and `security` agents.
