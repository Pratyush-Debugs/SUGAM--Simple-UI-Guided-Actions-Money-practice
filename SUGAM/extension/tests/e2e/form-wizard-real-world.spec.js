const { test, expect, waitForSugam } = require('./fixtures');

const label = (page) => page.locator('.sugam-wz-label');
const next = (page) => page.locator('#wz-act-next').click();
const ON = { masterSwitch: true, formWizard: { enabled: true } };

test('the wizard stays open when SUGAM is on and settings are saved', async ({ page, server, sugam }) => {
  await page.goto(`${server}/real-world-form-page.html`);
  await waitForSugam(sugam);
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: true });
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });
  await sugam({ action: 'SETTINGS_UPDATED', settings: ON });
  await expect(page.locator('#wz-act-start')).toBeVisible();
  await page.locator('#wz-act-start').click();
  await page.locator('#sugam-curr-field').selectOption({ index: 1 });
  await sugam({ action: 'SETTINGS_UPDATED', settings: { ...ON, readingRuler: { enabled: true } } });
  await next(page);
  await expect(label(page)).toContainText('State');

  // Turning SUGAM off still removes everything.
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  await expect(page.locator('#sugam-wizard-modal')).toHaveCount(0);
});

test('asks only what is on the page, follows dependent questions, and fills the exact choice', async ({
  page,
  server,
  sugam
}) => {
  await page.goto(`${server}/real-world-form-page.html`);
  await waitForSugam(sugam);
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: true });
  await page.evaluate(() => (window.__stealFocus = true));
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });
  // type, state, gender, name, STD, date, captcha. Not: hidden number, disabled district, language menu.
  await expect(page.locator('.sugam-wz-hint').first()).toContainText('7 questions');
  await page.locator('#wz-act-start').click();

  await expect(label(page)).toHaveText(/^Application type \*$/);
  await next(page); // "Please Select" is not an answer to a starred question
  await expect(page.locator('#sugam-val-hint')).toContainText('choose an answer');
  await page.locator('#sugam-curr-field').selectOption({ label: 'New (Indian Entity)' });
  await next(page);

  await expect(label(page)).toContainText('State');
  await page.locator('#sugam-curr-field').selectOption({ label: 'Odisha' });
  await next(page);

  await expect(label(page)).toContainText('District');
  await page.locator('#sugam-curr-field').selectOption({ label: 'Puri' });
  await next(page);

  await expect(label(page)).toContainText('Gender');
  await page.locator('.sugam-wz-choice', { hasText: 'Female' }).click();
  await next(page);

  await expect(label(page)).toContainText('Full name');
  await expect(page.locator('#sugam-wz-body')).not.toContainText('Example for');
  await expect(page.locator('#sugam-curr-field')).toBeFocused();
  await page.keyboard.type('Asha Devi');
  await page.keyboard.press('Enter');

  await expect(label(page)).toContainText('STD code'); // short codes are not 10-digit phone numbers
  await page.locator('#sugam-curr-field').fill('0674');
  await next(page);

  await expect(label(page)).toContainText('Date of birth');
  await expect(page.locator('#sugam-curr-field')).toHaveCount(0); // the site's own calendar
  await next(page);
  await expect(label(page)).toContainText('Security code');
  await expect(page.locator('#sugam-curr-field')).toHaveCount(0);
  await next(page);

  await expect(page.locator('.sugam-review-list')).toContainText('New (Indian Entity)');
  await expect(page.locator('.sugam-review-list')).toContainText('Puri');
  await page.locator('#wz-act-fill').click();
  await expect(page.locator('#sugam-wizard-modal')).toHaveCount(0);

  expect(
    await page.evaluate(() => ({
      type: document.getElementById('type').selectedIndex,
      state: document.getElementById('state').value,
      district: document.getElementById('district').value,
      gender: document.getElementById('g1').checked,
      name: document.getElementById('nm').value,
      blurred: window.__nameBlurred,
      std: document.getElementById('std').value,
      submits: window.__submitCount
    }))
  ).toEqual({
    type: 2,
    state: 'OD',
    district: 'Puri',
    gender: true,
    name: 'Asha Devi',
    blurred: 'Asha Devi',
    std: '0674',
    submits: 0
  });
});

test('says so when the site did not keep an answer', async ({ page, server, sugam }) => {
  await page.goto(`${server}/real-world-form-page.html`);
  await waitForSugam(sugam);
  await page.evaluate(() => {
    document.getElementById('app').innerHTML =
      '<label for="a">Name</label><input id="a"><label for="b">City</label><input id="b">';
    document.getElementById('b').addEventListener('input', (e) => (e.target.value = ''));
  });
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });
  await page.locator('#wz-act-start').click();
  await page.locator('#sugam-curr-field').fill('Asha');
  await next(page);
  await page.locator('#sugam-curr-field').fill('Puri');
  await next(page);
  await page.locator('#wz-act-fill').click();
  await expect(page.locator('.sugam-wz-notice')).toContainText('City');
  await expect(page.locator('.sugam-wz-notice')).not.toContainText('Name');
});

test('works on a form in a frame with custom radio buttons, and still leaves passwords alone', async ({
  page,
  server,
  sugam
}) => {
  await page.goto(`${server}/aria-form-page.html`);
  await waitForSugam(sugam);
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });
  await expect(page.locator('.sugam-wz-hint').first()).toContainText('3 questions');
  await page.locator('#wz-act-start').click();
  await page.locator('#sugam-curr-field').fill('Pipili');
  await next(page);
  await expect(page.getByText('Private Password or PIN')).toBeVisible();
  await next(page);
  await expect(label(page)).toContainText('Do you own land?');
  await page.locator('.sugam-wz-choice', { hasText: 'No' }).click();
  await next(page);
  await page.locator('#wz-act-fill').click();
  const frame = page.frameLocator('#f');
  await expect(frame.locator('#a')).toHaveValue('Pipili');
  await expect(frame.locator('[role=radio]').nth(1)).toHaveAttribute('aria-checked', 'true');
});

test('the Form Wizard button appears when a form is added after the page has loaded', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings(ON);
  await page.goto(`${server}/search-only-page.html`);
  await waitForSugam(sugam);
  await page.evaluate(() => {
    const f = document.createElement('form');
    f.innerHTML = '<label>Name <input></label><label>City <input></label>';
    document.body.append(f);
  });
  await expect(page.locator('#sugam-wz-pill')).toContainText('2 questions');
});

test('a list that the site loads slowly appears once it arrives', async ({ page, server, sugam }) => {
  await page.goto(`${server}/real-world-form-page.html`);
  await waitForSugam(sugam);
  await page.evaluate(() => {
    window.__slow = 1500;
    document.getElementById('district').disabled = false;
    document.getElementById('type').remove();
  });
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });
  await page.locator('#wz-act-start').click();
  await page.locator('#sugam-curr-field').selectOption({ label: 'Kerala' });
  await next(page);
  await expect(label(page)).toContainText('District');
  await page.locator('#sugam-curr-field').selectOption({ label: 'Kochi' });
  await next(page);
  await expect(page.locator('#district')).toHaveValue('Kochi');
});

test('the wizard stays open when it is used just after SUGAM is turned off', async ({ page, server, sugam }) => {
  await page.goto(`${server}/real-world-form-page.html`);
  await waitForSugam(sugam);
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: true });
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  await sugam({ action: 'TRIGGER_FORM_WIZARD' });
  await page.locator('#wz-act-start').click();
  await page.waitForTimeout(6000); // the "SUGAM is off" message clears itself in this time
  await expect(label(page)).toContainText('Application type');
});
