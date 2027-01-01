/**
 * SUGAM - Voice, service worker part
 * Opens the hidden listener page and the microphone set-up page, and makes a page bigger.
 */
const SugamVoiceWorker = {
  LISTENER: 'voice/listener.html',
  SETUP: 'voice/setup.html',
  BIGGEST: 2,
  _making: null,

  /** Two requests at the same time share one attempt: Chrome allows a single hidden page. */
  ensureListener() {
    this._making ??= this._makeListener().finally(() => (this._making = null));
    return this._making;
  },

  async _makeListener() {
    const open = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
    if (open.length) return;
    await chrome.offscreen.createDocument({
      url: this.LISTENER,
      reasons: ['USER_MEDIA'],
      justification: 'Hears one spoken command after the Speak button is pressed.'
    });
  },

  async openSetup() {
    const url = chrome.runtime.getURL(this.SETUP);
    const pages = await chrome.runtime.getContexts({ contextTypes: ['TAB'] });
    const page = pages.find(({ documentUrl }) => documentUrl?.startsWith(url));
    if (!page) return chrome.tabs.create({ url });
    await chrome.windows.update(page.windowId, { focused: true });
    return chrome.tabs.update(page.tabId, { active: true });
  },

  /** Makes the tab one step bigger, or gives it the size in `to`. */
  async zoom(tabId, to) {
    const from = await chrome.tabs.getZoom(tabId);
    const size = to ?? Math.min(this.BIGGEST, Math.round((from + 0.25) * 100) / 100);
    if (to || size > from) await chrome.tabs.setZoom(tabId, size);
    return { from, to: await chrome.tabs.getZoom(tabId) };
  },

  /** @returns {Promise<any>|null} null when the message is not about voice */
  handle(request, tab) {
    switch (request.action) {
      case 'VOICE_LISTENER':
        return this.ensureListener().then(() => true);
      case 'VOICE_SETUP':
        return this.openSetup().then(() => true);
      case 'VOICE_ZOOM':
        return tab?.id ? this.zoom(tab.id, request.to) : null;
      default:
        return null;
    }
  }
};
