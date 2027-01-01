const { test, expect } = require('./fixtures');

// Clicks the real tile in the real menu. The menu opens as a tab here, so it is pointed at the form's tab.
for (const masterSwitch of [true, false]) {
  test(`the Form Wizard tile opens the wizard and it stays open with SUGAM ${masterSwitch ? 'on' : 'off'}`, async ({
    page,
    server,
    context,
    serviceWorker,
    setSettings
  }) => {
    await setSettings({ masterSwitch, formWizard: { enabled: true } }); // already on: must open, not switch off
    await page.goto(`${server}/real-world-form-page.html`);
    const menu = await context.newPage();
    await menu.addInitScript(() => {
      const real = chrome.tabs.query.bind(chrome.tabs);
      chrome.tabs.query = (q, cb) =>
        cb ? real({ url: 'http://127.0.0.1/*' }, cb) : real({ url: 'http://127.0.0.1/*' });
    });
    const id = serviceWorker.url().split('/')[2];
    await menu.goto(`chrome-extension://${id}/popup/popup.html`);
    await menu.locator('[data-feature="formWizard"] .tile-main-btn').click();
    await page.bringToFront();
    await page.locator('#wz-act-start').click();
    await page.waitForTimeout(3500);
    await expect(page.locator('.sugam-wz-label')).toContainText('Application type');
  });
}
