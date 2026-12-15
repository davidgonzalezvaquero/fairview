# Wireframes v3 — Improvements v2

Captures of the Figma frames linked from the Confluence page [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) (`contentId 19628033`, author Elena Bastida), exported on 2026-12-12 at 1400 px wide. Figma file: `ilKAWaigNWlecLaHSOaQn8`.

> **Priority:** on the screens they cover, the Improvements v2 page and these images take precedence over [`../v2/`](../v2/README.md) and over the v1 wireframes, with the exceptions listed in [`docs/DECISIONS.md`](../../DECISIONS.md) ("Improvements v2"). If an image and the page text disagree, the text wins.

| File | Figma node | Block | What it shows |
| --- | --- | --- | --- |
| [`04-wizard-details.png`](04-wizard-details.png) | `13:766` | 04 | Wizard, Details step: Cancel/Next in the header, stepper, name placeholder, fixed-width dates in pairs |
| [`04-wizard-people.png`](04-wizard-people.png) | `12:911` | 02, 04 | Wizard, People step: team grid without its own scroll and cards aligned to the top |
| [`05-launch-modal.png`](05-launch-modal.png) | `34:800` | 05 | `Launch review?` modal with the warning after the paragraph |
| [`06-draft-people.png`](06-draft-people.png) | `20:4633` | 06 | Draft detail, People: no KPIs, `8 users · 20 peer reviews` line, peer tags, centered warning icon |
| [`04-wizard-questions.png`](04-wizard-questions.png) | `14:4262` | 04 | Wizard, Questions step: `Cancel` · `Save review` in the header, bar with `Scale 1–5`, `Draft questions with Rovo` (sparkle) and `Add question` (+) |
| [`07-answer-form.png`](07-answer-form.png) | `43:5542` | 07 | Review form: 2/3 question and 1/3 evidence in `discovery`, message below the card, logos per evidence type |
| [`08-settings.png`](08-settings.png) | `43:5156` | — | Settings: unchanged, except for the background |

In the Figma file, above each frame is the **image of the current app** (`1:3`, `12:909`, `14:4524`, `20:4631`, `27:5141`, `43:5154`, `43:5540`). Frame `10:755` gathers the local components: stepper, team card (selected or not), question row, peer tag, rating option and evidence.

## Differences from what is implemented

- **Gray background:** all captures have the page on `elevation.surface.sunken` and white containers without a border (block 02). **Not applied:** white background (the app paints no background, so Jira's white shows through) and cards with a border (user decision, 2026-12-12).
- **Breadcrumbs:** only the parent page, with its menu name (`Performance reviews`, `Pending reviews`), not `Reviews / New review`.
- **Evidence label:** the Figma adds status, date or duration (`Done Nov 28`, `6 min · Nov 14`). Only what the backend already sends is shown; the rest goes to `PENDING.md`.
- **Block 07:** the capture still shows the `Save` button; the page text asks to remove it because the form saves by itself. The text wins.
