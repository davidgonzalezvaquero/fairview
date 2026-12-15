# Next tasks

Starting state (2026-12-01): branch `feat/fairview-mvp`, commit `7f48fcf` pushed, `david-dev` on version 12.10.0. General pending items in `docs/SLICES.md` ("Pending").

Closed: A (Share and detail URL), B (Rovo agent and prompts), C (Review rules) and D (look and feel), except the app icon (task I).

**Start with task E.** Due: 2026-12-22 12:00 PST.

## Common rules

- Read `CLAUDE.md`, `AGENTS.md` and your section. When in doubt, Confluence first (page 3964929).
- Do not use `git add -A`, `git checkout` or `git stash`. Commit only your paths, without attribution lines; push only if the user asks. Update in `docs/SLICES.md` only your own item.
- Before finishing: `npm run validate` and `forge lint`.
- **Deploy:** never without confirmation. `forge deploy -e david-dev`. Do not launch or close test reviews without permission (`Q4 check-in (simulated)` stays open).
- App on the site: `https://one-atlas-aklz.atlassian.net/apps/4690d5ae-3452-48fc-8be5-7114378b9b75` (installed in Jira only). The app runs in a `Frame`; in the native menu, the unselected entries are buttons.
- Rovo agent: the panel search does not list it; `Ask Rovo` → dropdown → `Browse agents` → `All agents` → `Fairview`.
- Frontend: `npm run build:frontend`. `cssMap` in the same file, ADS tokens, components of ~100 lines. `@atlaskit/icon/core/*` is CommonJS: wrap it with `atlaskitIcon` (`features/reviewWizard/components/atlaskitIcon.ts`) or the app goes blank; `validate` does not detect it.
- The hooks ask for data before the first edit of each file: provide it and retry. If an edit is blocked, check which one went through.

## E. See all teams when creating a review

**Done (2026-12-01), option A:** persisted query `b859d83d-3381-451b-836f-cb26fe862e05` (D-06), teams and members paginated; on `david-dev` 12.11.0 the People step shows all 23. Unverified: another site or environment, an HR admin who is not a site administrator, saving a Draft with teams that are not the user's, and Insights with teams that are not the user's. Pending decision: assignment only reads signals for 30 people (D-10) and the rest are left without them, with no warning. What follows is the original analysis.

**Problem (confirmed on `david-dev`):** the site has 23 teams and the wizard shows 2, exactly the user's. `src/participant/infrastructure/teamworkGraphTeamDirectory.ts` uses `atlassianUserInTeams(userId)`. An HR admin does not have to belong to the teams they evaluate (user requirement); the Definition asks for "selection of teams (Jira Teams or groups), with the number of people", without that limitation.

**What the documentation shows (2026-12-01):** no curated Teamwork Graph query lists all teams (`atlassianUserInTeams`, `atlassianTeamsBySpace`, `atlassianTeamMembers`; maximum 25 per page). The Teams REST API says Forge cannot use it. Direct `cypherQuery` is not available for new apps.

**Next step, option A (chosen by the user to try):**

1. Run in the [Query Builder](https://teamwork-graph.atlassian.com/query-builder), with the user's session and read-only, `MATCH (team:AtlassianTeam) RETURN team` (with `LIMIT`). Check that it returns all 23 and whether it filters by permissions.
2. If it works, **ask for permission** to register the app's persisted query (`POST /gateway/api/twg/cypher-queries` or the UI itself) and use it with `customQuery(queryKey, queryParams, first:)`. API in Preview; a new query may take a minute to propagate. Find out whether the registration works for other sites where the app is installed: it is essential for the install link.
3. Paginate teams and members (today `first: 25` without pagination).
4. Review effects: team names in Insights (`insight/infrastructure/teamworkGraphTeamNameReader.ts` uses the same query), assignment limits (30 users, `docs/DECISIONS.md` D-10) and whether another HR admin can edit someone else's draft.

**Alternative if A fails:** B, Jira groups (the Definition allows them; it changes D-06, we must verify what permission is required to read members and ask first). Teams linked to projects is discarded: it leaves out teams without a project.

## F. Remaining flow fixes

**Done (2026-12-01), considered closed by the user.** F1 in task E. F2: `My reviews` for everyone (Definition 05), `fc4e43f`. F4: `Settings` screen for Jira administrators, and the default HR admin = `ADMINISTER` permission (D-06), `bce016c`. F3: manager chosen by hand and the manager's view in `Insights` (D-04, contract `contracts/block6-manager.md`), `cbf7d7f`. F5 is not touched. Tested on `david-dev` 12.16.0 as HR admin; the manager view and `Settings` as a non-administrator user were not seen on the site (task G). What follows is the original analysis.

The user asked to note them down; **they have not decided how to resolve F3 and F4**: ask first.

1. **Cap of 25 teams and 25 members** without a warning: resolved within E.
2. **Blank screen** for someone who is neither HR nor in any review (`static/frontend/src/app/App.tsx`: empty menu, no section). Deduced from the code, not seen on the site. The text is missing: propose it and have it approved.
3. **No managers (D-04):** the Definition gives them Insights for their team and excludes them as reviewers; today neither happens. Options: document the cut or change D-04 (e.g. choose the manager by hand).
4. **HR admin group not configurable in practice:** `administrators` by default; `setHrGroup` exists without a screen. The Definition says "Jira group configured in the app". Decide: screen or documented cut.
5. **Answering outside the window** (before `Opens` or after `Closes` with the review open): already accepted, not touched unless the user asks.

When changing any of this, review the `Review rules` texts (D-11 table).

## G. Flow verifications (not yet authorized)

- **Automatic closing (FV-5):** create and launch `Auto close check (simulated)` with the window ending yesterday and wait for the hourly trigger. It will appear in `My reviews` of its participants.
- **Summary with the LLM:** answer the 4 questions the user is missing about Elena in `Q4 check-in (simulated)` and press `Close review`.
- **Participant without the HR role:** needs another person who is not a site administrator.
- **Manager:** cannot be tested on the site while D-04 stays as it is.
- **Wizard `Try again`** and the cause of the team failure: not seen on the site; if it fails, look for `TWG_NOT_PERMITTED` in `forge logs -e david-dev`.
- **Rovo agent as non-HR**, app in a narrow or mobile window, and `Review rules` popups after fixing the `Frame` height.

## H. Before `production` and closing

- Confluence page restrictions in Teamwork Graph and a site with no prior Confluence installation (D-10).
- Install link: the user will get it from the Forge console later.
- Seed data (D-07), reinstall from scratch and rehearsal (FV-7). The contest video is made by a colleague; at most, an internal demo video.

## I. App and agent icon

Today they are generic. The [brand page](https://one-atlas-aklz.atlassian.net/wiki/spaces/EDD/pages/4325381/Imagen+de+marca+y+logo) ("Brand image and logo") names `fairview-app-icon` but does not have it attached. The SVG is missing (or permission to draw it with the page's measurements). In `global:ui` it is the property `icon: resource:<key>;<file>.svg`. **Ask for confirmation before using it.**
