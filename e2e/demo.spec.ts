import { expect, test } from '@playwright/test';

test('fictional records populate dashboards and tables once and survive reload', async ({
  page,
}) => {
  await page.goto('/login');
  await page.locator('#password').fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.locator('.sale-stats')).toContainText('Orders today');
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('teatime-data-v1')!));
  const counts = async () => {
    const ids: string[] = (await saved()).orders.map((order: { id: string }) => order.id);
    return {
      demo: ids.filter((id) => id.startsWith('TT-DEMO-')).length,
      history: ids.filter((id) => id.startsWith('TT-HIST-')).length,
      total: ids.length,
    };
  };
  const seeded = await counts();
  expect(seeded.demo).toBe(48);
  expect(seeded.history).toBeGreaterThan(240);
  expect(seeded.total).toBe(seeded.demo + seeded.history);
  await page.getByRole('link', { name: 'Dashboard', exact: true }).click();
  await expect(page.locator('.dashboard-metrics')).toContainText('OMR');
  await expect(page.getByRole('heading', { name: 'Top selling items', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Sales reports', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Top selling items', exact: true })).toHaveCount(
    0,
  );
  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 390, height: 667 },
  ]) {
    await page.setViewportSize(viewport);
    const footer = await page.locator('.enhanced-pagination').boundingBox();
    expect(footer!.y + footer!.height).toBeLessThanOrEqual(viewport.height);
    expect(footer!.y + footer!.height).toBeGreaterThan(viewport.height - 30);
    expect(
      await page.locator('.data-table-scroll').evaluate((el) => el.clientHeight),
    ).toBeGreaterThan(150);
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByRole('link', { name: 'Orders & cashier', exact: true }).click();
  await expect(page.getByRole('table').locator('tbody tr').first()).toContainText('TT-DEMO');
  await page.getByRole('link', { name: 'Inventory', exact: true }).click();
  await page.getByRole('button', { name: 'Incoming shipments', exact: false }).click();
  await expect(page.getByRole('table').locator('tbody tr')).toHaveCount(7);
  await page.reload();
  expect(await counts()).toEqual(seeded);
  expect((await saved()).shipments).toHaveLength(10);
});
