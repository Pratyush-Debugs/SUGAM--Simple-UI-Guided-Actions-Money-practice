const { test, expect, waitForSugam } = require('./fixtures');

test('radios, checkboxes and files become sensible questions and are filled by ticking, not by overwriting values', async ({
  page,
  server,
  sugam
}) => {
  await page.goto(`${server}/choices-form-page.html`);
  await waitForSugam(sugam);
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: true });
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });

  // The search box and cookie banner are not part of the form: 8 questions, not 15.
  await expect(page.locator('.sugam-wz-hint').first()).toContainText('8 questions');
  await page.locator('#wz-act-start').click();

  // 1. name
  await expect(page.locator('.sugam-wz-label')).toContainText('Customer name');
  await page.locator('#sugam-curr-field').fill('Asha Devi');
  await page.locator('#wz-act-next').click();

  // 2. email: labelled "Email", not by its placeholder
  await expect(page.locator('.sugam-wz-label')).toContainText('Email');
  await expect(page.locator('.sugam-wz-label')).not.toContainText('name@example.com');
  await page.locator('#sugam-curr-field').fill('asha@example.com');
  await page.locator('#wz-act-next').click();

  // 3. pizza size: ONE question with three choices
  await expect(page.locator('.sugam-wz-label')).toContainText('Pizza Size');
  await expect(page.locator('.sugam-wz-choice')).toHaveCount(3);
  await page.locator('.sugam-wz-choice', { hasText: 'Medium' }).click();
  await page.locator('#wz-act-next').click();

  // 4. toppings: ONE question, choose any
  await expect(page.locator('.sugam-wz-label')).toContainText('Pizza Toppings');
  await expect(page.locator('.sugam-wz-choice')).toHaveCount(3);
  await page.locator('.sugam-wz-choice', { hasText: 'Bacon' }).click();
  await page.locator('.sugam-wz-choice', { hasText: 'Onion' }).click();
  await page.locator('#wz-act-next').click();

  // 5. one checkbox: a yes/no question
  await expect(page.locator('.sugam-wz-label')).toContainText('I agree to the terms');
  await page.locator('.sugam-wz-choice', { hasText: 'Yes' }).click();
  await page.locator('#wz-act-next').click();

  // 6. file: a notice, nothing to type
  await expect(page.locator('.sugam-wz-label')).toContainText('Photo of your ration card');
  await expect(page.locator('#sugam-curr-field')).toHaveCount(0);
  await expect(page.locator('#sugam-wz-body')).toContainText('never reads your files');
  await page.locator('#wz-act-next').click();

  // 7. number with the site's own limits (1 to 10)
  await page.locator('#sugam-curr-field').fill('50');
  await page.locator('#wz-act-next').click();
  await expect(page.locator('#sugam-val-hint')).toContainText('does not look right');
  await page.locator('#sugam-curr-field').fill('2');
  await page.locator('#wz-act-next').click();

  // 8. text area
  await page.locator('#sugam-curr-field').fill('Ring the bell twice');
  await page.locator('#wz-act-next').click();

  // Review screen shows choices as words, not numbers
  const review = page.locator('.sugam-review-list');
  await expect(review).toContainText('Medium');
  await expect(review).toContainText('Bacon, Onion');
  await page.locator('#wz-act-fill').click();

  const result = await page.evaluate(() => {
    const radios = [...document.querySelectorAll('#order input[name=size]')];
    const toppings = [...document.querySelectorAll('#order input[name=topping]')];
    return {
      sizeValues: radios.map((r) => r.value),
      sizeChecked: radios.filter((r) => r.checked).map((r) => r.value),
      toppingValues: toppings.map((r) => r.value),
      toppingChecked: toppings.filter((r) => r.checked).map((r) => r.value),
      agree: document.querySelector('input[name=agree]').checked,
      agreeValue: document.querySelector('input[name=agree]').value,
      file: document.querySelector('input[name=photo]').value,
      count: document.querySelector('input[name=count]').value,
      name: document.querySelector('input[name=custname]').value,
      submitted: window.__submitCount
    };
  });

  // Values of the options are untouched, only the ticks changed.
  expect(result.sizeValues).toEqual(['small', 'medium', 'large']);
  expect(result.sizeChecked).toEqual(['medium']);
  expect(result.toppingValues).toEqual(['bacon', 'cheese', 'onion']);
  expect(result.toppingChecked).toEqual(['bacon', 'onion']);
  expect(result.agree).toBe(true);
  expect(result.agreeValue).toBe('yes');
  expect(result.file).toBe('');
  expect(result.count).toBe('2');
  expect(result.name).toBe('Asha Devi');
  expect(result.submitted).toBe(0); // SUGAM never submits
});

test('a page whose only form is a search box gets no Form Wizard button', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({ masterSwitch: true, formWizard: { enabled: true } });
  await page.goto(`${server}/search-only-page.html`);
  await waitForSugam(sugam);
  await page.waitForTimeout(800);
  await expect(page.locator('#sugam-wz-pill')).toHaveCount(0);

  // Asked directly, it says there is nothing to fill in.
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });
  await expect(page.locator('#sugam-notice-close')).toBeVisible();
});

test('the Form Wizard button appears on a page with a real form and counts questions, not boxes', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({ masterSwitch: true, formWizard: { enabled: true } });
  await page.goto(`${server}/choices-form-page.html`);
  await waitForSugam(sugam);
  await expect(page.locator('#sugam-wz-pill')).toContainText('8 questions');
});
