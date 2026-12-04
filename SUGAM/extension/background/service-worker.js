/**
 * SUGAM - Background Service Worker (Manifest V3)
 * Handles installation, commands, context menus, and sidePanel routing.
 */

importScripts('../shared/storage.js', '../shared/injector.js', '../shared/gemini.js', '../shared/offline-dict.js');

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
        chrome.storage.sync.set({ sugamSettings: SUGAM_DEFAULT_SETTINGS });
      }
    });
  } else if (details.reason === 'update') {
    // Reading settings migrates older data (e.g. moves the API key out of synced storage).
    await SugamStorage.getSettings();
  }

  await SugamInjector.syncRegistration();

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
      title: '🖼️ Summarise page with pictures',
      contexts: ['page']
    });

    chrome.contextMenus.create({
      id: 'sugam-calm-moment',
      title: '🌿 I need a moment (Calm screen)',
      contexts: ['page']
    });
  });
});

// Automatic injection follows what the user has granted ("Use SUGAM on every website").
chrome.runtime.onStartup.addListener(() => SugamInjector.syncRegistration());
chrome.permissions.onAdded.addListener(() => SugamInjector.syncRegistration());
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
  }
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

  if (request.action === 'OPEN_UPI_PRACTICE') {
    chrome.tabs.create({ url: chrome.runtime.getURL('sandbox/upi-practice.html') });
    sendResponse({ success: true });
    return false;
  }

  if (request.action === 'LOOKUP_OFFLINE_WORD') {
    SugamOfflineDict.lookup(request.word, loadSugamDictBucket)
      .then((result) => sendResponse({ result }))
      .catch(() => sendResponse({ result: null }));
    return true;
  }

  if (request.action === 'EXPLAIN_WORD') {
    (async () => {
      try {
        if (request.isSensitive) {
          sendResponse({ result: null });
          return;
        }
        const settings = await SugamStorage.getSettings();
        const apiKey = settings.summariser?.geminiApiKey || '';
        const cloudAllowed = settings.summariser?.cloudConsent === 'yes';
        if (!cloudAllowed || !apiKey) {
          sendResponse({ result: null });
          return;
        }
        const targetLang =
          request.language === 'hi' || request.language === 'or' || request.language === 'en'
            ? request.language
            : settings.language || 'en';
        const result = await SugamAI.explainWord(request.word, {
          apiKey,
          language: targetLang,
          isSensitive: false,
          cloudAllowed: true,
          context: request.context || ''
        });
        sendResponse({ result });
      } catch {
        sendResponse({ result: null });
      }
    })();
    return true;
  }
  return false;
});
