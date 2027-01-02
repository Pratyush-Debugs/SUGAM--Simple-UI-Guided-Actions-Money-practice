/**
 * SUGAM - Background Service Worker (Manifest V3)
 * Handles installation, commands, context menus, and sidePanel routing.
 */

importScripts(
  '../shared/storage.js',
  '../shared/injector.js',
  '../shared/offline-dict.js',
  'still-page.js',
  'voice.js'
);

const sugamDictCache = new Map();

async function loadSugamDictBucket(bucket) {
  if (sugamDictCache.has(bucket)) {
    return sugamDictCache.get(bucket);
  }
  const promise = fetch(chrome.runtime.getURL(`shared/dict/${bucket}.json`))
    .then((res) => (res.ok ? res.json() : {}))
    .catch(() => ({}));
  sugamDictCache.set(bucket, promise);
  return promise;
}

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') {
    // Populate defaults
    chrome.storage.sync.get(['sugamSettings'], (res) => {
      if (!res.sugamSettings) {
        SugamStorage.saveSettings(SUGAM_DEFAULT_SETTINGS);
      }
    });
    SugamVoiceWorker.openSetup();
  } else if (details.reason === 'update') {
    // Reading settings migrates older data (e.g. removes settings from older versions).
    await SugamStorage.getSettings();
    await SugamStorage.removeOldDrafts();
  }

  await SugamInjector.syncRegistration();
  // Chrome leaves the old copy of SUGAM in pages that were open during an update. It no longer works.
  await SugamInjector.startInOpenTabs();

  // Set sidepanel behavior
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false }).catch(() => {});
  }

  // Create Context Menus
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'sugam-read-selection',
      title: '🔊 Read aloud with SUGAM',
      contexts: ['selection']
    });

    chrome.contextMenus.create({
      id: 'sugam-summarise-page',
      title: '🖼️ Quick read: main points with pictures',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'sugam-calm-moment',
      title: '🌿 Take a break (quiet screen)',
      contexts: ['page']
    });
  });
});

// Automatic injection follows what the user has granted ("Use SUGAM on every website").
chrome.runtime.onStartup.addListener(() => SugamInjector.syncRegistration());
chrome.permissions.onAdded.addListener(async () => {
  await SugamInjector.syncRegistration();
  await SugamInjector.startInOpenTabs();
});
chrome.permissions.onRemoved.addListener(() => SugamInjector.syncRegistration());

// Handle Context Menu Clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (!tab || !tab.id) return;

  if (info.menuItemId === 'sugam-read-selection') {
    SugamInjector.send(tab.id, { action: 'TRIGGER_READ_ALOUD', mode: 'selection' });
  } else if (info.menuItemId === 'sugam-summarise-page') {
    if (chrome.sidePanel && chrome.sidePanel.open) {
      await chrome.sidePanel.open({ tabId: tab.id });
    }
  } else if (info.menuItemId === 'sugam-calm-moment') {
    SugamInjector.send(tab.id, { action: 'TRIGGER_CALM_MOMENT' });
  }
});

// Handle Keyboard Commands
chrome.commands.onCommand.addListener(async (command) => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.id) return;

  if (command === 'toggle-master-switch') {
    SugamInjector.send(tab.id, { action: 'TOGGLE_MASTER_SWITCH' });
  } else if (command === 'trigger-calm-moment') {
    SugamInjector.send(tab.id, { action: 'TRIGGER_CALM_MOMENT' });
  } else if (command === 'speak') {
    SugamInjector.send(tab.id, { action: 'START_VOICE' });
  }
});

// Without access to every website, a refresh would leave the page without SUGAM's other helpers.
chrome.tabs.onUpdated.addListener(async (tabId, change) => {
  if (change.status !== 'complete') return;
  const key = `putBack${tabId}`;
  if ((await chrome.storage.session.get(key))[key]) SugamInjector.ensure(tabId);
});

/*
 * "How I got here": the last pages of each tab, for Find my way. In the browser's memory only, until the tab closes.
 * Changes wait for each other, because two pages can report at the same moment.
 */
const SugamTrail = {
  MAX: 6, // this page and five before it
  waiting: Promise.resolve(),
  key: (tabId) => `trail${tabId}`,

  async read(tabId) {
    const key = this.key(tabId);
    return (await chrome.storage.session.get(key))[key] || [];
  },

  change(run) {
    this.waiting = this.waiting.then(run).catch(() => {});
    return this.waiting;
  },

  visit({ id: tabId, openerTabId }, { url, title, from }) {
    return this.change(async () => {
      const page = (address) => address.split('#')[0];
      let trail = await this.read(tabId);
      // A link that opened a new tab: the way here began in the other tab.
      if (!trail.length && openerTabId && from) {
        const opener = await this.read(openerTabId);
        if (opener.length && new URL(opener.at(-1).url).origin === new URL(from).origin) trail = opener;
      }
      // Back on an earlier page: what came after it did not lead here.
      const earlier = trail.findIndex((one) => page(one.url) === page(url));
      if (earlier >= 0) trail = trail.slice(0, earlier);
      await chrome.storage.session.set({ [this.key(tabId)]: [...trail, { url, title }].slice(-this.MAX) });
    });
  },

  forget(keys) {
    return this.change(() => chrome.storage.session.remove(keys));
  },

  /** The website on which the round button of Find my way stays in this tab, page after page. */
  stay(tab, stays) {
    const key = `wayStay${tab.id}`;
    return stays ? chrome.storage.session.set({ [key]: new URL(tab.url).origin }) : chrome.storage.session.remove(key);
  },

  async stays(tab) {
    const key = `wayStay${tab.id}`;
    const origin = (await chrome.storage.session.get(key))[key];
    const isHere = !!origin && origin === new URL(tab.url).origin;
    if (origin && !isHere) await chrome.storage.session.remove(key); // it does not follow to another website
    return isHere;
  },

  async forgetAll() {
    const all = await chrome.storage.session.get(null);
    await this.forget(Object.keys(all).filter((key) => /^(trail|wayStay)/.test(key)));
  }
};
chrome.tabs.onRemoved.addListener((tabId) => SugamTrail.forget([SugamTrail.key(tabId), `wayStay${tabId}`]));
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync' && changes.sugamSettings?.newValue?.masterSwitch === false) SugamTrail.forgetAll();
});

// Message Relay
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  // Only accept messages from SUGAM's own pages and content scripts.
  if (sender.id !== chrome.runtime.id || !request) return false;

  if (request.action === 'OPEN_SIDE_PANEL' && sender.tab?.id) {
    if (!chrome.sidePanel?.open) {
      sendResponse({ success: false });
      return false;
    }
    // Answer once the panel has really opened, so the sender knows the outcome.
    chrome.sidePanel
      .open({ tabId: sender.tab.id })
      .then(() => sendResponse({ success: true }))
      .catch(() => sendResponse({ success: false }));
    return true; // keep the channel open for the async response
  }

  const voice = SugamVoiceWorker.handle(request, sender.tab);
  if (voice) {
    voice.then(sendResponse).catch(() => sendResponse(null));
    return true;
  }

  // "Stop the movement" on the sender's own tab.
  if (request.action === 'STILL_RUN' && sender.tab?.id) {
    SugamStillWorker.run(sender.tab.id, request.step)
      .then(sendResponse)
      .catch(() => sendResponse(null));
    return true;
  }
  // A cross needs a page refresh: remember what the person put back, and start SUGAM again afterwards.
  if (request.action === 'STILL_KEEP' && sender.tab?.id) {
    chrome.storage.session
      .set({ [`putBack${sender.tab.id}`]: { page: sender.url.split('#')[0], putBack: request.putBack } })
      .then(() => sendResponse(true))
      .catch(() => sendResponse(false));
    return true;
  }
  if (request.action === 'STILL_TAKE' && sender.tab?.id) {
    const key = `putBack${sender.tab.id}`;
    chrome.storage.session
      .get(key)
      .then(async ({ [key]: kept }) => {
        if (kept) await chrome.storage.session.remove(key);
        sendResponse(kept?.page === sender.url.split('#')[0] ? kept.putBack : null);
      })
      .catch(() => sendResponse(null));
    return true;
  }
  if (request.action === 'STILL_LOOK' && sender.tab?.id) {
    SugamStillWorker.look(sender.tab, request)
      .then((boxes) => sendResponse({ boxes }))
      .catch(() => sendResponse({ boxes: null }));
    return true;
  }

  if (request.action === 'WAY_VISIT' && sender.tab?.id) {
    SugamTrail.visit(sender.tab, request).then(() => sendResponse(true));
    return true;
  }
  if (/^WAY_STAYS?$/.test(request.action) && sender.tab?.id) {
    const tab = { id: sender.tab.id, url: sender.url };
    (request.action === 'WAY_STAY' ? SugamTrail.stay(tab, request.stays) : SugamTrail.stays(tab))
      .then(sendResponse)
      .catch(() => sendResponse(false));
    return true;
  }
  if (request.action === 'WAY_TRAIL' && sender.tab?.id) {
    SugamTrail.change(() => {})
      .then(() => SugamTrail.read(sender.tab.id))
      .then(sendResponse)
      .catch(() => sendResponse([]));
    return true;
  }

  if (request.action === 'OPEN_UPI_PRACTICE') {
    chrome.tabs.create({ url: chrome.runtime.getURL('sandbox/index.html') });
    sendResponse({ success: true });
    return false;
  }

  if (request.action === 'LOOKUP_OFFLINE_WORD') {
    SugamOfflineDict.lookup(request.word, loadSugamDictBucket)
      .then((result) => sendResponse({ result }))
      .catch(() => sendResponse({ result: null }));
    return true;
  }

  return false;
});
