import 'dotenv/config';
import { chromium, FullConfig } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { LoginPage } from './pages/LoginPage';

export default async function globalSetup(config: FullConfig): Promise<void> {
  // Global setup is outside test reporting and tracing. It exercises the real UI login.
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ baseURL: String(config.projects[0].use.baseURL) });
    const page = await context.newPage();
    page.setDefaultTimeout(30_000);
    await new LoginPage(page).signIn();
    await mkdir('.auth', { recursive: true });
    await context.storageState({ path: '.auth/account.json' });
  } finally {
    await browser.close();
  }
}
