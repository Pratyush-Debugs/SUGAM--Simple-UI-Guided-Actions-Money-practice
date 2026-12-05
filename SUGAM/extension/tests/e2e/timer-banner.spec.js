const { test, expect, waitForSugam } = require('./fixtures');

// SUGAM's banner must follow the page's own clock, including when the site resets it, sets a new
// time, swaps the clock element for a new one, or removes it.
const banner = (page) => page.locator('.sugam-timer-banner');

test('the Take Your Time banner follows the clock when it is reset or replaced', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({ masterSwitch: true, timerFreeze: { enabled: true, level: 1 } });
  await page.goto(`${server}/countdown-reset-page.html`);
  await waitForSugam(sugam);

  // 04:59 on the page -> "about 5 minutes".
  await expect(banner(page)).toContainText('5 minutes', { timeout: 5000 });

  // The site sets a new time of 30 minutes: the banner follows within a couple of seconds.
  await page.click('#to-30');
  await expect(banner(page)).toContainText('30 minutes', { timeout: 5000 });

  // A clock in h:mm:ss form is read as hours and minutes.
  await page.click('#to-hours');
  await expect(banner(page)).toContainText('1 h 30 min', { timeout: 5000 });

  // The site throws the clock element away and draws a new one.
  await page.click('#replace');
  await expect(banner(page)).toContainText('10 minutes', { timeout: 5000 });

  // Time runs out.
  await page.click('#to-zero');
  await expect(banner(page)).toContainText('reached zero', { timeout: 5000 });

  // The clock disappears: no stale banner is left behind.
  await page.click('#remove');
  await expect(banner(page)).toHaveCount(0, { timeout: 5000 });
});

test('the banner reads real-world sale clocks: labelled boxes, and any clock that counts down', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({ masterSwitch: true, timerFreeze: { enabled: true, level: 1 } });
  await page.goto(`${server}/countdown-shop-page.html`);
  await waitForSugam(sugam);

  // "0 DAYS : 15 HRS : 7 MIN : 56 SEC" in separate boxes.
  await expect(banner(page)).toContainText('15 h 8 min', { timeout: 5000 });

  // A clock in an element with an unrelated name is found once it is seen counting down.
  await page.evaluate(() => window.showPlainClock());
  await expect(banner(page)).toContainText('12 minutes', { timeout: 5000 });

  // Only fixed times ("10:00 AM", "5:00 PM") and a video ad's countdown are left: no banner.
  await page.evaluate(() => window.onlyFixedTimes());
  await expect(banner(page)).toHaveCount(0, { timeout: 5000 });
});
