const { test, expect, waitForSugam } = require('./fixtures');
const { openPopup } = require('./fixtures-popup');

/** A stand-in for Chrome's translator. `ready: false` follows Chrome's rule: one press on each website first. */
async function fakeTranslator(serviceWorker, { ready = true, state = 'downloadable' } = {}) {
  await serviceWorker.evaluate(
    async ([isReady, notReady]) => {
      const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        args: [isReady, notReady],
        func: (startsReady, other) => {
          let isOpen = startsReady;
          globalThis.Translator = {
            availability: async () => (isOpen ? 'available' : other),
            create: async () => {
              if (!isOpen && !navigator.userActivation.isActive) throw new DOMException('press', 'NotAllowedError');
              isOpen = true;
              return { translate: async (text) => `हिन्दी: ${text}`, destroy() {} };
            }
          };
        }
      });
    },
    [ready, state]
  );
}

const update = (sugam, settings) =>
  sugam({ action: 'SETTINGS_UPDATED', settings: { masterSwitch: true, ...settings } });
const TRANSLATE = { translate: { enabled: true, targetLanguage: 'hi' } };
const card = (page) => page.locator('#sugam-voice');

test('comfort settings keep the page visible and change the font of inner text, not of icons or code', async ({
  page,
  server,
  sugam
}) => {
  await page.goto(`${server}/comfort-page.html`);
  await waitForSugam(sugam);
  await update(sugam, {
    visualComfort: { enabled: true, hidePopups: true, colorTheme: 'dark' },
    dyslexiaFont: { enabled: true }
  });
  const font = (selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).fontFamily);
  await expect.poll(() => font('#words')).toMatch(/SUGAM|Lexend|OpenDyslexic/);
  expect(await font('#words b')).toBe(await font('#words'));
  expect(await font('code')).toBe('monospace');
  expect(await font('.material-icons')).toBe('monospace');
  await expect(page.locator('#words')).toBeVisible();
  await expect(page.locator('#banner')).toBeHidden();
  // A saved Dark colour becomes Cream.
  await expect(page.locator('html')).toHaveClass(/sugam-theme-cream/);
});

test('Translate shows one button when Chrome needs a press on the website, and the press translates the page', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/translate-page.html`);
  await waitForSugam(sugam);
  await fakeTranslator(serviceWorker, { ready: false });
  await update(sugam, TRANSLATE);
  expect(await sugam({ action: 'TRANSLATE_STATUS' })).toEqual({ needsPress: true });
  await expect(page.locator('#title')).toHaveText('Apply for the scholarship');
  await card(page).getByRole('button', { name: 'Get Hindi' }).click();
  await expect(page.locator('#title')).toHaveText('हिन्दी: Apply for the scholarship');
  await expect(card(page)).toHaveCount(0);
});

test('the Translate card goes with Translate, and once closed it does not come back on that page', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/translate-page.html`);
  await waitForSugam(sugam);
  await fakeTranslator(serviceWorker, { ready: false });
  await update(sugam, TRANSLATE);
  await expect(card(page)).toHaveCount(1);
  await update(sugam, { translate: { enabled: false } });
  await expect(card(page)).toHaveCount(0);
  await update(sugam, TRANSLATE);
  await expect(card(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(card(page)).toHaveCount(0);
  await update(sugam, { ...TRANSLATE, language: 'hi' });
  await sugam({ action: 'TRANSLATE_STATUS' });
  await expect(card(page)).toHaveCount(0);
});

test('a page that the browser cannot translate says so once', async ({ page, server, sugam, serviceWorker }) => {
  await page.goto(`${server}/translate-page.html`);
  await waitForSugam(sugam);
  await fakeTranslator(serviceWorker, { ready: false, state: 'unavailable' });
  await update(sugam, TRANSLATE);
  await expect(card(page)).toContainText('This browser cannot translate this page.');
  await expect(card(page).getByRole('button', { name: 'Get Hindi' })).toHaveCount(0);
});

test('Bionic read waits while Translate is on, so words are not broken', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/translate-page.html`);
  await waitForSugam(sugam);
  await fakeTranslator(serviceWorker);
  await update(sugam, { bionicRead: { enabled: true } });
  const intro = await page.locator('#intro').innerHTML();
  expect(intro).toContain('sugam'); // bold first letters
  await update(sugam, { bionicRead: { enabled: true }, ...TRANSLATE });
  await expect(page.locator('#title')).toHaveText('हिन्दी: Apply for the scholarship');
  await expect(page.locator('#intro')).toContainText('हिन्दी: Applications are open until'); // whole words
  await update(sugam, { bionicRead: { enabled: true }, translate: { enabled: false } });
  await expect.poll(() => page.locator('#intro').innerHTML()).toBe(intro);
});

test('the popup says why nothing happens on a page', async ({
  page,
  context,
  server,
  sugam,
  setSettings,
  serviceWorker
}) => {
  await setSettings({ readingRuler: { enabled: true } });
  await page.goto(`${server}/sample-article.html`);
  await expect(page.locator('#sugam-ruler-container')).toHaveCount(1);
  await waitForSugam(sugam);
  const popup = await openPopup({ context, serviceWorker });
  const note = popup.locator('#page-note');
  const never = popup.locator('#btn-toggle-site');
  await expect(popup.locator('#btn-tile-readaloud')).toBeVisible();
  await expect(note).toBeHidden();
  await never.evaluate((button) => button.click());
  await expect(note).toBeVisible();
  await expect(never).toHaveText('Run on this website again');
  await expect(page.locator('#sugam-ruler-container')).toHaveCount(0);
  await never.evaluate((button) => button.click());
  await expect(note).toBeHidden();
  await popup.close();

  const onBrowserPage = await openPopup({ context, serviceWorker }, 'chrome-extension://*/*');
  await expect(onBrowserPage.locator('#page-note')).toHaveText('SUGAM cannot run on this page.');
  await expect(onBrowserPage.locator('input[value="dark"], input[value="high-contrast"]')).toHaveCount(0);
});
