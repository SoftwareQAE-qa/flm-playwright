import { expect, Page } from '@playwright/test';

export class RecipesPage {
  constructor(private readonly page: Page) {}

  async openReusableRecipe(name: string): Promise<void> {
    await this.page.goto('/recipes?page=1', { waitUntil: 'domcontentloaded' });
    await expect(this.page.getByRole('heading', { name: /^Recipes \(/ })).toBeVisible();
    // Search/filter controls are disabled on the free plan; the two recipes fit on page 1.
    const recipe = this.page.getByRole('link', { name, exact: true });
    try {
      await expect(recipe).toHaveCount(1);
    } catch {
      if (process.env.FLM_ALLOW_CREATE_RECIPE !== 'true') {
        throw new Error('Reusable recipe was not found uniquely. Create one manually or explicitly enable FLM_ALLOW_CREATE_RECIPE for first-time setup. No recipe was created.');
      }
      // Duplicate results must never consume another permanent recipe slot.
      if (await recipe.count() > 0) throw new Error('Recipe name is ambiguous; use a unique dedicated recipe name.');
      await this.createRecipe(name);
      return;
    }
    await recipe.click();
    await expect(this.page.getByPlaceholder('Add Ingredient').last()).toBeVisible();
  }

  private async createRecipe(name: string): Promise<void> {
    await this.page.goto('/recipes/new?mode=manual', { waitUntil: 'domcontentloaded' });
    await this.page.getByPlaceholder('Type your recipe name here').fill(name);
    await this.page.getByPlaceholder('Type your recipe code here').fill('FLM-PW');
    await this.page.locator('#categories-dropdown-button').click();
    await this.page.getByText('Baked Goods', { exact: true }).click();
    await this.page.locator('#continue-btn').click();
    await expect(this.page.getByPlaceholder('Add Ingredient').last()).toBeVisible();
  }
}
