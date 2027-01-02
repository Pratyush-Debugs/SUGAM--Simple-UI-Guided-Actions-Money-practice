const { test, expect, waitForSugam } = require('./fixtures');

const ON = { masterSwitch: true, stillPage: { enabled: true, autoSaveForms: true } };
const note = (page) => page.locator('#sugam-note-cookies');

async function open({ page, server, sugam, setSettings }, kind, settings = ON) {
  await setSettings(settings);
  await page.goto(`${server}/cookie-page.html?kind=${kind}`);
  await waitForSugam(sugam);
}

test('a late cookie message goes away by itself, the page scrolls, and nothing was pressed', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await open({ page, server, sugam, setSettings }, 'late');
  await expect(page.locator('.box')).toBeAttached();
  await expect(page.locator('.box')).toBeHidden();
  await expect(page.locator('.layer')).toBeHidden();
  await expect(note(page)).toContainText('The cookie message is hidden. No choice was made.');
  await page.mouse.move(300, 300);
  await page.mouse.wheel(0, 400);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
  expect(await page.evaluate(() => window.presses)).toBe(0);
  await expect(note(page)).toHaveCount(0, { timeout: 12000 }); // the note goes away by itself
  await expect(page.locator('.box')).toBeHidden();
});

test('"Show it" brings the message back as it was, and it stays', async ({ page, server, sugam, setSettings }) => {
  await open({ page, server, sugam, setSettings }, 'late');
  await note(page).getByRole('button', { name: 'Show it' }).click();
  await page.waitForTimeout(2000);
  await expect(page.locator('.box')).toBeVisible();
  await expect(page.locator('.layer')).toBeVisible();
  expect(await page.evaluate(() => document.body.style.cssText)).toBe('overflow: hidden;');
  expect(await page.locator('.box').getAttribute('style')).toBeNull();
  await page.getByRole('button', { name: 'Reject all' }).click();
  expect(await page.evaluate(() => window.presses)).toBe(1);
});

for (const [kind, what] of [
  ['hindi', '.bar'],
  ['toast', '.toast'],
  ['slow', '.bar'],
  ['fixedbody', '.bar'],
  ['frame', '#framed'],
  ['inpage', '.cookie-banner'],
  ['again', '.bar']
]) {
  test(`hidden: ${kind}`, async ({ page, server, sugam, setSettings }) => {
    await open({ page, server, sugam, setSettings }, kind);
    await expect(note(page)).toBeVisible();
    await page.waitForTimeout(1500);
    await expect(page.locator(what)).toBeHidden();
    if (kind === 'fixedbody') {
      expect(await page.evaluate(() => getComputedStyle(document.body).position)).toBe('static');
    }
  });
}

test('hidden: inside a closed web component', async ({ page, server, sugam, setSettings }) => {
  await open({ page, server, sugam, setSettings }, 'shadow');
  await expect(note(page)).toBeVisible();
  const top = () => page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight - 20).id);
  await expect.poll(top).not.toBe('host');
});

for (const [kind, what] of [
  ['empty', '.box'], // the page shows nothing else
  ['pay', '.box'], // a choice between paying and cookies
  ['payframe', '#framed'],
  ['recipe', '.bar'],
  ['menu', '.bar'],
  ['password', '.bar'],
  ['article', '#cookie-article']
]) {
  test(`left alone: ${kind}`, async ({ page, server, sugam, setSettings }) => {
    await open({ page, server, sugam, setSettings }, kind);
    await page.waitForTimeout(kind === 'empty' ? 5000 : 2500);
    await expect(page.locator(what)).toBeVisible();
    await expect(note(page)).toHaveCount(0);
  });
}

test('turning SUGAM off brings the message back and leaves nothing behind', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await open({ page, server, sugam, setSettings }, 'inpage');
  await expect(page.locator('.cookie-banner')).toBeHidden();
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  await expect(page.locator('.cookie-banner')).toBeVisible();
  expect(await page.locator('.cookie-banner').getAttribute('style')).toBeNull();
});

test('with "Stop the movement" off, the message is not touched', async ({ page, server, sugam, setSettings }) => {
  await open({ page, server, sugam, setSettings }, 'inpage', { masterSwitch: true, stillPage: { enabled: false } });
  await page.waitForTimeout(1500);
  await expect(page.locator('.cookie-banner')).toBeVisible();
});
