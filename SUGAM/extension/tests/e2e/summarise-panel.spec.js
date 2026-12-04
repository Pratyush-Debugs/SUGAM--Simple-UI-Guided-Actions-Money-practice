const { test, expect, waitForSugam } = require('./fixtures');

const summariserOn = (serviceWorker) =>
  serviceWorker.evaluate(
    async () => (await chrome.storage.sync.get('sugamSettings')).sugamSettings?.summariser?.enabled
  );

test('the Summarise tile turns the side panel on and then really off', async ({
  context,
  serviceWorker,
  setSettings
}) => {
  await setSettings({ masterSwitch: true });
  const popup = await context.newPage();
  await popup.addInitScript(() => {
    globalThis.panelCalls = [];
    chrome.sidePanel.open = async () => void globalThis.panelCalls.push('open');
    chrome.sidePanel.close = async () => void globalThis.panelCalls.push('close');
    window.close = () => globalThis.panelCalls.push('popup-closed');
  });
  await popup.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/popup/popup.html`);
  const tile = popup.locator('#btn-tile-summariser');
  const calls = () => popup.evaluate(() => globalThis.panelCalls.filter((c) => c !== 'popup-closed'));

  // Off at first. One tap opens the panel and shows ON.
  await expect(tile).toHaveAttribute('aria-pressed', 'false');
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'true');
  expect(await calls()).toEqual(['open']);
  await expect.poll(() => summariserOn(serviceWorker)).toBe(true);

  // A second tap turns it off and closes the panel; it does not open it again.
  await tile.click();
  await expect(tile).toHaveAttribute('aria-pressed', 'false');
  expect(await calls()).toEqual(['open', 'close']);
  await expect.poll(() => summariserOn(serviceWorker)).toBe(false);
});

test('an open side panel closes itself when Summarise is turned off, and does not reload for the same page', async ({
  context,
  page,
  server,
  sugam,
  serviceWorker
}) => {
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);
  const tab = await serviceWorker.evaluate(
    async (url) => (await chrome.tabs.query({})).find((x) => x.url === url),
    page.url()
  );

  const panel = await context.newPage();
  await panel.addInitScript((target) => {
    globalThis.extractCalls = 0;
    globalThis.panelClosed = false;
    window.close = () => (globalThis.panelClosed = true);
    // Like the real panel, which cannot read the tab's address.
    chrome.tabs.query = async () => [{ id: target.id, active: true, status: 'complete' }];
    const send = chrome.tabs.sendMessage.bind(chrome.tabs);
    chrome.tabs.sendMessage = (id, msg, ...rest) => {
      if (msg?.action === 'EXTRACT_PAGE_CONTENT') globalThis.extractCalls += 1;
      return send(id, msg, ...rest);
    };
  }, tab);
  await panel.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/sidepanel/sidepanel.html`);
  await expect(panel.locator('.easy-card').first()).toBeVisible({ timeout: 10000 });
  // The "Creating easy-read cards..." spinner must be gone once the cards are showing.
  await expect(panel.locator('#summary-loading')).toBeHidden();
  expect(await panel.evaluate(() => globalThis.extractCalls)).toBe(1);

  // Coming back to the same page does not redo the cards (that redo looked like a reload).
  await page.bringToFront();
  await panel.waitForTimeout(1200);
  expect(await panel.evaluate(() => globalThis.extractCalls)).toBe(1);
  await expect(panel.locator('.easy-card').first()).toBeVisible();

  // A new page in the same tab does get new cards.
  await page.goto(`${server}/sample-article.html?second`);
  await expect.poll(() => panel.evaluate(() => globalThis.extractCalls)).toBe(2);
  await expect(panel.locator('.easy-card').first()).toBeVisible();
  await expect(panel.locator('#summary-loading')).toBeHidden();

  // Two loads at once (a double tap on Refresh) never leave a spinner beside finished cards.
  await panel.locator('#btn-refresh-summary').dblclick();
  await expect(panel.locator('.easy-card').first()).toBeVisible();
  await expect(panel.locator('#summary-loading')).toBeHidden();

  // Turning Summarise off elsewhere closes the panel.
  await serviceWorker.evaluate(async () => {
    const { sugamSettings } = await chrome.storage.sync.get('sugamSettings');
    sugamSettings.summariser.enabled = false;
    await chrome.storage.sync.set({ sugamSettings });
  });
  await expect.poll(() => panel.evaluate(() => globalThis.panelClosed)).toBe(true);
});
