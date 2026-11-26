import { expect, Page } from '@playwright/test';

export class AllergenMapPage {
  constructor(private readonly page: Page) {}

  async verifyIngredientAllergens(): Promise<void> {
    await this.page.locator('a[href$="/label/customize"]').click();
    await this.page.getByText('Allergen Compliance Map', { exact: true }).click();
    for (const name of ['Wheat', 'Milk', 'Almond']) {
      const row = this.page.getByRole('row').filter({
        has: this.page.getByRole('cell', { name, exact: true }),
      });
      await expect(row).toHaveCount(1);
      await expect(row.getByRole('cell', { name: 'From ingredients', exact: true })).toBeVisible();
      await expect(row.locator('.ac-visibility-btn')).toHaveText('Shown');
    }
    await expect(this.page.locator('main')).toContainText('Contains: Wheat, Milk, Almond');
    // The live map is flat and exposes no market-preview selector. This is only
    // presence/source/visibility coverage; parent grouping and market switching
    // from optional scenario 7 are explicitly not claimed as tested.
  }
}
