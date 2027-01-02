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
    if (options.autoSaveForms && !this.onDraftInput && !isPageSensitive()) this.setupFormAutoDraft();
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
    if (!this.pageTimersCleared) {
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
        kind: this.kindOfClock(el, read?.totalSeconds)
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

  /** Covers or uncovers one clock, as its kind says. */
  showClock(clock) {
    const left = this.secondsLeft(clock);
    let cover = clock.kind !== 'real' && left !== 0;
    if (this.putBack.clocks) cover = false; // the person asked to see the site's own clocks
    // It may be a real limit after all, so near its end the person must see the site's own clock.
    if (clock.kind === 'unsure' && (left === null || left <= 120)) cover = false;
    if (!cover) {
      SugamCovers.remove(clock.element);
      return;
    }
    const size = clock.element.getBoundingClientRect();
    SugamCovers.add(clock.element, this.clockLabel(clock), {
      small: size.height < 48 || size.width < 150,
      onShow: () => this.putBackPart('clocks')
    });
  },

  /** The label in the clock's place always tells the time left: SUGAM hides the ticking, never the time. */
  clockLabel(clock) {
    if (clock.deadline === null) return t('clockCovered');
    const { key, values } = SugamTimerParse.describe(this.secondsLeft(clock));
    return t(`${key}Short`, values);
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

  /** One note for the page. A real limit matters most. It changes only when its words change. */
  renderClockNote() {
    const order = ['real', 'unsure', 'sale', 'event'];
    const clock = [...this.clocks].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
    if (!clock || this.putBack.clocks) {
      this.removeNote('clocks');
      return;
    }
    const left = this.secondsLeft(clock);
    const covered = SugamCovers.has(clock.element);
    const time = left === null ? '' : left === 0 ? t('timerEnded') : this.timeLeftWords(clock);
    const words = [];
    if (left === null && covered) words.push(t('clockUnreadNote'));
    if (left && clock.kind === 'sale') words.push(t('clockSaleNote', { day: this.dayWords(clock.deadline) }));
    if (left && clock.kind === 'event') words.push(t('clockEventNote', { day: this.dayWords(clock.deadline) }));
    if (left && covered) words.push(t('clockOnlyTicking'));
    if (left && covered && clock.kind === 'unsure') words.push(t('clockUnsureNote'));
    if (left !== 0 && (clock.kind === 'real' || (clock.kind === 'unsure' && !covered))) words.push(t('clockRealNote'));

    const isNew = !this.shadowRoot?.querySelector('#sugam-note-clocks');
    const card = this.ensureNote('clocks');
    card.classList.toggle('nothing-to-put-back', !this.clocks.some((one) => SugamCovers.has(one.element)));
    const key = `${SugamI18n.currentLang}|${time}|${words.join(' ')}|${covered}`;
    if (card.dataset.key === key) return;
    card.dataset.key = key;
    card.querySelector('.sugam-note-head span').textContent = t('clockTitle');
    card.querySelector('button').setAttribute('aria-label', t(covered ? 'clockShow' : 'close'));
    const note = card.querySelector('.sugam-note-words');
    note.className = 'sugam-note-words sugam-timer-banner';
    note.innerHTML = '<strong></strong> <span></span>';
    note.querySelector('strong').textContent = time;
    note.querySelector('span').textContent = words.join(' ');
    if (isNew) this.shrinkSoon(card);

    // A screen reader is told when the clock is found, and then only at a few useful moments.
    const moment = left === null ? 'found' : [60, 120, 300, 600, 900, 1800, 3600].find((s) => left <= s) || 'found';
    if (moment !== this.clockMoment) {
      this.clockMoment = moment;
      this.announceToScreenReader(note.textContent.trim());
    }
  },

  teardownTimerDetection() {
    clearInterval(this.countdownInterval);
    this.countdownInterval = null;
    this.teardownFormAutoDraft();
    (this.clocks || []).forEach((clock) => SugamCovers.remove(clock.element));
    this.clocks = [];
    this.removeNote('clocks');
    this.clockMoment = null;
  },

  /**
   * "Take a break": a quiet full-page screen
   */
  async triggerCalmMoment() {
    const trusted = await this.trustedPerson();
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

    const trustedName = trusted.name || t('calmHelper');
    const trustedPhone = trusted.phone || '1930';

    overlay.innerHTML = `
      <style>
        .sugam-calm-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(30, 30, 30, 0.88);
          backdrop-filter: blur(8px);
          z-index: 2147483647;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #FAF9F6;
          padding: 24px;
          pointer-events: auto;
        }
        .sugam-calm-card {
          background: #FAF9F6;
          color: #1E1E1E;
          border-radius: 20px;
          padding: 36px 32px;
          max-width: 520px;
          width: 100%;
          text-align: center;
          box-shadow: 0 10px 40px rgba(0,0,0,0.4);
          border: 3px solid #1E5A3E;
        }
        .sugam-calm-title {
          font-size: 26px;
          font-weight: 800;
          color: #1E5A3E;
          margin-bottom: 8px;
        }
        .sugam-calm-sub {
          font-size: 18px;
          margin-bottom: 24px;
          line-height: 1.5;
          color: #1E1E1E;
        }
        .sugam-breathing-circle {
          width: 120px;
          height: 120px;
          border-radius: 50%;
          background: #AECAB8;
          border: 4px solid #1E5A3E;
          margin: 0 auto 20px auto;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          font-weight: 700;
          color: #1E5A3E;
          animation: sugamBreathe 8s ease-in-out infinite;
        }
        @keyframes sugamBreathe {
          0%, 100% { transform: scale(0.9); }
          50% { transform: scale(1.15); background: #EAF3ED; }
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
          background: #1E5A3E;
          color: #FAF9F6;
          border: none;
          padding: 14px 20px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          min-height: 48px;
        }
        .sugam-btn-secondary {
          background: #EAF3ED;
          color: #1E5A3E;
          border: 2px solid #1E5A3E;
          padding: 12px 20px;
          border-radius: 12px;
          font-size: 16px;
          font-weight: 700;
          cursor: pointer;
          min-height: 48px;
        }
        .sugam-btn-primary:focus-visible, .sugam-btn-secondary:focus-visible {
          outline: 3px solid #1E5A3E;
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

  /** Kept on this computer only (see shared/storage.js). */
  async trustedPerson() {
    try {
      return (await chrome.storage.local.get('sugamPrivate')).sugamPrivate?.trustedPerson || {};
    } catch {
      return {};
    }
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
    // With the website's name: most sites have a page "/", and one site must not get another's answers.
    const pageKey = `sugam_draft_${location.origin}${location.pathname}`;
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
    this.onDraftInput = ({ target }) => {
      if (!target || !target.name) return;
      if (isFieldSensitive(target)) return; // NEVER SAVE SENSITIVE VALUES!

      chrome.storage.local.get([pageKey], (res) => {
        if (!this.onDraftInput) return; // turned off meanwhile
        const currentDraft = res?.[pageKey] || {};
        currentDraft[target.name] = target.value;
        chrome.storage.local.set({ [pageKey]: currentDraft });
      });
    };
    document.addEventListener('input', this.onDraftInput, { passive: true });
  },

  /** Turned off: nothing more is saved, and what was saved by itself is removed from this computer. */
  async teardownFormAutoDraft() {
    if (!this.onDraftInput) return;
    document.removeEventListener('input', this.onDraftInput);
    this.onDraftInput = null;
    try {
      const all = await chrome.storage.local.get(null);
      await chrome.storage.local.remove(Object.keys(all).filter((key) => key.startsWith('sugam_draft_')));
    } catch {
      /* this copy of SUGAM was replaced: the new one saves and removes */
    }
  }
};
