const { test, expect, waitForSugam } = require('./fixtures');

// SUGAM explains the page's own clock in plain words, follows it when the site resets or replaces it,
// covers it without being asked, and never hides a clear exam, booking or payment limit.
const ON = { masterSwitch: true, stillPage: { enabled: true, autoSaveForms: true } };
const clockNote = (page) => page.locator('#sugam-root .sugam-timer-banner');
const covers = (page) => page.locator('#sugam-covers .cover');
const visibility = (page, selector) => page.locator(selector).evaluate((el) => getComputedStyle(el).visibility);

test('a clock SUGAM is not sure about is covered by itself, and the note follows it', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings(ON);
  await page.goto(`${server}/countdown-reset-page.html`);
  await waitForSugam(sugam);

  // 04:5x on the page: rounded down, so the person is never promised time they do not have.
  await expect(clockNote(page)).toContainText('About 4 minutes left', { timeout: 10000 });
  await expect(covers(page)).toContainText('4 min left');
  expect(await visibility(page, '#clock')).toBe('hidden');

  await page.click('#to-hours');
  await expect(clockNote(page)).toContainText('About 1 h 29 min left', { timeout: 5000 });

  await page.click('#replace');
  await expect(clockNote(page)).toContainText('About 9 minutes left', { timeout: 10000 });

  await page.click('#to-zero');
  await expect(clockNote(page)).toContainText('reached zero', { timeout: 5000 });
  await expect(covers(page)).toHaveCount(0); // near the end the site's own clock is always in view

  await page.click('#remove');
  await expect(clockNote(page)).toHaveCount(0, { timeout: 8000 });
});

test('a clear booking limit stays in view and asks for no click', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/real-limit-page.html`);
  await expect(clockNote(page)).toContainText('About 14 minutes left', { timeout: 10000 });
  await expect(clockNote(page)).toContainText('stays in view');
  await expect(covers(page)).toHaveCount(0);
  expect(await visibility(page, '#clock')).toBe('visible');
});

test('a sale clock is covered on a product page with many choice boxes', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/countdown-shop-page.html`);
  await page.evaluate(() =>
    document.body.insertAdjacentHTML('beforeend', '<select><option>Queen</option></select>'.repeat(6))
  );
  await expect(covers(page)).toContainText('15 h 7 min left', { timeout: 10000 });
  await expect(clockNote(page)).toContainText('The shop says this offer ends');

  // The person can always see the site's clock.
  await covers(page).click();
  await expect(covers(page)).toHaveCount(0);
  expect(await visibility(page, '#boxes')).toBe('visible');
});

test('a sale clock is covered while the site’s own clock keeps running', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/countdown-shop-page.html`);

  // "0 DAYS : 15 HRS : 7 MIN : 56 SEC" in boxes that are drawn again every second.
  await expect(clockNote(page)).toContainText('The shop says this offer ends', { timeout: 10000 });
  await expect(covers(page)).toHaveCount(1);
  // The time itself is never hidden: it is in the note and in the clock's own place.
  await expect(clockNote(page)).toContainText('About 15 h 7 min left');
  await expect(clockNote(page)).toContainText('Only the ticking is hidden, not the time');
  await expect(covers(page)).toContainText('15 h 7 min left');
  const size = await page.locator('#boxes').boundingBox();
  const cover = await covers(page).boundingBox();
  expect(Math.abs(cover.y - size.y)).toBeLessThan(3);
  expect(Math.abs(cover.height - size.height)).toBeLessThan(3);
  const text = await page.locator('#boxes').textContent();
  await expect.poll(() => page.locator('#boxes').textContent()).not.toBe(text);
  expect(
    await page
      .locator('#boxes p')
      .first()
      .evaluate((el) => getComputedStyle(el).visibility)
  ).toBe('hidden');

  // A clock with an unrelated name is found once it is seen counting down.
  await page.evaluate(() => window.showPlainClock());
  await expect(covers(page)).toHaveCount(1, { timeout: 10000 });
  await expect.poll(() => visibility(page, '#lbl-time'), { timeout: 10000 }).toBe('hidden');

  // Only fixed times ("10:00 AM", "5:00 PM") and a video ad's countdown are left.
  await page.evaluate(() => window.onlyFixedTimes());
  await expect(clockNote(page)).toHaveCount(0, { timeout: 8000 });
  await expect(covers(page)).toHaveCount(0);
});

test('with a password or card box showing, clocks are never touched', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/countdown-shop-page.html`);
  await expect(covers(page)).toHaveCount(1, { timeout: 10000 });
  await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<input type="password" name="pw">'));
  await expect(covers(page)).toHaveCount(0, { timeout: 5000 });
  await expect(clockNote(page)).toHaveCount(0);
});

test('two notifications, two crosses: each puts back only its own part', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/countdown-shop-page.html`);
  const crosses = page.locator('#sugam-notes button');
  await expect(covers(page)).toHaveCount(1, { timeout: 10000 });
  await expect(clockNote(page)).toBeVisible();
  await expect(clockNote(page)).toBeHidden({ timeout: 15000 });
  await expect(page.locator('.sugam-still-note')).toBeHidden({ timeout: 25000 });
  await expect(crosses).toHaveCount(2);
  await expect(covers(page)).toContainText('min left'); // the time stays on the page

  await page.locator('#sugam-note-clocks button').click();
  await expect(covers(page)).toHaveCount(0);
  await expect.poll(() => visibility(page, '#boxes')).toBe('visible');
  await expect(page.locator('#sugam-note-movement button')).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(covers(page)).toHaveCount(0); // and it stays back
  await page.locator('#sugam-note-movement button').click();
  await expect(crosses).toHaveCount(0);
});

test.describe('when the page needs a refresh', () => {
  test.use({ grantedSite: '<all_urls>' });
  test('the movement comes back and the clock stays covered', async ({ page, server, setSettings }) => {
    test.setTimeout(60000);
    await setSettings(ON);
    await page.goto(`${server}/sale-moving-page.html`);
    await expect(page.locator('.sugam-still-note')).toContainText('Stopped', { timeout: 20000 });
    const place = () => page.locator('#dot').evaluate((el) => el.textContent);
    const held = await place();
    await page.waitForTimeout(1500);
    expect(await place()).toBe(held);
    await page.locator('#sugam-note-movement button').click();
    await page.waitForFunction(() => performance.getEntriesByType('navigation')[0].type === 'reload');
    await expect(covers(page)).toContainText('min left', { timeout: 15000 });
    await expect(page.locator('#sugam-note-movement')).toHaveCount(0);
    const before = await place();
    await expect.poll(place).not.toBe(before);
  });
});
