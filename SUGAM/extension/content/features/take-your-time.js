/**
 * SUGAM - Countdown help, the "Take a break" screen and form drafts (4.3)
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.takeYourTime = {
  /**
   * Countdown help. Finds clocks that are really counting down, and explains them in plain words.
   * A clock is covered with a still label without being asked: nobody under pressure looks for a button.
   * A clear exam, booking or payment limit stays in view. The site's own time is never changed.
   */
  setupTimerDetection(options) {
    if (options.autoSaveForms && !this.draftsOn && !isPageSensitive()) {
      this.draftsOn = true;
      this.setupFormAutoDraft();
    }
    if (this.countdownInterval) return; // already watching
    this.clocks = [];
    this.clockReadings = new Map();
    this.figures = new Map(); // prices and the like -> { text, changes }
    this.clockScans = 0;
    this.startClockScan();
    this.scanForTimers();
  },

  startClockScan() {
    clearInterval(this.countdownInterval);
    this.countdownInterval = setInterval(() => this.scanForTimers(), 1000);
  },

  /** Resolves once every visible clock has had time to show that it is counting down. */
  async clocksReady() {
    while (this.countdownInterval && this.clockScans < 5) await new Promise((resolve) => setTimeout(resolve, 300));
  },

  /** On bank pages, and while a password, OTP or card box is showing, SUGAM leaves clocks alone. */
  mustLeaveClocksAlone() {
    if (SensitiveDetector.isSensitiveDomain(window.location.hostname)) return true;
    return [...document.querySelectorAll('input')].some((el) => isFieldSensitive(el) && el.checkVisibility());
  },

  scanForTimers() {
    this.clockScans++;
    if (this.mustLeaveClocksAlone()) {
      this.clocks.forEach((clock) => SugamCovers.remove(clock.element));
      this.clocks = [];
      this.renderClockNote();
      return;
    }
    if (!this.still?.timersCleared) {
      this.rereadClocks();
      this.findNewClocks();
    }
    this.clocks.forEach((clock) => this.showClock(clock));
    this.renderClockNote();
  },

  secondsLeft(clock) {
    return clock.deadline === null ? null : Math.max(0, Math.round((clock.deadline - Date.now()) / 1000));
  },

  /** Sites reset, replace and remove their clocks, so every known clock is read again each second. */
  rereadClocks() {
    this.clocks = this.clocks.filter((clock) => {
      const gone = !clock.element.isConnected || clock.element.getClientRects().length === 0;
      const read = gone ? null : SugamTimerParse.parseClock(clock.element.textContent);
      if (read) {
        const deadline = Date.now() + read.totalSeconds * 1000;
        if (clock.deadline === null || Math.abs(deadline - clock.deadline) > 1500) clock.deadline = deadline;
        clock.misses = 0;
        return true;
      }
      if (!gone && clock.deadline === null) return true; // a clock that could never be read
      clock.misses = (clock.misses || 0) + 1;
      if (!gone && clock.misses < 3) return true;
      SugamCovers.remove(clock.element);
      return false;
    });
  },

  /**
   * Looks for small groups of numbers that fall second by second, whatever the site calls them.
   * Each number may sit in its own box, and the boxes may be drawn again every second, so the
   * parents of each number are watched as well.
   */
  findNewClocks() {
    const readings = new Map();
    const figures = new Map();
    let visited = 0;
    for (const root of SugamStill.roots()) {
      const walker = document.createTreeWalker(root === document ? document.body : root, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node && visited < 8000; node = walker.nextNode(), visited++) {
        if (!/[\d\u0966-\u096f]/.test(node.nodeValue) || node.nodeValue.length > 60) continue;
        let el = node.parentElement;
        for (let depth = 0; el && depth < 5 && !readings.has(el); depth++, el = el.parentElement) {
          if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(el.tagName)) break;
          const text = el.textContent;
          if (text.length > 120) break;
          if (text.length < 40 && !figures.has(el) && SugamTimerParse.isFigure(text)) {
            const old = this.figures.get(el);
            figures.set(el, { text, changes: (old?.changes || 0) + (old && old.text !== text ? 1 : 0) });
          }
          const numbers = SugamTimerParse.numbers(text);
          if (!numbers.length || numbers.length > 16) break;
          const before = this.clockReadings.get(el) || [];
          numbers.seconds = SugamTimerParse.parseClock(text)?.totalSeconds;
          readings.set(el, [...before.slice(-4), numbers]);
        }
      }
    }
    this.clockReadings = readings;
    this.figures = figures;

    // Keep the smallest elements that count down, then grow each one to its whole clock.
    const falling = [...readings].filter(([, history]) => SugamTimerParse.isCountingDown(history)).map(([el]) => el);
    const found = new Set();
    for (const el of falling) {
      if (falling.some((other) => other !== el && el.contains(other))) continue;
      if (this.clocks.some((clock) => clock.element.contains(el) || el.contains(clock.element))) continue;
      if (!el.checkVisibility({ visibilityProperty: true }) || this.isMediaOrAdClock(el)) continue;
      found.add(this.wholeClock(el));
    }
    for (const el of found) {
      if ([...found].some((other) => other !== el && other.contains(el))) continue;
      const read = SugamTimerParse.parseClock(el.innerText) || SugamTimerParse.parseClock(el.textContent);
      // A price drawn with one box per digit looks like a clock box by box, but not as a whole.
      const whole = el.textContent;
      if (SugamTimerParse.isFigure(whole) && (!read || SugamTimerParse.isOnlyClock(whole))) continue;
      // A time of day ("13:02 IST") beside a falling price: the time itself must fall too.
      const seconds = (readings.get(el) || []).map((numbers) => numbers.seconds);
      if (read && seconds.length > 2 && seconds.every((value) => value >= seconds[0])) continue;
      // One falling number alone ("3 left in stock", "resend in 20") is not a clock.
      if (!read && SugamTimerParse.numbers(el.textContent).length < 4) continue;
      this.clocks.push({
        element: el,
        deadline: read ? Date.now() + read.totalSeconds * 1000 : null,
        kind: this.kindOfClock(el, read?.totalSeconds),
        choice: null // what the person asked for: 'show' or 'cover'
      });
    }
  },

  /** Numbers such as prices that the page keeps up to date. These are news, not movement. */
  liveFigures() {
    return [...(this.figures || [])].filter(([, figure]) => figure.changes >= 2).map(([el]) => el);
  },

  /** An old price that looks live could mislead someone, so on such a page no timer is ever cleared. */
  mayShowLiveFigures() {
    return (
      [...(this.figures || [])].some(([, figure]) => figure.changes > 0) ||
      /\b(sensex|nifty|live (market|prices?|rates?|scores?))\b/i.test(`${document.title} ${document.body.innerText}`)
    );
  },

  /** Grows from one falling number to the box that holds the clock and nothing else. */
  wholeClock(el) {
    let whole = el;
    for (let p = el.parentElement, n = 0; p && p !== document.body && n < 8; p = p.parentElement, n++) {
      const text = p.innerText || '';
      if (text.length > 160 || !SugamTimerParse.isOnlyClock(text)) break;
      whole = p;
    }
    return whole;
  },

  /** Video players and ads count down too ("Advertisement: 0:14", "Skip in 0:05"): never a deadline. */
  isMediaOrAdClock(el) {
    for (let p = el, n = 0; p && n < 3; p = p.parentElement, n++) {
      const text = p.textContent || '';
      if (text.length < 80 && /advert|sponsor|\bads?\b|\bskip\b/i.test(text)) return true;
    }
    for (let p = el; p && p !== document.body; p = p.parentElement) {
      const names = `${p.getAttribute('class') || ''} ${p.id}`;
      if (/(^|[\s_-])(ads?|advert\w*|sponsored|vjs|jw)([\s_-]|$)|video-?player|player-?control/i.test(names))
        return true;
    }
    return false;
  },

  /** 'real', 'sale', 'event' or 'unsure'. Real signs always win. */
  kindOfClock(el, secondsLeft) {
    let around = el;
    while (around.parentElement && around.parentElement !== document.body) {
      if (around.parentElement.textContent.length > 400) break;
      around = around.parentElement;
    }
    const nearby = `${around.innerText || ''} ${around.previousElementSibling?.innerText?.slice(-120) || ''}`;
    const fields = [...document.querySelectorAll('input, select, textarea')].filter(
      (f) => !/^(hidden|submit|button|search|checkbox|radio|reset|image)$/.test(f.type) && f.checkVisibility()
    );
    return SugamTimerParse.kindOf({
      nearby,
      page: `${document.title} ${window.location.pathname}`,
      host: window.location.hostname,
      longForm: fields.length >= 5,
      secondsLeft
    });
  },

  /** Covers or uncovers one clock, as its kind and the person's choice say. */
  showClock(clock) {
    const left = this.secondsLeft(clock);
    let cover = clock.kind !== 'real' && left !== 0;
    if (clock.choice) cover = clock.choice === 'cover';
    // It may be a real limit after all, so near its end the person must see the site's own clock.
    if (clock.kind === 'unsure' && (left === null || left <= 120)) cover = false;
    if (!cover) {
      SugamCovers.remove(clock.element);
      return;
    }
    const size = clock.element.getBoundingClientRect();
    SugamCovers.add(clock.element, this.clockLabel(clock), {
      small: size.height < 48 || size.width < 150,
      onShow: () => this.chooseClock('show')
    });
  },

  clockLabel(clock) {
    if (clock.kind === 'unsure') return this.timeLeftWords(clock);
    if (clock.deadline === null) return t('clockCovered');
    return t('clockEnds', { day: this.dayWords(clock.deadline) });
  },

  dayWords(time) {
    const day = new Date(time);
    const days = Math.round((new Date(time).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
    if (days === 0) return t('dayToday');
    if (days === 1) return t('dayTomorrow');
    const locale = SugamI18n.currentLang === 'hi' ? 'hi-IN' : 'en-IN';
    const date = day.toLocaleDateString(locale, {
      day: 'numeric',
      month: 'long',
      year: days > 300 ? 'numeric' : undefined
    });
    return t('dayOn', { date });
  },

  timeLeftWords(clock) {
    const { key, values } = SugamTimerParse.describe(this.secondsLeft(clock));
    return t(key, values);
  },

  /** The person's choice applies to every clock on the page. */
  chooseClock(choice) {
    if (choice === 'show' && this.still?.timersCleared) {
      this.offerRefresh(); // the clock underneath stopped with the page's timers: only a refresh shows the true time
      return;
    }
    this.clocks.forEach((clock) => (clock.choice = choice));
    this.scanForTimers();
  },

  /** One note for the page. A real limit matters most. It changes only when its words change. */
  renderClockNote() {
    const order = ['real', 'unsure', 'sale', 'event'];
    const clock = [...this.clocks].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
    const shown = this.timerBannerElem?.isConnected ? this.timerBannerElem : null;
    if (!clock) {
      shown?.remove();
      this.timerBannerElem = null;
      this.timerBannerKey = null;
      return;
    }
    const left = this.secondsLeft(clock);
    const covered = SugamCovers.has(clock.element);
    let words;
    if (left === 0) words = t('timerEnded');
    else if (clock.kind === 'real' || clock.kind === 'unsure')
      words = `${left === null ? '' : this.timeLeftWords(clock)} ${t(covered ? 'clockUnsureNote' : 'clockRealNote')}`;
    else if (left === null) words = t('clockUnreadNote');
    else if (clock.kind === 'sale') words = t('clockSaleNote', { day: this.dayWords(clock.deadline) });
    else words = t('clockEventNote', { day: this.dayWords(clock.deadline) });
    const canCover =
      left !== 0 && clock.kind !== 'real' && !(clock.kind === 'unsure' && (left === null || left <= 120));
    const key = `${SugamI18n.currentLang}|${words}|${covered}|${canCover}`;
    if (shown && key === this.timerBannerKey) return;

    const note = shown || document.createElement('div');
    note.className = 'sugam-timer-banner';
    note.innerHTML = `
      <div id="sugam-timer-text">${words.trim()}</div>
      ${canCover ? `<button id="sugam-clock-toggle">${t(covered ? 'clockShow' : 'clockCover')}</button>` : ''}`;
    note
      .querySelector('#sugam-clock-toggle')
      ?.addEventListener('click', () => this.chooseClock(covered ? 'show' : 'cover'));
    if (!shown) this.ensureNotes().querySelector('.sugam-card-head').after(note);
    this.timerBannerElem = note;
    this.timerBannerKey = key;

    // A screen reader is told when the clock is found, and then only at a few useful moments.
    const moment = left === null ? 'found' : [60, 120, 300, 600, 900, 1800, 3600].find((s) => left <= s) || 'found';
    if (moment !== this.clockMoment) {
      this.clockMoment = moment;
      this.announceToScreenReader(note.querySelector('#sugam-timer-text').textContent);
    }
  },

  teardownTimerDetection() {
    clearInterval(this.countdownInterval);
    this.countdownInterval = null;
    (this.clocks || []).forEach((clock) => SugamCovers.remove(clock.element));
    this.clocks = [];
    this.timerBannerElem?.remove();
    this.timerBannerElem = null;
    this.timerBannerKey = null;
    this.clockMoment = null;
  },

  /**
   * "Take a break": a quiet full-page screen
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
