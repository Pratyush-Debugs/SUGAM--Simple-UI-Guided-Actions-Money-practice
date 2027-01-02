/**
 * SUGAM - Popup Controller
 * Manages tiles, comfort settings, master switch, i18n, and accessibility.
 * All event handlers are initialized cleanly without any TDZ errors.
 */

document.addEventListener('DOMContentLoaded', async () => {
  // DOM Element References (Queried safely once DOM is loaded)
  const masterToggle = document.getElementById('master-toggle');
  const btnLanguage = document.getElementById('btn-language');
  const masterLabel = document.getElementById('txt-master-label');
  const t = (key, values) => SugamI18n.get(key, values);
  const liveAnnouncer = document.getElementById('aria-live-status');
  const btnComfortSettings = document.getElementById('btn-comfort-settings');
  const btnHelp = document.getElementById('btn-help');
  const btnCalmMoment = document.getElementById('btn-calm-moment');

  // Load User Settings
  let settings = await SugamStorage.getSettings();
  let currentTab = null;

  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tabs && tabs.length > 0) {
      currentTab = tabs[0];
    }
  } catch (e) {
    console.warn('Could not query active tab', e);
  }

  // Feature to Settings Key Mapping
  const featureKeyMap = {
    stillPage: 'stillPage',
    dyslexiaFont: 'dyslexiaFont',
    readingRuler: 'readingRuler',
    bionicRead: 'bionicRead',
    summariser: 'summariser',
    readAloud: 'readAloud',
    formWizard: 'formWizard',
    translate: 'translate',
    moneyPractice: 'moneyPractice',
    explainWord: 'explainWord',
    numbersHelper: 'numbersHelper',
    voice: 'voice'
  };

  let isReading = false; // what the page is doing now, not a saved setting

  // Accessible Announcements for Screen Readers
  function announce(msg) {
    if (liveAnnouncer) {
      liveAnnouncer.textContent = msg;
    }
  }

  /** Saves only what changed (another tab may have changed the rest) and tells the page. */
  async function save(patch) {
    settings = await SugamStorage.updateSettings(patch);
    return notifyContentScript('SETTINGS_UPDATED', { settings });
  }

  // Chrome accepts 120 saves a minute. A slider shows its value at once, but saves only when it is let go,
  // and at most once a second while an arrow key is held down.
  const SAVE_EVERY = 1000;
  let waiting = null;
  let lastSave = 0;
  function saveSlider(patch) {
    const isFirst = !waiting;
    waiting = sugamDeepMerge(waiting || {}, patch);
    if (isFirst) setTimeout(saveWaiting, Math.max(0, lastSave + SAVE_EVERY - Date.now()));
  }
  function saveWaiting() {
    if (!waiting) return;
    const patch = waiting;
    waiting = null;
    lastSave = Date.now();
    save(patch);
  }
  // The popup is closing: there is no time to read the newest settings first.
  window.addEventListener('pagehide', () => waiting && SugamStorage.saveSettings(sugamDeepMerge(settings, waiting)));

  /** @param {(value: string) => object} patchOf the change to save for a slider value */
  function bindSlider(slider, label, unit, patchOf) {
    slider?.addEventListener('input', () => {
      if (label) label.textContent = `${slider.value}${unit}`;
      settings = sugamDeepMerge(settings, patchOf(slider.value));
      notifyContentScript('SETTINGS_UPDATED', { settings });
    });
    slider?.addEventListener('change', () => saveSlider(patchOf(slider.value)));
  }

  // Message SUGAM in the active tab. Opening the popup grants access to this tab only (activeTab),
  // so SUGAM is injected here on demand.
  function notifyContentScript(action, payload = {}) {
    if (!currentTab?.id || !SugamInjector.canRunOn(currentTab.url)) return Promise.resolve(undefined);
    return SugamInjector.send(currentTab.id, { action, ...payload });
  }

  // The user opened SUGAM on this page: start it here so their helpers apply.
  const canRun =
    currentTab?.id && SugamInjector.canRunOn(currentTab.url)
      ? SugamInjector.ensure(currentTab.id)
      : Promise.resolve(false);

  /** One line that says why the helpers do nothing on this page, or nothing at all. */
  async function updatePageNote() {
    const isHere = await canRun;
    const note = document.getElementById('page-note');
    let why = '';
    if (!isHere) why = 'pageCannotRun';
    else if (isSiteDisabled()) why = 'siteDisabled';
    else if (settings.masterSwitch === false) why = 'voSugamOff';
    note.textContent = why && SugamI18n.get(why);
    note.hidden = !why;
  }

  function showCannotRun() {
    hideModal('modal-feature-options'); // the note is under it
    const note = document.getElementById('page-note');
    note.textContent = t('pageCannotRun');
    note.hidden = false;
  }

  function isSiteDisabled() {
    return !!currentTab?.url && settings.disabledSites.includes(new URL(currentTab.url).hostname);
  }

  async function updateReading() {
    isReading = !!(await notifyContentScript('READ_ALOUD_STATUS'))?.reading;
    updateTilesUI();
  }
  updateReading();
  // The reading started or ended while this popup is open.
  chrome.storage.onChanged?.addListener((changes, area) => {
    if (area === 'local' && changes.sugamReading) updateReading();
  });

  /** Returns false when SUGAM cannot run on this page. */
  async function startReading() {
    const reply = await notifyContentScript('TRIGGER_READ_ALOUD');
    if (reply) {
      window.close(); // the bar, or a note, is on the page under this popup
      return;
    }
    showCannotRun();
  }

  // Closes SUGAM's side panel. Newer Chrome can close it directly; older Chrome can only hide it by
  // switching it off for a moment, so that is done then it is switched back on for next time.
  async function closeSidePanel() {
    if (!chrome.sidePanel) return;
    try {
      if (typeof chrome.sidePanel.close === 'function') {
        await chrome.sidePanel.close({ windowId: currentTab?.windowId });
      } else {
        await chrome.sidePanel.setOptions({ enabled: false });
        await new Promise((resolve) => setTimeout(resolve, 300));
        await chrome.sidePanel.setOptions({ enabled: true });
      }
    } catch {
      // Already closed.
    }
  }

  // Chrome only fetches the one-time language pack right after a click, so it is fetched here,
  // when the person turns Translate on or picks a language. Returns true when translation can work.
  const translateStatus = document.getElementById('translate-status');
  function showTranslateStatus(message) {
    if (!translateStatus) return;
    translateStatus.textContent = message || '';
    translateStatus.hidden = !message;
    if (message) announce(message);
  }
  async function prepareTranslation(target) {
    const source = target === 'hi' ? 'en' : 'hi';
    const state = await SugamLocalTranslate.availability(source, target);
    if (!SugamLocalTranslate.isUsable(state)) {
      showTranslateStatus(SugamI18n.get('translateUnavailable'));
      return false;
    }
    if (state === 'available') {
      showTranslateStatus('');
      return true;
    }
    try {
      const translator = await SugamLocalTranslate.open({
        source,
        target,
        onProgress: (percent) => showTranslateStatus(SugamI18n.get('translateDownloading', { percent }))
      });
      translator.destroy();
      showTranslateStatus('');
      return true;
    } catch (error) {
      showTranslateStatus(error.message);
      return false;
    }
  }

  /** Bionic read waits while Translate is on: together they give broken words. */
  function isOn(feature) {
    if (feature === 'readAloud') return isReading;
    if (feature === 'bionicRead' && settings.translate?.enabled) return false;
    return Boolean(settings[feature]?.enabled);
  }

  // UI Update Functions
  function updateMasterSwitchUI() {
    updatePageNote();
    const isOn = settings.masterSwitch !== false;
    masterToggle.setAttribute('aria-checked', String(isOn));
    masterLabel.textContent = t(isOn ? 'helpersOn' : 'helpersOff');
  }

  function updateTilesUI() {
    Object.keys(featureKeyMap).forEach((key) => {
      const tile = document.querySelector(`.helper-tile[data-feature="${key}"]`);
      if (!tile) return;

      const badge = tile.querySelector('.tile-status-badge');
      const mainBtn = tile.querySelector('.tile-main-btn');

      if (key === 'moneyPractice') return; // it opens a page, so it is never on or off

      const on = isOn(key);
      tile.classList.toggle('tile-active', on);
      mainBtn.setAttribute('aria-pressed', String(on));
      badge.textContent = t(on ? 'statusOn' : 'statusOff');
    });
  }

  function applyTranslations() {
    SugamI18n.translatePage(document);
    // The button names the other language, in that language.
    btnLanguage.textContent = SugamI18n.currentLang === 'hi' ? 'English' : 'हिंदी';
    btnLanguage.lang = SugamI18n.currentLang === 'hi' ? 'en' : 'hi';
    document.querySelectorAll('.tile-gear-btn').forEach((btn) => {
      const name = btn.closest('.helper-tile').querySelector('.tile-title').textContent;
      btn.setAttribute('aria-label', t('optionsFor', { name }));
    });
    updateMasterSwitchUI();
    updateTilesUI();
    updateMore();
  }

  // The helpers show four at a time. This button brings the next four, then goes back to the top.
  const grid = document.getElementById('tiles-grid');
  const btnMore = document.getElementById('btn-more');
  const isAtEnd = () => grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 8;
  function updateMore() {
    btnMore.classList.toggle('is-last', isAtEnd());
    document.getElementById('txt-more').textContent = t(isAtEnd() ? 'backToTop' : 'moreHelpers');
  }
  grid.addEventListener('scroll', updateMore);
  const turn = (views) => grid.scrollBy({ top: views * grid.clientHeight });
  btnMore.addEventListener('click', () => (isAtEnd() ? grid.scrollTo({ top: 0 }) : turn(1)));

  // One step of a mouse wheel is too short to reach the next four, and the view would spring back.
  // So one step, or one swipe with all the small moves that follow it, brings exactly one view.
  let lastWheel = -Infinity;
  grid.addEventListener(
    'wheel',
    (event) => {
      if (event.ctrlKey || !event.deltaY) return; // zooming, or sideways
      event.preventDefault();
      if (event.timeStamp - lastWheel > 150) turn(Math.sign(event.deltaY));
      lastWheel = event.timeStamp;
    },
    { passive: false }
  );

  // Set Language and Update Text
  SugamI18n.setLanguage(settings.language || 'en');
  applyTranslations();

  // 1. Language button
  btnLanguage.addEventListener('click', async () => {
    const language = SugamI18n.currentLang === 'hi' ? 'en' : 'hi';
    SugamI18n.setLanguage(language);
    applyTranslations();
    await save({ language });
  });

  // 2. Master Switch Toggle Listener
  if (masterToggle) {
    masterToggle.addEventListener('click', async () => {
      const nextState = !(settings.masterSwitch !== false);
      settings = await SugamStorage.updateSettings({ masterSwitch: nextState });
      updateMasterSwitchUI();
      notifyContentScript('TOGGLE_MASTER_SWITCH', { value: nextState });

      announce(t(nextState ? 'helpersOn' : 'helpersOff'));
    });
  }

  // 3. Helper Tiles Click Listeners
  document.querySelectorAll('.helper-tile').forEach((tile) => {
    const feature = tile.dataset.feature;
    const mainBtn = tile.querySelector('.tile-main-btn');
    if (!mainBtn) return;

    mainBtn.addEventListener('click', async () => {
      // Money practice: Open dedicated interactive sandbox page
      if (feature === 'moneyPractice') {
        chrome.tabs.create({ url: chrome.runtime.getURL('sandbox/index.html') });
        return;
      }

      if (feature === 'readAloud') {
        if (!isReading) return startReading();
        await notifyContentScript('STOP_READ_ALOUD');
        return updateReading();
      }

      let nextVal = !isOn(feature);
      // The Form Wizard tile always opens the wizard. Its button on pages is switched off under ⚙️.
      if (feature === 'formWizard') nextVal = true;
      if (feature === 'translate' && nextVal) {
        nextVal = await prepareTranslation(settings.translate?.targetLanguage || 'hi');
      }
      if (feature === 'voice' && nextVal) {
        // The microphone is allowed once, on a page of its own: Chrome cannot ask from this popup.
        const { state } = await navigator.permissions.query({ name: 'microphone' });
        if (state !== 'granted') {
          await chrome.runtime.sendMessage({ action: 'VOICE_SETUP' });
          window.close();
          return;
        }
      }
      const patch = { [feature]: { enabled: nextVal } };
      if (feature === 'bionicRead' && nextVal) patch.translate = { enabled: false };

      // Special action triggers
      if (feature === 'summariser') {
        if (nextVal) {
          // Opening the panel must happen straight after the click, before anything slow.
          if (chrome.sidePanel?.open && currentTab?.id) {
            chrome.sidePanel.open({ tabId: currentTab.id }).catch(() => {});
          }
          setTimeout(() => window.close(), 150);
        } else {
          closeSidePanel(); // turning it off must really close the panel
        }
      }

      settings = await SugamStorage.updateSettings(patch);
      updateTilesUI();
      const updated = notifyContentScript('SETTINGS_UPDATED', { settings });

      if (feature === 'stillPage' && nextVal) {
        // Its note appears on the page, under this popup.
        await updated;
        window.close();
        return;
      }

      if (feature === 'translate' && nextVal) {
        // Chrome may want a press on the website too. That button is on the page, under this popup.
        await updated;
        if ((await notifyContentScript('TRANSLATE_STATUS'))?.needsPress) return window.close();
      }

      if (feature === 'formWizard') {
        // Wait for the page to answer before closing: on a slow page SUGAM may still be starting.
        await updated;
        await openFormWizardOnPage();
        return;
      }

      announce(t(nextVal ? 'isNowOn' : 'isNowOff', { name: tile.querySelector('.tile-title').textContent }));
    });
  });

  async function openFormWizardOnPage() {
    const reply = await notifyContentScript('TRIGGER_FORM_WIZARD');
    if (reply) {
      window.close();
      return;
    }
    showCannotRun();
  }

  // Modal helpers
  function showModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.remove('hidden');
  }

  function hideModal(id) {
    const m = document.getElementById(id);
    if (m) m.classList.add('hidden');
  }

  document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => {
      hideModal(btn.dataset.close);
    });
  });

  // 4. Comfort Settings Modal Trigger
  if (btnComfortSettings) {
    btnComfortSettings.addEventListener('click', () => {
      loadComfortSettingsUI();
      showModal('modal-comfort');
    });
  }

  // 5. Help Modal Trigger
  if (btnHelp) {
    btnHelp.addEventListener('click', () => {
      loadHelpUI();
      showModal('modal-help');
    });
  }

  // 6. Calm Moment Trigger ("Take a break")
  function loadCalmMomentPopupUI() {
    const title = document.getElementById('modal-calm-title');
    const sub = document.getElementById('txt-calm-sub');
    const breathe = document.getElementById('calm-breathe-anim');
    const doneBtn = document.getElementById('btn-calm-done');
    const helperBtn = document.getElementById('btn-calm-call-helper');

    if (title) title.textContent = SugamI18n.get('calmTitle');
    if (sub) sub.textContent = SugamI18n.get('calmSubtitle');
    if (breathe) breathe.textContent = SugamI18n.get('calmBreathe');
    if (doneBtn) doneBtn.textContent = SugamI18n.get('returnToPage');

    if (helperBtn) {
      const phone = settings.trustedPerson?.phone;
      const name = settings.trustedPerson?.name || SugamI18n.get('calmHelper');
      if (phone && phone !== '1930') {
        helperBtn.style.display = 'flex';
        helperBtn.textContent = SugamI18n.get('calmCallName', { name, phone });
        helperBtn.onclick = () => {
          window.open(`tel:${phone}`);
        };
      } else {
        helperBtn.style.display = 'none';
      }
    }
  }

  if (btnCalmMoment) {
    btnCalmMoment.addEventListener('click', async () => {
      if (await notifyContentScript('TRIGGER_CALM_MOMENT')) {
        setTimeout(() => window.close(), 100);
        return;
      }
      // SUGAM cannot run on this page (for example a browser page): show the quiet screen here
      loadCalmMomentPopupUI();
      showModal('modal-calm');
    });
  }

  document.getElementById('btn-find-way').addEventListener('click', async () => {
    if (await notifyContentScript('OPEN_FIND_WAY'))
      window.close(); // the list is on the page under this popup
    else showCannotRun();
  });

  // 7. Comfort Settings UI Binding
  function loadComfortSettingsUI() {
    const vc = settings.visualComfort || {};
    const textSizeSlider = document.getElementById('range-text-size');
    const textSizeVal = document.getElementById('val-text-size');
    const lineSpacingSlider = document.getElementById('range-line-spacing');
    const lineSpacingVal = document.getElementById('val-line-spacing');

    if (textSizeSlider && textSizeVal) {
      textSizeSlider.value = vc.textSize || 110;
      textSizeVal.textContent = `${textSizeSlider.value}%`;
    }

    if (lineSpacingSlider && lineSpacingVal) {
      lineSpacingSlider.value = vc.lineSpacing || 1.6;
      lineSpacingVal.textContent = lineSpacingSlider.value;
    }

    const chkHidePopups = document.getElementById('chk-hide-popups');
    const chkLeftAlign = document.getElementById('chk-left-align');

    if (chkHidePopups) chkHidePopups.checked = vc.hidePopups !== false;
    if (chkLeftAlign) chkLeftAlign.checked = vc.leftAlign !== false;

    // Theme Radio
    showSiteButton();
    const theme = vc.colorTheme || 'cream';
    const radio = document.querySelector(`input[name="colorTheme"][value="${theme}"]`);
    if (radio) radio.checked = true;
  }

  bindSlider(document.getElementById('range-text-size'), document.getElementById('val-text-size'), '%', (value) => ({
    visualComfort: { enabled: true, textSize: parseInt(value, 10) }
  }));
  bindSlider(
    document.getElementById('range-line-spacing'),
    document.getElementById('val-line-spacing'),
    '',
    (value) => ({
      visualComfort: { enabled: true, lineSpacing: parseFloat(value) }
    })
  );

  document.querySelectorAll('input[name="colorTheme"]').forEach((radio) => {
    radio.addEventListener('change', (e) => save({ visualComfort: { enabled: true, colorTheme: e.target.value } }));
  });

  const chkMap = {
    'chk-hide-popups': 'hidePopups',
    'chk-left-align': 'leftAlign'
  };

  Object.entries(chkMap).forEach(([id, prop]) => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', (e) => save({ visualComfort: { enabled: true, [prop]: e.target.checked } }));
    }
  });

  // Never Run on this Website Toggle
  const btnToggleSite = document.getElementById('btn-toggle-site');
  function showSiteButton() {
    btnToggleSite.textContent = SugamI18n.get(isSiteDisabled() ? 'againOnThisSite' : 'neverOnThisSite');
  }
  if (btnToggleSite) {
    btnToggleSite.addEventListener('click', async () => {
      if (!currentTab?.url) return;
      const isDisabled = await SugamStorage.toggleSiteDisabled(currentTab.url);
      settings = await SugamStorage.getSettings();
      notifyContentScript('TOGGLE_SITE_DISABLED', { isDisabled });
      showSiteButton();
      updatePageNote();
      announce(btnToggleSite.textContent);
    });
  }

  // 8. Help Dialog Binding
  function loadHelpUI() {
    const phone = settings.trustedPerson?.phone || '';
    document.getElementById('txt-trusted-contact').textContent = phone ? t('hePhoneSaved', { phone }) : t('helpNotSet');
    document.getElementById('input-trusted-phone').value = phone;
    showHelpNote('help-note', '');
    showHelpNote('copy-note', '');
  }

  function showHelpNote(id, message) {
    const note = document.getElementById(id);
    note.textContent = message;
    note.hidden = !message;
  }

  document.getElementById('btn-save-phone').addEventListener('click', async () => {
    const phone = document.getElementById('input-trusted-phone').value.trim();
    settings = await SugamStorage.updateSettings({ trustedPerson: { phone } });
    loadHelpUI();
    if (phone) showHelpNote('help-note', t('heSaved'));
  });

  /** @param {(phone: string) => string} linkTo */
  function contactHelper(linkTo) {
    const phone = settings.trustedPerson?.phone;
    if (phone) window.open(linkTo(phone));
    else showHelpNote('help-note', t('heNeedsNumber'));
  }
  document.getElementById('btn-call-helper').addEventListener('click', () => contactHelper((phone) => `tel:${phone}`));
  document
    .getElementById('btn-msg-helper')
    .addEventListener('click', () => contactHelper((phone) => `sms:${phone}?body=${encodeURIComponent(t('heSms'))}`));

  document.getElementById('btn-copy-summary').addEventListener('click', async () => {
    const text = (await notifyContentScript('EXTRACT_PAGE_CONTENT'))?.content?.slice(0, 500);
    if (!text) return showHelpNote('copy-note', t('heNoText'));
    await navigator.clipboard.writeText(`${t('heCopyStart')} (${currentTab.title}):\n"${text}..."`);
    showHelpNote('copy-note', t('heCopied'));
  });

  // "Use SUGAM on every website": asks Chrome for access to all sites. Off by default.
  const chkAllSites = document.getElementById('chk-all-sites');
  if (chkAllSites) {
    chkAllSites.checked = await SugamInjector.hasAllSites();
    chkAllSites.addEventListener('change', async () => {
      if (chkAllSites.checked) {
        chkAllSites.checked = await SugamInjector.requestAllSites();
      } else {
        await SugamInjector.removeAllSites();
      }
    });
  }

  // 9. Gear Buttons for Feature Options
  document.querySelectorAll('.tile-gear-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const tile = btn.closest('.helper-tile');
      const feature = tile?.dataset?.feature;
      if (feature) {
        openFeatureOptionsModal(feature);
      }
    });
  });

  function openFeatureOptionsModal(feature) {
    const body = document.getElementById('modal-fo-body');
    const title = document.getElementById('modal-fo-title');
    if (!body || !title) return;

    if (!settings[feature]) {
      settings[feature] = {};
    }

    const about = {
      stillPage: 'stillAbout',
      dyslexiaFont: 'opFont',
      readingRuler: 'opRuler',
      bionicRead: 'opBionic',
      summariser: 'opQuick',
      readAloud: 'opRead',
      formWizard: 'opForm',
      translate: 'opTranslate',
      moneyPractice: 'opMoney',
      explainWord: 'opWord',
      numbersHelper: 'opNumbers'
    }[feature];
    title.textContent = document.querySelector(`[data-feature="${feature}"] .tile-title`).textContent;

    // Only SUGAM's own words and numbers go into this HTML.
    const workHeaderHtml = `
      <div class="feature-work-card">
        <span class="feature-work-badge">${t('opAbout')}</span>
        <p class="feature-work-desc">${t(about)}</p>
      </div>
    `;

    if (feature === 'stillPage') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" id="chk-still-autosave">
            <span>${SugamI18n.get('stillAutoSave')}</span>
          </label>
        </div>
        <div class="info-callout privacy">${SugamI18n.get('stillSafety')}</div>
      `;
      const chkAutosave = body.querySelector('#chk-still-autosave');
      if (chkAutosave) {
        chkAutosave.checked = settings.stillPage.autoSaveForms !== false;
        chkAutosave.addEventListener('change', async (e) => {
          await save({ stillPage: { autoSaveForms: e.target.checked } });
        });
      }
    } else if (feature === 'dyslexiaFont') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label for="sel-font-family" class="group-label">${t('opFontChoose')}</label>
          <select id="sel-font-family" class="form-control-select">
            <option value="Lexend">${t('opFontLexend')}</option>
            <option value="Atkinson">${t('opFontAtkinson')}</option>
            <option value="OpenDyslexic">${t('opFontDyslexic')}</option>
            <option value="System">${t('opFontSystem')}</option>
          </select>
        </div>
        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" id="chk-font-spacing">
            <span>${t('opFontSpace')}</span>
          </label>
        </div>
        <div class="info-callout">
          ${t('opFontHindi')}
        </div>
      `;
      const sel = body.querySelector('#sel-font-family');
      const chkSpacing = body.querySelector('#chk-font-spacing');
      if (sel) {
        sel.value = settings.dyslexiaFont?.fontFamily || 'Lexend';
        sel.addEventListener('change', async (e) => {
          await save({ dyslexiaFont: { fontFamily: e.target.value } });
        });
      }
      if (chkSpacing) {
        chkSpacing.checked = settings.dyslexiaFont?.applySpacing !== false;
        chkSpacing.addEventListener('change', async (e) => {
          await save({ dyslexiaFont: { applySpacing: e.target.checked } });
        });
      }
    } else if (feature === 'readingRuler') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label for="range-ruler-h" class="range-label">${t('opRulerHeight')} <span id="val-ruler-h">${settings.readingRuler?.height || 70}px</span></label>
          <input type="range" id="range-ruler-h" min="40" max="140" value="${settings.readingRuler?.height || 70}">
        </div>
        <div class="form-group">
          <label for="range-ruler-dim" class="range-label">${t('opRulerDim')} <span id="val-ruler-dim">${Math.round((settings.readingRuler?.dimmingStrength || 0.45) * 100)}%</span></label>
          <input type="range" id="range-ruler-dim" min="10" max="80" value="${Math.round((settings.readingRuler?.dimmingStrength || 0.45) * 100)}">
        </div>
        <div class="form-group">
          <label for="sel-ruler-tint" class="group-label">${t('opRulerColour')}</label>
          <select id="sel-ruler-tint" class="form-control-select">
            <option value="rgba(231, 221, 240, 0.45)">${t('opLilac')}</option>
            <option value="rgba(255, 249, 196, 0.45)">${t('opYellow')}</option>
            <option value="rgba(227, 242, 253, 0.45)">${t('opBlue')}</option>
            <option value="rgba(234, 243, 237, 0.45)">${t('opGreen')}</option>
          </select>
        </div>
      `;
      const rangeH = body.querySelector('#range-ruler-h');
      const rangeDim = body.querySelector('#range-ruler-dim');
      const selTint = body.querySelector('#sel-ruler-tint');

      bindSlider(rangeH, body.querySelector('#val-ruler-h'), 'px', (value) => ({
        readingRuler: { height: parseInt(value, 10) }
      }));
      bindSlider(rangeDim, body.querySelector('#val-ruler-dim'), '%', (value) => ({
        readingRuler: { dimmingStrength: parseInt(value, 10) / 100 }
      }));
      if (selTint) {
        selTint.value = settings.readingRuler.tintColor;
        if (!selTint.value) selTint.value = 'rgba(234, 243, 237, 0.45)'; // an older green
        selTint.addEventListener('change', async (e) => {
          await save({ readingRuler: { tintColor: e.target.value } });
        });
      }
    } else if (feature === 'bionicRead') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label for="sel-bionic-strength" class="group-label">${t('opBionicHow')}</label>
          <select id="sel-bionic-strength" class="form-control-select">
            <option value="light">${t('opLight')}</option>
            <option value="medium">${t('opMedium')}</option>
            <option value="strong">${t('opStrong')}</option>
          </select>
        </div>
      `;
      const selStrength = body.querySelector('#sel-bionic-strength');
      if (selStrength) {
        selStrength.value = settings.bionicRead?.strength || 'medium';
        selStrength.addEventListener('change', async (e) => {
          await save({ bionicRead: { strength: e.target.value } });
        });
      }
    } else if (feature === 'summariser') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="info-callout privacy" style="margin-top: 6px;">
          ${t('opQuickPrivate')}
        </div>
        <button class="btn-modal-action" id="btn-open-sidepanel">
          ${t('opQuickOpen')}
        </button>
      `;
      const btnSidepanel = body.querySelector('#btn-open-sidepanel');
      if (btnSidepanel) {
        btnSidepanel.addEventListener('click', async () => {
          if (chrome.sidePanel?.open && currentTab?.id) {
            chrome.sidePanel.open({ tabId: currentTab.id }).catch(() => {});
          }
          // The panel is open, so Quick read shows as on (and its tile can turn it off).
          await SugamStorage.updateSettings({ summariser: { enabled: true } });
          window.close();
        });
      }
    } else if (feature === 'readAloud') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label for="select-read-rate" class="range-label">${t('opSpeed')}</label>
          <select id="select-read-rate" class="form-control-select">
            <option value="0.6">${t('opSlow')}</option>
            <option value="0.9">${t('opNormal')}</option>
            <option value="1.6">${t('opFast')}</option>
          </select>
        </div>
        <div class="form-group">
          <label for="range-read-pitch" class="range-label">${t('opPitch')} <span id="val-read-pitch">${settings.readAloud?.pitch || 1.0}</span></label>
          <input type="range" id="range-read-pitch" min="0.8" max="1.2" step="0.05" value="${settings.readAloud?.pitch || 1.0}">
        </div>
        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" id="chk-read-rupees">
            <span>${t('opReadWords')}</span>
          </label>
        </div>
        <button class="btn-modal-action" id="btn-trigger-speech">
          ${t('opReadNow')}
        </button>
      `;
      const selectRate = body.querySelector('#select-read-rate');
      const rangePitch = body.querySelector('#range-read-pitch');
      const chkRupees = body.querySelector('#chk-read-rupees');
      const btnSpeech = body.querySelector('#btn-trigger-speech');

      if (selectRate) {
        const rate = settings.readAloud?.rate || 0.9;
        selectRate.value = rate < 0.8 ? '0.6' : rate > 1.25 ? '1.6' : '0.9';
        selectRate.addEventListener('change', async (e) => {
          await save({ readAloud: { rate: parseFloat(e.target.value) } });
        });
      }
      bindSlider(rangePitch, body.querySelector('#val-read-pitch'), '', (value) => ({
        readAloud: { pitch: parseFloat(value) }
      }));
      if (chkRupees) {
        chkRupees.checked = settings.readAloud?.readAmountsInWords !== false;
        chkRupees.addEventListener('change', async (e) => {
          await save({ readAloud: { readAmountsInWords: e.target.checked } });
        });
      }
      if (btnSpeech) {
        btnSpeech.addEventListener('click', async () => {
          startReading();
        });
      }
    } else if (feature === 'formWizard') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" id="chk-wizard-button">
            <span>${t('opFormButton')}</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="chk-wizard-speak">
            <span>${t('opFormSpeak')}</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="chk-wizard-chunk">
            <span>${t('opFormSpaces')}</span>
          </label>
        </div>
        <button class="btn-modal-action" id="btn-launch-wz-direct">
          ${t('opFormOpen')}
        </button>
        <div class="info-callout privacy">
          ${t('opFormSafe')}
        </div>
      `;
      const chkSpeak = body.querySelector('#chk-wizard-speak');
      const chkChunk = body.querySelector('#chk-wizard-chunk');
      const btnWz = body.querySelector('#btn-launch-wz-direct');

      const chkButton = document.getElementById('chk-wizard-button');
      if (chkButton) {
        chkButton.checked = Boolean(settings.formWizard?.enabled);
        chkButton.addEventListener('change', async (e) => {
          await save({ formWizard: { enabled: e.target.checked } });
          updateTilesUI();
        });
      }
      if (chkSpeak) {
        chkSpeak.checked = Boolean(settings.formWizard?.speakQuestions);
        chkSpeak.addEventListener('change', async (e) => {
          await save({ formWizard: { speakQuestions: e.target.checked } });
        });
      }
      if (chkChunk) {
        chkChunk.checked = settings.formWizard?.chunkNumbers !== false;
        chkChunk.addEventListener('change', async (e) => {
          await save({ formWizard: { chunkNumbers: e.target.checked } });
        });
      }
      if (btnWz) {
        btnWz.addEventListener('click', openFormWizardOnPage);
      }
    } else if (feature === 'translate') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label for="sel-target-lang" class="group-label">${t('opTranslateTo')}</label>
          <select id="sel-target-lang" class="form-control-select">
            <option value="hi">हिन्दी (Hindi)</option>
            <option value="en">English</option>
          </select>
        </div>
        <div class="info-callout warning">
          ${t('disclaimerTranslation')}
        </div>
      `;
      const selTarget = body.querySelector('#sel-target-lang');

      if (selTarget) {
        selTarget.value = settings.translate?.targetLanguage || 'hi';
        selTarget.addEventListener('change', async (e) => {
          const change = { targetLanguage: e.target.value };
          if (settings.translate.enabled && !(await prepareTranslation(e.target.value))) change.enabled = false;
          await save({ translate: change });
          updateTilesUI();
        });
      }
    } else if (feature === 'moneyPractice') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="info-callout warning">
          ${t('opMoneyRule')}
        </div>
        <button class="btn-modal-action" id="btn-launch-sandbox">
          ${t('opMoneyOpen')}
        </button>
      `;
      const btnSandbox = body.querySelector('#btn-launch-sandbox');

      if (btnSandbox) {
        btnSandbox.addEventListener('click', () => {
          chrome.tabs.create({ url: chrome.runtime.getURL('sandbox/index.html') });
          window.close();
        });
      }
    } else if (feature === 'explainWord') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label for="sel-explain-lang" class="group-label">${t('opWordLanguage')}</label>
          <select id="sel-explain-lang" class="form-control-select">
            <option value="match">${t('opWordSame')}</option>
            <option value="simple-en">${t('opWordEnglish')}</option>
          </select>
        </div>
      `;
      const selExplainLang = body.querySelector('#sel-explain-lang');
      if (selExplainLang) {
        selExplainLang.value = settings.explainWord?.lang || 'match';
        selExplainLang.addEventListener('change', async (e) => {
          await save({ explainWord: { lang: e.target.value } });
        });
      }
    } else if (feature === 'numbersHelper') {
      body.innerHTML = `
        ${workHeaderHtml}
        <div class="form-group">
          <label class="checkbox-row">
            <input type="checkbox" id="chk-num-words">
            <span>${t('opNumbersWords')}</span>
          </label>
          <label class="checkbox-row">
            <input type="checkbox" id="chk-num-chunks">
            <span>${t('opNumbersGroups')}</span>
          </label>
        </div>
      `;
      const chkWords = body.querySelector('#chk-num-words');
      const chkChunks = body.querySelector('#chk-num-chunks');

      if (chkWords) {
        chkWords.checked = settings.numbersHelper?.showWords !== false;
        chkWords.addEventListener('change', async (e) => {
          await save({ numbersHelper: { showWords: e.target.checked } });
        });
      }
      if (chkChunks) {
        chkChunks.checked = settings.numbersHelper?.chunkDigits !== false;
        chkChunks.addEventListener('change', async (e) => {
          await save({ numbersHelper: { chunkDigits: e.target.checked } });
        });
      }
    }

    showModal('modal-feature-options');
  }
});
