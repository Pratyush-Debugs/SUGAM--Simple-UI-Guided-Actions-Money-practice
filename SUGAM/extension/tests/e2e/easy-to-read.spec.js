/**
 * SUGAM's own pages are easy to read: letters that come with SUGAM, nothing under 16px, no words in
 * capitals, and nothing cut off, in English and in Hindi.
 */
const { test, expect } = require('./fixtures');

const look = (page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    const faults = [];
    for (const el of document.querySelectorAll('body *')) {
      const hasWords = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      if (!hasWords || !el.checkVisibility() || el.closest('.sr-only')) continue;
      const style = getComputedStyle(el);
      const name = `${el.tagName}.${el.className}: ${el.textContent.trim().slice(0, 40)}`;
      if (parseFloat(style.fontSize) < 16) faults.push(`${style.fontSize} ${name}`);
      if (style.textTransform === 'uppercase') faults.push(`capitals ${name}`);
      if (!style.fontFamily.includes('SUGAM Lexend')) faults.push(`letters ${name}`);
      if (style.display !== 'inline' && el.scrollWidth > el.clientWidth + 1) faults.push(`cut off ${name}`);
    }
    const loaded = [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family);
    return { faults, hasLetters: loaded.some((family) => family.includes('SUGAM Lexend')) };
  });

for (const language of ['en', 'hi']) {
  test(`the panel, its options, the side panel and the Speak page: ${language}`, async ({
    page,
    serviceWorker,
    setSettings
  }) => {
    await setSettings({ language });
    for (const path of ['popup/popup.html', 'sidepanel/sidepanel.html', 'voice/setup.html']) {
      await page.setViewportSize(path.startsWith('popup') ? { width: 540, height: 600 } : { width: 360, height: 700 });
      await page.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/${path}`);
      await page.waitForTimeout(300);
      expect({ path, ...(await look(page)) }).toEqual({ path, faults: [], hasLetters: true });
      if (!path.startsWith('popup')) continue;
      const buttons = page.locator('.tile-gear-btn, #btn-comfort-settings, #btn-help, #btn-calm-moment');
      for (let n = 0; n < (await buttons.count()); n++) {
        await buttons.nth(n).evaluate((button) => button.click());
        await expect(page.locator('.modal-overlay:not(.hidden)').first()).toBeVisible();
        for (const list of await page.locator('.modal-overlay:not(.hidden) select').all())
          await expect(list).not.toHaveValue(''); // it shows what is chosen now
        expect({ n, ...(await look(page)) }).toEqual({ n, faults: [], hasLetters: true });
        await page.keyboard.press('Escape');
      }
    }
  });
}
