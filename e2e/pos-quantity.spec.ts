import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  // These workflow tests deliberately start with an empty restaurant fixture.
  await page.addInitScript(() => {
    localStorage.setItem('teatime-demo-seeded-v1', 'true');
    localStorage.setItem('teatime-demo-seeded-v2', 'true');
  });
});

test('quantity edits preview the line total and commit only on confirmation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 667 });
  await page.goto('/login');
  await page.getByLabel('Password').first().fill('TeaTime@123');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await page.getByRole('button', { name: 'Add Classic Masala Chai', exact: true }).click();

  const edit = page.getByRole('button', { name: 'Edit quantity for Classic Masala Chai' });
  const dialog = page.getByRole('dialog', { name: 'Edit quantity' });
  const field = dialog.getByRole('textbox', { name: 'Quantity' });
  const key = (name: string) => dialog.getByRole('button', { name, exact: true });
  const apply = key('Apply quantity');

  await edit.click();
  await key('2').click();
  await key('3').click();
  await expect(field).toHaveValue('23');
  await expect(dialog.locator('output [aria-hidden]')).toHaveText(/OMR\s*575\.000/);
  await key('Backspace').click();
  await expect(field).toHaveValue('2');
  await key('Clear').click();
  await expect(apply).toBeDisabled();
  await key('4').click();
  await page.keyboard.press('Escape');
  await expect(edit).toHaveText('1');

  await edit.click();
  for (const invalid of ['0', '-2', '1.5', '1000']) {
    await field.fill(invalid);
    await expect(apply).toBeDisabled();
  }
  await field.fill('3');
  await apply.click();
  await expect(edit).toHaveText('3');
  await expect(page.locator('.order-total [aria-hidden]')).toHaveText(/OMR\s*78\.750/);

  await edit.click();
  await page.keyboard.type('999');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Add one Classic Masala Chai' })).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Add Classic Masala Chai', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Remove one Classic Masala Chai' }).click();
  await expect(edit).toHaveText('998');
});

test('quick picks and menu views share one bill through payment review', async ({ page }) => {
  await page.goto('/login');
  await page.locator('#password').fill('TeaTime@123');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Sign In').click();
  const pay = button('Proceed to payment');
  await expect(pay).toBeDisabled();
  await button('Quick pick Cold Coffee').click();
  await button('Grid view').click();
  await button('Add Cold Coffee').click();
  await button('List view').click();
  await expect(button('Edit quantity for Cold Coffee')).toHaveText('2');
  await button('Drive-thru').click();
  await page.getByRole('textbox', { name: 'Guest name or table' }).fill('Lane 3');
  await pay.click();
  const review = page.getByRole('dialog', { name: 'Record payment' });
  await expect(review).toContainText('Lane 3');
  await expect(review).toContainText('Drive-thru');
  await expect(review.locator('.receipt-total [aria-hidden]')).toHaveText(/OMR\s*189\.000/);
  await page.keyboard.press('Escape');
  await expect(button('Edit quantity for Cold Coffee')).toHaveText('2');
  await button('Clear order').click();
  await expect(pay).toBeDisabled();
  await expect(page.getByRole('region', { name: 'Bill items' })).toContainText(
    'No items in this order',
  );
});
