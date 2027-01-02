/**
 * SUGAM - Content Script Engine
 * Core: settings, messages, master switch, shadow host, apply/teardown of all helpers.
 * Each helper's own code is in content/features/; page-safety helpers are in content/page-safety.js.
 * Implements all page helpers conforming to WCAG 2.2 AA and W3C COGA.
 * Strict Non-Negotiables:
 * 1. Master switch completely removes all injected nodes and styles with ZERO DOM residue.
 * 2. Sensitive fields (passwords, OTPs, PINs, cards) are NEVER read, copied, stored, or sent.
 * 3. SUGAM never submits forms or moves money.
 */

(function () {
  'use strict';

  // Prevent multiple injections
  if (window.__SUGAM_CONTENT_INITIALIZED__) return;
  window.__SUGAM_CONTENT_INITIALIZED__ = true;

  // SUGAM Engine State
  const SugamEngine = {
    settings: null,
    isReplaced: false, // true in a copy left behind by an update, once the new copy has started
    isMasterOn: false,
    isSiteDisabled: false,
    activeHelpers: new Set(),
    shadowHost: null,
    shadowRoot: null,
    bionicRecords: [], // { wrapper, original } pairs so Bionic Read can be undone losslessly
    reader: null, // Read aloud, while it reads
    readingRulerElem: null,
    calmOverlayElem: null,
    countdownInterval: null,
    hiddenDistractions: [],

    async init() {
      this.takeOver();
      // Remember whether the site itself set these, so teardown can leave <html> exactly as it was.
      this.siteHadHtmlClass = document.documentElement.hasAttribute('class');
      this.siteHadHtmlStyle = document.documentElement.hasAttribute('style');

      // Check if site is disabled in sync storage
      const res = await this.getStorageData(['sugamSettings']);
      this.settings = res?.sugamSettings || {};
      SugamI18n.setLanguage(this.settings.language || 'en');

      const host = window.location.hostname;
      if (this.settings.disabledSites && this.settings.disabledSites.includes(host)) {
        this.isSiteDisabled = true;
      }

      this.isMasterOn = this.settings.masterSwitch !== false && !this.isSiteDisabled;

      // Listen for messages from popup or background
      chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
        this.handleMessage(message, sendResponse);
        return true; // asynchronous reply
      });

      // Keyboard shortcuts
      window.addEventListener('keydown', (e) => {
        if (this.isReplaced) return;
        // Alt+Shift+S: Master Switch Toggle
        if (e.altKey && e.shiftKey && (e.key === 'S' || e.key === 's')) {
          e.preventDefault();
          this.toggleMasterSwitch();
        }
        // Alt+Shift+M: Take a break (quiet screen)
        if (e.altKey && e.shiftKey && (e.key === 'M' || e.key === 'm')) {
          e.preventDefault();
          this.triggerCalmMoment();
        }
        // Esc: Close reading ruler, calm screen, or explain-word card
        if (e.key === 'Escape') {
          if (this.calmOverlayElem) this.dismissCalmMoment();
          if (this.readingRulerElem) this.teardownRuler();
          if (this.explainCardElem) this.dismissWordExplanation();
          if (this.isReading()) this.teardownReadAloud();
          this.closeVoiceCard();
          this.escapeWay();
          this.removeWayBar();
        }
      });

      this.watchVoiceSetting();
      // Another tab or the popup changed a setting: this tab must not later work from its old copy.
      chrome.storage.onChanged.addListener((changes, area) => {
        const next = area === 'sync' && changes.sugamSettings?.newValue;
        if (next) this.settings = next;
      });

      // Apply initial state if master switch is ON
      if (this.isMasterOn) {
        this.applyAllHelpers();
      }
    },

    /**
     * After an update, Chrome leaves the old copy of SUGAM in pages that were open: its buttons stay but do
     * nothing. The new copy asks the old one to clean up. Only a copy that Chrome has cut off listens.
     */
    takeOver() {
      document.dispatchEvent(new CustomEvent('sugam-replaced'));
      document.addEventListener('sugam-replaced', () => {
        if (this.isReplaced || chrome.runtime?.id) return;
        this.isReplaced = true;
        this.isMasterOn = false;
        try {
          this.teardownAllHelpers();
        } finally {
          this.shadowHost?.remove();
        }
      });
    },

    getStorageData(keys) {
      return new Promise((resolve) => {
        try {
          chrome.storage.sync.get(keys, resolve);
        } catch {
          resolve({});
        }
      });
    },

    /** Saves one setting. The rest is read first, because another tab or the popup may have changed it. */
    async saveSetting(key, value) {
      try {
        const saved = (await this.getStorageData(['sugamSettings']))?.sugamSettings || this.settings;
        await chrome.storage.sync.set({ sugamSettings: { ...saved, [key]: value } });
      } catch (e) {
        console.warn('Storage sync failed', e);
      }
    },

    handleMessage(msg, sendResponse) {
      if (!msg || !msg.action) return;

      switch (msg.action) {
        case 'TOGGLE_MASTER_SWITCH':
          this.toggleMasterSwitch(msg.value);
          sendResponse({ success: true, isMasterOn: this.isMasterOn });
          break;

        case 'SETTINGS_UPDATED':
          this.settings = msg.settings;
          SugamI18n.setLanguage(this.settings.language || 'en');
          if (this.isMasterOn) {
            // A settings update must not cut off the reading.
            const keepSpeech = this.isReading();
            // Nor may it close a Form Wizard the person is using and lose their place in it.
            const keepWizard = !!this.wizardModalElem;
            // Nor may it set the page moving again.
            const keepStill = !!(this.still || this.countdownInterval) && !!this.settings.stillPage?.enabled;
            // Nor may it close the card of the Speak button.
            const keepVoice = !!this.voiceCard;
            this.teardownAllHelpers({ keepSpeech, keepWizard, keepStill, keepVoice });
            this.applyAllHelpers();
          }
          sendResponse({ success: true });
          break;

        case 'TRIGGER_CALM_MOMENT':
          this.triggerCalmMoment();
          sendResponse({ success: true });
          break;

        case 'OPEN_FIND_WAY':
          this.openFindWay();
          sendResponse({ success: true });
          break;

        case 'START_VOICE':
          this.startVoice();
          sendResponse({ success: true });
          break;

        case 'TRIGGER_READ_ALOUD':
          this.startReadAloud(msg.mode).then(sendResponse);
          break;

        case 'STOP_READ_ALOUD':
          this.teardownReadAloud();
          sendResponse({ reading: false });
          break;

        case 'TRANSLATE_STATUS':
          this.translateStatus().then(sendResponse);
          break;

        case 'READ_ALOUD_STATUS':
          sendResponse({ reading: this.isReading() });
          break;

        case 'TRIGGER_FORM_WIZARD':
          this.openFormWizard();
          sendResponse({ success: true });
          break;

        case 'EXTRACT_PAGE_CONTENT':
          sendResponse({
            content: this.extractMainContent(),
            isSensitive: isPageSensitive()
          });
          break;

        case 'TOGGLE_SITE_DISABLED':
          this.setSiteDisabled(msg.isDisabled);
          sendResponse({ isSiteDisabled: this.isSiteDisabled });
          break;

        default:
          sendResponse({ received: true });
      }
    },

    /**
     * MASTER SWITCH:
     * One tap undoes all changes with ZERO DOM residue.
     * Tapping again restores previous state.
     */
    toggleMasterSwitch(forceValue) {
      const nextState = typeof forceValue === 'boolean' ? forceValue : !this.isMasterOn;
      this.isMasterOn = nextState;
      this.settings.masterSwitch = nextState;
      this.saveSetting('masterSwitch', nextState);

      if (this.isMasterOn) {
        this.applyAllHelpers();
        this.announceToScreenReader('SUGAM helpers turned on');
      } else {
        this.teardownAllHelpers();
        this.announceToScreenReader('SUGAM helpers off');
        // The announcement needs a live region, so keep the host just long enough for it to be
        // spoken, then remove it so SUGAM leaves nothing behind on the page.
        setTimeout(() => this.releaseShadowHost(), 2500);
      }
    },

    /** With SUGAM off, nothing of it may stay on the page, except what the person has opened meanwhile. */
    releaseShadowHost() {
      const isUsed =
        this.wizardModalElem ||
        this.explainCardElem ||
        this.voiceCard ||
        this.reader ||
        this.calmOverlayElem ||
        this.wayCard ||
        this.wayDot ||
        this.wayBarElem;
      if (this.isMasterOn || isUsed || !this.shadowHost) return;
      this.shadowHost.remove();
      this.shadowHost = null;
      this.shadowRoot = null;
    },

    /** The popup has already saved the choice. */
    setSiteDisabled(isDisabled) {
      this.isSiteDisabled = isDisabled;
      this.isMasterOn = !isDisabled && this.settings.masterSwitch !== false;

      if (this.isSiteDisabled) {
        this.teardownAllHelpers();
        this.announceToScreenReader('SUGAM disabled for this site');
      } else if (this.isMasterOn) {
        this.applyAllHelpers();
        this.announceToScreenReader('SUGAM re-enabled for this site');
      }
    },

    /**
     * Initializes the Shadow DOM container for all SUGAM UI overlays
     * so page styles cannot conflict with SUGAM.
     */
    ensureShadowHost() {
      const parent = document.body || document.documentElement;
      if (this.shadowHost && parent && parent.contains(this.shadowHost)) {
        return this.shadowRoot;
      }
      this.shadowHost = document.createElement('div');
      this.shadowHost.id = 'sugam-root';
      this.shadowHost.style.position = 'fixed';
      this.shadowHost.style.top = '0';
      this.shadowHost.style.left = '0';
      this.shadowHost.style.width = '100vw';
      this.shadowHost.style.height = '100vh';
      this.shadowHost.style.zIndex = '2147483647'; // Max z-index
      this.shadowHost.style.pointerEvents = 'none';

      this.shadowRoot = this.shadowHost.attachShadow({ mode: 'open' });

      // Inject base styles into shadow root
      const style = document.createElement('style');
      style.textContent = `
        * { box-sizing: border-box; font-family: "SUGAM Lexend", Lexend, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        .pointer-all { pointer-events: auto; }
        .sugam-floating-badge {
          position: fixed;
          bottom: 24px;
          right: 24px;
          background-color: #1E5A3E;
          color: #FAF9F6;
          padding: 10px 16px;
          border-radius: 999px;
          font-size: 14px;
          font-weight: 600;
          box-shadow: 0 4px 16px rgba(0,0,0,0.25);
          display: flex;
          align-items: center;
          gap: 12px;
          pointer-events: auto;
          cursor: pointer;
          border: 2px solid #FAF9F6;
          transition: transform 0.15s ease;
          z-index: 2147483645;
        }
        .sugam-floating-badge:hover, .sugam-floating-badge:focus-visible {
          transform: translateY(-2px);
          outline: 3px solid #FAF9F6;
          outline-offset: 2px;
        }
        .sugam-badge-btn {
          background-color: #EAF3ED;
          color: #1E5A3E;
          border: none;
          padding: 4px 12px;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }
        .sugam-badge-btn:hover { background-color: #FFFFFF; }

        /* Read aloud: Pause and Stop, or a short note */
        .sugam-read-bar {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          max-width: min(440px, calc(100vw - 32px));
          background-color: #1E5A3E;
          color: #FAF9F6;
          padding: 10px 14px;
          border-radius: 18px;
          border: 2px solid #FAF9F6;
          font-size: 15px;
          line-height: 1.5;
          box-shadow: 0 4px 16px rgba(0,0,0,0.25);
          display: flex;
          gap: 10px;
          z-index: 2147483646;
        }
        .sugam-read-btn {
          background-color: #EAF3ED;
          color: #1E5A3E;
          border: none;
          min-width: 96px;
          min-height: 44px;
          padding: 8px 18px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
        }
        .sugam-read-btn:hover { background-color: #FFFFFF; }
        .sugam-read-btn:focus-visible { outline: 3px solid #FAF9F6; outline-offset: 2px; }

        /* Floating Form Wizard Launcher Pill (Bottom Left) */
        .sugam-floating-wizard-pill {
          position: fixed;
          bottom: 24px;
          left: 24px;
          background-color: #1E5A3E;
          color: #FAF9F6;
          padding: 12px 20px;
          border-radius: 999px;
          font-size: 15px;
          font-weight: 700;
          box-shadow: 0 6px 20px rgba(0,0,0,0.3);
          display: flex;
          align-items: center;
          gap: 10px;
          pointer-events: auto;
          cursor: pointer;
          border: 2.5px solid #FAF9F6;
          transition: transform 0.15s ease, background-color 0.15s ease;
          z-index: 2147483645;
        }
        .sugam-floating-wizard-pill:hover, .sugam-floating-wizard-pill:focus-visible {
          transform: translateY(-2px);
          background-color: #164530;
          outline: 3px solid #FAF9F6;
          outline-offset: 2px;
        }
      `;
      this.shadowRoot.appendChild(style);

      (parent || document.documentElement).appendChild(this.shadowHost);
      return this.shadowRoot;
    },

    /**
     * Applies all active helpers based on settings.
     */
    applyAllHelpers() {
      if (!this.isMasterOn || this.isSiteDisabled) return;

      document.documentElement.classList.add('sugam-active');

      // 4.1 Visual Comfort
      if (this.settings.visualComfort?.enabled) {
        this.applyVisualComfort(this.settings.visualComfort);
      }

      // 4.4 Dyslexia Font
      if (this.settings.dyslexiaFont?.enabled) {
        this.applyDyslexiaFont(this.settings.dyslexiaFont);
      }

      // 4.5 Reading Ruler
      if (this.settings.readingRuler?.enabled) {
        this.setupRuler(this.settings.readingRuler);
      }

      // 4.6 Bionic Read (not with Translate: the translator would get only the second half of each word)
      if (this.settings.bionicRead?.enabled && !this.settings.translate?.enabled) {
        this.applyBionicRead(this.settings.bionicRead.strength);
      }

      // 4.3 Stop the movement (also explains ticking clocks and keeps form drafts)
      if (this.settings.stillPage?.enabled) {
        this.setupStillPage();
        this.setupCookieBanner();
      }

      // 5.5 Explain this word (selection listener)
      if (this.settings.explainWord?.enabled) {
        this.setupWordExplanation();
      }

      // 4.9 Form Wizard Launcher (if enabled and forms exist)
      if (this.settings.formWizard?.enabled) {
        this.setupFormWizardLauncher();
      }

      // 5.6 Numbers Helper
      if (this.settings.numbersHelper?.enabled) {
        this.setupNumbersHelper(this.settings.numbersHelper);
      }

      // 4.10 Translate the page in place (Hindi or English)
      if (this.settings.translate?.enabled) {
        this.setupTranslatePage(this.settings.translate);
      }

      // Speak button
      if (this.settings.voice?.enabled) {
        this.setupVoiceButton();
      }

      // Find my way: the first press of Tab, and "You were here"
      this.setupFindWay();

      // Render floating "SUGAM is on: Turn off" badge
      this.renderFloatingBadge();
    },

    /**
     * Complete teardown: Leaves ZERO trace in DOM or styles.
     */
    teardownAllHelpers({ keepSpeech = false, keepWizard = false, keepStill = false, keepVoice = false } = {}) {
      // Remove class from html
      document.documentElement.classList.remove(
        'sugam-active',
        'sugam-spacing',
        'sugam-font',
        'sugam-colours',
        'sugam-text-scaled',
        'sugam-left-align',
        'sugam-limit-width',
        'sugam-enhanced-links',
        'sugam-hide-popups',
        'sugam-theme-cream',
        'sugam-theme-blue',
        'sugam-theme-grey'
      );

      // Reset CSS custom variables
      document.documentElement.style.removeProperty('--sugam-font-family');
      document.documentElement.style.removeProperty('--sugam-font-size-scale');
      document.documentElement.style.removeProperty('--sugam-line-height');
      document.documentElement.style.removeProperty('--sugam-letter-spacing');
      document.documentElement.style.removeProperty('--sugam-word-spacing');
      document.documentElement.style.removeProperty('--sugam-max-width');
      // Removing SUGAM's classes and variables can leave empty class="" / style="" behind.
      const html = document.documentElement;
      if (!this.siteHadHtmlClass && !html.getAttribute('class')) html.removeAttribute('class');
      if (!this.siteHadHtmlStyle && !html.getAttribute('style')) html.removeAttribute('style');

      // Teardown Reading Ruler
      this.teardownRuler();

      // Teardown Bionic reading (restore original DOM text)
      this.teardownBionicRead();

      // Teardown Speech synthesis (unless the reading is still wanted)
      if (!keepSpeech) this.teardownReadAloud();

      // Let the page move again and uncover its clocks
      if (!keepStill) {
        const wasOn = !!(this.still || this.countdownInterval);
        this.teardownStillPage();
        this.teardownTimerDetection();
        this.teardownCookieBanner();
        this.putBack = {};
        if (wasOn && this.needsRefresh) this.offerRefresh();
      }

      // Restore hidden distractions
      this.restoreHiddenDistractions();

      // Teardown Form Wizard & launcher
      this.teardownFormWizard({ keepWizard });

      // Teardown Numbers Helper
      this.teardownNumbersHelper();

      // Teardown Translate (puts the original words back)
      this.teardownTranslatePage();

      // Teardown Explain This Word
      this.teardownWordExplanation();

      this.teardownVoice({ keepVoice });
      this.teardownFindWay();

      // Remove Calm overlay if open
      this.dismissCalmMoment();

      // Completely remove shadow root container from page (unless something that is kept lives in it)
      if (this.shadowHost && !keepWizard && !keepStill && !keepSpeech && !keepVoice) {
        this.shadowHost.remove();
        this.shadowHost = null;
        this.shadowRoot = null;
      }
    },

    /**
     * Floating "SUGAM is on: Turn off" badge
     */
    renderFloatingBadge() {
      const shadow = this.ensureShadowHost();
      if (shadow.querySelector('#sugam-float-pill')) return;

      const badge = document.createElement('div');
      badge.id = 'sugam-float-pill';
      badge.className = 'sugam-floating-badge pointer-all';
      badge.setAttribute('role', 'status');
      badge.innerHTML = `
        <span>SUGAM is on</span>
        <button class="sugam-badge-btn" id="sugam-float-turnoff">Turn off</button>
      `;

      shadow.appendChild(badge);

      badge.querySelector('#sugam-float-turnoff').addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleMasterSwitch(false);
      });
    },

    // The text a person came to read: no site title, menus, toolbars, side boxes or footers.
    extractMainContent() {
      return SugamMainContent.extract(document, { maxChars: 10000 });
    },

    announceToScreenReader(message) {
      const shadow = this.ensureShadowHost();
      let live = shadow.querySelector('#sugam-live-announcer');
      if (!live) {
        live = document.createElement('div');
        live.id = 'sugam-live-announcer';
        live.setAttribute('aria-live', 'polite');
        live.style.cssText = 'position:absolute; width:1px; height:1px; clip:rect(0,0,0,0); overflow:hidden;';
        shadow.appendChild(live);
      }
      live.textContent = message;
    }
  };

  // Feature methods live in content/features/*.js (loaded before this file); mix them in.
  Object.values(globalThis.SugamFeatures || {}).forEach((feature) => Object.assign(SugamEngine, feature));

  // Start engine
  SugamEngine.init();
})();
