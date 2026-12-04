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
            speak: (utterance) => globalThis.spoken.push(utterance.text),
            cancel() {}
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
  await expect.poll(async () => (await spoken(serviceWorker)).length).toBe(1);
  const [text] = await spoken(serviceWorker);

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
