const { test, expect, waitForSugam } = require('./fixtures');
const { SUGAM_TRANSLATIONS } = require('../../shared/i18n.js');

async function selectWordOnPage(page, word) {
  await page.evaluate((targetWord) => {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const idx = node.nodeValue.indexOf(targetWord);
      if (idx !== -1) {
        const range = document.createRange();
        range.setStart(node, idx);
        range.setEnd(node, idx + targetWord.length);
        const sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);
        const rect = range.getBoundingClientRect();
        document.dispatchEvent(
          new MouseEvent('mouseup', {
            bubbles: true,
            clientX: rect.left + rect.width / 2,
            clientY: rect.bottom
          })
        );
        return;
      }
    }
    throw new Error(`Word not found on page: ${targetWord}`);
  }, word);
}

test('Explain this word explains both glossary words and general offline dictionary words', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({
    masterSwitch: true,
    language: 'en',
    explainWord: { enabled: true, lang: 'match' }
  });

  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);

  // Curated glossary word
  await selectWordOnPage(page, 'pension');
  const card = page.locator('#sugam-explain-card');
  await expect(card).toBeVisible();
  await expect(card.locator('#sugam-explain-word-title')).toHaveText('pension');
  await expect(card.locator('#sugam-explain-meaning')).toContainText('Regular money');
  await expect(card.locator('#sugam-explain-listen')).toBeVisible();

  // General English word from bundled offline dictionary (zero network)
  await selectWordOnPage(page, 'citizens');
  await expect(card).toBeVisible();
  await expect(card.locator('#sugam-explain-word-title')).toHaveText('citizens');
  await expect(card.locator('#sugam-explain-source')).toHaveText(SUGAM_TRANSLATIONS.en.ewSourceLocal);

  // Close button dismisses the card
  await card.locator('#sugam-explain-close').click();
  await expect(card).toHaveCount(0);

  // Turning master switch off removes residue and stops explaining selections
  await selectWordOnPage(page, 'beneficiaries');
  await expect(card).toBeVisible();
  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  await expect.poll(() => page.evaluate(() => !!document.querySelector('#sugam-root'))).toBe(false);

  await selectWordOnPage(page, 'pension');
  await expect(card).toHaveCount(0);
});

test('Explain this word follows Hindi/Odia or Always Simple English setting', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({
    masterSwitch: true,
    language: 'hi',
    explainWord: { enabled: true, lang: 'match' }
  });

  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);

  await selectWordOnPage(page, 'pension');
  const card = page.locator('#sugam-explain-card');
  await expect(card).toBeVisible();
  await expect(card.locator('.sugam-explain-kicker')).toContainText(SUGAM_TRANSLATIONS.hi.ewTitle);
  await expect(card.locator('#sugam-explain-meaning')).toContainText('महीने');

  // Switch to Always Simple English
  await sugam({
    action: 'SETTINGS_UPDATED',
    settings: {
      masterSwitch: true,
      language: 'hi',
      explainWord: { enabled: true, lang: 'simple-en' }
    }
  });
  await selectWordOnPage(page, 'pension');
  await expect(card.locator('#sugam-explain-meaning')).toContainText('Regular money');
});

test('Explain this word works offline on sensitive pages without making any network calls', async ({
  context,
  page,
  server,
  sugam,
  setSettings
}) => {
  const externalRequests = [];
  await context.route('https://**/*', (route) => {
    externalRequests.push(route.request().url());
    route.abort();
  });

  await setSettings({
    masterSwitch: true,
    language: 'en',
    explainWord: { enabled: true, lang: 'match' }
  });

  // form-page.html contains a password field, so it is sensitive
  await page.goto(`${server}/form-page.html`);
  await waitForSugam(sugam);

  await selectWordOnPage(page, 'Scholarship');
  const card = page.locator('#sugam-explain-card');
  await expect(card).toBeVisible();
  expect(externalRequests).toHaveLength(0);
});
