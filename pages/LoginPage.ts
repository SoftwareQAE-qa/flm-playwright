import { expect, Page } from '@playwright/test';

export class LoginPage {
  constructor(private readonly page: Page) {}

  async signIn(): Promise<void> {
    const email = process.env.FLM_EMAIL;
    const password = process.env.FLM_PASSWORD;
    if (!email || !password) throw new Error('Set FLM_EMAIL and FLM_PASSWORD in the environment or local .env.');
    let phase = 'opening login';
    try {
      await this.page.goto('/', { waitUntil: 'domcontentloaded' });
      phase = 'entering credentials';
      await this.page.getByPlaceholder('Enter Your Email', { exact: true }).fill(email);
      await this.page.getByPlaceholder('Enter Your Password', { exact: true }).fill(password);
      phase = 'submitting login';
      await this.page.locator('button[type="submit"]').click();
      phase = 'waiting for the recipe URL';
      await expect(this.page).toHaveURL(/\/recipes\?page=1/, { timeout: 45_000 });
      phase = 'waiting for recipe navigation';
      await expect(this.page.locator('a[href="/recipes?page=1"]')).toBeVisible({ timeout: 45_000 });
    } catch {
      // Never surface a locator error that could include a filled credential.
      throw new Error(`UI login failed while ${phase} (path: ${new URL(this.page.url()).pathname}). No login screenshot or trace was captured.`);
    }
  }
}
