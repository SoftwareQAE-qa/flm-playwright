# Food Label Maker — Part 3 UI automation

TypeScript + Playwright automation for **Part 3 only** of the FLM QA Engineer Assessment, Version 2.0. The complete 20-page assignment was reviewed for context. Other assessment sections and the fictional Part 2 evidence pack are outside this project.

## Quick start

Use Node.js 22 or newer.

```powershell
npm ci
npx playwright install chromium
Copy-Item .env.example .env
# Edit .env locally: set FLM_EMAIL and FLM_PASSWORD.
npm run typecheck
npm test
npm run evidence:check
npm run report
```

If `.env` is already configured, keep it; do not overwrite it with the example. Alternatively, supply credentials as environment variables. No credentials belong in source control, shell history, screenshots, reports, or shared archives. The local `.env` and `.auth/` directory are ignored by Git and excluded from the submission archive.

`npm run test:headed` runs the same suite visibly. `npm run report` serves the latest HTML report. Use `npx playwright show-report <report-directory>` to view an extracted submission report.

### Interactive runner

```powershell
npm run test:ui
```

Expand `demo-recipe.spec.ts` and click its Run button. Run global setup first if the runner offers it; this performs UI login. Keep only one run active against the shared recipe.

UI mode enables runner-managed tracing even though the default config sets trace to off. The fixture checks the effective trace option and leaves runner-managed traces to Playwright; ordinary CLI runs retain the custom privacy-limited trace. This prevents `tracing.start: Tracing has been already started` during Before Hooks.

The browser viewport is 1920 × 1080. Nonempty recipe saves wait for the successful recipe-builder PATCH response. Clearing the recipe uses the application's sequential DELETE requests followed by a recipe GET; cleanup waits for that final refresh before reloading. It also waits for each removal preview, supports recovery of duplicate instances of the known suite ingredients, and still requires the saved recipe to reload with zero ingredients. Reload checks wait for the recipe response before inspecting the editor.

UI-mode and explicit `--trace on` recordings are local debugging artifacts and can include network/authentication data. Generate submission evidence with `npm test` and `npm run evidence:check`; do not upload raw interactive-runner traces.

## Recipe strategy and free-plan limits

The provided sample contains nine ingredients. Removing them to reach the one/two/three-ingredient boundary would alter unrelated sample data. With explicit account-owner approval, one recipe named **FLM QA Playwright**, code **FLM-PW**, was created and is reused. Creation consumed the account's last available recipe slot; recipes cannot be deleted on the free plan. The sample is not used or modified.

Normal runs **never create recipes**. They open the unique recipe name from the list; search and filters are disabled on the free account. On a different account, first create an empty dedicated recipe with that name, or choose its name with `FLM_RECIPE_NAME`. A one-time creation path is available only with the explicit opt-in `FLM_ALLOW_CREATE_RECIPE=true`. Turn it off immediately afterward. CI always sets it to false. Do not enable it on an account whose recipe slots you do not intend to consume.

Use this fixture exclusively for automation. The suite accepts an empty recipe or leftover instances of its three known ingredients. It refuses to clean up unexpected ingredients. Do not run another browser session or local test against the same fixture concurrently.

The app previews ingredient changes before Save. The suite saves the three test ingredients before opening the allergen map, then explicitly removes them in a `finally` block, saves the empty recipe and reloads to confirm the persisted baseline. Cleanup also runs before the scenario to recover known suite ingredients from an interrupted run. Unexpected ingredients stop the run for manual inspection. No recipe deletion or duplication is attempted.

## Automated coverage

One stateful test contains named steps, keeping the boundary transitions together rather than making dependent tests share state:

1. Real UI login in global setup; confirm the Recipes page, open the reusable recipe and check its baseline.
2. Search for an exact database ingredient, add it and check its quantity and unit. With one ingredient, the demo popup must be absent.
3. Add a second ingredient, check both rows and confirm no popup.
4. Add the third ingredient and assert the subscription dialog displays exactly: **You are using the free demo version, Subscribe to unlock your recipe and create many more!**
5. Close the popup using its normal close button. Set and verify the third amount, verify all three rows, change the flour amount from 100 g to 110 g, then restore 100 g.
6. Save the recipe and open Customize Label → Allergen Compliance Map. Check that Wheat, Milk and Almond are sourced from ingredients, visible, and present in the label's Contains statement. This is partial coverage of optional scenario 7.
7. Return to Recipe Builder. Remove only the suite ingredients through each row's Delete menu, assert zero ingredients, save and reload to verify the empty baseline.

The suite never clicks Subscribe, changes plan, downloads a paid label, or contacts sales/support.

The selected database records are:

- Wheat flour, white, all-purpose, self-rising, enriched — **100 g**.
- Milk, whole, 3.25% milkfat, without added vitamin A and vitamin D — **50 g**.
- Nuts, almonds — **25 g**.

The third ingredient's final amount is entered after dismissing the subscription modal, so the modal cannot intercept quantity entry. The final three rows are asserted together before cleanup. Calculated row grams are also checked after the preview response.

## Structure and synchronization

- `pages/` holds UI selectors, interactions and assertions. Specs contain scenario orchestration only.
- `data/ingredients.ts` holds readable test data and exact ingredient option IDs generated by the app. The suite does not select an arbitrary first search result.
- `global-setup.ts` exercises login without test tracing or screenshots and saves a short-lived ignored storage state.
- `fixtures/test.ts` restores authentication before starting limited tracing and captures authenticated failure screenshots.
- `tests/demo-recipe.spec.ts` owns the scenario and guaranteed cleanup attempt.
- `scripts/check-evidence.cjs` scans report files, archives and the HTML report's embedded ZIP for the configured credentials and saved authentication values. It rejects network data and DOM snapshots in traces.

Playwright auto-waits for UI readiness. Search and recipe-preview response waits synchronize asynchronous updates; assertions retry until the expected UI state is present. There are no fixed sleeps or forced clicks. A single worker and zero retries avoid concurrent account mutation and retries concealing a state problem. Timeouts are ceilings, not sleeps.

## Reports and credential protection

Every run generates `playwright-report/`. Successful runs attach screenshots at the important checkpoints. Failures also retain a screenshot and a Playwright trace in `test-results/` and the HTML report.

Login is performed outside test reporting and capture. Failure traces start only after authentication and include **actions and screenshots**, with DOM snapshots, network capture and source capture disabled. This deliberately trades DOM/network debugging detail for credential protection. No authentication storage is passed in traced context options. Run `npm run evidence:check` before sharing; it checks known secrets but is not a substitute for visually reviewing screenshots. Never share `.env`, `.auth/`, browser profiles, raw login recordings or `node_modules/`.

## Manual-only GitHub Actions

`.github/workflows/playwright.yml` has **only `workflow_dispatch`**. There are no push, PR, schedule or automatic production triggers. It runs headless Chromium on Ubuntu with one worker, checks TypeScript, and retains the HTML report, failure screenshots and limited traces for 14 days. Artifact upload is blocked if the privacy check fails.

Action major versions follow the current official examples for [checkout](https://github.com/actions/checkout), [setup-node](https://github.com/actions/setup-node) and [upload-artifact](https://github.com/actions/upload-artifact), checked on 26 November 2026. Hosted execution is still pending.

Set GitHub repository secrets `FLM_EMAIL` and `FLM_PASSWORD`. Optionally set repository variable `FLM_RECIPE_NAME`. Provision the empty reusable recipe before running CI. Start it manually from **Actions → FLM manual UI assessment → Run workflow**. The concurrency group queues workflows against the same account instead of cancelling a run during cleanup. Avoid running locally while CI is using this account.

Repository: [SoftwareQAE-qa/flm-playwright](https://github.com/SoftwareQAE-qa/flm-playwright). Configuring its secrets/access and running the hosted workflow remain separate account actions; they have not been performed by the local test run.

## Real-run evidence and remaining work

The delivered `RUN-RESULTS.md` records the verified run outcome and environment. The submission evidence archive includes the HTML report from that real run. Development runs that exposed incorrect locators were used to improve the suite, not reported as application defects.

Optional scenario 7 is **partially covered**: ingredient allergen presence, source, visibility and the Contains statement. On the inspected live UI, the Allergen Compliance Map lists Wheat, Milk and Almond as flat rows; no Tree Nuts parent group or market-preview selector was exposed in that panel. Parent/child grouping and market-dependent preview are **not claimed as tested**. Clarify the intended current UI with the assessor before adding those assertions; this observation alone is not presented as a confirmed product bug. With more time, prioritize those remaining checks and a second browser after establishing stable production behavior. The suite does not validate nutrient calculations, label downloads, paid-account behavior or other assessment sections.

For final assessment submission, upload the repository to GitHub, grant the reviewer access if private, and include the extracted real-run report. The broader five-minute recording also includes findings from Parts 0/2 and a Part 4 proposal; those sections are outside this Part 3 project. Do not record login credentials.
