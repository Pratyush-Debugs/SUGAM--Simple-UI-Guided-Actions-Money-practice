const { test, expect, waitForSugam } = require('./fixtures');

const ON = { masterSwitch: true, numbersHelper: { enabled: true, showWords: true, chunkDigits: true } };

/** The words SUGAM shows under an element, or null. Page text is never changed, so they live in an attribute. */
const note = (page, selector) => page.locator(selector).getAttribute('data-sugam-number');

/** In sentences: the end of the text before each mark, and the words of the mark. */
const beside = (page, selector) =>
  page
    .locator(selector)
    .evaluate((el) =>
      [...el.querySelectorAll('sugam-number')].map((mark) => [
        mark.previousSibling.data.match(/(?:₹|Rs\.)\s*[\d,]+$/)?.[0],
        mark.getAttribute('words')
      ])
    );

test('Numbers helper says correct amounts and stays silent when unsure', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings(ON);
  await page.goto(`${server}/numbers-page.html`);
  await waitForSugam(sugam);

  await expect(page.locator('#plain')).toHaveAttribute('data-sugam-number', '2 thousand 500 rupees');
  // In a sentence, the words are right beside each number.
  expect(await beside(page, '#long')).toEqual([
    ['Rs. 1,50,000', '1 lakh 50 thousand rupees'],
    ['₹12,500', '12 thousand 500 rupees']
  ]);
  expect(await note(page, '#range')).toBe('6 lakh 46 thousand to 10 lakh 10 thousand rupees');
  expect(await note(page, '#joined')).toBe('6 lakh 64 thousand to 12 lakh 71 thousand rupees');
  expect(await note(page, '#phone')).toBe('98765 43210');
  expect(await note(page, '#pay')).toBe('12 thousand rupees');
  for (const silent of ['#crore', '#small', '#hash', '#ratings', '#name']) expect(await note(page, silent)).toBeNull();

  // Only the price to pay, under its row; never the crossed-out one.
  expect(await note(page, '#price-row')).toBe('49 thousand 999 rupees');
  expect(await note(page, '#badge')).toBe('1 thousand rupees');
  expect(await note(page, '#struck')).toBe('3 thousand 549 rupees');
  // Prices in pieces, and a hidden copy for screen readers.
  expect(await note(page, '#split')).toBe('9 thousand 456 rupees');
  expect(await note(page, '#twice')).toBe('62 thousand 990 rupees');
  // Beside a floating box, as on Wikipedia, the words stay next to their paragraph.
  expect(await beside(page, '#beside')).toEqual([['₹1,00,000', '1 lakh rupees']]);
  expect((await page.locator('#beside').boundingBox()).height).toBeLessThan(120);
  // A table row grows, so every row has room.
  expect(await page.locator('.gross[data-sugam-number]').count()).toBe(3);
  // No room in a fixed box: the words would be cut or cover something. Pointing shows them.
  expect(await page.locator('#fixed [data-sugam-number], #fixed[data-sugam-number]').count()).toBe(0);
  await expect(page.locator('#fixed > div')).toHaveAttribute('title', '1 thousand 999 rupees');
  expect(await page.evaluate(() => document.querySelector('#shadow').shadowRoot.firstChild.dataset.sugamNumber)).toBe(
    '7 thousand 500 rupees'
  );

  // The words are really seen, below the price.
  const shown = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector('#price-row'), '::after');
    const price = document.querySelector('#price-row span').getBoundingClientRect();
    return {
      content: style.content,
      room: document.querySelector('#price-row').getBoundingClientRect().bottom - price.bottom
    };
  });
  expect(shown.content).toContain('49 thousand 999 rupees');
  expect(shown.room).toBeGreaterThan(12);
});

test('Numbers helper follows prices that arrive late or change', async ({ page, server, sugam, setSettings }) => {
  await setSettings(ON);
  await page.goto(`${server}/numbers-page.html`);
  await waitForSugam(sugam);

  await expect(page.locator('#late-price')).toHaveAttribute('data-sugam-number', '1 lakh 25 thousand 999 rupees');
  await expect(page.locator('#changing')).toHaveAttribute('data-sugam-number', '1 thousand rupees');
  // The old words go at once; the new ones follow.
  const justAfter = await page.evaluate(async () => {
    window.changePrice('₹2,500');
    await Promise.resolve();
    await new Promise((done) => setTimeout(done, 20));
    return document.querySelector('#changing').dataset.sugamNumber ?? null;
  });
  expect(justAfter).toBeNull();
  await expect(page.locator('#changing')).toHaveAttribute('data-sugam-number', '2 thousand 500 rupees');

  // A sentence the page rewrites is never mixed with the rest of the old one.
  const sentence = 'The car now has a launch price of ₹2,15,000 for everyone who buys it today.';
  await page.evaluate((text) => window.changeSentence(text), sentence);
  expect(await page.locator('#beside').textContent()).toBe(sentence);
  await expect.poll(() => beside(page, '#beside')).toEqual([['₹2,15,000', '2 lakh 15 thousand rupees']]);
});

test('Numbers helper leaves the page text alone, and no trace when turned off', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  // First a visit without the helper, to know the page as its makers wrote it.
  await setSettings({ ...ON, numbersHelper: { ...ON.numbersHelper, enabled: false } });
  await page.goto(`${server}/numbers-page.html`);
  await waitForSugam(sugam);
  await expect(page.locator('#late-price')).toBeVisible();
  const original = await page.locator('main').innerHTML();
  const text = await page.locator('main').textContent();

  await setSettings(ON);
  await page.reload();
  await expect(page.locator('#late-price')).toHaveAttribute('data-sugam-number', /1 lakh/);
  expect(await page.locator('main').textContent()).toBe(text);

  await sugam({ action: 'TOGGLE_MASTER_SWITCH', value: false });
  await expect.poll(() => page.locator('main').innerHTML(), { timeout: 5000 }).toBe(original);
  expect(await page.evaluate(() => document.adoptedStyleSheets.length)).toBe(0);
});
