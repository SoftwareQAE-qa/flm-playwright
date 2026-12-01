import { test as base } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { RecipeBuilderPage } from '../pages/RecipeBuilderPage';
import { RecipesPage } from '../pages/RecipesPage';
import { AllergenMapPage } from '../pages/AllergenMapPage';

type App = { recipes: RecipesPage; builder: RecipeBuilderPage; allergens: AllergenMapPage };

export const test = base.extend<{ app: App }>({
  app: async ({ browser, baseURL, viewport, trace }, use, testInfo) => {
    // UI mode and --trace override config and start tracing at context creation.
    // Start/stop a custom trace only when the runner's effective mode is off.
    const traceMode = typeof trace === 'string' ? trace : trace.mode;
    const ownsTrace = traceMode === 'off';
    // No storageState in context options: it must never be embedded in a trace.
    const context = await browser.newContext({ baseURL, viewport });
    try {
      context.setDefaultTimeout(15_000);
      context.setDefaultNavigationTimeout(45_000);
      const state = JSON.parse(await readFile('.auth/account.json', 'utf8'));
      await context.addCookies(state.cookies);
      await context.addInitScript((origins) => {
        const origin = origins.find((o: {origin: string}) => o.origin === location.origin);
        for (const item of origin?.localStorage ?? []) localStorage.setItem(item.name, item.value);
      }, state.origins);
      const page = await context.newPage();
      const builder = new RecipeBuilderPage(page);
      await page.goto('/recipes?page=1', { waitUntil: 'domcontentloaded' });
      // No DOM snapshots, network payloads, source files, login fields or auth options.
      if (ownsTrace) {
        await context.tracing.start({ screenshots: true, snapshots: false, sources: false });
      }
      try {
        await use({ recipes: new RecipesPage(page), builder, allergens: new AllergenMapPage(page) });
      } finally {
        if (testInfo.status !== testInfo.expectedStatus) {
          await testInfo.attach('failure', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
          if (ownsTrace) {
            const tracePath = testInfo.outputPath('trace.zip');
            await context.tracing.stop({ path: tracePath });
            await testInfo.attach('trace', { path: tracePath, contentType: 'application/zip' });
          }
        } else if (ownsTrace) {
          await context.tracing.stop();
        }
      }
    } finally {
      await context.close();
    }
  },
});

export { expect } from '@playwright/test';
