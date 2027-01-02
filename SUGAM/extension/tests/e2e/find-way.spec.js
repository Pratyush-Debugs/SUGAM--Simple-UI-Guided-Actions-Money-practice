/** Find my way: the list, the jump, the first press of Tab, "You were here" and the pages that led here. */
const { test, expect, waitForSugam } = require('./fixtures');
const { openPopup } = require('./fixtures-popup');

const card = (page) => page.locator('#sugam-way');
const bar = (page) => page.locator('#sugam-way-bar');
const topOf = (page, id) => page.evaluate((i) => document.getElementById(i).getBoundingClientRect().top, id);
const setAwayTime = (serviceWorker, ms) =>
  serviceWorker.evaluate(async (time) => {
    const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: (value) => (SugamPageMap.AWAY_TIME = value),
      args: [time]
    });
  }, ms);

test.beforeEach(async ({ page, server, serviceWorker, sugam }) => {
  expect(serviceWorker).toBeTruthy();
  await page.goto(`${server}/crowded-page.html`);
  await waitForSugam(sugam);
});

test('the panel opens the list; a heading goes to its place under the fixed header, and back', async ({
  page,
  context,
  serviceWorker
}) => {
  const popup = await openPopup({ context, serviceWorker });
  await popup.locator('#btn-find-way').click();
  await expect(card(page)).toBeVisible();
  await popup.close();
  await expect(card(page).locator('.way-place')).toHaveText([
    'Who can apply',
    'Papers you need',
    'Last date',
    'How to apply'
  ]);
  await page.evaluate(() => window.scrollTo({ top: 120, behavior: 'instant' }));
  await card(page).getByText('Papers you need').click();
  await expect(card(page)).toHaveCount(0);
  const top = await topOf(page, 'papers');
  expect(top).toBeGreaterThan(90);
  expect(top).toBeLessThan(130);
  expect(await page.evaluate(() => CSS.highlights.has('sugam-place'))).toBe(true);
  expect((await bar(page).boundingBox()).y).toBeGreaterThan(top + 100); // never over the place itself
  await bar(page).getByText('Back to where I was').click();
  expect(await page.evaluate(() => window.scrollY)).toBe(120);
  await expect(bar(page)).toHaveCount(0);
});

test('"You are here", also for a last heading that cannot come to the top, and the smaller headings', async ({
  page,
  sugam
}) => {
  await sugam({ action: 'OPEN_FIND_WAY' });
  await expect(card(page).locator('[aria-current]')).toHaveCount(0);
  await card(page).getByText('How to apply').click();
  await sugam({ action: 'OPEN_FIND_WAY' });
  await expect(card(page).locator('[aria-current]')).toContainText('How to apply');
  await card(page).getByText('Show more').click();
  await expect(card(page).getByText('Income certificate')).toBeVisible();
  await expect(card(page).locator('[aria-current]')).toBeFocused();
});

test('search puts the cursor in the box of the website and types nothing', async ({ page, sugam }) => {
  await sugam({ action: 'OPEN_FIND_WAY' });
  await card(page).getByText('Search').click();
  await expect(page.locator('[name="q"]')).toBeFocused();
  await expect(page.locator('[name="q"]')).toHaveValue('');
});

test('the first press of Tab offers the main part, and the order of the page stays the same', async ({ page }) => {
  const skip = page.locator('#sugam-skip button');
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('header a')).toBeFocused();
  await expect(page.locator('#sugam-skip')).toHaveCount(0);

  await page.reload();
  await page.waitForTimeout(500);
  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#title')).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.locator('#new-tab')).toBeFocused(); // past the whole menu
  await expect(page.locator('#title')).not.toHaveAttribute('tabindex');
});

test('no second button where the website has its own, after a click further down, or with SUGAM off', async ({
  page,
  sugam
}) => {
  const skip = page.locator('#sugam-skip');
  await page.locator('#title').click();
  await page.keyboard.press('Tab');
  await expect(page.locator('#new-tab')).toBeFocused();
  await page.waitForTimeout(100);
  await expect(skip).toHaveCount(0);

  await page.reload();
  await waitForSugam(sugam);
  await page.evaluate(() => document.body.insertAdjacentHTML('afterbegin', '<a id="own" href="#title">Skip</a>'));
  await page.keyboard.press('Tab');
  await expect(page.locator('#own')).toBeFocused();
  await expect(skip).toHaveCount(0);

  await page.reload();
  await waitForSugam(sugam);
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  await page.keyboard.press('Tab');
  await expect(page.locator('header a')).toBeFocused();
  await expect(skip).toHaveCount(0);
});

test('"You were here" after some time away, not after a moment and not at the top', async ({ page, serviceWorker }) => {
  const away = async (ms) => {
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.waitForTimeout(ms);
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  };
  await setAwayTime(serviceWorker, 600);
  await away(800);
  await page.evaluate(() =>
    window.scrollTo({ top: document.getElementById('papers').offsetTop - 110, behavior: 'instant' })
  );
  await away(50);
  await page.waitForTimeout(200);
  await expect(bar(page)).toHaveCount(0);
  await away(800);
  await expect(bar(page)).toContainText('You were here:');
  await expect(bar(page)).toContainText('Papers you need');
  await page.keyboard.press('Escape');
  await expect(bar(page)).toHaveCount(0);
});

test('how I got here: across pages and into a new tab, without pages that ask for a password', async ({
  page,
  context,
  server,
  sugam,
  serviceWorker
}) => {
  const trail = () =>
    serviceWorker.evaluate(async () =>
      Object.values(await chrome.storage.session.get(null)).map((pages) => pages.map?.(({ title }) => title))
    );
  const article = 'Sample Article - Government Welfare Scheme';
  await expect.poll(trail).toEqual([['Scholarship 2027']]);
  const opened = context.waitForEvent('page');
  await page.locator('#new-tab').click();
  const second = await opened;
  await expect.poll(trail).toEqual([['Scholarship 2027'], ['Scholarship 2027', article]]);
  await second.close();
  await expect.poll(trail).toEqual([['Scholarship 2027']]);

  await page.locator('#same-tab').click();
  await expect.poll(trail).toEqual([['Scholarship 2027', article]]);
  await sugam({ action: 'OPEN_FIND_WAY' });
  await card(page).getByText('How I got here').click();
  await expect(card(page).locator('.way-place')).toHaveText(['Scholarship 2027', `${article}You are here`]);
  await card(page).getByText('Scholarship 2027').click();
  await page.waitForURL(/crowded-page/);
  await expect.poll(trail).toEqual([['Scholarship 2027']]);

  await page.route('**/secret.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<title>Secret</title><input type="password">' })
  );
  await page.goto(`${server}/secret.html`);
  await waitForSugam(sugam);
  await page.waitForTimeout(1800);
  expect(await trail()).toEqual([['Scholarship 2027']]);
  await serviceWorker.evaluate(async () => {
    const { sugamSettings } = await chrome.storage.sync.get('sugamSettings');
    await chrome.storage.sync.set({ sugamSettings: { ...sugamSettings, masterSwitch: false } });
  });
  await expect.poll(trail).toEqual([]);
});

test('a page with something typed is left only after a question', async ({ page, sugam }) => {
  await page.locator('#name').fill('Asha');
  await sugam({ action: 'OPEN_FIND_WAY' });
  await card(page).getByText('Home page').click();
  await expect(card(page)).toContainText('what you typed may be lost');
  await card(page).getByText('Stay here').click();
  await expect(card(page)).toHaveCount(0);
  expect(page.url()).toContain('crowded-page');
  await expect(page.locator('#name')).toHaveValue('Asha');
});

test('Hindi, Esc, and nothing left behind, also when SUGAM is off', async ({ page, sugam, setSettings }) => {
  const clean = await page.evaluate(() => document.querySelector('main').outerHTML);
  await setSettings({ language: 'hi' });
  await page.reload();
  await waitForSugam(sugam);
  await sugam({ action: 'OPEN_FIND_WAY' });
  await expect(card(page)).toContainText('मुख्य हिस्से पर जाएं');
  await expect(card(page)).not.toContainText('Go to');
  await card(page).getByText('Last date').click();
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  await sugam({ action: 'OPEN_FIND_WAY' }); // still opens when asked for
  await expect(card(page)).toBeVisible();
  await page.waitForTimeout(2700);
  await expect(card(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#sugam-root')).toHaveCount(0);
  expect(await page.evaluate(() => document.querySelector('main').outerHTML)).toBe(clean);
  expect(await page.evaluate(() => CSS.highlights.has('sugam-place'))).toBe(false);
});
