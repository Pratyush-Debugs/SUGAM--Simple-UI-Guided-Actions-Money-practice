const { test, expect, waitForSugam } = require('./fixtures');
const { SUGAM_TRANSLATIONS: T } = require('../../shared/i18n.js');

const t = T.en;
const GEMINI = 'https://generativelanguage.googleapis.com/**';

// Chrome's built-in translator cannot be downloaded in a test run, so the panel gets a stand-in
// that behaves like Chrome's. With `hindiAvailable` false it plays a Chrome that cannot translate
// on the device (an older version, for example).
async function openPanel(context, serviceWorker, articleUrl, hindiAvailable = true) {
  const tab = await serviceWorker.evaluate(
    async (url) => (await chrome.tabs.query({})).find((x) => x.url === url),
    articleUrl
  );
  const panel = await context.newPage();
  await panel.addInitScript(
    ({ target, hindiAvailable }) => {
      chrome.tabs.query = async () => [target];
      globalThis.Translator = {
        availability: async ({ targetLanguage }) =>
          targetLanguage === 'hi' && hindiAvailable ? 'downloadable' : 'unavailable',
        create: async ({ targetLanguage, monitor }) => {
          monitor({ addEventListener: (_, fn) => fn({ loaded: 1 }) });
          return { translate: async (text) => `[${targetLanguage}] ${text}`, destroy() {} };
        }
      };
    },
    { target: tab, hindiAvailable }
  );
  await panel.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/sidepanel/sidepanel.html`);
  await panel.locator('#tab-btn-translate').click();
  return panel;
}

test('Hindi translation works with no key, on the device', async ({
  context,
  page,
  server,
  sugam,
  serviceWorker,
  setSettings
}) => {
  const geminiCalls = [];
  await context.route(GEMINI, (route) => {
    geminiCalls.push(route.request());
    route.abort();
  });
  await setSettings({ language: 'en' });
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);

  const panel = await openPanel(context, serviceWorker, page.url());
  await panel.locator('#select-trans-lang').selectOption('hi');
  await panel.locator('#btn-run-translate').click();

  await expect(panel.locator('#translate-result')).toContainText('[hi]', { timeout: 10000 });
  await expect(panel.locator('#translate-result')).toContainText(t.spMadeOnDevice);
  expect(geminiCalls).toHaveLength(0);
});

test('when Chrome cannot translate on the device, SUGAM explains that a Gemini key is needed', async ({
  context,
  page,
  server,
  sugam,
  serviceWorker,
  setSettings
}) => {
  await setSettings({ language: 'en' });
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);

  const panel = await openPanel(context, serviceWorker, page.url(), false);
  await panel.locator('#select-trans-lang').selectOption('hi');
  await panel.locator('#btn-run-translate').click();

  await expect(panel.locator('#translate-result')).toHaveText(t.spTranslateNoLocal, { timeout: 10000 });
});
