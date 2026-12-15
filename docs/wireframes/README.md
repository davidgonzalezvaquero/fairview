# Wireframes — local copy

A copy of the **7 PNG attachments** on the Confluence [functional Definition](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/3964929/Definici+n) page. They are stored here so they can be reviewed without depending on the external link to [Fairview — Wireframes](https://claude.ai/artifact/RjabGWz9osuTLHNN1PDYgv), which is rendered with JavaScript and cannot be opened as plain text.

> **Version 2:** the images from [Propuestas de mejora](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/12582913/Propuestas+de+mejora) (improvement proposals) are in [`v2/`](v2/README.md) and take precedence over these PNGs on the screens they cover (Insights, Insights across reviews, Pending reviews, logo).

> **Version 3:** the Figma captures from [Improvements v2](https://one-atlas-aklz.atlassian.net/wiki/spaces/FVD/pages/19628033/Improvements+v2) are in [`v3/`](v3/README.md) and take precedence over v1 and v2 on the screens they cover (wizard, launch modal, People of a Draft, form), except for the gray background, which is not applied.

> **Source of truth:** the PNGs. The `*.ocr.txt` files are automatic transcriptions (Tesseract) and may contain errors: use them to search for text, **not to copy UI text without checking it against the image**.

| Local file                                                 | Confluence attachment       | `attachmentId` | Screen                                                      |
| ---------------------------------------------------------- | --------------------------- | -------------- | ----------------------------------------------------------- |
| [`01-reviews-list.png`](01-reviews-list.png)               | `image-20261125-070407.png` | `att5406722`   | `Reviews` list                                              |
| [`02-new-review-wizard.png`](02-new-review-wizard.png)     | `image-20261125-070528.png` | `att5341186`   | `New performance review` wizard                             |
| [`03-review-detail-draft.png`](03-review-detail-draft.png) | `image-20261125-070705.png` | `att5406728`   | Review detail in Draft (People with assigned peers)         |
| [`04-insights-open.png`](04-insights-open.png)             | `image-20261125-070757.png` | `att5537796`   | Open/Closed detail: Insights, KPIs, tables and heatmap      |
| [`05-person-answers.png`](05-person-answers.png)           | `image-20261125-070851.png` | `att5406735`   | A person's answers with `Summary by Rovo`                   |
| [`06-my-reviews.png`](06-my-reviews.png)                   | `image-20261125-070941.png` | `att5406741`   | `My reviews` and `My results`                               |
| [`07-peer-answer-form.png`](07-peer-answer-form.png)       | `image-20261125-071015.png` | `att5505027`   | Peer review form with suggested evidence                    |

Each PNG has a `*.ocr.txt` next to it with the extracted text.

## How to update them

1. `listConfluenceAttachments` with `contentId: "3964929"` (Atlassian MCP, `cloudId: one-atlas-aklz.atlassian.net`).
2. `downloadConfluenceAttachment` for each `attachmentId`, then run the `downloadCommand` it returns.
3. If the content changes, regenerate the `*.ocr.txt` files (Tesseract OCR, ×3 scale and PSM 11 threshold).
