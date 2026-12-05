/**
 * SUGAM - Take Your Time: timer detection, calm moment and form drafts (4.3)
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.takeYourTime = {
  /**
   * 4.3 Take Your Time (Timer Freeze & Calm Button)
   */
  setupTimerDetection(options) {
    this.teardownTimerDetection();

    // Level 1: Detect visible timers
    this.countdownInterval = setInterval(() => {
      this.scanForTimers();
    }, 1000);
    this.scanForTimers();

    // Form auto-save (non-sensitive fields only)
    if (options.autoSaveForms && !isPageSensitive()) {
      this.setupFormAutoDraft();
    }

    // Level 2: Opt-in client-side timer pause for non-financial pages
    if (options.level === 2 && !isPageSensitive()) {
      this.injectLevel2TimerPause();
    }
  },

  scanForTimers() {
    if (isPageSensitive()) return; // Never intervene on financial timers

    const countdown = this.findCountdown();

    if (!countdown) {
      // The timer was removed from the page: do not leave a stale banner behind.
      if (this.timerBannerElem) {
        this.timerBannerElem.remove();
        this.timerBannerElem = null;
        this.timerBannerKey = null;
      }
      this.timerSourceElem = null;
      return;
    }

    this.timerSourceElem = countdown.element;
    if (this.timerBannerElem) {
      this.updateTimerBanner(countdown);
    } else {
      this.renderTimerBanner(countdown);
    }
  },

  /**
   * Finds the countdown on the page. Sites re-draw and reset their clocks, so the answer is looked up
   * again on every scan. The element used last time is tried first, so the banner keeps following the
   * same clock instead of jumping to another time-like text (for example a list of preset times).
   */
  findCountdown() {
    const read = (el) => {
      if (this.isMediaOrAdClock(el)) return null;
      const parsed = SugamTimerParse.parse(el.textContent || '');
      return parsed ? { ...parsed, element: el } : null;
    };

    if (this.timerSourceElem && this.timerSourceElem.isConnected) {
      const same = read(this.timerSourceElem);
      if (same) return same;
    }

    const timerElems = document.querySelectorAll(
      '[role="timer"], [class*="countdown" i], [id*="countdown" i], [class*="timer" i], [id*="timer" i], ' +
        '[data-testid*="countdown" i], [data-testid*="timer" i], [aria-label*="countdown" i], [aria-label*="time left" i]'
    );
    for (const el of timerElems) {
      const found = read(el);
      if (found) return found;
    }

    return this.findTickingClock(read);
  },

  /** Video players and ads count down too ("Advertisement: 0:14", "Skip in 0:05"): never a deadline. */
  isMediaOrAdClock(el) {
    if (/advert|sponsor|\bads?\b|skip/i.test(el.textContent || '')) return true;
    return !!el.closest(
      'video, audio, [class*="player" i], [id*="player" i], [class*="vjs-" i], [class*="jw-" i], ' +
        '[class*="ad-" i], [id*="ad-" i], [class*="ads" i], [id*="ads" i], [class*="advert" i], [id*="advert" i]'
    );
  },

  /**
   * Many sites name their clock something else ("lbl-time", "deal-clock"...). As a last resort, look at
   * every short piece of text that reads like a clock, and accept one only after seeing it count down
   * between two scans. A fixed time such as "5:00 PM" or a list of preset times never counts down.
   */
  findTickingClock(read) {
    const previous = this._clockReadings || new WeakMap();
    const next = new WeakMap();
    const seen = new Set();
    let ticking = null;

    const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (/\d/.test(node.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP)
    });
    let visited = 0;
    for (let node = walker.nextNode(); node && visited < 3000; node = walker.nextNode(), visited++) {
      // The clock may be split over a few boxes, so try the text's element and up to three parents.
      let el = node.parentElement;
      for (let depth = 0; el && depth < 4; depth++, el = el.parentElement) {
        if (seen.has(el)) break;
        seen.add(el);
        const text = el.textContent || '';
        if (text.length > 80) break;
        if (this.isMediaOrAdClock(el)) break;
        const found = read(el);
        if (!found) continue;
        next.set(el, found.totalSeconds);
        const before = previous.get(el);
        if (!ticking && before !== undefined && found.totalSeconds < before && before - found.totalSeconds <= 5) {
          ticking = found;
        }
      }
    }
    this._clockReadings = next;
    return ticking;
  },

  /** Keeps the banner text in step with the clock on the page. Only touches the DOM when the wording changes. */
  updateTimerBanner(countdown) {
    const timeLeft = SugamTimerParse.describe(countdown);
    const key = timeLeft.key + JSON.stringify(timeLeft.values);
    if (key === this.timerBannerKey) return;
    const textElem = this.timerBannerElem.querySelector('#sugam-timer-text');
    if (textElem) textElem.innerHTML = t(timeLeft.key, timeLeft.values);
    this.timerBannerKey = key;
  },

  renderTimerBanner(countdown) {
    const shadow = this.ensureShadowHost();
    const timeLeft = SugamTimerParse.describe(countdown);
    const banner = document.createElement('div');
    banner.className = 'sugam-timer-banner pointer-all';
    banner.innerHTML = `
      <style>
        .sugam-timer-banner {
          position: fixed;
          top: 16px;
          right: 16px;
          background-color: #FAF8F5;
          color: #29252D;
          border: 2px solid #59366E;
          border-radius: 12px;
          padding: 14px 18px;
          box-shadow: 0 4px 16px rgba(0,0,0,0.18);
          max-width: 320px;
          z-index: 2147483645;
          font-size: 14px;
          line-height: 1.5;
        }
        .sugam-tb-title { font-weight: 700; color: #59366E; display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
        .sugam-tb-btn {
          margin-top: 8px;
          background-color: #59366E;
          color: #FAF8F5;
          border: none;
          padding: 6px 14px;
          border-radius: 6px;
          font-weight: 600;
          cursor: pointer;
        }
      </style>
      <div class="sugam-tb-title">
        <span>⏳</span> ${t('tileTimer')}
      </div>
      <div id="sugam-timer-text">${t(timeLeft.key, timeLeft.values)}</div>
      <button class="sugam-tb-btn" id="sugam-calm-btn">${t('iNeedAMoment')}</button>
    `;

    shadow.appendChild(banner);
    this.timerBannerElem = banner;
    this.timerBannerKey = timeLeft.key + JSON.stringify(timeLeft.values);

    banner.querySelector('#sugam-calm-btn').addEventListener('click', () => {
      this.triggerCalmMoment();
    });
  },

  injectLevel2TimerPause() {
    try {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('content/timer-pause-mainworld.js');
      script.id = 'sugam-timer-script';
      (document.head || document.documentElement).appendChild(script);
      window.postMessage({ source: 'SUGAM_CONTENT_SCRIPT', action: 'PAUSE_TIMERS' }, '*');
    } catch (e) {
      console.warn('Main world pause failed', e);
    }
  },

  teardownTimerDetection() {
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
      this.countdownInterval = null;
    }
    if (this.timerBannerElem) {
      this.timerBannerElem.remove();
      this.timerBannerElem = null;
    }
    this.timerBannerKey = null;
    this.timerSourceElem = null;
    this._clockReadings = null;
    window.postMessage({ source: 'SUGAM_CONTENT_SCRIPT', action: 'RESTORE_NATIVE_TIMERS' }, '*');
    const script = document.getElementById('sugam-timer-script');
    if (script) script.remove();
  },

  /**
   * Calm Moment: "I need a moment" full-page reassurance
   */
  triggerCalmMoment() {
    if (this.calmOverlayElem && this.calmOverlayElem.isConnected) return;
    if (this.calmOverlayElem) {
      this.calmOverlayElem.remove();
      this.calmOverlayElem = null;
    }

    const shadow = this.ensureShadowHost();
    const overlay = document.createElement('div');
    overlay.className = 'sugam-calm-overlay pointer-all';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', t('calmLabel'));

    const trustedName = this.settings?.trustedPerson?.name || t('calmHelper');
    const trustedPhone = this.settings?.trustedPerson?.phone || '1930';

    overlay.innerHTML = `
      <style>
        .sugam-calm-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(41, 37, 45, 0.88);
          backdrop-filter: blur(8px);
          z-index: 2147483647;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #FAF8F5;
          padding: 24px;
          pointer-events: auto;
        }
        .sugam-calm-card {
          background: #FAF8F5;
          color: #29252D;
          border-radius: 20px;
          padding: 36px 32px;
          max-width: 520px;
          width: 100%;
          text-align: center;
          box-shadow: 0 10px 40px rgba(0,0,0,0.4);
          border: 3px solid #59366E;
        }
        .sugam-calm-title {
          font-size: 26px;
          font-weight: 800;
          color: #59366E;
          margin-bottom: 8px;
        }
        .sugam-calm-sub {
          font-size: 18px;
          margin-bottom: 24px;
          line-height: 1.5;
          color: #29252D;
        }
        .sugam-breathing-circle {
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: #E7DDF0;
          border: 4px solid #59366E;
          margin: 0 auto 20px auto;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: 700;
          color: #59366E;
          animation: sugamBreathe 8s ease-in-out infinite;
        }
        @keyframes sugamBreathe {
          0%, 100% { transform: scale(0.9); }
          50% { transform: scale(1.15); background: #F3EDF7; }
        }
        @media (prefers-reduced-motion: reduce) {
          .sugam-breathing-circle { animation: none !important; }
        }
        .sugam-calm-actions {
          display: flex;
          flex-direction: column;
          gap: 12px;
          margin-top: 24px;
        }
        .sugam-btn-primary {
          background: #59366E;
          color: #FAF8F5;
          border: none;
          padding: 14px 20px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          min-height: 48px;
        }
        .sugam-btn-secondary {
          background: #E7DDF0;
          color: #59366E;
          border: 2px solid #59366E;
          padding: 12px 20px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          min-height: 48px;
        }
        .sugam-btn-primary:focus-visible, .sugam-btn-secondary:focus-visible {
          outline: 3px solid #59366E;
          outline-offset: 3px;
        }
      </style>
      <div class="sugam-calm-card">
        <div class="sugam-calm-title">${t('calmTitle')}</div>
        <div class="sugam-calm-sub">${t('calmSubtitle')}</div>
        <div class="sugam-breathing-circle" aria-label="${t('calmBreatheLabel')}">${t('calmBreathe')}</div>
        <div class="sugam-calm-actions">
          <button class="sugam-btn-primary" id="sugam-resume-btn">${t('returnToPage')}</button>
          <a href="tel:${esc(trustedPhone)}" class="sugam-btn-secondary" style="text-decoration:none; display:flex; align-items:center; justify-content:center;">
            📞 ${t('calmCallName', { name: esc(trustedName), phone: esc(trustedPhone) })}
          </a>
          <a href="tel:1930" class="sugam-btn-secondary" style="text-decoration:none; display:flex; align-items:center; justify-content:center;">
            🛡️ ${t('cyberHelpline')}
          </a>
        </div>
      </div>
    `;

    shadow.appendChild(overlay);
    this.calmOverlayElem = overlay;

    const resumeBtn = overlay.querySelector('#sugam-resume-btn');
    if (resumeBtn) {
      resumeBtn.addEventListener('click', () => {
        this.dismissCalmMoment();
      });
      // Move focus for accessibility (WCAG 2.2 AA & screen readers)
      setTimeout(() => resumeBtn.focus(), 50);
    }

    // Dismiss when clicking backdrop outside card
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        this.dismissCalmMoment();
      }
    });
  },

  dismissCalmMoment() {
    if (this.calmOverlayElem) {
      this.calmOverlayElem.remove();
      this.calmOverlayElem = null;
    }
  },

  /**
   * Form Draft Auto-Save (Strictly excludes sensitive fields)
   */
  setupFormAutoDraft() {
    const pageKey = 'sugam_draft_' + window.location.pathname;
    // Restore previous draft if present
    chrome.storage.local.get([pageKey], (res) => {
      if (res && res[pageKey]) {
        const draft = res[pageKey];
        Object.entries(draft).forEach(([name, val]) => {
          const input = document.querySelector(
            `input[name="${CSS.escape(name)}"], textarea[name="${CSS.escape(name)}"]`
          );
          if (input && !isFieldSensitive(input) && !input.value) {
            input.value = val;
          }
        });
      }
    });

    // Save on input
    document.addEventListener(
      'input',
      (e) => {
        const target = e.target;
        if (!target || !target.name) return;
        if (isFieldSensitive(target)) return; // NEVER SAVE SENSITIVE VALUES!

        chrome.storage.local.get([pageKey], (res) => {
          const currentDraft = res?.[pageKey] || {};
          currentDraft[target.name] = target.value;
          chrome.storage.local.set({ [pageKey]: currentDraft });
        });
      },
      { passive: true }
    );
  }
};
