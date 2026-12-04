const { test, expect, waitForSugam } = require('./fixtures');

// Speech cannot be heard in a test run, so the page gets a stand-in that records what would be spoken.
async function recordSpeech(serviceWorker) {
  await serviceWorker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: 'ISOLATED',
      func: () => {
        globalThis.spoken = [];
        globalThis.SpeechSynthesisUtterance = function (text) {
          this.text = text;
        };
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            speaking: false,
            speak(utterance) {
              globalThis.spoken.push(utterance.text);
              this.speaking = true;
            },
            cancel() {
              this.speaking = false;
              globalThis.cancelled = (globalThis.cancelled || 0) + 1;
            }
          }
        });
      }
    });
  });
}

const spoken = (serviceWorker) =>
  serviceWorker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      world: 'ISOLATED',
      func: () => globalThis.spoken
    });
    return result.result;
  });

test('Read Aloud reads only the main text, not the title bar, menus, toolbars, side boxes or footer', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/read-aloud-page.html`);
  await waitForSugam(sugam);
  await recordSpeech(serviceWorker);

  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  await expect.poll(async () => (await spoken(serviceWorker)).length).toBeGreaterThan(0);
  const parts = await spoken(serviceWorker);
  const text = parts.join(' ');
  expect(Math.max(...parts.map((part) => part.length)), 'long text is read in short parts').toBeLessThan(400);

  expect(text).toContain('Scholarship opens for students');
  expect(text).toContain('The state government has opened applications');
  expect(text).toContain('1500 rupees'); // amounts are said in words
  expect(text).toContain('keep their income certificate ready');
  for (const unwanted of [
    'Daily Example',
    'Log in',
    'Home',
    'World',
    'View history',
    'Share',
    'Trending',
    'Ten tips',
    'Copyright'
  ]) {
    expect(text, `"${unwanted}" must not be read`).not.toContain(unwanted);
  }
});

test('"Read selection" reads only what is highlighted', async ({ page, server, sugam, serviceWorker }) => {
  await page.goto(`${server}/read-aloud-page.html`);
  await waitForSugam(sugam);
  await recordSpeech(serviceWorker);

  await page.locator('#p2').selectText();
  await sugam({ action: 'TRIGGER_READ_ALOUD', mode: 'selection' });
  await expect.poll(async () => (await spoken(serviceWorker)).length).toBe(1);
  const [text] = await spoken(serviceWorker);
  expect(text).toBe(
    'Students must apply online before October 24 and keep their income certificate ready for checking.'
  );
});

test('turning the Read Aloud tile on keeps speaking when the settings update arrives, and turning it off stops', async ({
  page,
  server,
  sugam,
  setSettings,
  serviceWorker
}) => {
  await page.goto(`${server}/read-aloud-page.html`);
  await waitForSugam(sugam);
  await recordSpeech(serviceWorker);

  // The popup sends TRIGGER_READ_ALOUD and then SETTINGS_UPDATED straight after.
  await setSettings({ readAloud: { enabled: true } });
  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  await sugam({ action: 'SETTINGS_UPDATED', settings: { readAloud: { enabled: true } } });
  const stats = () =>
    serviceWorker.evaluate(async () => {
      const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
      const [r] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: 'ISOLATED',
        func: () => ({ spoken: globalThis.spoken.length, cancelled: globalThis.cancelled || 0 })
      });
      return r.result;
    });
  expect(await stats()).toEqual({ spoken: expect.any(Number), cancelled: 0 });

  // Turning it off stops the voice.
  await sugam({ action: 'SETTINGS_UPDATED', settings: { readAloud: { enabled: false } } });
  expect((await stats()).cancelled).toBeGreaterThan(0);
});
