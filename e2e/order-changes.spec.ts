import { test, expect, type Page } from '@playwright/test';
import type { Snapshot } from '../src/types';
import { initialSnapshot } from '../src/data';

async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Password', { exact: false }).first().fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
}
async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(() => JSON.parse(localStorage.getItem('teatime-data-v1')!));
}
const quantity = async (page: Page, id: string) =>
  (await snapshot(page)).inventory.find((item) => item.id === id)!.qty;
async function sendOrder(page: Page) {
  await page.getByRole('button', { name: 'Add Classic Masala Chai', exact: true }).click();
  await page.getByRole('button', { name: /Send to kitchen/ }).click();
  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible();
  await page.getByRole('button', { name: 'Next order' }).click();
}

test.beforeEach(async ({ page }) => {
  // These workflow tests deliberately start with an empty restaurant fixture.
  await page.addInitScript(() => {
    localStorage.setItem('teatime-demo-seeded-v1', 'true');
    localStorage.setItem('teatime-demo-seeded-v2', 'true');
  });
});

test('unpaid New orders can be edited and cancelled, stock persists and cancelled orders cannot be collected', async ({
  page,
}) => {
  await login(page);
  await sendOrder(page);
  expect(await quantity(page, 'milk')).toBe(29.85);
  await page.getByRole('link', { name: 'See all orders' }).click();
  await page.getByRole('button', { name: 'Edit order', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Edit order', exact: true });
  await editor.getByRole('spinbutton', { name: 'Classic Masala Chai quantity' }).fill('2');
  await editor.getByRole('spinbutton', { name: 'Cold Coffee quantity' }).fill('1');
  await editor.getByLabel('Guest name or table').fill('Table 9');
  await editor.getByRole('button', { name: 'Save order', exact: true }).click();
  await expect(editor).not.toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Table 9' })).toContainText(
    /OMR\s*147\.000/,
  );
  expect(await quantity(page, 'milk')).toBe(29.7);
  expect(await quantity(page, 'coffee-base')).toBe(3.75);
  await page.reload();
  await expect(page.getByRole('row').filter({ hasText: 'Table 9' })).toBeVisible();
  expect(await quantity(page, 'milk')).toBe(29.7);
  await page.getByRole('button', { name: 'Cancel order', exact: true }).click();
  await page.getByRole('button', { name: 'Keep order', exact: true }).click();
  expect((await snapshot(page)).orders[0].status).toBe('New');
  await page.getByRole('button', { name: 'Cancel order', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm cancellation' }).click();
  await expect(page.getByRole('button', { name: 'Collect', exact: true })).toHaveCount(0);
  expect(await quantity(page, 'milk')).toBe(30);
  expect(await quantity(page, 'coffee-base')).toBe(4);
  await page.getByRole('button', { name: 'Unpaid', exact: true }).click();
  await expect(page.getByText('No matching orders.', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Kitchen display' }).click();
  await expect(page.getByText('No active orders', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cancelled', exact: true }).click();
  await expect(page.getByText('Order cancelled', { exact: true })).toBeVisible();
  await page.reload();
  expect((await snapshot(page)).orders[0].status).toBe('Cancelled');
  expect(await quantity(page, 'milk')).toBe(30);
});

test('preparing orders only accept added items; paid and ready orders are locked, including on mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await sendOrder(page);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Kitchen display' }).click();
  await expect(page.getByRole('button', { name: 'Edit order', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancel order', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Start preparing' }).click();
  await expect(page.getByRole('button', { name: 'Edit order', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancel order', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Add items', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Orders & cashier', exact: true }).click();
  await page.getByRole('button', { name: 'Add items', exact: true }).click();
  const editor = page.getByRole('dialog', { name: 'Add items to order' });
  await expect(
    editor.getByRole('button', { name: 'Remove one Classic Masala Chai' }),
  ).toBeDisabled();
  await editor.getByRole('spinbutton', { name: 'Classic Masala Chai quantity' }).fill('0');
  await expect(
    editor.getByRole('spinbutton', { name: 'Classic Masala Chai quantity' }),
  ).toHaveValue('1');
  await editor.getByRole('spinbutton', { name: 'Cold Coffee quantity' }).fill('1');
  await page.screenshot({ path: 'artifacts/order-add-items-mobile.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  await editor.getByRole('button', { name: 'Save added items' }).click();
  await expect(editor).not.toBeVisible();
  expect(await quantity(page, 'coffee-base')).toBe(3.75);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Kitchen display' }).click();
  await page.getByRole('button', { name: 'Mark as ready' }).click();
  await expect(page.getByRole('button', { name: 'Add items', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Orders & cashier', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add items', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Point of sale', exact: true }).click();
  await page.getByRole('button', { name: 'Add Punjabi Samosa', exact: true }).click();
  await page.getByRole('button', { name: 'Proceed to payment' }).click();
  await page.getByRole('button', { name: 'Record UPI payment' }).click();
  await page.getByRole('button', { name: 'Next order' }).click();
  await page.getByRole('link', { name: 'See all orders' }).click();
  await expect(page.getByRole('button', { name: 'Edit order', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Cancel order', exact: true })).toHaveCount(0);
});

test('stock shortages and failed writes preserve the cart and inventory until a successful retry', async ({
  page,
}) => {
  await page.goto('/login');
  const initial = structuredClone(initialSnapshot);
  initial.inventory.find((item) => item.id === 'coffee-base')!.qty = 0;
  await page.evaluate(
    (value) => localStorage.setItem('teatime-data-v1', JSON.stringify(value)),
    initial,
  );
  await page.getByLabel('Password', { exact: false }).first().fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.getByRole('button', { name: 'Add Cold Coffee', exact: true }).click();
  await page.getByRole('button', { name: /Send to kitchen/ }).click();
  await expect(page.getByRole('status')).toContainText('Not enough Cold Coffee Base');
  expect((await snapshot(page)).orders).toHaveLength(0);
  expect(await quantity(page, 'coffee-base')).toBe(0);
  await expect(page.locator('.cart-item')).toHaveCount(1);
  await page.getByRole('button', { name: 'Clear order', exact: true }).click();
  await page.getByRole('button', { name: 'Add Classic Masala Chai', exact: true }).click();
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'teatime-data-v1') {
        Storage.prototype.setItem = original;
        throw new Error('Write failed');
      }
      original.call(this, key, value);
    };
  });
  await page.getByRole('button', { name: /Send to kitchen/ }).click();
  await expect(page.getByRole('status')).toContainText('Could not save');
  expect((await snapshot(page)).orders).toHaveLength(0);
  expect(await quantity(page, 'milk')).toBe(30);
  await expect(page.locator('.cart-item')).toHaveCount(1);
  await page.getByRole('button', { name: /Send to kitchen/ }).click();
  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible();
  expect((await snapshot(page)).orders).toHaveLength(1);
  expect(await quantity(page, 'milk')).toBe(29.85);
});
