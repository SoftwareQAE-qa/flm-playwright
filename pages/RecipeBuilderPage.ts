import { expect, Locator, Page } from '@playwright/test';
import { Ingredient, ingredients } from '../data/ingredients';

export const DEMO_MESSAGE = 'You are using the free demo version, Subscribe to unlock your recipe and create many more!';

export class RecipeBuilderPage {
  constructor(readonly page: Page) {}

  private inputs(): Locator { return this.page.getByPlaceholder('Add Ingredient', { exact: true }); }

  async names(): Promise<string[]> {
    // The blank search row may contain an unfinished query after a failure.
    // Only selected ingredient rows expose a Delete action.
    return this.inputs().evaluateAll(es => es
      .filter(e => e.closest('tr')?.querySelector('.actions-cell .delete-btn'))
      .map(e => (e as HTMLInputElement).value).filter(Boolean));
  }

  private async row(name: string): Promise<Locator> {
    const inputs = this.inputs();
    for (let i = 0; i < await inputs.count(); i++) {
      if (await inputs.nth(i).inputValue() === name) return inputs.nth(i).locator('xpath=ancestor::tr');
    }
    throw new Error(`Ingredient row not found: ${name}`);
  }

  async expectCount(count: number): Promise<void> {
    await expect.poll(async () => (await this.names()).length).toBe(count);
  }

  async addIngredient(ingredient: Ingredient): Promise<void> {
    const search = this.inputs().last();
    await expect(search).toHaveValue('');
    const searched = this.page.waitForResponse(response =>
      response.url().endsWith('/ingredients/search') && response.status() === 200 &&
      !!response.request().postData()?.includes(ingredient.search));
    await search.fill(ingredient.search);
    await searched;
    const preview = this.page.waitForResponse(response => response.url().endsWith('/recipes/preview') && response.status() === 200);
    // IDs are derived from ingredient names by the app; never choose the first search result.
    await this.page.locator(`[id="${ingredient.optionId}"]:visible`).click();
    await expect.poll(() => this.names()).toContain(ingredient.name);
    await preview;
    await expect(this.page.locator('.loading-overlay:visible')).toHaveCount(0);
  }

  async setQuantity(ingredient: Ingredient, amount = ingredient.amount): Promise<void> {
    const row = await this.row(ingredient.name);
    if ((await row.locator('.unit-cell .selected-unit').innerText()).trim() !== ingredient.unit) {
      await row.locator('.unit-cell .selected-unit').click();
      await row.locator('.unit-cell .unit-row:visible').filter({ hasText: new RegExp(`^\\s*${ingredient.unit}\\s*$`) }).click();
    }
    const preview = this.page.waitForResponse(response => response.url().endsWith('/recipes/preview') && response.status() === 200);
    await row.locator('.amount-cell input').fill(amount);
    await row.locator('.amount-cell input').press('Tab');
    await preview;
    await this.expectIngredient(ingredient, amount);
    await expect(row.locator('.grams-column')).toContainText(`${Number(amount).toFixed(2)}`);
    await expect(this.page.locator('.loading-overlay:visible')).toHaveCount(0);
  }

  async expectIngredient(ingredient: Ingredient, amount = ingredient.amount): Promise<void> {
    const row = await this.row(ingredient.name);
    await expect(row.getByPlaceholder('Add Ingredient', { exact: true })).toHaveValue(ingredient.name);
    await expect(row.locator('.amount-cell input')).toHaveValue(amount);
    await expect(row.locator('.unit-cell .selected-unit')).toHaveText(ingredient.unit);
  }

  private demoPopup(): Locator {
    return this.page.getByRole('dialog', { name: 'Subscription modal', exact: true });
  }

  async expectNoDemoPopup(): Promise<void> {
    await expect(this.demoPopup()).toHaveCount(0);
  }

  async expectDemoPopup(): Promise<void> {
    const popup = this.demoPopup();
    await expect(popup).toBeVisible();
    await expect(popup.getByText(DEMO_MESSAGE, { exact: true })).toBeVisible();
  }

  async dismissDemoPopup(): Promise<void> {
    const popup = this.demoPopup();
    if (await popup.count()) {
      await popup.locator('button.modal-close, button.delete, [aria-label="close"]').click();
      await expect(popup).toHaveCount(0);
    }
  }

  async reloadAndVerify(expected: Ingredient[]): Promise<void> {
    const loaded = this.page.waitForResponse(response =>
      response.request().method() === 'GET' &&
      /\/api\/recipes\/\d+\/?$/.test(new URL(response.url()).pathname),
    { timeout: 45_000 });
    await this.page.reload({ waitUntil: 'domcontentloaded' });
    const response = await loaded;
    await response.finished();
    expect(response.status(), 'Saved recipe must load successfully').toBe(200);
    await expect(this.inputs().last()).toBeVisible({ timeout: 45_000 });
    await this.expectCount(expected.length);
    for (const ingredient of expected) await this.expectIngredient(ingredient);
  }

  async verifySavedIngredients(expected: Ingredient[]): Promise<void> {
    await this.page.locator('a[href$="/label/builder"]').click();
    await this.reloadAndVerify(expected);
  }

  async assertDedicatedRecipe(name: string): Promise<void> {
    // The displayed header combines the recipe name with its code in one text node.
    await expect(this.page.getByText(name, { exact: false })).toBeVisible();
    await expect(this.inputs().last()).toBeVisible();
    const unexpected = (await this.names()).filter(n => !ingredients.some(i => i.name === n));
    if (unexpected.length) throw new Error('Dedicated recipe contains unexpected ingredients. Refusing to modify or clean it.');
  }

  async cleanUp(): Promise<void> {
    if (await this.inputs().count() === 0) {
      await this.page.locator('a[href$="/label/builder"]').click();
      await expect(this.inputs().last()).toBeVisible();
    }
    await this.dismissDemoPopup();
    const pendingSearch = this.inputs().last();
    if (await pendingSearch.isEnabled()) await pendingSearch.fill('');
    const names = await this.names();
    if (names.some(n => !ingredients.some(i => i.name === n))) {
      throw new Error('Cleanup stopped: recipe contains ingredients outside the suite fixture.');
    }
    for (const name of names.reverse()) {
      const beforeCount = (await this.names()).length;
      const row = await this.row(name);
      await row.locator('.actions-cell .dropdown-trigger').click();
      const preview = this.page.waitForResponse(response =>
        response.request().method() === 'POST' && response.url().endsWith('/recipes/preview'));
      await row.locator('.actions-cell .delete-btn').click();
      const response = await preview;
      await response.finished();
      expect(response.status(), 'Ingredient removal preview must succeed').toBe(200);
      // An interrupted run can leave more than one instance of a suite ingredient.
      // Remove one row per action and still require an empty recipe at the end.
      await expect.poll(async () => (await this.names()).length).toBe(beforeCount - 1);
      await expect(this.page.locator('.loading-overlay:visible')).toHaveCount(0);
    }
    await this.expectCount(0);
    await this.saveIfDirty();
    await this.reloadAndVerify([]);
  }

  async saveIfDirty(): Promise<void> {
    const save = this.page.locator('button').filter({ hasText: /^\s*Save\s*$/ });
    if (await save.isVisible()) {
      const isEmpty = (await this.names()).length === 0;
      const saved = this.page.waitForResponse(response =>
        isEmpty
          ? response.request().method() === 'GET' && /\/api\/recipes\/\d+\/?$/.test(new URL(response.url()).pathname)
          : response.request().method() === 'PATCH' && /\/api\/recipes\/\d+\/recipe-builder\/?$/.test(new URL(response.url()).pathname),
      { timeout: 45_000 });
      await save.click();
      // Nonempty saves PATCH the builder. Clearing the recipe instead DELETEs
      // saved rows sequentially, then GETs the recipe after the last deletion.
      // The button's disappearance alone cannot prove this sequence completed.
      const response = await saved;
      await response.finished();
      expect(response.status(), 'Recipe save must succeed before navigation or reload').toBe(200);
      await expect(save).toBeHidden();
      await expect(this.page.locator('.loading-overlay:visible')).toHaveCount(0);
      await this.expectNoDemoPopup();
    }
  }

  async attachScreenshot(name: string, attach: (name: string, options: {body: Buffer; contentType: string}) => Promise<void>): Promise<void> {
    await attach(name, { body: await this.page.screenshot({ fullPage: true }), contentType: 'image/png' });
  }
}
