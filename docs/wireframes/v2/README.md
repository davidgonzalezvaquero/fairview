# Wireframes v2 — Propuestas de mejora (improvement proposals)

A copy of the images from the Confluence page [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (`contentId 12582913`), downloaded on 2026-12-05.

> **Priority:** on the screens they cover, these images and the page text take precedence over the v1 wireframes in [`../`](../README.md). Everywhere else v1 still applies. If an image and the page text disagree, the text wins and the difference is flagged (see "Differences" below).

| File | Confluence attachment | `attachmentId` | Block | What it shows |
| --- | --- | --- | --- | --- |
| [`06-review-insights-closed.png`](06-review-insights-closed.png) | `image-20261204-082711.png` | `att12288012` | 06 | Insights for a Closed review: KPIs with a sentence, Self vs peers per competency, distribution, `Ratings by user` with search and sorting, Rovo themes, relative heatmap of `Projects and clients`, `Reviewer participation` |
| [`06-insights-across-reviews.png`](06-insights-across-reviews.png) | `image-20261204-082727.png` | `att12582943` | 06 | Insights across reviews: KPIs with mini bars, lines per competency (Self dashed, Peers solid), `Ratings with evidence`, `Teams over time`, `Themes over time` |
| [`06-insights-across-reviews-empty-old-brand.png`](06-insights-across-reviews-empty-old-brand.png) | `image-20261204-081256.png` | `att12582936` | 06 | Empty state of Insights across reviews. **Old brand** (pink) and not linked from the page: valid only for the mockup and the text |
| [`06-empty-review-illustration.svg`](06-empty-review-illustration.svg) · [`.png`](06-empty-review-illustration.png) | `fairview-empty-review.svg`, `image-20261204-082842.png` | `att12582957`, `att12582950` | 06 | Empty state illustration. In the app: [`static/frontend/src/assets/fairview-empty-review.svg`](../../../static/frontend/src/assets/fairview-empty-review.svg) (same file) |
| [`07-pending-reviews-closed-message.png`](07-pending-reviews-closed-message.png) | `image-20261204-082807.png` | `att12812298` | 01, 07 | Sidebar with badge, `Pending reviews` with the closed-review message |
| [`10-fairview-logo-source.png`](10-fairview-logo-source.png) | — (provided by the user) | — | 10 | Original logo at 1024×790. App version: [`static/frontend/src/assets/fairview-logo.svg`](../../../static/frontend/src/assets/fairview-logo.svg) (vector, 32 px by default, same colors) |

The attachments `image-20261204-080457.png`, `-081235.png` and `-081557.png` are the same screens with the old brand and have not been saved.

## Differences between image and page text

- **Block 07:** the text asks for an *informational* message with `“2026 year-end review” has closed. Pending reviews can no longer be submitted.`; the image shows a *warning* `SectionMessage` with different text and `Dismiss`.
- **Block 06, empty state of Insights across reviews:** the text gives only `Insights across reviews appear after your second closed review.`; the image (old brand) adds a title, a second sentence and the `View performance reviews` button.

## Status

What is done and what is missing from these images: [`docs/SLICES.md`](../../SLICES.md) ("Improvement proposals 06 (second pass), 09 and 10") and [`docs/DECISIONS.md`](../../DECISIONS.md) ("Brand colors in charts — revised").

## How to update them

1. `listConfluenceAttachments` with `contentId: "12582913"` (Atlassian MCP, `cloudId: one-atlas-aklz.atlassian.net`).
2. `downloadConfluenceAttachment` for each `attachmentId`, then run the `downloadCommand` it returns.
3. Check in the page HTML (`getConfluenceContent`, `content_format: html`) which attachments really appear (`data-alt`); the others are usually old versions.
