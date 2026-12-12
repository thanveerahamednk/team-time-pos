import { test, expect } from '@playwright/test';
import { initialSnapshot } from '../src/data';
import type { Order } from '../src/types';
test.use({ timezoneId: 'Asia/Kolkata' });

test.beforeEach(async ({ page }) => {
  // These workflow tests deliberately start with an empty restaurant fixture.
  await page.addInitScript(() => {
    localStorage.setItem('teatime-demo-seeded-v1', 'true');
    localStorage.setItem('teatime-demo-seeded-v2', 'true');
  });
});

test('employee dashboard card shares attendance data and resets marked counts at midnight', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-07T23:59:50+05:30') });
  await page.goto('/login');
  await page.locator('#password').fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.getByRole('link', { name: 'Employees', exact: true }).click();
  await page.getByRole('button', { name: 'Mark Mohammed Ashraf present', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Mark Mohammed Ashraf present', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Mark Rashid Ali absent', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Mark Rashid Ali absent', exact: true }),
  ).toBeDisabled();
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  const card = page
    .locator('.metric-card')
    .filter({ has: page.getByText('Employees', { exact: true }) });
  await expect(card.locator('strong')).toHaveText('10');
  await expect(card).toContainText('Present 1');
  await expect(card).toContainText('Absent 1');
  await page.getByLabel('Dashboard date').fill('2020-01-01');
  await expect(card).toContainText('Present 1');
  await page.clock.runFor(20_000);
  await expect(card).toContainText('Present 0');
  await expect(card).toContainText('Absent 0');
  await expect(card.locator('strong')).toHaveText('10');
});

test('dashboard navigation, filters and date selection', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('/login');
  const snapshot = structuredClone(initialSnapshot);
  snapshot.orders = Array.from({ length: 12 }, (_, index): Order => {
    const created = new Date();
    created.setHours(8 + (index % 10), 15, 0, 0);
    return {
      id: `TT-TEST-${String(index + 1).padStart(3, '0')}`,
      items: [
        {
          menuId: index % 2 ? 'samosa' : 'tea',
          name: index % 2 ? 'Punjabi Samosa' : 'Classic Masala Chai',
          price: index % 2 ? 35 : 25,
          quantity: index + 1,
        },
      ],
      total: (index % 2 ? 35 : 25) * (index + 1) * 1.05,
      type: index % 2 ? 'Takeaway' : 'Dine in',
      customer: 'Test guest',
      payment: 'UPI',
      paid: true,
      status: index < 3 ? 'Preparing' : 'Completed',
      createdAt: created.toISOString(),
    };
  });
  await page.evaluate(
    (value) => localStorage.setItem('teatime-data-v1', JSON.stringify(value)),
    snapshot,
  );
  await page.locator('#password').fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.getByText('Your daily overview', { exact: false })).toHaveCount(0);
  await expect(page.getByText('A fresh look at your restaurant', { exact: false })).toHaveCount(0);
  await expect(page.locator('.page-kicker')).toHaveCount(0);
  await expect(page.locator('.dashboard-metrics .metric-card')).toHaveCount(6);
  await expect(page.locator('.metric-card').nth(1).locator('strong')).toHaveText('12');
  const navigation = page.getByRole('navigation', { name: 'Workspace navigation' });
  await expect(navigation.getByRole('link', { name: 'Dashboard', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await expect(navigation.getByRole('link', { name: 'Inventory' })).toBeVisible();
  await page.screenshot({
    path: 'artifacts/dashboard-compact.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const menu = page.getByRole('button', { name: 'Open menu' });
  await menu.click();
  await expect(page.getByRole('link', { name: 'Sales reports', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await menu.click();
  await page
    .getByRole('button', { name: 'Close navigation' })
    .click({ position: { x: 340, y: 80 } });
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Service type', { exact: true }).selectOption('Takeaway');
  await expect(page.locator('.metric-card').nth(1).locator('strong')).toHaveText('6');
  await page.getByLabel('Payment status').selectOption('Unpaid');
  await expect(page.locator('.metric-card').nth(1).locator('strong')).toHaveText('0');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(page.locator('.metric-card').nth(1).locator('strong')).toHaveText('12');
  await page.getByLabel('Dashboard date').fill('2020-01-01');
  await expect(page.locator('.metric-card').nth(1).locator('strong')).toHaveText('0');
  await expect(page.getByText('No orders for this selection')).toBeVisible();
  await page.getByRole('button', { name: 'Refresh workspace' }).click();
  await page.getByRole('button', { name: 'Profile', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Your account' })).toBeVisible();
});
