import { test, expect } from '@playwright/test';
import { initialSnapshot } from '../src/data';

test.beforeEach(async ({ page }) => {
  // These workflow tests deliberately start with an empty restaurant fixture.
  await page.addInitScript(() => {
    localStorage.setItem('teatime-demo-seeded-v1', 'true');
    localStorage.setItem('teatime-demo-seeded-v2', 'true');
  });
});

test('common table supports pagination, sorting, columns, resizing, saved views and export', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/login');
  const snapshot = structuredClone(initialSnapshot);
  snapshot.inventory.push(
    ...Array.from({ length: 62 }, (_, index) => ({
      id: `test-${index}`,
      name: `Test ingredient ${String(index + 1).padStart(2, '0')}`,
      category: 'Test category',
      unit: 'packs',
      qty: 100 + index,
      min: 10,
    })),
  );
  await page.evaluate(
    (value) => localStorage.setItem('teatime-data-v1', JSON.stringify(value)),
    snapshot,
  );
  await page.locator('#password').fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.getByRole('link', { name: 'Inventory', exact: true }).click();
  const table = page.getByRole('table', { name: 'Inventory stock' });
  await expect(table.getByRole('row')).toHaveCount(26);
  await page.getByLabel('Rows per page').selectOption('5');
  await expect(table.getByRole('row')).toHaveCount(6);
  await page.getByRole('button', { name: 'Next page', exact: true }).click();
  await expect(page.locator('.pagination-count')).toContainText('Showing 6–10 of 74 rows');
  await page.getByRole('button', { name: 'Last page', exact: true }).click();
  await expect(page.locator('.pagination-count')).toContainText('Showing 71–74 of 74 rows');
  await page.getByRole('button', { name: 'Sort by Item name', exact: true }).click();
  await expect(table.locator('thead th').first()).toHaveAttribute('aria-sort', 'ascending');
  await expect(page.getByRole('button', { name: 'First page', exact: true })).toBeDisabled();
  await expect(table.locator('tbody tr').first()).toContainText('Burger Buns');
  const sizeHandle = page.getByRole('separator', { name: 'Resize Item name', exact: true });
  const width = Number(await sizeHandle.getAttribute('aria-valuenow'));
  await sizeHandle.focus();
  await page.keyboard.press('ArrowRight');
  await expect(sizeHandle).toHaveAttribute('aria-valuenow', String(width + 10));
  await page.getByRole('button', { name: 'Reorder On hand', exact: true }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(table.locator('thead th').nth(1)).toContainText('On hand');
  await page.getByLabel('Columns', { exact: true }).click();
  await expect(page.locator('.column-menu')).toHaveAttribute('open', '');
  await page.getByRole('heading', { name: 'Inventory', exact: true }).click();
  await expect(page.locator('.column-menu')).not.toHaveAttribute('open', '');
  await page.getByLabel('Columns', { exact: true }).click();
  await page.getByLabel('Category', { exact: true }).uncheck();
  await expect(table.getByRole('columnheader', { name: /Category/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.locator('.column-menu')).not.toHaveAttribute('open', '');
  await page.getByLabel('More table actions', { exact: true }).click();
  await expect(page.locator('.table-menu[open]')).toHaveCount(1);
  await page.getByRole('heading', { name: 'Inventory', exact: true }).click();
  await expect(page.locator('.table-menu[open]')).toHaveCount(0);
  await expect
    .poll(() =>
      page.evaluate(() => localStorage.getItem('CapacitorStorage.teatime-table-inventory')),
    )
    .toContain('"category":false');
  await page.reload();
  await expect(table.getByRole('columnheader', { name: /Category/ })).toHaveCount(0);
  await expect(page.getByLabel('Rows per page')).toHaveValue('5');
  await expect(table.locator('thead th').nth(1)).toContainText('On hand');
  await page.getByRole('button', { name: 'Reset table view' }).click();
  await expect(table.getByRole('columnheader', { name: /Category/ })).toHaveCount(1);
  await expect(page.getByLabel('Rows per page')).toHaveValue('25');
  await page.getByLabel('Rows per page').selectOption('-1');
  await expect(table.getByRole('row')).toHaveCount(75);
  await expect(page.getByRole('button', { name: 'Next page', exact: true })).toBeDisabled();
  await page.getByLabel('More table actions', { exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('teatime-inventory.csv');
  await page.getByRole('textbox', { name: 'Search inventory' }).fill('Burger');
  await expect(table.getByRole('row')).toHaveCount(2);
  await expect(table.getByRole('row').last()).toContainText('Burger Buns');
  await page.getByRole('textbox', { name: 'Search inventory' }).fill('');
  await page.getByLabel('Rows per page').selectOption('10');
  await page.screenshot({
    path: 'artifacts/inventory-common-table.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await table.locator('th[data-column-id="actions"]').boundingBox())!.x).toBeGreaterThan(
    390,
  );
  await page.getByLabel('Columns', { exact: true }).click();
  expect(
    (await page.locator('.column-menu .table-menu-content').boundingBox())!.x,
  ).toBeGreaterThanOrEqual(0);
  await page.keyboard.press('Escape');
  await page.screenshot({
    path: 'artifacts/inventory-common-mobile.png',
    fullPage: true,
    animations: 'disabled',
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(errors).toEqual([]);
});
