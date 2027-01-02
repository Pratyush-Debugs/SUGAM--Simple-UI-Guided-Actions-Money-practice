/**
 * SUGAM - Find my way
 * A short list for getting around a page: its main part, its headings, the website's search box and home page,
 * and the pages that led here. Two parts work by themselves: "Go to the main part" on the first press of Tab, and
 * "You were here" after some time away. SUGAM presses nothing on the website and fills in nothing.
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

(() => {
  const MARK = 'sugam-place';
  const MARK_TIME = 6000;
  const BAR_TIME = 20000; // longer while it is being used
  const MAX_HEADINGS = 80;

  const svg = (paths) =>
    `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const ICONS = {
    way: svg(
      '<circle cx="12" cy="12" r="10"/><path d="m16.24 7.76-1.8 5.41a2 2 0 0 1-1.27 1.27l-5.41 1.8 1.8-5.41a2 2 0 0 1 1.27-1.27z"/>'
    ),
    down: svg('<path d="M12 5v14"/><path d="m19 12-7 7-7-7"/>'),
    search: svg('<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>'),
    home: svg(
      '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'
    ),
    back: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>')
  };

  const STYLE = `
    .way-card, .way-bar, .way-skip { pointer-events: auto; font-size: 17px; line-height: 1.4; }
    .way-card {
      position: fixed; top: 16px; right: 16px; z-index: 2147483647; width: min(400px, calc(100vw - 32px));
      max-height: calc(100vh - 32px); overflow-y: auto; padding: 14px 16px 16px; background: #FAF9F6; color: #1E1E1E;
      border: 3px solid #1E5A3E; border-radius: 20px; box-shadow: 0 8px 28px rgba(0,0,0,0.3);
    }
    .way-head { display: flex; align-items: center; gap: 10px; color: #1E5A3E; }
    .way-head h2 { flex: 1; margin: 0; font-size: 21px; font-weight: 700; }
    .way-card svg, .way-bar svg, .way-skip svg { flex: none; display: block; }
    .way-close {
      flex: none; width: 44px; height: 44px; border: none; border-radius: 10px; background: none; color: #1E5A3E;
      font-size: 20px; font-weight: 700; cursor: pointer;
    }
    .way-main, .way-skip, .way-plain {
      display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 10px 16px; cursor: pointer;
      border: none; border-radius: 14px; background: #1E5A3E; color: #FAF9F6; font-size: 17px; font-weight: 700;
      text-align: left;
    }
    .way-main { width: 100%; min-height: 54px; margin-top: 8px; }
    .way-plain { flex: 1; justify-content: center; background: #EAF3ED; color: #1E5A3E; }
    .way-main:hover, .way-skip:hover { background: #164530; }
    .way-plain:hover { background: #D5E8DB; }
    .way-row { display: flex; gap: 10px; margin-top: 10px; }
    .way-label { margin: 14px 0 4px; font-weight: 700; }
    .way-words { margin: 12px 0 0; }
    .way-list { list-style: none; margin: 0; padding: 0; }
    .way-place {
      display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 8px 12px; border: none;
      border-radius: 10px; background: none; color: #1E1E1E; font-size: 17px; text-align: left; cursor: pointer;
    }
    .way-place span:first-child { flex: 1; min-width: 0; overflow-wrap: anywhere; }
    .way-place:hover { background: #EAF3ED; }
    .way-place[aria-current] { background: #E3EFE6; color: #1E5A3E; font-weight: 700; }
    .way-here { flex: none; font-size: 16px; font-weight: 700; color: #1E5A3E; }
    .way-more { justify-content: flex-start; width: 100%; background: none; text-decoration: underline; }
    .way-bar {
      position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); z-index: 2147483646; display: flex;
      align-items: center; gap: 6px; max-width: min(520px, calc(100vw - 32px)); padding: 6px 6px 6px 8px;
      background: #FAF9F6; color: #1E1E1E; border: 3px solid #1E5A3E; border-radius: 18px;
      box-shadow: 0 4px 16px rgba(0,0,0,0.25);
    }
    .sugam-read-bar ~ .way-bar, .way-bar:has(~ .sugam-read-bar) { bottom: 100px; }
    .way-bar p { margin: 0; padding: 4px 8px; overflow-wrap: anywhere; }
    .way-bar strong { display: block; color: #1E5A3E; }
    .way-skip { position: fixed; top: 12px; left: 12px; z-index: 2147483647; border: 2px solid #FAF9F6; }
    .way-card button:focus-visible, .way-bar button:focus-visible {
      outline: 3px solid #1E1E1E; outline-offset: 2px;
    }
    .way-skip:focus { outline: 4px solid #F5B82E; outline-offset: 2px; }
  `;

  const element = (tag, className, text = '') => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };
  const button = (className, label, onClick, icon = '') => {
    const el = element('button', className);
    el.type = 'button';
    el.innerHTML = icon; // SUGAM's own drawing
    el.append(element('span', '', label));
    el.addEventListener('click', onClick);
    return el;
  };
  const pageAddress = (url) => url.split('#')[0];

  /** The bottom of a header that stays at the top of the screen while the page moves. */
  const headerBottom = () => {
    let bottom = 0;
    for (const x of [0.25, 0.5, 0.75]) {
      for (const el of document.elementsFromPoint(window.innerWidth * x, bottom + 2)) {
        for (let up = el; up && up !== document.body; up = up.parentElement) {
          if (up.id === 'sugam-root' || !/fixed|sticky/.test(getComputedStyle(up).position)) continue;
          const box = up.getBoundingClientRect();
          if (box.height < window.innerHeight * 0.4 && box.width > window.innerWidth * 0.4)
            bottom = Math.max(bottom, box.bottom);
        }
      }
    }
    return bottom;
  };

  /** Brings the element to the top of the screen, under such a header, without a sliding movement. */
  const bringToTop = (el) => {
    const hadStyle = el.getAttribute('style');
    // The header may appear or shrink only after the page has moved.
    for (let n = 0; n < 2; n++) {
      el.style.setProperty('scroll-margin-top', `${headerBottom() + 16}px`, 'important');
      el.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' });
    }
    el.setAttribute('style', hadStyle ?? ''); // written first: Chrome would otherwise leave an empty one behind
    if (hadStyle === null) el.removeAttribute('style');
  };

  /** The place of the window and of every box around the element that scrolls by itself. */
  const scrollPlaces = (el) => {
    const places = [];
    for (let up = el.parentElement; up; up = up.parentElement) {
      if (up.scrollHeight > up.clientHeight) places.push([up, up.scrollLeft, up.scrollTop]);
    }
    if (!places.some(([up]) => up === document.scrollingElement))
      places.push([document.scrollingElement, window.scrollX, window.scrollY]);
    return places;
  };

  SugamFeatures.findWay = {
    /* ---------- What works by itself ---------- */

    setupFindWay() {
      if (this.wayEvents) return;
      this.wayEvents = new AbortController();
      const { signal } = this.wayEvents;
      const on = (target, type, run) => target.addEventListener(type, run, { signal, capture: true, passive: true });
      on(window, 'keydown', (e) => {
        if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) this.offerSkip();
      });
      // Only whether something was typed. What was typed is never read.
      on(document, 'input', ({ target, isTrusted }) => {
        if (isTrusted && !SugamPageMap.isSearchBox(target)) this.wayTyped = true;
      });
      const leave = () => (this.wayLeftAt ??= Date.now());
      const comeBack = () => {
        const time = Date.now() - (this.wayLeftAt ?? Date.now());
        this.wayLeftAt = null;
        if (time >= SugamPageMap.AWAY_TIME) this.showWereHere();
      };
      on(document, 'visibilitychange', () => (document.hidden ? leave() : comeBack()));
      on(window, 'blur', (e) => {
        // A click into a frame of the page is not leaving it.
        if (e.target === window && document.activeElement?.tagName !== 'IFRAME') leave();
      });
      on(window, 'focus', (e) => e.target === window && !document.hidden && comeBack());
      on(window, 'pointerdown', () => (this.wayLeftAt = null)); // the person is already at work here

      this.rememberPage();
      // A website can open another page without loading.
      if (globalThis.navigation) on(globalThis.navigation, 'currententrychange', () => this.rememberPage());
    },

    teardownFindWay() {
      this.wayEvents?.abort();
      this.wayEvents = null;
      this.wayLeftAt = null;
      clearTimeout(this.wayVisitTimer);
      this.removeSkip();
      this.closeWay();
      this.removeWayBar();
      this.unmarkPlace();
      this.wayFocus?.();
    },

    /* ---------- "Go to the main part" on the first press of Tab ---------- */

    /**
     * Puts the button at the very start of the page just before the browser moves on, so it is simply the first stop.
     * The browser's own order is never changed: after it comes the page's first link, as usual.
     */
    offerSkip() {
      const here = pageAddress(location.href);
      if (this.skipDone === here || this.wayCard || this.skipHost) return;
      if (document.activeElement && document.activeElement !== document.body) return;
      const map = SugamPageMap.read(document);
      if (
        SugamPageMap.stopsBefore(document, map.start) < SugamPageMap.FEW_LINKS ||
        SugamPageMap.hasOwnSkipLink(document, map)
      ) {
        this.skipDone = here;
        return;
      }
      const host = element('div');
      host.id = 'sugam-skip';
      const root = host.attachShadow({ mode: 'open' });
      const style = element(
        'style',
        '',
        `* { box-sizing: border-box; font-family: "SUGAM Lexend", Lexend, sans-serif; }${STYLE}`
      );
      const skip = button(
        'way-skip',
        t('wayMain'),
        () => {
          this.removeSkip();
          this.goToPlace(map.start);
        },
        ICONS.down
      );
      skip.addEventListener('focus', () => (this.skipDone = here));
      skip.addEventListener('blur', () => setTimeout(() => this.removeSkip()));
      root.append(style, skip);
      this.skipHost = host;
      document.body.prepend(host);
      // The person had clicked further down, so Tab went on from there.
      setTimeout(() => root.activeElement !== skip && this.removeSkip(), 50);
    },

    removeSkip() {
      this.skipHost?.remove();
      this.skipHost = null;
    },

    /* ---------- The list ---------- */

    wayRoot() {
      const root = this.ensureShadowHost();
      if (!root.getElementById('sugam-way-style')) {
        const style = element('style', '', STYLE);
        style.id = 'sugam-way-style';
        root.append(style);
      }
      return root;
    },

    openFindWay() {
      this.closeWay();
      this.removeWayBar();
      this.removeSkip();
      this.rememberPage();
      const card = element('div', 'way-card');
      card.id = 'sugam-way';
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', t('wayTitle'));
      const head = element('div', 'way-head');
      head.innerHTML = ICONS.way;
      const close = element('button', 'way-close', '✕');
      close.setAttribute('aria-label', t('close'));
      close.addEventListener('click', () => this.closeWay());
      head.append(element('h2', '', t('wayTitle')), close);
      card.append(head, element('div', 'way-body'));
      this.wayRoot().append(card);
      this.wayCard = card;
      this.wayMap = SugamPageMap.read(document);
      this.showWayList();
    },

    fillWay(parts) {
      const body = this.wayCard.querySelector('.way-body');
      body.replaceChildren(...parts.filter(Boolean));
      body.querySelector('button')?.focus({ preventScroll: true });
    },

    async showWayList() {
      const { start, title, sections } = this.wayMap;
      const card = this.wayCard;
      const parts = [button('way-main', t('wayMain'), () => this.goToPlace(start), ICONS.down)];

      if (sections.length) parts.push(element('p', 'way-label', t('wayOnPage')), this.wayHeadings(sections, title));
      else parts.push(element('p', 'way-words', t('wayNoHeadings')));

      const row = element('div', 'way-row');
      const search = SugamPageMap.searchBox(document, isFieldSensitive);
      if (search) row.append(button('way-plain', t('waySearch'), () => this.goToSearch(search), ICONS.search));
      const home = SugamPageMap.homeUrl(document, location.href);
      if (home) row.append(button('way-plain', t('wayHome'), () => this.leaveTo(home), ICONS.home));
      if (row.children.length) parts.push(row);
      this.fillWay(parts);

      const trail = this.isMasterOn ? ((await this.askBackground({ action: 'WAY_TRAIL' })) ?? []) : [];
      if (trail.length < 2 || this.wayCard !== card || !card.contains(parts[0])) return;
      const how = element('div', 'way-row');
      how.append(button('way-plain', t('wayHow'), () => this.showTrail(trail), ICONS.back));
      card.querySelector('.way-body').append(how);
    },

    /** The main headings, a few at first. The one the person is in now is marked and always in the list. */
    wayHeadings(sections, title) {
      const main = SugamPageMap.mainSections(sections);
      const now = this.placeNow(title ? [title, ...sections] : sections);
      const isIn = (list) => list.includes(now) || now === title || !now;
      const list = element('ul', 'way-list');
      const show = (headings) =>
        list.replaceChildren(
          ...headings.map((heading) => {
            const item = element('li');
            const place = button('way-place', heading.text, () => this.goToPlace(heading.el));
            if (heading === now) {
              place.setAttribute('aria-current', 'location');
              place.append(element('span', 'way-here', t('wayHere')));
            }
            item.append(place);
            return item;
          })
        );
      // Inside a smaller part, the main heading above it is the place.
      let few = main.slice(0, SugamPageMap.SHORT_LIST);
      const all = sections.slice(0, MAX_HEADINGS);
      if (!isIn(few)) few = [...few.slice(0, -1), now].sort((a, b) => sections.indexOf(a) - sections.indexOf(b));
      show(few);
      const box = element('div');
      box.append(list);
      if (all.length > few.length) {
        const more = button('way-plain way-more', t('wayMore'), () => {
          show(all);
          more.remove();
          (list.querySelector('[aria-current]') || list.querySelector('button')).focus();
        });
        box.append(more);
      }
      return box;
    },

    /** The heading of the part that is on the screen now. */
    placeNow(headings) {
      // Near the end of a page a heading cannot come to the top, so the last choice counts while nothing has moved.
      const { el, at } = this.wayLast || {};
      const chosen = at === window.scrollY && headings.find((heading) => heading.el === el);
      if (chosen) return chosen;
      const line = headerBottom() + 64;
      return headings.filter((heading) => heading.el.getBoundingClientRect().top <= line).at(-1);
    },

    showTrail(trail) {
      const here = pageAddress(location.href);
      const list = element('ol', 'way-list');
      trail.forEach(({ url, title }, index) => {
        const item = element('li');
        const isHere = index === trail.length - 1 && pageAddress(url) === here;
        const place = button('way-place', title, () => (isHere ? this.closeWay() : this.leaveTo(url)));
        if (isHere) {
          place.setAttribute('aria-current', 'page');
          place.append(element('span', 'way-here', t('wayHere')));
        }
        item.append(place);
        list.append(item);
      });
      const back = element('div', 'way-row');
      back.append(button('way-plain', t('back'), () => this.showWayList()));
      this.fillWay([element('p', 'way-label', t('wayHowWords')), list, back]);
    },

    closeWay() {
      if (!this.wayCard) return;
      this.wayCard.remove();
      this.wayCard = null;
      this.wayMap = null;
      this.releaseShadowHost();
    },

    /* ---------- Going there ---------- */

    goToPlace(el) {
      const before = scrollPlaces(el);
      this.closeWay();
      if (!el.isConnected) return; // the page has changed meanwhile
      bringToTop(el);
      this.wayLast = { el, at: window.scrollY };
      this.focusPlace(el);
      this.markPlace(el);
      this.showBackBar(before);
    },

    /** The keyboard goes on from here. What this adds to the page is removed when the focus moves on. */
    focusPlace(el) {
      this.wayFocus?.();
      if (el.matches(SugamPageMap.FOCUSABLE)) return el.focus({ preventScroll: true });
      const had = el.getAttribute('tabindex');
      el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
      const undo = () => {
        el.removeEventListener('blur', undo);
        if (had === null) el.removeAttribute('tabindex');
        else el.setAttribute('tabindex', had);
        this.wayFocus = null;
      };
      this.wayFocus = undo;
      el.addEventListener('blur', undo);
    },

    goToSearch(box) {
      this.closeWay();
      box.scrollIntoView({ block: 'center', behavior: 'instant' });
      box.focus();
    },

    markPlace(el) {
      this.unmarkPlace();
      if (!CSS.highlights) return;
      const range = new Range();
      range.selectNodeContents(el);
      CSS.highlights.set(MARK, new Highlight(range));
      this.wayMarkTimer = setTimeout(() => this.unmarkPlace(), MARK_TIME);
    },

    unmarkPlace() {
      clearTimeout(this.wayMarkTimer);
      globalThis.CSS?.highlights?.delete(MARK);
    },

    /** Opens another page. Asks first when something typed here could be lost. */
    leaveTo(url) {
      const go = () => {
        // The browser's own way back keeps the page as it was.
        const { entries, currentEntry } = globalThis.navigation
          ? { entries: navigation.entries(), currentEntry: navigation.currentEntry }
          : { entries: [] };
        const earlier = entries.filter((entry) => entry.index < currentEntry?.index && entry.url === url).at(-1);
        this.closeWay();
        if (earlier) navigation.traverseTo(earlier.key).finished.catch(() => {});
        else location.assign(url);
      };
      if (!this.wayTyped && !this.hasAnswersOnPage()) return go();
      const row = element('div', 'way-row');
      row.append(
        button('way-plain', t('wayStay'), () => this.closeWay()),
        button('way-plain', t('wayLeave'), go)
      );
      const words = element('p', 'way-words', t('wayMayLose'));
      words.setAttribute('role', 'alert');
      this.fillWay([words, row]);
    },

    /* ---------- The small bar: "Back to where I was" and "You were here" ---------- */

    wayBar() {
      this.removeWayBar();
      const bar = element('div', 'way-bar');
      bar.id = 'sugam-way-bar';
      const close = element('button', 'way-close', '✕');
      close.setAttribute('aria-label', t('close'));
      close.addEventListener('click', () => this.removeWayBar());
      bar.append(close);
      this.wayRoot().append(bar);
      this.wayBarElem = bar;
      const wait = () => {
        clearTimeout(this.wayBarTimer);
        this.wayBarTimer = setTimeout(() => {
          if (bar.matches(':hover, :focus-within')) wait();
          else this.removeWayBar();
        }, BAR_TIME);
      };
      wait();
      return bar;
    },

    showBackBar(places) {
      const back = button(
        'way-plain',
        t('wayBack'),
        () => {
          this.removeWayBar();
          this.unmarkPlace();
          this.wayLast = null;
          for (const [box, left, top] of places) box.scrollTo({ left, top, behavior: 'instant' });
        },
        ICONS.back
      );
      this.wayBar().prepend(back);
    },

    /** After some time away: the part that was on the screen. SUGAM cannot know where the eyes were. */
    showWereHere() {
      if (!this.isMasterOn || this.wayCard || this.calmOverlayElem || this.wizardModalElem || this.isReading()) return;
      const { title, sections } = SugamPageMap.read(document);
      const now = this.placeNow(title ? [title, ...sections] : sections);
      const isMoved = window.scrollY > 100 || this.wayLast?.at === window.scrollY;
      if (!now || !isMoved) return; // at the top of a page nobody is lost
      this.markPlace(now.el);
      const words = element('p');
      words.append(element('span', '', t('wayWereHere')), element('strong', '', now.text));
      this.wayBar().prepend(words);
      this.announceToScreenReader(`${t('wayWereHere')} ${now.text}`);
    },

    removeWayBar() {
      clearTimeout(this.wayBarTimer);
      if (!this.wayBarElem) return;
      this.wayBarElem.remove();
      this.wayBarElem = null;
      this.releaseShadowHost();
    },

    /* ---------- The pages that led here ---------- */

    /** Kept in the browser's memory for this tab only. Bank, payment and password pages are left out. */
    rememberPage() {
      clearTimeout(this.wayVisitTimer);
      const send = () => {
        if (!this.isMasterOn || isPageSensitive()) return;
        const title = document.title.trim() || SugamPageMap.textOf(document.querySelector('h1') || document.body);
        this.askBackground({
          action: 'WAY_VISIT',
          url: location.href,
          title: title.slice(0, 120),
          from: document.referrer
        });
      };
      send();
      this.wayVisitTimer = setTimeout(send, 1500); // some websites set the title late
    }
  };
})();
