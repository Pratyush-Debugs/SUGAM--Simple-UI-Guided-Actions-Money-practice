const { test, expect, waitForSugam } = require('./fixtures');

/** Runs `func` beside SUGAM's own code on the test page. */
const inSugam = (serviceWorker, func, args = []) =>
  serviceWorker.evaluate(
    async ([source, values]) => {
      const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
      const [result] = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        world: 'ISOLATED',
        func: globalThis.testFunctions[source],
        args: values
      });
      return result.result;
    },
    [func, args]
  );

/**
 * Speech cannot be heard in a test run, so the page gets a stand-in voice. It works like the real one:
 * one sentence at a time, with start, end and error events, and it ends a sentence only when told to.
 */
async function fakeVoice(serviceWorker, langs = ['en-US']) {
  await serviceWorker.evaluate(() => {
    globalThis.testFunctions = {
      install: (voiceLangs) => {
        const state = (globalThis.fake = { spoken: [], current: null, online: 0 });
        globalThis.SpeechSynthesisUtterance = function (text) {
          this.text = text;
        };
        const voices = voiceLangs.map((lang) => ({ lang, localService: true, default: lang === 'en-US' }));
        voices.push({ lang: 'hi-IN', localService: false, default: false });
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: {
            getVoices: () => voices,
            speak(utterance) {
              const { text, lang, rate, voice } = utterance;
              state.spoken.push({ text, lang, rate, online: !voice?.localService });
              state.current = utterance;
              setTimeout(() => utterance.onstart?.({}));
            },
            cancel() {
              const old = state.current;
              state.current = null;
              setTimeout(() => old?.onerror?.({ error: 'interrupted' })); // comes late, as in Chrome
            }
          }
        });
      },
      state: () => ({
        spoken: globalThis.fake.spoken,
        isSpeaking: !!globalThis.fake.current,
        marked: [...(CSS.highlights.get('sugam-reading') ?? [])].map(String).join('')
      }),
      finish: (event) => {
        const old = globalThis.fake.current;
        globalThis.fake.current = null;
        if (event === 'error') old.onerror({ error: 'synthesis-failed' });
        else old.onend({});
      }
    };
  });
  await inSugam(serviceWorker, 'install', [langs]);
}

const state = (serviceWorker) => inSugam(serviceWorker, 'state');
const finish = (serviceWorker, event = 'end') => inSugam(serviceWorker, 'finish', [event]);
const lastSpoken = async (serviceWorker) => (await state(serviceWorker)).spoken.at(-1)?.text;
const bar = (page) => page.locator('#sugam-read-bar');

async function open({ page, server, sugam, serviceWorker }, langs) {
  await page.goto(`${server}/read-aloud-page.html`);
  await waitForSugam(sugam);
  await fakeVoice(serviceWorker, langs);
}

test('reads the main text sentence by sentence, marks each one, follows it, and ends by itself', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await open({ page, server, sugam, serviceWorker }, ['en-US', 'hi-IN']);
  const before = await page.locator('main').innerHTML();
  expect(await sugam({ action: 'TRIGGER_READ_ALOUD' })).toEqual({ reading: true });

  const expected = [
    ['Scholarship opens for students', 'en-US'],
    [
      'The state government has opened applications for a new scholarship, worth 49 thousand 999 rupees every year for each student.',
      'en-US'
    ],
    ['Students must apply online before October 24 and keep their income certificate ready for checking.', 'en-US'],
    ['यह योजना सभी छात्रों के लिए है।', 'hi-IN'],
    ['Your OTP is hidden number.', 'en-US'],
    ['The last sentence is here.', 'en-US'],
    ['Enter OTP', 'en-US']
  ];
  for (const [i, [text]] of expected.entries()) {
    await expect.poll(async () => (await state(serviceWorker)).spoken.length).toBe(i + 1);
    expect(await lastSpoken(serviceWorker)).toBe(text);
    await expect.poll(async () => (await state(serviceWorker)).marked).not.toBe('');
    if (i === 1) expect((await state(serviceWorker)).marked).toContain('worth ₹49,999 every year for each student.');
    if (i === 3) await expect(page.locator('#hindi')).toBeInViewport();
    await finish(serviceWorker, i === 2 ? 'error' : 'end'); // one sentence that fails does not end the reading
  }
  const { spoken, marked } = await state(serviceWorker);
  expect(spoken.map(({ lang }) => lang)).toEqual(expected.map(([, lang]) => lang));
  expect(spoken.every(({ online, rate }) => !online && rate === 0.9)).toBe(true);
  expect(marked).toBe('');
  await expect(bar(page)).toHaveCount(0);
  expect(await sugam({ action: 'READ_ALOUD_STATUS' })).toEqual({ reading: false });
  expect(await page.locator('main').innerHTML()).toBe(before);
});

test('Pause, Continue, Stop and the Esc key work from the page', async ({ page, server, sugam, serviceWorker }) => {
  await open({ page, server, sugam, serviceWorker });
  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  await expect.poll(() => lastSpoken(serviceWorker)).toBe('Scholarship opens for students');
  await finish(serviceWorker);
  await expect.poll(() => lastSpoken(serviceWorker)).toContain('The state government');

  await bar(page).getByRole('button', { name: 'Pause' }).click();
  expect((await state(serviceWorker)).isSpeaking).toBe(false);
  await page.waitForTimeout(200);
  expect((await state(serviceWorker)).spoken).toHaveLength(2);
  await bar(page).getByRole('button', { name: 'Continue' }).click();
  expect((await state(serviceWorker)).spoken).toHaveLength(3); // the same sentence again
  expect(await lastSpoken(serviceWorker)).toContain('The state government');

  await bar(page).getByRole('button', { name: 'Stop' }).click();
  await expect(bar(page)).toHaveCount(0);
  expect((await state(serviceWorker)).isSpeaking).toBe(false);

  // Starting again straight after a stop: the late event of the old sentence changes nothing.
  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  await expect.poll(async () => (await state(serviceWorker)).spoken.length).toBe(4);
  await page.waitForTimeout(100);
  expect(await sugam({ action: 'READ_ALOUD_STATUS' })).toEqual({ reading: true });
  // Another tab begins to read: this one gives up the voice without cutting the other off.
  await serviceWorker.evaluate(() => chrome.storage.local.set({ sugamReading: 'another tab' }));
  await expect(bar(page)).toHaveCount(0);
  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  await expect(bar(page)).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(bar(page)).toHaveCount(0);
  expect(await sugam({ action: 'READ_ALOUD_STATUS' })).toEqual({ reading: false });
});

test('a change of settings does not cut the reading, and the new speed is used', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await open({ page, server, sugam, serviceWorker });
  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  await expect.poll(async () => (await state(serviceWorker)).spoken.length).toBe(1);
  const settings = { readAloud: { rate: 1.6 }, dyslexiaFont: { enabled: true } };
  await sugam({ action: 'SETTINGS_UPDATED', settings });
  await expect(bar(page)).toHaveCount(1);
  await finish(serviceWorker);
  await expect.poll(async () => (await state(serviceWorker)).spoken.length).toBe(2);
  expect((await state(serviceWorker)).spoken[1].rate).toBe(1.6);
  // Turning SUGAM off stops the voice and leaves nothing on the page.
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  expect(await state(serviceWorker)).toMatchObject({ isSpeaking: false, marked: '' });
  await expect(page.locator('#sugam-root')).toHaveCount(0, { timeout: 5000 });
});

test('"Read aloud" on a selection reads only that, and never a code box', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await open({ page, server, sugam, serviceWorker });
  await sugam({ action: 'TRIGGER_READ_ALOUD' }); // a reading that is going on is replaced
  await page.locator('#p2').selectText();
  await sugam({ action: 'TRIGGER_READ_ALOUD', mode: 'selection' });
  await expect.poll(() => lastSpoken(serviceWorker)).toMatch(/^Students must apply online .* for checking\.$/);
  await finish(serviceWorker);
  await expect(bar(page)).toHaveCount(0);

  const { length } = (await state(serviceWorker)).spoken;
  await page.locator('#otp').selectText();
  expect(await sugam({ action: 'TRIGGER_READ_ALOUD', mode: 'selection' })).toEqual({ reading: false });
  await expect(bar(page)).toContainText('does not read passwords');
  expect((await state(serviceWorker)).spoken).toHaveLength(length);
});

test('without a Hindi voice on the computer, nothing goes to an online voice and a note says why', async ({
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await open({ page, server, sugam, serviceWorker });
  await page.locator('#hindi').selectText();
  expect(await sugam({ action: 'TRIGGER_READ_ALOUD', mode: 'selection' })).toEqual({ reading: false });
  await expect(bar(page)).toHaveText('We are adding Hindi voice support.');
  expect((await state(serviceWorker)).spoken).toEqual([]);
});

test('the popup shows what the page really does', async ({ page, context, server, sugam, serviceWorker }) => {
  await open({ page, server, sugam, serviceWorker });
  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  const popup = await context.newPage();
  // The popup takes the active tab as its page; here the popup is a tab itself.
  await popup.addInitScript(() => {
    const query = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = (wanted) => query(wanted.active ? { url: 'http://127.0.0.1/*' } : wanted);
    window.close = () => {};
  });
  await popup.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/popup/popup.html`);
  const tile = popup.locator('#btn-tile-readaloud');
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'false');
  expect((await state(serviceWorker)).isSpeaking).toBe(false);
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  await page.bringToFront();
  await bar(page).getByRole('button', { name: 'Stop' }).click();
  await expect(tile).toHaveAttribute('aria-pressed', 'false'); // stopped on the page, shown in the popup
});

test('the reading waits while the person speaks', async ({ page, server, sugam, serviceWorker, setSettings }) => {
  await setSettings({ voice: { enabled: true } });
  await page.goto(`${server}/sample-article.html`); // the other page has a password box, so no voice
  await waitForSugam(sugam);
  await fakeVoice(serviceWorker);
  await sugam({ action: 'TRIGGER_READ_ALOUD' });
  await expect.poll(async () => (await state(serviceWorker)).isSpeaking).toBe(true);
  await sugam({ action: 'START_VOICE' });
  await expect.poll(async () => (await state(serviceWorker)).isSpeaking).toBe(false);
  await expect(bar(page).getByRole('button', { name: 'Continue' })).toHaveCount(1);
});
