const { test, expect, waitForSugam } = require('./fixtures');

const ON = { masterSwitch: true, stillPage: { enabled: true, autoSaveForms: true } };
const note = (page) => page.locator('#sugam-root .sugam-still-note');
const BOXES = [
  'css',
  'blink',
  'waapi',
  'shadow',
  'slider',
  'ticker',
  'words',
  'strip',
  'svg',
  'marquee',
  'gif',
  'canvas'
];

/** Takes pictures of each box over about two seconds and returns the ones that changed. */
async function moving(page, ids) {
  const shots = ids.map(() => new Set());
  for (const wait of [0, 210, 330, 270, 490, 370]) {
    await page.waitForTimeout(wait);
    for (const [i, id] of ids.entries()) {
      const clip = await page.locator(`#${id}`).boundingBox();
      shots[i].add((await page.screenshot({ clip, animations: 'allow' })).toString('base64'));
    }
  }
  return ids.filter((_, i) => shots[i].size > 1);
}

test.describe('with access to the whole page', () => {
  test.use({ grantedSite: '<all_urls>' });
  test.setTimeout(60000);

  test('everything that moves by itself stops, in frames too, and the page still works', async ({
    page,
    server,
    sugam,
    setSettings
  }) => {
    const all = [...BOXES, 'advert'];
    await setSettings({ masterSwitch: false });
    await page.goto(`${server}/moving-page.html`);
    // The test page really moves. On a busy computer the first look can be too early.
    await expect(async () => expect(await moving(page, all)).toEqual(all)).toPass({ timeout: 20000 });

    await setSettings(ON);
    await page.reload();
    await expect(note(page)).toContainText('Stopped', { timeout: 20000 });
    await expect(note(page)).not.toContainText('still moving');
    expect(await moving(page, all)).toEqual([]);

    // An entrance animation is finished, not frozen half way, and nothing is held invisible.
    expect(await page.evaluate(() => getComputedStyle(document.getElementById('enter')).opacity)).toBe('1');
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('#blink .dot')).opacity)).toBe('1');
    await page.locator('#menu').click();
    await expect(page.locator('#menu-list')).toBeVisible();

    // The page's timers were cleared, so moving again needs a refresh. One click does it all.
    await page.locator('#sugam-root #sugam-note-movement button').click();
    await page.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload');
    await page.waitForTimeout(1500);
    await expect(note(page)).toHaveCount(0);
    expect(await moving(page, all)).toEqual(all);
  });

  test('the note shrinks to a cross by itself, and the cross never throws typed text away', async ({
    page,
    server,
    setSettings
  }) => {
    await setSettings(ON);
    await page.goto(`${server}/moving-page.html`);
    await expect(note(page)).toContainText('Stopped', { timeout: 20000 });
    await expect(note(page)).toBeVisible();
    const card = page.locator('#sugam-root #sugam-note-movement');
    const cross = page.locator('#sugam-root #sugam-note-movement button');
    await expect(card.locator('button')).toHaveCount(1); // nothing else to click
    await expect(note(page)).toBeHidden({ timeout: 12000 });
    await expect(cross).toBeVisible();
    await expect(cross).toHaveAttribute('aria-label', 'Let the page move again');
    const size = await card.boundingBox();
    expect(Math.max(size.width, size.height)).toBeLessThanOrEqual(44);

    await page.evaluate(() => {
      window.stayed = true;
      document.body.insertAdjacentHTML('beforeend', '<input id="typed" style="position:absolute;top:450px">');
    });
    await page.locator('#typed').fill('my answer');
    await cross.click();
    await expect(page.locator('#sugam-refresh #refresh')).toBeVisible();
    await expect(card).toHaveCount(0);
    expect(await page.evaluate(() => window.stayed)).toBe(true);
    await expect(page.locator('#typed')).toHaveValue('my answer');
  });

  test('scrolling during the check is not taken for a page SUGAM cannot see', async ({ page, server, setSettings }) => {
    await setSettings(ON);
    await page.goto(`${server}/moving-page.html`);
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('beforeend', '<div style="height:4000px"></div>');
      window.words = new Set();
      setInterval(() => {
        const el = document.querySelector('#sugam-root')?.shadowRoot.querySelector('.sugam-still-note');
        if (el) window.words.add(el.textContent.trim());
      }, 50);
    });
    for (let i = 0; i < 45; i++) {
      await page.mouse.wheel(0, i % 2 ? -60 : 60);
      await page.waitForTimeout(250);
    }
    await expect(note(page)).toContainText('Stopped', { timeout: 20000 });
    expect((await page.evaluate(() => [...window.words])).join(' ')).not.toContain('nothing to stop');
  });

  test('an advert that SUGAM may not enter is covered, and the person can show it', async ({
    page,
    server,
    serviceWorker,
    setSettings
  }) => {
    // Without "every website" access, Chrome lets SUGAM run in the page but not in frames from other sites.
    await serviceWorker.evaluate(() => {
      const run = chrome.scripting.executeScript;
      chrome.scripting.executeScript = (options) =>
        run({ ...options, target: { tabId: options.target.tabId, allFrames: false } });
    });
    await setSettings(ON);
    await page.goto(`${server}/moving-page.html`);
    const cover = page.locator('#sugam-covers .cover', { hasText: 'Moving advert covered' });
    await expect(cover).toHaveCount(1, { timeout: 20000 });
    await expect(note(page)).toContainText('Stopped', { timeout: 10000 });
    expect(await moving(page, ['advert', 'slider', 'canvas'])).toEqual([]);
    await cover.click();
    await expect(cover).toHaveCount(0);
    expect(await moving(page, ['advert'])).toEqual(['advert']);
  });

  test('a banner that changes only every few seconds is stopped too', async ({ page, server, setSettings }) => {
    await setSettings(ON);
    await page.goto(`${server}/slow-banner-page.html`);
    const colour = () => page.locator('#slow').evaluate((el) => el.style.background);
    await expect(note(page)).toContainText('Stopped 1 moving thing', { timeout: 30000 });
    const before = await colour();
    await page.waitForTimeout(7000);
    expect(await colour()).toBe(before);
  });

  test('a home-made banner is held, but still answers its own arrow', async ({ page, server, setSettings }) => {
    await setSettings(ON);
    await page.goto(`${server}/home-made-banner-page.html`);
    const left = () => page.locator('.track').evaluate((el) => Math.round(el.getBoundingClientRect().left));
    await expect(page.locator('[data-sugam-pin]').first()).toBeAttached({ timeout: 30000 });
    const before = await left();
    await page.waitForTimeout(6500);
    expect(await left()).toBe(before);

    await page.locator('#next').click();
    await expect.poll(left).not.toBe(before);
    await page.waitForTimeout(1700);
    const held = await left();
    await page.waitForTimeout(4000);
    expect(await left()).toBe(held);

    // The hidden login box means the page's timers were never touched: undo needs no refresh.
    await page.locator('#sugam-root #sugam-note-movement button').click();
    await expect(page.locator('#sugam-refresh')).toHaveCount(0);
    await expect.poll(left, { timeout: 8000 }).not.toBe(held);
  });

  test('live prices keep updating, and are never taken for a clock', async ({ page, server, setSettings }) => {
    await setSettings(ON);
    await page.goto(`${server}/live-prices-page.html`);
    await expect(note(page)).toContainText('Live numbers keep updating', { timeout: 30000 });
    const read = () =>
      page.evaluate(() => ({
        price: document.getElementById('price').textContent,
        hint: document.getElementById('search').placeholder,
        slide: document.querySelector('.track').style.transform
      }));
    const before = await read();
    await page.waitForTimeout(8000);
    const after = await read();
    expect(after.price).not.toBe(before.price);
    expect(after.hint).toBe('Search by company name');
    expect(after.slide).toBe(before.slide);
    await expect(page.locator('#sugam-root .sugam-timer-banner')).toHaveCount(0);
    await expect(page.locator('#sugam-covers .cover')).toHaveCount(0);

    await page.locator('#sugam-root #sugam-note-movement button').click();
    await expect(page.locator('#sugam-refresh')).toHaveCount(0);
    await expect.poll(async () => (await read()).slide).not.toBe(before.slide);
  });

  test('a real time limit stays in view and keeps running, and nothing touches the page’s timers', async ({
    page,
    server,
    setSettings
  }) => {
    await setSettings(ON);
    await page.goto(`${server}/real-limit-page.html`);
    await expect(note(page)).toContainText('Stopped', { timeout: 20000 });
    await expect(page.locator('#sugam-root .sugam-timer-banner')).toContainText('its clock stays in view');
    const before = await page.locator('#clock').textContent();
    await expect.poll(() => page.locator('#clock').textContent()).not.toBe(before);
    await expect(page.locator('#clock')).toBeVisible();
    expect(await moving(page, ['slider'])).toEqual([]);
    await page.locator('#sugam-root #sugam-note-movement button').click();
    await expect(page.locator('#sugam-refresh')).toHaveCount(0);
  });

  test('typed text is never put at risk: the page’s timers are left alone', async ({
    page,
    server,
    sugam,
    setSettings
  }) => {
    await setSettings({ masterSwitch: true });
    await page.goto(`${server}/moving-page.html`);
    await waitForSugam(sugam);
    await page.evaluate(() => {
      document.body.insertAdjacentHTML('beforeend', '<input id="typed" style="position:absolute;top:450px">');
      window.beats = 0;
      setInterval(() => window.beats++, 100);
    });
    await page.locator('#typed').fill('my answer');
    await sugam({ action: 'SETTINGS_UPDATED', settings: ON });
    await expect(note(page)).toContainText('Stopped', { timeout: 25000 });
    const beats = await page.evaluate(() => window.beats);
    await expect.poll(() => page.evaluate(() => window.beats)).toBeGreaterThan(beats);
    await expect(page.locator('#typed')).toHaveValue('my answer');
  });
});

test('without that access the note says what was done, in a calm way', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/moving-page.html?plain`);
  await expect(note(page)).toHaveText(/^Stopped \d+ moving things\.$/, { timeout: 20000 });
  expect(await moving(page, ['css', 'blink', 'waapi', 'shadow', 'svg', 'marquee', 'gif'])).toEqual([]);
});

test('turning SUGAM off puts the page back', async ({ page, server, sugam, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/moving-page.html?plain`);
  await expect(note(page)).toContainText('Stopped', { timeout: 20000 });
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  expect(await moving(page, ['css', 'waapi', 'shadow', 'svg', 'gif'])).toHaveLength(5);
  const residue = await page.evaluate(
    () => document.querySelectorAll('[data-sugam-pin],[data-sugam-covered],[data-sugam-stilled],#sugam-covers').length
  );
  expect(residue).toBe(0);
});
