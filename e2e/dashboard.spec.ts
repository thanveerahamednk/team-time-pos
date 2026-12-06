import { test, expect } from '@playwright/test';
import { initialSnapshot } from '../src/data';
import type { Order } from '../src/types';
test.use({ timezoneId: 'Asia/Kolkata' });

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

test('compact dashboard, expandable rail, filters and date selection', async ({ page }) => {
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
  expect((await page.locator('.topbar').boundingBox())?.x).toBe(0);
  expect((await page.locator('.sidebar').boundingBox())?.width).toBe(64);
  expect((await page.locator('.dashboard-metrics').boundingBox())!.y).toBeLessThan(140);
  await page.screenshot({
    path: 'artifacts/dashboard-compact.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await expect(page.getByRole('button', { name: 'Collapse sidebar' })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(page.locator('.sidebar .nav-link-label').first()).toBeVisible();
  await page.screenshot({
    path: 'artifacts/dashboard-expanded.png',
    fullPage: true,
    animations: 'disabled',
  });
  await page.locator('.dashboard-controls').click({ position: { x: 200, y: 10 } });
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await page.getByRole('button', { name: 'Expand sidebar' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Expand sidebar' })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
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
