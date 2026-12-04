const { test, expect, waitForSugam } = require('./fixtures');

// Chrome's built-in translator cannot download its language pack in a test run, so the page gets a
// stand-in that "translates" by putting a Hindi word in front of the text.
const PREFIX = 'हिन्दी: ';

async function installStandInTranslator(serviceWorker) {
  await serviceWorker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: 'ISOLATED',
      func: () => {
        globalThis.Translator = {
          availability: async () => 'available',
          create: async () => ({ translate: async (text) => `हिन्दी: ${text}`, destroy() {} })
        };
      }
    });
  });
}

test('Translate puts Hindi in place of the English words and gives them back when turned off', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/translate-page.html`);
  await waitForSugam(sugam);
  await installStandInTranslator(serviceWorker);
  const original = await page.locator('body').innerHTML();

  await sugam({
    action: 'SETTINGS_UPDATED',
    settings: { masterSwitch: true, translate: { enabled: true, targetLanguage: 'hi' } }
  });

  // The words on screen become Hindi right where they stood, links and headings included.
  await expect(page.locator('#title')).toHaveText(`${PREFIX}Apply for the scholarship`, { timeout: 5000 });
  await expect(page.locator('#nav-link')).toHaveText(`${PREFIX}Home page`);
  await expect(page.locator('#intro')).toContainText(`${PREFIX}Applications are open until`);
  await expect(page.locator('#date')).toHaveText(`${PREFIX}October 24`);

  // Hindi text, numbers, code and form fields are left alone.
  await expect(page.locator('#hindi')).toHaveText('यह पहले से हिंदी में है।');
  await expect(page.locator('#numbers')).toHaveText('12345');
  await expect(page.locator('#code')).toHaveText('const apply = true;');
  await expect(page.locator('#name')).toHaveValue('Rahul Sharma');

  // Text far off screen waits until the person scrolls near it, then is translated too.
  await expect(page.locator('#far')).toHaveText('This paragraph is far below the screen.');
  await page.locator('#far').scrollIntoViewIfNeeded();
  await expect(page.locator('#far')).toHaveText(`${PREFIX}This paragraph is far below the screen.`, {
    timeout: 5000
  });

  // Content the website adds later (here, near the top again) is translated as well.
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    const p = document.createElement('p');
    p.id = 'late';
    p.textContent = 'A new notice has arrived.';
    document.querySelector('main').prepend(p);
  });
  await expect(page.locator('#late')).toHaveText(`${PREFIX}A new notice has arrived.`, { timeout: 5000 });
  await page.evaluate(() => document.getElementById('late').remove());

  // Turning Translate off brings back every original word, exactly.
  await sugam({ action: 'SETTINGS_UPDATED', settings: { translate: { enabled: false } } });
  await expect.poll(() => page.locator('body').innerHTML(), { timeout: 5000 }).toBe(original);
});

test('Translate does nothing when Chrome has no language pack ready', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/translate-page.html`);
  await waitForSugam(sugam);
  await serviceWorker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: 'ISOLATED',
      func: () => {
        globalThis.Translator = { availability: async () => 'downloadable', create: async () => ({}) };
      }
    });
  });
  const original = await page.locator('body').innerHTML();
  await sugam({
    action: 'SETTINGS_UPDATED',
    settings: { masterSwitch: true, translate: { enabled: true, targetLanguage: 'hi' } }
  });
  await page.waitForTimeout(1500);
  expect(await page.locator('body').innerHTML()).toBe(original);
});
