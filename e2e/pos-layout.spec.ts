import { test, expect } from '@playwright/test';

for (const viewport of [
  { width: 1024, height: 600 },
  { width: 390, height: 844 },
  { width: 390, height: 667 },
]) {
  test.beforeEach(async ({ page }) => {
    // These workflow tests deliberately start with an empty restaurant fixture.
    await page.addInitScript(() => {
      localStorage.setItem('teatime-demo-seeded-v1', 'true');
      localStorage.setItem('teatime-demo-seeded-v2', 'true');
    });
  });

  test(`menu and bill scroll independently at ${viewport.width}×${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/login');
    await page.getByLabel('Password', { exact: false }).first().fill('TeaTime@123');
    await page.getByRole('button', { name: 'Sign In', exact: true }).click();

    const menu = page.getByRole('region', { name: 'Menu items', exact: true });
    const bill = page.getByRole('region', { name: 'Bill items', exact: true });
    const dishes = menu.getByRole('button');
    await expect(dishes).toHaveCount(8);
    await page.getByRole('textbox', { name: 'Search menu' }).fill('no matching dish');
    await expect(page.getByText('No dishes found', { exact: true })).toBeVisible();
    await page.getByRole('textbox', { name: 'Search menu' }).clear();
    await expect(dishes).toHaveCount(8);
    for (const dish of await dishes.all()) await dish.click();
    await expect(bill.locator('.cart-item')).toHaveCount(8);

    const payment = page.getByRole('button', { name: 'Proceed to payment' });
    const paymentBounds = await payment.boundingBox();
    expect(paymentBounds).not.toBeNull();
    expect(paymentBounds!.y + paymentBounds!.height).toBeLessThanOrEqual(viewport.height);
    expect(await bill.evaluate((el) => el.clientHeight)).toBeGreaterThan(25);

    await menu.evaluate((el) => {
      el.scrollTop = 0;
    });
    await menu.hover();
    await page.mouse.wheel(0, 600);
    await expect.poll(() => menu.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await bill.evaluate((el) => el.scrollTop)).toBe(0);

    const menuScroll = await menu.evaluate((el) => el.scrollTop);
    await bill.hover();
    await page.mouse.wheel(0, 600);
    await expect.poll(() => bill.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    expect(await menu.evaluate((el) => el.scrollTop)).toBe(menuScroll);
    expect(await payment.boundingBox()).toEqual(paymentBounds);
    expect(
      await page.evaluate(() => ({
        top: window.scrollY,
        height: document.documentElement.scrollHeight,
        width: document.documentElement.scrollWidth,
      })),
    ).toEqual({ top: 0, height: viewport.height, width: viewport.width });

    const lastCategory = page.getByRole('button', { name: 'Sweet treats', exact: true });
    await lastCategory.focus();
    await page.keyboard.press('Enter');
    await expect(menu.getByRole('button')).toHaveCount(1);
    await expect(
      menu.getByRole('button', { name: 'Add Chocolate Brownie', exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `artifacts/pos-scroll-${viewport.width}-${viewport.height}.png`,
    });
    await payment.click();
    await expect(page.getByRole('dialog', { name: 'Record payment' })).toBeVisible();
  });
}
