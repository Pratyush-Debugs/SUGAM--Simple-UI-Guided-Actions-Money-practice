/**
 * SUGAM - Stop the movement
 * "A calm page is a page where nothing moves by itself."
 *
 * Order: gentle steps first (still-dom.js, slider stop commands), then a look at the screen, then hold
 * what still moves. Clearing the page's timers is the last resort, and only where that is safe.
 * Whatever cannot be stopped is covered. Methods are mixed into SugamEngine, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.stillPage = {
  /** Never covered: hiding these could stop someone signing in, paying or finding their way. */
  FRAMES_TO_LEAVE: /captcha|challenges\.cloudflare|pay|checkout|stripe|login|signin|sign-in|auth|accounts\.|maps?[./]/i,

  STILL_INPUTS: ['scroll', 'keydown', 'pointerdown', 'wheel', 'touchmove', 'input', 'change', 'blur'],

  /** What the person put back on this page with a cross: { movement, clocks }. */
  putBack: {},

  async setupStillPage() {
    if (this.putBack.movement) {
      this.setupTimerDetection(this.settings.stillPage);
      return;
    }
    if (this.still) {
      // Already running: a settings change must not start it again. The language may have changed.
      this.still.covered.forEach((key, el) => SugamCovers.setText(el, t(key)));
      if (!this.still.checking) this.reportStill();
      return;
    }
    const still = {
      covered: new Map(),
      heldBanners: new Set(),
      sliders: 0,
      inFrames: 0,
      missed: 0,
      remaining: 0,
      timersCleared: false
    };
    this.still = still;

    // A strip that the page scrolls by itself also sends "scroll", so only scrolling of the whole page counts.
    still.onInput = (e) => {
      if (e.type !== 'scroll' || e.target === document) still.lastInput = Date.now();
      // A refresh could lose an answer, also one typed inside a frame that SUGAM cannot read.
      if (/^(input|change)$/.test(e.type) && e.isTrusted) this.hasAnswers = true;
      if (e.type === 'blur' && document.activeElement?.tagName === 'IFRAME') this.hasAnswers = true;
    };
    this.STILL_INPUTS.forEach((name) => window.addEventListener(name, still.onInput, { capture: true, passive: true }));
    // New things can come into view or load later, so look again then.
    still.onLater = (e) => {
      if (e.type === 'load' && e.target.tagName !== 'IFRAME') return;
      if (e.type === 'scroll' && e.target !== document) return;
      clearTimeout(still.laterTimer);
      still.laterTimer = setTimeout(() => this.stillAgain(), 1000);
    };
    window.addEventListener('scroll', still.onLater, { capture: true, passive: true });
    document.addEventListener('load', still.onLater, true);

    // After a refresh that a cross asked for, the part that was put back stays back.
    this.putBack = (await this.askBackground({ action: 'STILL_TAKE' })) || {};
    if (this.still !== still) return;
    if (this.putBack.movement) {
      this.teardownStillPage();
      this.setupTimerDetection(this.settings.stillPage);
      return;
    }
    this.showStillNote(t('stillWorking'));
    this.setupTimerDetection(this.settings.stillPage);
    SugamStill.start();
    await this.stillGentleStep();
    await this.clocksReady(); // clocks are found and covered first, so that they are never taken for a banner
    await this.stillCheck();
    if (this.still !== still) return;
    this.announceToScreenReader(this.reportStill());
    this.watchSlowBanners();
  },

  async stillGentleStep() {
    const still = this.still;
    const reply = await this.askBackground({ action: 'STILL_RUN', step: 'gentle' });
    if (this.still !== still || !reply) return;
    still.sliders += reply.sliders || 0;
    still.inFrames = Math.max(still.inFrames, reply.inFrames || 0);
  },

  async stillAgain() {
    const still = this.still;
    if (!still || this.isStillBusy()) return;
    await this.stillGentleStep();
    await this.stillCheck();
    if (this.still !== still) return;
    this.reportStill();
    this.watchSlowBanners();
  },

  SLIDER: /carousel|slider|slide-?show|swiper|slick|splide|glide|embla|flickity|owl-|banner|ticker/i,

  /**
   * Some banners change only every few seconds, which a short look misses. For half a minute one
   * picture is taken every 2.5 seconds. A place that changes twice, or a slider that changes once, is
   * moving by itself; anything else that changes once has most likely just finished loading.
   */
  async watchSlowBanners() {
    const still = this.still;
    const watch = (still.watch = {});
    const meets = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    let changed = [];
    for (let round = 0; round < 12; round++) {
      const from = Date.now();
      await new Promise((resolve) => setTimeout(resolve, 2500));
      if (this.still !== still || still.watch !== watch || this.isStillBusy()) return;
      const reply = await this.askBackground({
        action: 'STILL_LOOK',
        sinceLast: true,
        width: window.innerWidth,
        ignore: this.placesToIgnore()
      });
      if (this.still !== still || !reply?.boxes) return;
      if ((still.lastInput || 0) >= from) {
        changed = []; // the person scrolled or typed
        continue;
      }
      const boxes = reply.boxes.filter((box) => !this.isExpectedMovement(box));
      const twice = boxes.filter((box) => changed.some((old) => meets(box, old)));
      const moving = boxes.filter((box) => twice.includes(box) || this.bannerAt(box));
      changed.push(...boxes);
      if (!moving.length) continue;
      // First hold the banner. When it still changes, clear the page's timers, or else cover it.
      const stubborn = moving.filter((box) => {
        const banner = this.bannerAt(box);
        if (!banner || still.heldBanners.has(banner)) return true;
        still.heldBanners.add(banner);
        SugamStill.holdBanner(banner);
        return false;
      });
      if (stubborn.length && (await this.clearPageTimers())) {
        still.endedWithTimers = (still.endedWithTimers || 0) + stubborn.length;
        still.remaining = 0;
      } else {
        // Covering hides something, so it needs the surer sign.
        still.remaining = stubborn.filter((box) => twice.includes(box) && !this.coverMover(box)).length;
      }
      changed = [];
      this.reportStill();
    }
  },

  /** The slider at this place, going by the names the page itself gives its parts. */
  bannerAt(box) {
    const [top] = this.elementsUnder(box);
    return top ? this.bannerAround(top) : null;
  },

  bannerAround(el) {
    let banner = null;
    for (let p = el; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
      if (p.clientHeight > innerHeight) break;
      const names = `${p.localName} ${p.getAttribute('class') || ''} ${p.id} ${p.getAttribute('aria-roledescription') || ''}`;
      if (this.SLIDER.test(names)) banner = p;
    }
    return banner;
  },

  /** True while another helper is using the page, or nobody can see it. */
  isStillBusy() {
    return this.still.checking || document.hidden || this.isReading() || !!this.calmOverlayElem;
  },

  askBackground(message) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(message, (reply) => resolve(chrome.runtime.lastError ? null : reply));
      } catch {
        resolve(null);
      }
    });
  },

  /** Looks, holds what moves, looks again. Each round uses a stronger method. */
  async stillCheck() {
    const still = this.still;
    if (!still || still.checking) return;
    still.checking = true;
    try {
      for (const method of ['hold', 'timers', 'cover', 'count']) {
        // Chrome's picture can lag a moment behind, so let the last step take effect first.
        await new Promise((resolve) => setTimeout(resolve, 300));
        const boxes = await this.lookForMovement(method === 'count' ? [560, 740, 620] : [560, 740]);
        if (this.still !== still) return;
        // The person was scrolling, or one picture failed: look again soon instead of giving up.
        if (boxes === undefined || (boxes === null && still.couldLook && ++still.missed < 3)) {
          clearTimeout(still.laterTimer);
          still.laterTimer = setTimeout(() => this.stillAgain(), 1000);
          return;
        }
        still.missed = 0;
        still.couldLook = boxes !== null;
        still.remaining = boxes?.length || 0;
        if (!boxes?.length) return;
        if (method === 'hold') await this.holdMovers(boxes);
        if (method === 'timers' && (await this.clearPageTimers())) still.endedWithTimers = boxes.length;
        if (method === 'cover') boxes.forEach((box) => this.coverMover(box));
      }
    } finally {
      still.checking = false;
    }
  },

  /** Boxes that changed by themselves. null: no picture of the page. undefined: the person kept scrolling. */
  async lookForMovement(gaps) {
    for (let attempt = 0; attempt < 3; attempt++) {
      const began = Date.now();
      const reply = await this.askBackground({
        action: 'STILL_LOOK',
        gaps,
        width: window.innerWidth,
        ignore: this.placesToIgnore()
      });
      if (!reply?.boxes) return null;
      // The person scrolled or typed meanwhile: that is not the page moving by itself.
      if ((this.still?.lastInput || 0) < began) return reply.boxes.filter((box) => !this.isExpectedMovement(box));
    }
    return undefined;
  },

  /** Places where a change is no surprise: SUGAM's own notes and covers, clocks in view, and live numbers. */
  placesToIgnore() {
    this.noteMarks = (this.noteMarks || []).filter((mark) => mark.until > Date.now());
    return [
      ...this.noteMarks,
      ...(this.shadowRoot?.querySelectorAll('#sugam-notes, #sugam-float-pill, .sugam-floating-wizard-pill') || []),
      ...(SugamCovers.host?.shadowRoot.querySelectorAll('.cover:not([hidden])') || []),
      ...(this.clocks || []).map((clock) => clock.element),
      ...this.liveFigures()
    ]
      .map((el) => {
        const { left, top, right, bottom } = el.until ? el : el.getBoundingClientRect();
        return { left, top, right, bottom };
      })
      .filter((r) => r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth);
  },

  isExpectedMovement(box) {
    const typing = document.activeElement;
    if (typing?.matches('input, textarea, [contenteditable]')) {
      const r = typing.getBoundingClientRect();
      if (r.left - 24 < box.left && r.right + 24 > box.right && r.top - 24 < box.top && r.bottom + 24 > box.bottom)
        return true;
    }
    const hits = this.elementsUnder(box);
    // A clock that is in view, also one that is not recognised yet.
    const isClock = (text) =>
      text.length < 40 && SugamTimerParse.isOnlyClock(text) && !!SugamTimerParse.parseClock(text);
    if (hits.some((el) => isClock(el.textContent))) return true;
    return hits.some(
      (el) => SugamStill.allowed.has(el) || SugamStill.userVideos.has(el) || SugamStill.isLoadingSign(el)
    );
  },

  elementsUnder(box) {
    const x = Math.min((box.left + box.right) / 2, innerWidth - 1);
    const y = Math.min((box.top + box.bottom) / 2, innerHeight - 1);
    return document.elementsFromPoint(x, y).filter((el) => !SugamStill.isOurs(el));
  },

  /** Finds which elements make the picture change, and holds each of them where it is. */
  async holdMovers(boxes) {
    const touches = (r) =>
      r.width > 0 && boxes.some((b) => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top);
    const elements = SugamStill.roots()
      .flatMap((root) =>
        [...root.querySelectorAll('body *')].concat(root === document ? [] : [...root.querySelectorAll('*')])
      )
      .filter((el) => !SugamStill.isOurs(el) && touches(el.getBoundingClientRect()))
      .slice(0, 3000);
    const NAMES = ['transform', 'translate', 'scale', 'rotate', 'opacity', 'left', 'top', 'right', 'bottom'].concat([
      'margin-left',
      'margin-top',
      'background-position',
      'background-color',
      'color',
      'width',
      'height'
    ]);
    const read = () =>
      elements.map((el) => {
        const look = getComputedStyle(el);
        return { values: NAMES.map((name) => look.getPropertyValue(name)), x: el.scrollLeft, y: el.scrollTop };
      });
    const first = read();
    const changes = elements.map(() => ({ names: new Set(), scroll: false }));
    for (const wait of [120, 260, 420]) {
      await new Promise((resolve) => setTimeout(resolve, wait));
      if (!this.still) return;
      read().forEach((now, i) => {
        now.values.forEach((value, n) => {
          if (value !== first[i].values[n]) changes[i].names.add(NAMES[n]);
        });
        if (now.x !== first[i].x || now.y !== first[i].y) changes[i].scroll = true;
      });
    }
    const live = this.liveFigures();
    elements.forEach((el, i) => {
      if (live.some((figure) => figure.contains(el))) return; // red or green means something there
      if (SugamStill.allowed.has(el) || SugamStill.isLoadingSign(el)) return;
      if (changes[i].scroll && !SugamStill.stopped.has(el)) SugamStill.holdScroll(el);
      // Size can follow from the content, so it is held only together with a real movement.
      const names = [...changes[i].names];
      if (names.some((name) => name !== 'width' && name !== 'height')) {
        SugamStill.hold([{ el, names }], this.bannerAround(el) || el.parentElement || el);
      }
    });

    // Moving pictures do not change any style: find them by looking under the box.
    for (const box of boxes) {
      const hits = this.elementsUnder(box);
      const picture = hits.find((el) => el.matches('img, canvas'));
      // A chart of live numbers must not be frozen.
      if (picture?.tagName === 'CANVAS' && this.mayShowLiveFigures()) continue;
      if (picture && hits.indexOf(picture) < 3) SugamStill.stillPicture(picture);
      hits.filter((el) => el.tagName === 'VIDEO').forEach((el) => SugamStill.calmVideo(el, false));
    }
  },

  /** Last resort. Never with private fields, typed text, a real or unclear time limit, or SUGAM busy. */
  async clearPageTimers() {
    const still = this.still;
    await this.clocksReady();
    if (this.still !== still || still.timersCleared) return false;
    // Any clock that the person can see, or that may be a real limit, must go on running.
    const limit = (this.clocks || []).some(
      (clock) => this.putBack.clocks || clock.kind === 'real' || clock.kind === 'unsure'
    );
    if (limit || this.mayShowLiveFigures() || isPageSensitive() || this.wizardModalElem || this.isReading())
      return false;
    const reply = await this.askBackground({ action: 'STILL_RUN', step: 'timers' });
    if (this.still !== still) return false;
    still.timersCleared = !!reply?.cleared;
    this.pageTimersCleared = this.pageTimersCleared || still.timersCleared;
    this.needsRefresh = this.needsRefresh || !!reply?.anywhere;
    // Clearing the page's timers clears SUGAM's own as well: start those again.
    if (this.countdownInterval) this.startClockScan();
    if (this.cookieTimer) this.startCookieWatch();
    SugamCovers.keepPlacing();
    SugamStill.keepSweeping();
    this.shrinkTimers?.forEach((_, card) => this.shrinkSoon(card));
    return still.timersCleared;
  },

  /** Hides what still moves under a still label of the same size. Returns false when that is not possible. */
  coverMover(box) {
    let el = this.elementsUnder(box)[0];
    if (!el) return true; // something opened on top: nothing to see
    if (el.tagName === 'IFRAME') {
      if (this.FRAMES_TO_LEAVE.test(`${el.src} ${el.title} ${el.name}`)) return false;
    } else {
      const holds = (r) =>
        r.left - 20 <= box.left && r.right + 20 >= box.right && r.top - 20 <= box.top && r.bottom + 20 >= box.bottom;
      while (el && !holds(el.getBoundingClientRect())) el = el.parentElement;
      // Cover the window that slides pass through, not one slide, which would be carried away.
      for (let p = el?.parentElement, n = 0; p && p !== document.body && n < 5; p = p.parentElement, n++) {
        const clips = /hidden|clip|auto|scroll/.test(getComputedStyle(p).overflowX);
        const slidesPass = clips && p.scrollWidth > p.clientWidth + 4;
        if (slidesPass && p.clientHeight <= el.getBoundingClientRect().height * 1.3) el = p;
      }
      if (!el || el === document.body || el === document.documentElement) return false;
      const r = el.getBoundingClientRect();
      // Too much of the page to hide: say that it still moves instead.
      if (r.width * r.height > innerWidth * innerHeight * 0.5) return false;
      if (el.matches('input, textarea, select') || el.querySelector('input, textarea, select')) return false;
      // Among live prices a plain changing number ("40" shares) is news as well.
      if (this.liveFigures().length && /^[\d\s,.]+$/.test(el.textContent)) return true;
      if (this.liveFigures().some((figure) => el.contains(figure) || figure.contains(el))) return false;
      if ((el.closest('svg, canvas') || el.querySelector('svg, canvas')) && this.mayShowLiveFigures()) return false;
      // Clocks are handled in take-your-time.js. Never hide one here, even one that is not recognised yet.
      if (SugamTimerParse.parseClock(el.innerText)) return false;
      if ((this.clocks || []).some((clock) => el.contains(clock.element) || clock.element.contains(el))) return false;
    }
    if (SugamCovers.has(el)) return true;
    const size = el.getBoundingClientRect();
    const names = `${el.src} ${el.title} ${el.id} ${el.name}`;
    const isAdvert =
      el.tagName === 'IFRAME' && /\bads?\b|advert|doubleclick|googlesyndication|sponsor|taboola|outbrain/i.test(names);
    const key = isAdvert ? 'coverAdvert' : 'coverMoving';
    this.still.covered.set(el, key);
    SugamCovers.add(el, t(key), {
      small: size.height < 48 || size.width < 160,
      onShow: () => {
        SugamStill.allowed.add(el);
        this.still?.covered.delete(el);
        SugamCovers.remove(el);
        this.reportStill();
      }
    });
    return true;
  },

  /** Says honestly what was stopped and what was not. */
  reportStill() {
    const still = this.still;
    if (!still) return '';
    const endedWithTimers = Math.max(0, (still.endedWithTimers || 0) - still.covered.size - still.remaining);
    const clocksCovered = (this.clocks || []).filter((c) => SugamCovers.has(c.element)).length;
    const count =
      SugamStill.stopped.size + still.sliders + still.inFrames + still.covered.size + clocksCovered + endedWithTimers;
    if (count === 0 && still.couldLook === undefined) return ''; // still checking
    const unseen = still.couldLook === false; // Chrome gave no picture of the page to check
    const parts = [
      count === 0
        ? t(unseen ? 'stillNoneFound' : 'stillNothing')
        : count === 1
          ? t('stillOne')
          : t('stillMany', { n: count })
    ];
    if (still.remaining === 1) parts.push(t('stillLeftOne'));
    else if (still.remaining > 1) parts.push(t('stillLeftMany', { n: still.remaining }));
    if (count === 0 && still.remaining) parts.shift();
    if (this.liveFigures().length) parts.push(t('stillLive'));
    const words = parts.join(' ');
    this.showStillNote(words, { finished: true });
    return words;
  },

  /**
   * SUGAM's messages work like notifications, top right: one for the movement, one for the countdown.
   * Each has one cross. After a few seconds only the cross stays, and one click on it puts that part back.
   */
  ensureNote(name) {
    const shadow = this.ensureShadowHost();
    let notes = shadow.querySelector('#sugam-notes');
    if (!notes) {
      notes = document.createElement('div');
      notes.id = 'sugam-notes';
      notes.innerHTML = `
      <style>
        #sugam-notes {
          position: fixed; top: 16px; right: 16px; z-index: 2147483645;
          display: flex; flex-direction: column; align-items: flex-end; gap: 8px;
        }
        .sugam-note {
          position: relative; width: min(330px, 90vw); background: #FAF9F6; color: #1E1E1E; border: 2px solid #1E5A3E;
          border-radius: 12px; padding: 8px 12px 12px 16px; box-shadow: 0 4px 16px rgba(0,0,0,0.18); font-size: 15px; line-height: 1.5;
        }
        .sugam-note-head { display: flex; justify-content: space-between; align-items: center; font-weight: 700; color: #1E5A3E; }
        .sugam-note strong { display: block; font-size: 18px; }
        .sugam-note button {
          width: 36px; height: 36px; padding: 0; border: none; border-radius: 50%; background: none; color: #1E5A3E;
          font-size: 18px; font-weight: 600; cursor: pointer;
        }
        .sugam-note button:hover { background: #EAF3ED; }
        .sugam-note button:focus-visible { outline: 3px solid #1E5A3E; outline-offset: 2px; }
        .sugam-note .sugam-note-action {
          display: block; width: auto; margin-top: 8px; padding: 0 16px; border-radius: 8px; background: #EAF3ED; font-size: 15px;
        }
        .sugam-note.small { width: 40px; height: 40px; padding: 0; border-radius: 50%; }
        .sugam-note.small .sugam-note-head span, .sugam-note.small .sugam-note-words { display: none; }
        .sugam-note.small.nothing-to-put-back { display: none; }
        .sugam-note.small button:is(:hover, :focus-visible)::after {
          content: attr(aria-label); position: absolute; right: 46px; top: 2px; padding: 4px 12px; white-space: nowrap;
          background: #FAF9F6; color: #1E1E1E; border: 2px solid #1E5A3E; border-radius: 8px; font-size: 14px;
        }
      </style>`;
      shadow.appendChild(notes);
    }
    let card = notes.querySelector(`#sugam-note-${name}`);
    if (card) return card;
    card = document.createElement('div');
    card.id = `sugam-note-${name}`;
    card.className = 'sugam-note pointer-all';
    card.innerHTML = `
      <div class="sugam-note-head"><span></span><button type="button">✕</button></div>
      <div class="sugam-note-words"></div>`;
    // detail > 1: the second half of a double click must not reach the cross that moved up into this place.
    card.querySelector('button').addEventListener('click', (e) => {
      if (e.detail <= 1) this.putBackPart(name);
    });
    // The words beside a cross appear and go: that is not the page moving.
    ['pointerenter', 'pointerleave', 'focusin', 'focusout'].forEach((type) =>
      card.addEventListener(type, () => this.markNotePlace(card))
    );
    if (name === 'movement') notes.querySelector('style').after(card);
    else notes.append(card);
    return card;
  },

  removeNote(name) {
    const notes = this.shadowRoot?.querySelector('#sugam-notes');
    const card = notes?.querySelector(`#sugam-note-${name}`);
    if (!card) return;
    clearTimeout(this.shrinkTimers?.get(card));
    this.shrinkTimers?.delete(card);
    card.remove();
    if (!notes.querySelector('.sugam-note')) notes.remove();
  },

  /** A note that shrinks changes the picture of the page. That place is left out of the next look. */
  markNotePlace(card) {
    const { top, right, bottom } = card.parentElement.getBoundingClientRect();
    (this.noteMarks = this.noteMarks || []).push({ left: right - 350, top, right, bottom, until: Date.now() + 4000 });
  },

  /** Waits while the person is pointing at the note, or is not looking at this tab. */
  shrinkSoon(card) {
    this.shrinkTimers = this.shrinkTimers || new Map();
    clearTimeout(this.shrinkTimers.get(card));
    const shrink = () => {
      if (!card.isConnected) return;
      if (document.hidden || card.matches(':hover, :focus-within')) {
        this.shrinkSoon(card);
        return;
      }
      this.shrinkTimers.delete(card);
      this.markNotePlace(card);
      if (card.id === 'sugam-note-cookies')
        this.removeNote('cookies'); // only a message: nothing stays
      else card.classList.add('small');
    };
    this.shrinkTimers.set(card, setTimeout(shrink, 7000));
  },

  showStillNote(words, { finished = false } = {}) {
    const card = this.ensureNote('movement');
    card.querySelector('.sugam-note-head span').textContent = t('tileStill');
    card.querySelector('button').setAttribute('aria-label', t('stillUndo'));
    const note = card.querySelector('.sugam-note-words');
    note.classList.add('sugam-still-note');
    if (note.textContent !== words) note.textContent = words;
    if (finished && !card.classList.contains('small') && !this.shrinkTimers?.has(card)) this.shrinkSoon(card);
  },

  /**
   * A cross was clicked: 'movement' lets the page move again, 'clocks' shows the site's own clocks.
   * The other part stays as it is. When nothing is left for SUGAM to do here, the helper is turned off.
   */
  async putBackPart(name) {
    if (name === 'cookies') return this.removeNote('cookies'); // the message stays hidden
    const clocksCovered = (this.clocks || []).some((clock) => SugamCovers.has(clock.element));
    if (name === 'clocks' && !clocksCovered) {
      this.shadowRoot.querySelector('#sugam-note-clocks')?.classList.add('small'); // only a message: close it
      return;
    }
    const refresh = name === 'movement' ? this.needsRefresh : this.pageTimersCleared;
    const putBack = { ...this.putBack, [name]: true };
    const otherStays = name === 'movement' ? clocksCovered : !!this.still;
    if (!otherStays) this.settings.stillPage = { ...this.settings.stillPage, enabled: false };
    const saved = otherStays ? null : this.saveSetting('stillPage', this.settings.stillPage);
    // Cleared timers start again only with a refresh. SUGAM does that itself when nothing typed can be lost.
    if (refresh) {
      const mustAsk = this.hasAnswers || this.hasAnswersOnPage();
      await saved;
      await this.askBackground({ action: 'STILL_KEEP', putBack });
      if (!mustAsk) {
        window.location.reload();
        return;
      }
    }
    if (name === 'movement') {
      this.putBack = putBack;
      this.teardownStillPage();
    } else if (!refresh) {
      this.putBack = putBack; // after cleared timers the site's clock is wrong until the refresh, so it stays covered
      this.scanForTimers();
    }
    if (!otherStays && !(refresh && name === 'clocks')) {
      this.teardownTimerDetection();
      this.putBack = {};
    }
    if (refresh) this.offerRefresh();
  },

  hasAnswersOnPage() {
    return [...document.querySelectorAll('input, textarea, select')].some((el) => {
      if (el.tagName === 'SELECT') {
        const original = [...el.options].findIndex((option) => option.defaultSelected);
        return !el.multiple && el.selectedIndex > 0 && el.selectedIndex !== original;
      }
      if (/^(checkbox|radio)$/.test(el.type)) return el.checked !== el.defaultChecked;
      return !/^(hidden|submit|button|reset|image|range)$/.test(el.type) && el.value !== el.defaultValue;
    });
  },

  teardownStillPage() {
    const still = this.still;
    if (!still) return;
    this.still = null;
    clearTimeout(still.laterTimer);
    this.STILL_INPUTS.forEach((name) => window.removeEventListener(name, still.onInput, { capture: true }));
    window.removeEventListener('scroll', still.onLater, { capture: true });
    document.removeEventListener('load', still.onLater, true);
    still.covered.forEach((_, el) => SugamCovers.remove(el));
    SugamStill.stop();
    this.askBackground({ action: 'STILL_RUN', step: 'undo' });
    this.removeNote('movement');
  },

  /** Cleared timers cannot be started again, so movement comes back with a refresh. The person decides. */
  offerRefresh() {
    document.getElementById('sugam-refresh')?.remove();
    const host = document.createElement('div');
    host.id = 'sugam-refresh';
    host.style.cssText = 'position:fixed; top:16px; right:16px; z-index:2147483647;';
    host.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        div { width: min(320px, 90vw); box-sizing: border-box; background: #FAF9F6; color: #1E1E1E; border: 2px solid #1E5A3E;
          border-radius: 12px; padding: 14px 16px; font: 15px/1.5 "Segoe UI", "Noto Sans Devanagari", sans-serif; }
        button { margin: 10px 8px 0 0; padding: 8px 14px; min-height: 36px; border: none; border-radius: 8px;
          background: #1E5A3E; color: #FAF9F6; font-size: 14px; font-weight: 600; cursor: pointer; }
        button + button { background: #EAF3ED; color: #1E5A3E; }
      </style>
      <div role="status">${t('stillRefreshNote')}<br>
        <button id="refresh">${t('stillRefresh')}</button><button id="later">${t('close')}</button>
      </div>`;
    document.documentElement.append(host);
    host.shadowRoot.querySelector('#refresh').addEventListener('click', () => window.location.reload());
    host.shadowRoot.querySelector('#later').addEventListener('click', () => host.remove());
  }
};
