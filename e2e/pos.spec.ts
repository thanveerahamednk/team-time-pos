import { test, expect, type Page } from '@playwright/test';
async function login(page: Page) {
  await page.goto('/login');
  await page.getByLabel('Password', { exact: false }).first().fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
}
test.beforeEach(async ({ page }) => {
  // These workflow tests deliberately start with an empty restaurant fixture.
  await page.addInitScript(() => {
    localStorage.setItem('teatime-demo-seeded-v1', 'true');
    localStorage.setItem('teatime-demo-seeded-v2', 'true');
  });
});

test('login validation, password visibility, order payment, kitchen, persistence and sign-out', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/login');
  await page.screenshot({ path: 'artifacts/login-desktop.png', fullPage: true });
  await expect(page.locator('#password')).toHaveValue('TeaTime@123');
  await page.locator('#password').fill('');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByText('Use at least 8 characters.')).toBeVisible();
  await page.getByLabel('Password', { exact: false }).first().fill('wrongpassword');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Use admin@teatimegroup.com');
  await page.locator('#password').fill('TeaTime@123');
  await page.getByRole('button', { name: 'Show password' }).click();
  await expect(page.locator('#password')).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add Classic Masala Chai', exact: true }).click();
  await page.getByRole('button', { name: 'Add Punjabi Samosa', exact: true }).click();
  await expect(page.locator('.order-total')).toContainText(/OMR\s*63\.000/);
  await page.screenshot({ path: 'artifacts/pos-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Proceed to payment' }).click();
  await page.getByRole('button', { name: 'Cash', exact: true }).click();
  await page.getByRole('button', { name: 'Record Cash payment' }).click();
  await expect(page.getByRole('heading', { name: 'Payment recorded' })).toBeVisible();
  await expect(page.locator('.receipt-total')).toContainText(/OMR\s*63\.000/);
  await page.getByRole('button', { name: 'Next order' }).click();
  await page.getByRole('link', { name: 'Kitchen display' }).click();
  await page.getByRole('button', { name: 'Start preparing' }).click();
  await page.getByRole('button', { name: 'Mark as ready' }).click();
  await page.getByRole('button', { name: 'Complete order' }).click();
  await expect(page.getByText('No active orders')).toBeVisible();
  await page.getByRole('button', { name: 'Completed', exact: true }).click();
  await expect(page.getByText('Order completed')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('group', { name: 'Kitchen order status' })).toBeVisible();
  await page.getByRole('link', { name: 'Orders & cashier' }).click();
  await expect(page.getByText('Paid · Cash')).toBeVisible();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out of workspace' }).click();
  await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible();
  await page.goto('/inventory');
  await expect(page).toHaveURL(/login/);
  expect(errors).toEqual([]);
});
test('inventory requests and actual receiving update stock exactly once', async ({ page }) => {
  await login(page);
  await page.getByRole('link', { name: 'Inventory', exact: true }).click();
  await page.getByRole('button', { name: 'Incoming shipments' }).click();
  await page
    .getByRole('row')
    .filter({ hasText: '#INV-208' })
    .getByRole('button', { name: 'Receive', exact: true })
    .click();
  await page.getByLabel('Received quantity').fill('12');
  await page.getByRole('button', { name: 'Confirm received' }).click();
  await expect(page.getByRole('row').filter({ hasText: '#INV-208' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Stock list', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Cold Coffee Base' })).toContainText('16');
  await page.getByRole('button', { name: 'Request stock', exact: true }).click();
  await page.getByLabel('Inventory item').selectOption('buns');
  await page.getByLabel('Quantity', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Submit stock request' }).click();
  await page.getByRole('button', { name: 'Stock requests', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Burger Buns' })).toContainText('10');
  await page.reload();
  await page.getByRole('button', { name: 'Stock list', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Cold Coffee Base' })).toContainText('16');
});
test('mobile layout fits and navigation opens', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/login');
  await page.screenshot({ path: 'artifacts/login-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await login(page);
  await page.screenshot({ path: 'artifacts/pos-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.getByRole('button', { name: 'Open menu' }).click();
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Dashboard', exact: true })).toBeAttached();
  await page.screenshot({ path: 'artifacts/overview-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
});
test('pay-later orders can be collected and reports export real orders', async ({ page }) => {
  await login(page);
  await page.getByRole('button', { name: 'Quick bites', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Add Cold Coffee', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'All items', exact: true }).click();
  await page.getByRole('textbox', { name: 'Search menu' }).fill('samosa');
  await expect(page.getByRole('button', { name: 'Add Punjabi Samosa', exact: true })).toHaveCount(
    1,
  );
  await expect(page.getByRole('button', { name: 'Add Cold Coffee', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add Punjabi Samosa', exact: true }).click();
  await page.getByRole('button', { name: 'Takeaway', exact: true }).click();
  await page.getByRole('textbox', { name: 'Guest name or table' }).fill('Test Guest');
  await page.getByRole('button', { name: 'Send to kitchen · Pay later' }).click();
  await page.getByRole('button', { name: 'Next order' }).click();
  await page.getByRole('link', { name: 'Orders & cashier' }).click();
  await page.getByRole('button', { name: 'Unpaid', exact: true }).click();
  await expect(page.getByText('Test Guest', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Collect', exact: true }).click();
  await page.getByLabel('Payment method').selectOption('Card');
  await page.getByRole('button', { name: 'Confirm payment received' }).click();
  await expect(page.getByText('No matching orders.')).toBeVisible();
  await page.getByRole('link', { name: 'Sales reports', exact: true }).click();
  await expect(page.getByText('Collected sales', { exact: true })).toBeVisible();
  await expect(page.getByRole('table', { name: 'Order report', exact: true })).toBeVisible();
  const report = page.locator('[data-table-id="order-report"]');
  const heading = (await report
    .getByRole('heading', { name: 'Order report', exact: true })
    .boundingBox())!;
  const columns = (await report.getByLabel('Columns', { exact: true }).boundingBox())!;
  expect(Math.abs(heading.y + heading.height / 2 - columns.y - columns.height / 2)).toBeLessThan(1);
  for (const title of ['Recent orders', 'Sales mix', 'Stock alerts', 'Hourly order volume']) {
    await expect(page.getByRole('heading', { name: title, exact: true })).toHaveCount(0);
  }
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export orders' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/^teatime-orders-.*\.csv$/);
  const stream = await download.createReadStream();
  let csv = '';
  for await (const chunk of stream!) csv += chunk.toString();
  expect(csv).toContain('"Total OMR"');
});
test('unremembered sessions expire on reload and forgot-password demo gives useful guidance', async ({
  page,
}) => {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email address', { exact: true }).last().fill('admin@teatimegroup.com');
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByRole('status')).toContainText('Use password TeaTime@123');
  await page.locator('#password').fill('TeaTime@123');
  await page.getByLabel('Remember me').uncheck();
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sign In' })).toBeVisible();
});
