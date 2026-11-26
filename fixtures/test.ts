import { test as base } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { RecipeBuilderPage } from '../pages/RecipeBuilderPage';
import { RecipesPage } from '../pages/RecipesPage';
import { AllergenMapPage } from '../pages/AllergenMapPage';

type App = { recipes: RecipesPage; builder: RecipeBuilderPage; allergens: AllergenMapPage };

export const test = base.extend<{ app: App }>({
  app: async ({ browser, baseURL, viewport }, use, testInfo) => {
    // No storageState in context options: it must never be embedded in a trace.
    const context = await browser.newContext({ baseURL, viewport });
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
    await context.tracing.start({ screenshots: true, snapshots: false, sources: false });
    try {
      await use({ recipes: new RecipesPage(page), builder, allergens: new AllergenMapPage(page) });
    } finally {
      if (testInfo.status !== testInfo.expectedStatus) {
        await testInfo.attach('failure', { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });
        const trace = testInfo.outputPath('trace.zip');
        await context.tracing.stop({ path: trace });
        await testInfo.attach('trace', { path: trace, contentType: 'application/zip' });
      } else {
        await context.tracing.stop();
      }
      await context.close();
    }
  },
});

export { expect } from '@playwright/test';
