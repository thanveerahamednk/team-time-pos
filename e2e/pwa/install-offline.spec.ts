import { test, expect, type Page } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

async function ready(page: Page) {
  await page.goto('/login');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
}
async function login(page: Page) {
  await page.getByLabel('Remember me').check();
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

test('manifest, launch icons and Chromium installability are valid', async ({
  page,
  context,
  request,
}) => {
  await ready(page);
  const response = await request.get('/manifest.webmanifest');
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    name: 'TeaTime POS',
    display: 'standalone',
    start_url: '/pos',
    scope: '/',
  });
  for (const icon of manifest.icons) {
    const dimensions = await page.evaluate(async (src: string) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return `${image.naturalWidth}x${image.naturalHeight}`;
    }, icon.src);
    expect(dimensions).toBe(icon.sizes);
  }
  expect(manifest.icons.some((icon: { purpose: string }) => icon.purpose === 'maskable')).toBe(
    true,
  );
  const client = await context.newCDPSession(page);
  const result = await client.send('Page.getAppManifest');
  expect(result.errors).toEqual([]);
  const installability = await client.send('Page.getInstallabilityErrors');
  // Playwright's isolated browser contexts cannot install apps; all app criteria must pass.
  expect(
    installability.installabilityErrors.filter((error) => error.errorId !== 'in-incognito'),
  ).toEqual([]);
});

test('cached screens and local orders work offline without caching API requests', async ({
  page,
  context,
}) => {
  await ready(page);
  await login(page);
  await page.getByRole('button', { name: 'Add Classic Masala Chai', exact: true }).click();
  await page.getByRole('button', { name: /Send to kitchen/ }).click();
  await expect(page.getByRole('heading', { name: 'Order placed', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Next order', exact: true }).click();
  await page.evaluate(() => fetch('/api/pwa-cache-probe', { cache: 'no-store' }));

  await context.setOffline(true);
  await page.goto('/orders');
  await expect(page.getByRole('table', { name: 'Orders and cashier', exact: true })).toBeVisible();
  await page.locator('.table-action').first().click();
  await expect(page.getByRole('dialog')).toContainText('Classic Masala Chai');
  await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
  // Employees has a separate lazy bundle and was not visited before going offline.
  await page.goto('/employees?tab=attendance');
  await expect(page.getByRole('table', { name: 'Employee attendance', exact: true })).toBeVisible();
  const portrait = page.locator('.employee-photo').first();
  await expect
    .poll(() => portrait.evaluate((image) => (image as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0);
  await page.goto('/pos');
  await page.getByRole('button', { name: 'Add Cold Coffee', exact: true }).click();
  await page.getByRole('button', { name: 'Proceed to payment', exact: true }).click();
  await page.getByRole('button', { name: 'Cash', exact: true }).click();
  await page.getByRole('button', { name: 'Record Cash payment', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Payment recorded', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('teatime-data-v1')!));
  expect(stored.orders).toHaveLength(2);
  expect(stored.inventory.find((item: { id: string }) => item.id === 'coffee-base').qty).toBe(3.75);
  expect(
    await page.evaluate(async () => {
      try {
        await fetch('/api/pwa-cache-probe');
        return true;
      } catch {
        return false;
      }
    }),
  ).toBe(false);
  const cached = await page.evaluate(async () => {
    const entries = await Promise.all(
      (await caches.keys()).map(async (name) =>
        (await (await caches.open(name)).keys()).map((request) => new URL(request.url).pathname),
      ),
    );
    return entries.flat();
  });
  expect(cached.some((path) => /^\/(api|auth)\//.test(path) || path === '/pos/snapshot')).toBe(
    false,
  );
});

test('a new version waits for Reload and preserves the current cart', async ({ page }) => {
  await ready(page);
  await login(page);
  await page.getByRole('button', { name: 'Add Classic Masala Chai', exact: true }).click();
  const workerPath = resolve('dist/sw.js');
  const original = await readFile(workerPath, 'utf8');
  const documentToken = await page.evaluate(() => {
    const token = String(Math.random());
    document.documentElement.dataset.testToken = token;
    return token;
  });
  try {
    // Change generated output only: exercise an actual browser SW update, then restore it.
    await writeFile(workerPath, `${original}\n// PWA update test ${Date.now()}\n`);
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    const notice = page.getByRole('status', { name: 'App update', exact: true });
    await expect(notice).toBeVisible({ timeout: 15000 });
    expect(await page.locator('html').getAttribute('data-test-token')).toBe(documentToken);
    await expect(page.locator('.cart-item')).toContainText('Classic Masala Chai');
    await page.screenshot({ path: 'artifacts/pwa-update-desktop.png' });
    for (const width of [1366, 390, 320]) {
      await page.setViewportSize({ width, height: 844 });
      // The update notice must leave checkout usable while the user finishes an order.
      await expect
        .poll(
          () =>
            page
              .getByRole('button', { name: 'Proceed to payment', exact: true })
              .evaluate((button) => {
                const bounds = button.getBoundingClientRect();
                return (
                  document
                    .elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
                    ?.closest('button') === button
                );
              }),
          { message: `Checkout remains accessible at ${width}px after layout settles` },
        )
        .toBe(true);
    }
    await page.screenshot({ path: 'artifacts/pwa-update-mobile.png' });
    expect(
      await page.evaluate(() => localStorage.getItem('CapacitorStorage.teatime-session')),
    ).toContain('Classic Masala Chai');
    await notice.getByRole('button', { name: 'Reload', exact: true }).click();
    await expect.poll(() => page.locator('html').getAttribute('data-test-token')).toBeNull();
    expect(
      await page.evaluate(() => localStorage.getItem('CapacitorStorage.teatime-session')),
    ).toContain('Classic Masala Chai');
    await expect(page.locator('.cart-item')).toContainText('Classic Masala Chai');
    await expect(notice).not.toBeVisible();
  } finally {
    await writeFile(workerPath, original);
  }
});
