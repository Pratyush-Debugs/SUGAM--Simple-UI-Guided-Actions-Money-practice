const { test, expect, waitForSugam } = require('./fixtures');

// The Numbers helper must write correct amounts in words, and leave alone amounts it cannot
// say safely (for example "₹1,457 crore", which a wrong helper turned into "1 thousand 457 rupees").
test('Numbers helper gives correct amounts and restores the page when turned off', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({ masterSwitch: true, numbersHelper: { enabled: true, showWords: true, chunkDigits: true } });
  await page.goto(`${server}/numbers-page.html`);
  await waitForSugam(sugam);
  const original = await page.locator('main').innerHTML();

  await expect(page.locator('#plain')).toHaveText('Course fee ₹2,500 (2 thousand 500 rupees) per month.', {
    timeout: 5000
  });
  await expect(page.locator('#indian')).toContainText('Rs. 1,50,000 (1 lakh 50 thousand rupees)');
  await expect(page.locator('#crore')).toHaveText('UPI handled ₹1,457 crore and ₹63,825.80 crore last year.');
  await expect(page.locator('#lakh')).toHaveText('Grant of ₹1 lakh for each student.');
  await expect(page.locator('#million')).toHaveText(
    'Budget Rs. 5 million (50 lakh rupees), about ₹7.71 trillion (7,71,000 crore rupees) overall.'
  );
  await expect(page.locator('#split')).toHaveText('₹1,457 crore');
  await expect(page.locator('#split2')).toHaveText('₹1,50,000 (1 lakh 50 thousand rupees)');
  await expect(page.locator('#phone')).toHaveText('Helpline 98765 43210');
  await expect(page.locator('#hash')).toHaveText('Commit 3f2a9c1d0e and file report-1234567890-final.pdf');

  // Turning SUGAM off puts the page back exactly as it was.
  await setSettings({ masterSwitch: false });
  await expect.poll(() => page.locator('main').innerHTML(), { timeout: 5000 }).toBe(original);
});
