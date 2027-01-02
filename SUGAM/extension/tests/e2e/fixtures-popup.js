/**
 * Opens the real popup as a tab. The popup works on the active tab, which here is the popup itself, so it is
 * pointed at the page under test (`tabUrl` is a match pattern). Returns the popup page.
 */
async function openPopup({ context, serviceWorker }, tabUrl = 'http://127.0.0.1/*') {
  const popup = await context.newPage();
  await popup.addInitScript((url) => {
    const query = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = (wanted) => query(wanted.active ? { url } : wanted);
    window.close = () => (window.hasClosed = true);
  }, tabUrl);
  await popup.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/popup/popup.html`);
  await popup.waitForTimeout(400); // the buttons work only after the settings are read
  return popup;
}

module.exports = { openPopup };
