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
  await expect(covers(page)).toContainText('About 4 minutes left');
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
  await expect(page.locator('#sugam-clock-toggle')).toHaveCount(0);
  await expect(covers(page)).toHaveCount(0);
  expect(await visibility(page, '#clock')).toBe('visible');
});

test('a sale clock is covered on a product page with many choice boxes', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/countdown-shop-page.html`);
  await page.evaluate(() =>
    document.body.insertAdjacentHTML('beforeend', '<select><option>Queen</option></select>'.repeat(6))
  );
  await expect(covers(page)).toContainText('Ends', { timeout: 10000 });
  await expect(clockNote(page)).toContainText('The shop says this offer ends');
});

test('a sale clock is covered while the site’s own clock keeps running', async ({ page, server, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/countdown-shop-page.html`);

  // "0 DAYS : 15 HRS : 7 MIN : 56 SEC" in boxes that are drawn again every second.
  await expect(clockNote(page)).toContainText('The shop says this offer ends', { timeout: 10000 });
  await expect(covers(page)).toHaveCount(1);
  await expect(covers(page)).toContainText('Ends');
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

  // The person can always see the site's clock.
  await page.locator('#sugam-clock-toggle').click();
  await expect(covers(page)).toHaveCount(0);
  expect(await visibility(page, '#boxes')).toBe('visible');

  // A clock with an unrelated name is found once it is seen counting down.
  await page.evaluate(() => window.showPlainClock());
  await expect(covers(page)).toHaveCount(1, { timeout: 10000 });
  expect(await visibility(page, '#lbl-time')).toBe('hidden');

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
