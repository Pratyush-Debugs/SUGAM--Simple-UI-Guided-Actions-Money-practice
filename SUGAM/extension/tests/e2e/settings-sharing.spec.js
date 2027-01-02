const { test, expect, waitForSugam } = require('./fixtures');
const { openPopup } = require('./fixtures-popup');

const saved = (serviceWorker, area = 'sync', key = 'sugamSettings') =>
  serviceWorker.evaluate(async ([a, k]) => (await chrome.storage[a].get(k))[k], [area, key]);

test('an open popup and an open page do not overwrite a newer setting', async ({
  page,
  context,
  server,
  sugam,
  serviceWorker,
  setSettings
}) => {
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);
  const popup = await openPopup({ context, serviceWorker });
  await expect(popup.locator('#btn-tile-readaloud')).toBeVisible();

  await setSettings({ language: 'hi', voice: { enabled: true } }); // changed elsewhere
  await popup.locator('[data-feature="readingRuler"] .tile-main-btn').click();
  await expect.poll(async () => (await saved(serviceWorker)).readingRuler.enabled).toBe(true);
  expect(await saved(serviceWorker)).toMatchObject({ language: 'hi', voice: { enabled: true } });

  await setSettings({ language: 'en' });
  await page.bringToFront();
  await page.keyboard.press('Alt+Shift+A'); // the page's own on/off switch
  await sugam({ action: 'PING' });
  expect((await saved(serviceWorker)).language).toBe('en');
});

test('holding an arrow key on a slider saves about once a second, and the last value is kept', async ({
  page,
  context,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);
  const popup = await openPopup({ context, serviceWorker });
  await popup.evaluate(() => {
    const set = chrome.storage.sync.set.bind(chrome.storage.sync);
    window.saves = 0;
    chrome.storage.sync.set = (...args) => (window.saves++, set(...args));
  });
  const last = await popup.evaluate(async () => {
    const slider = document.getElementById('range-text-size');
    for (let i = 0; i < 150; i++) {
      slider.value = String(100 + (i % 2) * 10);
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      slider.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((r) => setTimeout(r, 10));
    }
    return Number(slider.value);
  });
  await expect.poll(async () => (await saved(serviceWorker)).visualComfort.textSize).toBe(last);
  expect(await popup.evaluate(() => window.saves)).toBeLessThan(8);
});

test("the trusted person's number stays on this computer and is offered on the quiet screen", async ({
  page,
  context,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);
  const popup = await openPopup({ context, serviceWorker });
  await expect(popup.locator('#input-trusted-phone')).toHaveCount(1);
  await popup.evaluate(() => {
    document.getElementById('input-trusted-phone').value = '9000000001';
    document.getElementById('btn-save-phone').click();
  });
  await expect
    .poll(async () => (await saved(serviceWorker, 'local', 'sugamPrivate'))?.trustedPerson.phone)
    .toBe('9000000001');
  expect(JSON.stringify(await saved(serviceWorker))).not.toContain('9000000001');
  await sugam({ action: 'TRIGGER_CALM_MOMENT' });
  await expect(page.locator('a[href="tel:9000000001"]')).toHaveCount(1);
});

test.describe('the same page address on two websites', () => {
  test.use({ grantedSite: '<all_urls>' });

  test('typed text stays with its own website and is removed when the helper is turned off', async ({
    page,
    server,
    sugam,
    setSettings,
    serviceWorker,
    storedData
  }) => {
    await setSettings({ stillPage: { enabled: true, autoSaveForms: true } });
    await page.goto(`${server}/draft-page.html`);
    await waitForSugam(sugam);
    await page.locator('[name="village"]').fill('Rampur');
    await page.locator('[name="pincode"]').fill('751003');
    await expect.poll(storedData).toContain('751003'); // the PIN code of an address is not a secret

    const other = await page.context().newPage();
    await other.goto(`${server.replace('127.0.0.1', 'localhost')}/draft-page.html`);
    await expect.poll(() => other.evaluate(() => !!document.querySelector('#sugam-root'))).toBe(true);
    await other.waitForTimeout(1000);
    await expect(other.locator('[name="village"]')).toHaveValue('');
    await other.close();

    await page.reload();
    await expect(page.locator('[name="village"]')).toHaveValue('Rampur');

    await waitForSugam(sugam);
    await sugam({ action: 'SETTINGS_UPDATED', settings: { stillPage: { enabled: false } } });
    await expect.poll(async () => await storedData()).not.toContain('sugam_draft_');
    await page.locator('[name="village"]').fill('Sonpur');
    await page.waitForTimeout(500);
    expect(await storedData()).not.toContain('Sonpur');
    expect(await saved(serviceWorker)).toBeTruthy();
  });
});
