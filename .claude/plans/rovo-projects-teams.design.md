# Rovo agent: questions across projects and teams (D-22)

## Why

HR admins and managers want to ask the agent things like "which projects are causing the most problems?" or "what are my team's strengths and weaknesses?" without opening each review. Today the agent only sees one review at a time and nothing per team.

## Source (Definition, checked on 2026-12-17)

- Rovo does: *"Detect recurring themes in comments"*, *"Flag possible context issues by project or customer"*. Does not: *"Rank people by performance"*, *"Give or suggest ratings"*.
- *"Team or project aggregates are only shown with 3 or more people."*
- General insights: *"teams over time (heat map); themes over time (rising, stable or falling)"*.
- Roles: HR admin, Manager (manager field), Participant. No Project Manager role.

## Goals

- Two new agent actions over the CLOSED reviews of the general Insights range (`LAST_3_REVIEWS`), with the same scope as general Insights (HR admin: everything, samples included; manager: their reports).
- **`get-project-signals`**: one entry per project with 3 or more people in at least one review: project name, the competencies where it is `Clearly lower` or `Slightly lower` than the review average, its signal (`POSSIBLE_CONTEXT_ISSUE`, `LOW_EVIDENCE` or none) and in how many of the reviews it had a signal ("2 of 3 reviews"). Projects with a signal first, then by name.
- **`get-team-overview`**: input `teamId` (optional). Without it, or with an unknown one, it returns the teams in scope as choices (same pattern as today's actions); with one team only, it takes it. For the team: competencies above or below the company average in the latest review, as words (`Higher`, `Similar`, `Lower`), the team's trend over the reviews (`Rising`, `Stable`, `Falling`) and the recurring themes of the team with their tone and trend.
- Prompt: these questions are allowed; projects may be listed with the flagged ones first; still no numbers, no ratings, no ranking or comparing people.
- Update `conversationStarters` with one project and one team question.

## Non-goals

- Project Manager role (not in the Definition). `TODO(D-22)`: decide after the contest whether a Jira project lead may see aggregates of their projects.
- No new screens. No change to the existing three actions.

## Anti-goals

- Any number, average, delta or people count reaching the agent.
- Any person name or personKey in these two actions.
- Any group under 3 people.

## Approaches

- **A (chosen by the user, 2026-12-17):** two new actions reusing the existing backend calculations (per-review project heatmap, cross-period aggregation and themes). Small contracts, easy to test.
- B: widen `get-review-themes` to several reviews and teams. Rejected: one action mixing one/many reviews and project/team confuses the agent.
- C: one action returning the whole general Insights. Rejected: more data to the LLM, more risk of numbers and comparisons, slower.

## Constraints

- Forge SQL: reviews loaded one at a time, no `Promise.all` per review (`CONNECTION_QUEUE_LIMIT_REACHED`). The cross-period context is loaded once per action and aggregated in memory twice (company and team) when both are needed.
- Theme generation may call the LLM once and is stored (D-16, D-18). If stored themes are missing and generation fails or is slow, the action returns the rest without themes.
- Resolvers return `Result<T>`, run `assertNoPeerAuthorLeak` on every response and call `console.error` before returning an error.
- Sample reviews follow the general Insights rule (`countsInGeneralInsights`).

## Left to the builder

- Where the band words are computed (domain service in `src/rovo/domain/services/`), file split and test names.
- `Review rules` (D-11) check: likely no change, it already says what Rovo does.

## Done when

- Unit tests: scope (HR, manager, participant `FORBIDDEN`), 3-people rule, no numbers or ids in the response, team choices, project order.
- `npm run validate` and `forge lint` pass; deployed to `david-dev`; with sample data, as HR admin, the agent answers both questions in the chat.
