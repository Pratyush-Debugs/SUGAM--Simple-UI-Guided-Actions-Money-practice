const { test, expect, waitForSugam } = require('./fixtures');

const speak = (page) => page.locator('#sugam-speak');

test('a tab that was already open gets SUGAM when websites are allowed', async ({
  page,
  server,
  serviceWorker,
  setSettings
}) => {
  await setSettings({ voice: { enabled: true } });
  await serviceWorker.evaluate(() => chrome.scripting.unregisterContentScripts());
  await page.goto(`${server}/sample-article.html`);
  await page.waitForTimeout(800);
  await expect(speak(page)).toHaveCount(0);
  await serviceWorker.evaluate(() => SugamInjector.startInOpenTabs());
  await expect(speak(page)).toBeVisible();
});

test('after an update, an open page has one working copy of SUGAM', async ({
  page,
  context,
  server,
  sugam,
  serviceWorker,
  setSettings
}) => {
  await setSettings({ voice: { enabled: true }, readingRuler: { enabled: true } });
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);
  await expect(speak(page)).toBeVisible();
  await page.evaluate(() => (document.querySelector('#sugam-root').dataset.old = 'yes'));

  // The reload arrow on Chrome's extensions page (it needs Developer mode, as at the stall).
  const extensions = await context.newPage();
  await extensions.goto('chrome://extensions');
  await extensions.evaluate(async (id) => {
    await chrome.developerPrivate.updateProfileConfiguration({ inDeveloperMode: true });
    await chrome.developerPrivate.reload(id);
  }, new URL(serviceWorker.url()).host);
  await page.bringToFront();
  await expect(page.locator('#sugam-root:not([data-old])')).toHaveCount(1, { timeout: 15000 });
  await expect(page.locator('#sugam-root')).toHaveCount(1);
  await expect(speak(page)).toHaveCount(1);
  await expect(page.locator('#sugam-ruler-container')).toHaveCount(1);
  const opened = context.waitForEvent('page'); // the button answers: no microphone here, so the set-up page opens
  await speak(page).click();
  expect((await opened).url()).toContain('/voice/setup.html');
});

test('pressing Speak stops a reading in another tab', async ({
  page,
  context,
  server,
  sugam,
  serviceWorker,
  setSettings
}) => {
  await setSettings({ voice: { enabled: true } });
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);
  await serviceWorker.evaluate(() => chrome.storage.local.set({ sugamReading: 'reading-in-another-tab' }));
  await serviceWorker.evaluate(() => (SugamVoiceWorker.ensureListener = () => Promise.reject(new Error('test'))));
  await speak(page).click();
  // Every tab that reads watches this mark and stops when it is no longer its own.
  await expect
    .poll(() => serviceWorker.evaluate(async () => (await chrome.storage.local.get('sugamReading')).sugamReading))
    .toMatch(/^voice-/);
});

test('the set-up page does not say the button is there before the microphone is allowed', async ({
  context,
  serviceWorker
}) => {
  const setup = await context.newPage();
  await setup.addInitScript(() => (chrome.permissions.contains = async () => true));
  await setup.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/voice/setup.html`);
  await expect(setup.locator('#sites-done')).toContainText('appears once the microphone is allowed');
});
