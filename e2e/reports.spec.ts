import { expect, test, type Page } from '@playwright/test';

async function openReports(page: Page) {
  await page.goto('/login');
  await page.locator('#password').fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  await page.goto('/reports');
  await expect(page.getByRole('heading', { name: 'Sales reports', exact: true })).toBeVisible();
}

const tabs = [
  { tab: 'Orders', table: 'Order report', columns: ['Order', 'Service', 'Total', 'Kitchen'] },
  {
    tab: 'Daily sales',
    table: 'Daily sales',
    columns: ['Date', 'Items sold', 'Net sales', 'Tax (5%)', 'Collected', 'Cancelled'],
  },
  { tab: 'Items', table: 'Item sales', columns: ['Item', 'Qty sold', 'Avg price', 'Share'] },
  { tab: 'Categories', table: 'Category sales', columns: ['Category', 'Top item'] },
  { tab: 'Payments', table: 'Payments', columns: ['Method', 'Dine in', 'Drive-thru'] },
  {
    tab: 'Cancellations',
    table: 'Cancellations',
    columns: ['Minutes to cancel', 'Value lost'],
  },
];

test('report tabs share filters and date range, and only the table changes', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await openReports(page);
  const tabBar = page.getByRole('group', { name: 'Report type' });
  const range = page.getByRole('button', { name: /^Report dates:/ });
  await expect(range).toContainText('Today');

  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Service type').selectOption('Takeaway');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  const collected = await page.locator('.summary-card').first().textContent();

  for (const { tab, table, columns } of tabs) {
    await tabBar.getByRole('button', { name: new RegExp(`^${tab}`) }).click();
    await expect(tabBar.getByRole('button', { name: new RegExp(`^${tab}`) })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const grid = page.getByRole('table', { name: table, exact: true });
    await expect(grid).toBeVisible();
    for (const column of columns) {
      const name = new RegExp(`Sort by ${column.replace(/[()]/g, '\\$&')} Resize`);
      await expect(grid.getByRole('columnheader', { name })).toHaveCount(1);
    }
    expect(await page.locator('.summary-card').first().textContent()).toBe(collected);
    await expect(page.locator('.filter-active-dot')).toBeVisible();
  }

  await tabBar.getByRole('button', { name: /^Payments/ }).click();
  const payments = page.getByRole('table', { name: 'Payments', exact: true });
  await expect(payments.locator('tbody tr').first()).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/tab=payments/);
  await expect(page.getByRole('table', { name: 'Payments', exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('date range presets and custom dates change daily rows and export the active tab', async ({
  page,
}) => {
  await openReports(page);
  await page
    .getByRole('group', { name: 'Report type' })
    .getByRole('button', { name: /^Daily sales/ })
    .click();
  const rows = page.getByRole('table', { name: 'Daily sales', exact: true }).locator('tbody tr');
  await expect(rows).toHaveCount(7);

  const range = page.getByRole('button', { name: /^Report dates:/ });
  await range.click();
  await page.getByRole('button', { name: 'Last 30 days', exact: true }).click();
  await expect(rows).toHaveCount(25);
  await expect(page.locator('.enhanced-pagination')).toContainText('30');

  await range.click();
  const dialog = page.getByRole('dialog', { name: 'Report dates' });
  const [from, to] = await page.evaluate(() => {
    const day = (offset: number) => {
      const date = new Date();
      date.setDate(date.getDate() + offset);
      return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    };
    return [day(-1), day(-3)];
  });
  // Reversed dates are swapped on apply.
  await dialog.getByLabel('From').fill(from);
  await dialog.getByLabel('To').fill(to);
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(rows).toHaveCount(3);

  await range.click();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export daily sales' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`teatime-daily-${to}-to-${from}.csv`);
  let csv = '';
  for await (const chunk of (await download.createReadStream())!) csv += chunk.toString();
  expect(csv.split('\r\n')).toHaveLength(4);
  expect(csv).toContain('"Net sales OMR"');
});

test('reports fit a narrow phone with scrolling tabs and table', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 760 });
  await openReports(page);
  const tabBar = page.getByRole('group', { name: 'Report type' });
  expect(await tabBar.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await tabBar.getByRole('button', { name: /^Cancellations/ }).click();
  await expect(page.getByRole('table', { name: 'Cancellations', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
