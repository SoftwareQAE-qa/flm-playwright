# Verified Part 3 run

**Result: 1 passed, 0 failed, 0 flaky, 0 skipped.**

One end-to-end test contains named steps covering all six required scenarios. Login is exercised by untraced global setup before the test starts. The optional allergen-presence checks also passed. This is not a claim that seven separate tests ran.

## Final report

- Date: **26 November 2026**.
- Run started: **13:22:51 PKT (Asia/Karachi)** / 08:22:51 UTC.
- Total duration including setup: **112.4 seconds** (reported as 1.9 minutes).
- Test duration: **94.1 seconds**.
- Target: `https://app.foodlabelmaker.com/`, provided free demo account.
- Environment: Windows, Node.js **22.23.2**, Playwright **1.65.1**, headless Chromium **159.0.8154.6**.
- Recipe: **FLM QA Playwright**, reused; no new recipe was created by the test run.

The complete flow was rerun against the same account and recipe. Both runs with the allergen checks passed; the final run above is the one included in the delivered HTML report. Earlier development failures were incorrect locators/readiness assumptions and were corrected; they are not reported as product defects.

## What passed

1. Real UI login, recipe-list readiness, opening the unique reusable recipe, and baseline cleanup.
2. Wheat flour at **100 g**, with one selected ingredient and no subscription popup.
3. Milk at **50 g**, with two selected ingredients and no subscription popup.
4. Adding almonds as the third ingredient produced the subscription dialog with exactly: **You are using the free demo version, Subscribe to unlock your recipe and create many more!**
5. Normal popup dismissal; setting almonds to **25 g**; checking all three rows; changing flour to **110 g** and restoring **100 g**. No Subscribe control was clicked.
6. Ingredient allergen checks in Customize Label → Allergen Compliance Map: Wheat, Milk and Almond each appeared as **From ingredients**, with visibility **Shown**. The label contained **Contains: Wheat, Milk, Almond**.
7. Returning to Recipe Builder, removing all suite ingredients through row menus, saving the empty recipe, and reloading to confirm zero selected ingredients and a **0.00 g** gross total.

## Evidence

The HTML report contains six named screenshots:

- `1-ingredients-no-popup`
- `2-ingredients-no-popup`
- `three-ingredient-demo-popup`
- `editing-after-popup`
- `ingredient-allergens-in-compliance-map`
- `cleanup-empty-recipe`

Open the extracted report using `npx playwright show-report <path-to-playwright-report>`. The report summary and the popup, allergen map and cleanup screenshots were visually inspected. Traces are retained on failure only, so this successful submission run does not need a trace file. Earlier development failures exercised the trace-retention path, and their artifacts passed the privacy scan; those obsolete failures are not included in the submission evidence.

`npm run typecheck` passed. `npm run evidence:check` passed for the final report and its embedded archive. The source/evidence submission archives are checked separately before delivery. Credentials, saved authentication state and installed dependencies are excluded from the archives. Git ignore rules were verified for `.env` and `.auth/account.json`.

## Remaining limits and submission actions

- **Optional scenario 7 is partial.** The current map presents flat Wheat, Milk and Almond rows. The inspected panel did not expose Tree Nuts → Almond grouping or a market-preview selector. Those assertions remain unverified and need clarification of the intended current UI. No product defect is claimed from that difference alone.
- The GitHub workflow has only `workflow_dispatch`, runs headless, and retains reports plus privacy-limited failure traces/screenshots. It was prepared and inspected locally; it has **not** been executed on a hosted GitHub runner.
- The repository has been initialized locally at `C:\Projects\flm-playwright`; it has **not** been published to GitHub. Install the GitHub integration or publish it with your own Git tooling, configure the two repository secrets, and grant the reviewer access if private.
- The wider assessment recording and Parts 0, 1, 2, 4 and 5 are outside this Part 3 deliverable. No email, Slack message, subscription or paid action was performed.

Implementation and investigation took approximately one hour, including local environment setup. AI assisted with exploration, implementation and documentation. Incorrect assumptions about accessible names, disabled recipe search and unsaved edits were checked against the actual UI and rejected; the final suite was verified through real executions and report inspection.
