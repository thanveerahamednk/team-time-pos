import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.use({ timezoneId: 'Asia/Kolkata' });
async function openEmployees(page: Page) {
  await page.goto('/login');
  await page.locator('#password').fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  await page.goto('/employees');
  await expect(page.getByRole('table', { name: 'Employees', exact: true })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  // These workflow tests deliberately start with an empty restaurant fixture.
  await page.addInitScript(() => {
    localStorage.setItem('teatime-demo-seeded-v1', 'true');
    localStorage.setItem('teatime-demo-seeded-v2', 'true');
  });
});

test('clock remains in the app bar and per-employee attendance corrections persist', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-06T10:30:00+05:30'));
  await openEmployees(page);
  await expect(page.locator('.topbar').getByRole('button', { name: /present/i })).toHaveCount(0);
  await expect(page.locator('.topbar')).toContainText('Muscat');
  const clock = page.getByLabel('Current local time');
  await expect(clock).toContainText('10:30:00 am');
  await page.clock.setFixedTime(new Date('2026-12-06T10:30:02+05:30'));
  await expect(clock).toContainText('10:30:02 am');
  const table = page.getByRole('table', { name: 'Employees', exact: true });
  await expect(table.getByRole('row')).toHaveCount(11);
  await expect(table.getByRole('columnheader').first()).toContainText('Employee');
  await expect(table.getByRole('columnheader', { name: /Photo/ })).toHaveCount(0);
  await expect(table.getByRole('columnheader', { name: /Outlet/ })).toHaveCount(0);
  const first = table.getByRole('row').filter({ hasText: 'Mohammed Ashraf' });
  await expect(first.locator('.employee-name .employee-photo')).toBeVisible();
  await expect(
    first.getByRole('img', { name: 'Mohammed Ashraf portrait', exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      first
        .getByRole('img', { name: 'Mohammed Ashraf portrait', exact: true })
        .evaluate((element) => (element as HTMLImageElement).naturalWidth),
    )
    .toBeGreaterThan(0);
  await first.getByRole('button', { name: 'Mark Mohammed Ashraf present', exact: true }).click();
  await expect(
    first.getByRole('button', { name: 'Mark Mohammed Ashraf present', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('tab', { name: 'Attendance', exact: true }).click();
  const attendance = page.getByRole('table', { name: 'Employee attendance', exact: true });
  const row = attendance.getByRole('row').filter({ hasText: 'Mohammed Ashraf' });
  await expect(row.locator('.staff-status')).toHaveText('Present');
  await expect(row.locator('.attendance-history-dot')).toHaveCount(7);
  await row.getByRole('button', { name: 'Mark Mohammed Ashraf absent', exact: true }).click();
  await expect(row.locator('.staff-status')).toHaveText('Absent');
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Attendance' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(row.locator('.staff-status')).toHaveText('Absent');
  await expect(
    attendance.getByRole('row').filter({ hasText: 'Rashid Ali' }).locator('.staff-status'),
  ).toHaveText('Not marked');
  await page.getByLabel('More table actions', { exact: true }).click();
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export CSV', exact: true }).click();
  const download = await downloadPromise;
  const csv = await readFile((await download.path())!, 'utf8');
  expect(csv).toContain('Sun 29 Nov');
  expect(csv).toContain('Sat 5 Dec');
  expect(csv).toContain('"Mohammed Ashraf","Absent","Absent","Present"');
  await page.screenshot({ path: 'artifacts/employees-attendance.png', fullPage: true });
});

test('local midnight starts a new unmarked day and preserves yesterday in history', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-12-06T23:59:58+05:30'));
  await openEmployees(page);
  await page.getByRole('button', { name: 'Mark Mohammed Ashraf present', exact: true }).click();
  await page.getByRole('tab', { name: 'Attendance' }).click();
  const row = page
    .getByRole('table', { name: 'Employee attendance' })
    .getByRole('row')
    .filter({ hasText: 'Mohammed Ashraf' });
  await expect(row.locator('.staff-status')).toHaveText('Present');
  await page.clock.setFixedTime(new Date('2026-12-07T00:00:01+05:30'));
  await expect(row.locator('.staff-status')).toHaveText('Not marked');
  await expect(row.getByLabel(/Mohammed Ashraf.*6 Dec.*2026: Present/)).toBeVisible();
  await row.getByRole('button', { name: 'Mark Mohammed Ashraf absent', exact: true }).click();
  await expect(row.locator('.staff-status')).toHaveText('Absent');
  await expect(row.getByLabel(/Mohammed Ashraf.*6 Dec.*2026: Present/)).toBeVisible();
});

test('failed saves preserve the prior employee status and allow retry', async ({ page }) => {
  await openEmployees(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key.includes('teatime-employees-v1') && !sessionStorage.getItem('allow-employee-write'))
        throw new Error('Storage unavailable');
      original.call(this, key, value);
    };
  });
  const row = page
    .getByRole('table', { name: 'Employees', exact: true })
    .getByRole('row')
    .filter({ hasText: 'Mohammed Ashraf' });
  const present = row.getByRole('button', { name: 'Mark Mohammed Ashraf present', exact: true });
  await present.click();
  await expect(page.getByRole('status')).toContainText('Could not save employee changes');
  await expect(row.locator('.staff-status')).toHaveText('Not marked');
  await expect(present).toBeEnabled();
  await page.evaluate(() => sessionStorage.setItem('allow-employee-write', 'true'));
  await present.click();
  await expect(row.locator('.staff-status')).toHaveText('Present');
});

test('employee search, role filters, card view, profile and adding staff work', async ({
  page,
}) => {
  await openEmployees(page);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page
    .locator('.common-filter-popover')
    .getByLabel('Role', { exact: true })
    .selectOption('Store Manager');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(
    page.getByRole('table', { name: 'Employees', exact: true }).getByRole('row'),
  ).toHaveCount(3);
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.getByRole('button', { name: 'Card view', exact: true }).click();
  await expect(page.locator('.employee-card')).toHaveCount(10);
  await page.screenshot({ path: 'artifacts/employees-cards.png', fullPage: true });
  await page.getByLabel('Search employees', { exact: true }).fill('Mohammed');
  await expect(page.locator('.employee-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'View details', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('mohammed.ashraf@example.com');
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByLabel('Search employees', { exact: true }).fill('');
  await page.getByRole('button', { name: 'New Employee', exact: true }).click();
  await page.getByLabel('Full name', { exact: false }).fill('Aisha Sharma');
  await page.getByLabel('Email', { exact: false }).fill('aisha.sharma@example.com');
  await page.getByRole('button', { name: 'Add employee', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.employee-card')).toHaveCount(11);
  await page.reload();
  await page.getByLabel('Search employees', { exact: true }).fill('Aisha');
  await expect(
    page.getByRole('table', { name: 'Employees', exact: true }).getByRole('row'),
  ).toHaveCount(2);
  await page.getByRole('button', { name: 'Mark Aisha Sharma present', exact: true }).click();
  await page.getByRole('tab', { name: 'Attendance' }).click();
  const row = page
    .getByRole('table', { name: 'Employee attendance' })
    .getByRole('row')
    .filter({ hasText: 'Aisha Sharma' });
  await expect(row.locator('.staff-status')).toHaveText('Present');
  await expect(row.locator('.history-unmarked')).toHaveCount(7);
});

test('staff tabs support keyboard navigation and listings fill the viewport without overflow', async ({
  page,
}) => {
  await openEmployees(page);
  await expect(page.getByRole('button', { name: 'Page 1', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  const footer = (await page.locator('.enhanced-pagination').boundingBox())!;
  expect(footer.y + footer.height).toBeGreaterThan(970);
  await expect(page.locator('.app-footer')).toHaveCount(0);
  await expect(page.locator('.employees-workspace')).not.toContainText('Sample team');
  await page.getByRole('tab', { name: 'Employees', exact: true }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Attendance' })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  for (const width of [1366, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await expect(page.getByLabel('Current local time')).toBeVisible();
    await expect(page.locator('.appbar-outlet')).toHaveText('Muscat');
    if (width === 390)
      await page.screenshot({
        path: 'artifacts/employees-attendance-mobile.png',
        fullPage: true,
        animations: 'disabled',
      });
  }
  await page.getByRole('tab', { name: 'Employees', exact: true }).click();
  await page.getByRole('button', { name: 'Card view', exact: true }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  );
  await page.screenshot({ path: 'artifacts/employees-cards-mobile.png', fullPage: true });
});
