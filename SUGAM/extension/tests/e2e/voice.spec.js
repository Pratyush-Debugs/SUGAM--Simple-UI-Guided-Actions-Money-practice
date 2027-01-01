const { test, expect, waitForSugam } = require('./fixtures');

// No microphone here: the spoken part is tested by hand. These tests use the card and its pictures.
const speak = (page) => page.locator('#sugam-speak');
const card = (page) => page.locator('#sugam-voice');
const picture = (page, action) => card(page).locator(`[data-action="${action}"]`);

async function open({ page, server, sugam, setSettings }, file) {
  await setSettings({ voice: { enabled: true } });
  await page.goto(`${server}/${file}`);
  await waitForSugam(sugam);
}

/** The card with all pictures, as shown when the microphone gives no answer. */
async function openPictures({ page, serviceWorker }) {
  await serviceWorker.evaluate(() => (SugamVoiceWorker.ensureListener = () => Promise.reject(new Error('test'))));
  await speak(page).click();
  await expect(card(page)).toContainText('You can tap instead.');
}

test('a picture starts its helper, and Undo gives the page back', async ({
  page,
  server,
  sugam,
  setSettings,
  serviceWorker
}) => {
  await open({ page, server, sugam, setSettings }, 'sample-article.html');
  await openPictures({ page, serviceWorker });
  await expect(card(page).locator('.vo-picture')).toHaveCount(13);
  await picture(page, 'ruler').click();
  await expect(card(page)).toContainText('“Reading ruler” is on.');
  await expect(page.locator('#sugam-ruler-container')).toHaveCount(1);
  await card(page).getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('#sugam-ruler-container')).toHaveCount(0);
  await expect(card(page)).toContainText('“Reading ruler” is off.');
  await page.keyboard.press('Escape');
  await expect(speak(page)).toBeVisible();
});

test('"Turn everything off" asks first and then leaves nothing on the page', async ({
  page,
  server,
  sugam,
  setSettings,
  serviceWorker
}) => {
  await open({ page, server, sugam, setSettings }, 'sample-article.html');
  await openPictures({ page, serviceWorker });
  await picture(page, 'off').click();
  await card(page).getByRole('button', { name: 'No, keep it' }).click();
  await expect(speak(page)).toBeVisible();
  await speak(page).click();
  await picture(page, 'off').click();
  await card(page).getByRole('button', { name: 'Yes, turn it off' }).click();
  await expect(card(page)).toContainText('Everything is off.');
  await page.keyboard.press('Escape');
  await expect(page.locator('#sugam-root')).toHaveCount(0);
});

test('there is no Speak button where a password or a code is asked for, also when that box comes late', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await open({ page, server, sugam, setSettings }, 'form-page.html');
  await page.waitForTimeout(1200);
  await expect(speak(page)).toHaveCount(0);
  await sugam({ action: 'START_VOICE' });
  await expect(card(page)).toContainText('Voice is off on bank, payment and password pages.');

  await page.goto(`${server}/sample-article.html`);
  await expect(speak(page)).toBeVisible();
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<input name="txtOTP">'));
  await expect(speak(page)).toHaveCount(0);
});

test('without the microphone being allowed, Speak opens the set-up page', async ({
  page,
  server,
  sugam,
  setSettings,
  context
}) => {
  await open({ page, server, sugam, setSettings }, 'sample-article.html');
  const opened = context.waitForEvent('page');
  await speak(page).click();
  expect((await opened).url()).toContain('/voice/setup.html');
  await expect(card(page)).toHaveCount(0);
});
