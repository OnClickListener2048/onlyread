import { test, expect, type Page } from '@playwright/test';
import { Harness } from './helpers';

// The first Tab reaches a skip link that passes the sidebar; activating it puts focus in the settings column, and the
// next Tab reaches a settings control. The page's own layout is unchanged, and the link may not add a tab stop to the
// column itself (main#settings-main has tabindex="-1" only).
const h = new Harness(4293);

test.beforeAll(async () => { await h.start({}); });
test.afterAll(async () => { await h.stop(); });

async function openOptions(): Promise<Page> {
  const page = await h.ctx.newPage();
  await page.goto(`chrome-extension://${new URL(h.sw.url()).host}/options.html`);
  await expect(page.locator('#status-heading')).toBeVisible();
  return page;
}

test('the first Tab offers a skip link that moves focus into the settings', async () => {
  const page = await openOptions();
  try {
    const skip = page.getByRole('link', { name: 'Skip to settings' });
    const main = page.locator('main#settings-main');
    // It waits off-screen until it has focus.
    expect(await skip.evaluate((el) => el.getBoundingClientRect().bottom)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    await expect.poll(() => skip.evaluate((el) => el.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0);
    // Enter moves focus to the column, and the next Tab reaches the first settings control (the appearance switch).
    await page.keyboard.press('Enter');
    await expect(main).toBeFocused();
    await expect(main).toHaveAttribute('tabindex', '-1');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'System' })).toBeFocused();
  } finally {
    await page.close();
  }
});

test('the skip link stays usable at a narrow viewport', async () => {
  const page = await openOptions();
  try {
    await page.setViewportSize({ width: 360, height: 740 });
    const skip = page.getByRole('link', { name: 'Skip to settings' });
    await page.keyboard.press('Tab');
    await expect(skip).toBeFocused();
    const box = await skip.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(360);
    await page.keyboard.press('Enter');
    await expect(page.locator('main#settings-main')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'System' })).toBeFocused();
  } finally {
    await page.close();
  }
});
