/**
 * SUGAM - Numbers Helper
 * Shows rupee amounts in plain words: in a sentence right beside the number, and for a price tag in a
 * small line under it.
 *
 * The page's own words are never changed: ours sit in an attribute and CSS shows them, so a site can go
 * on updating its prices. In a sentence an empty <sugam-number> element marks the place, and the
 * sentence is joined again when the page changes it or the helper is turned off. SUGAM keeps watching, because shops add and change prices all the time.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

(() => {
  const NOTE = 'data-sugam-number';
  const ROW = 'data-sugam-number-row';
  const CLEARS = 'data-sugam-number-clears';
  const SKIP =
    'nav, script, style, noscript, template, textarea, input, select, option, code, pre, svg, math, ' +
    '[contenteditable=""], [contenteditable="true"], #sugam-root, #sugam-covers, #sugam-notes';
  const MONEY = /₹|rs|inr|rupees|रु|रू|\/-/i; // a quick first check: joined elements read "ExterRs.6.64"
  const LONG_DIGITS = /\d{10}/;
  const MARK = 'sugam-number';
  const SENTENCE = 20; // letters beside the amount: more than "Starting from" or "per month"
  const ROW_LENGTH = 60;
  const SHORT = 80; // characters: the whole of a price row, but not of a product description
  const WAIT_MS = 300;
  const LONGEST_WAIT_MS = 1000;

  const RULES = `
    [${NOTE}]::after {
      content: attr(${NOTE}) / "" !important;
      display: block !important;
      position: static !important;
      float: none !important;
      clear: none !important;
      flex: 0 0 auto !important;
      grid-column: 1 / -1 !important;
      width: auto !important;
      height: auto !important;
      margin: 2px 0 0 !important;
      padding: 0 !important;
      border: 0 !important;
      background: none !important;
      color: inherit !important;
      font-family: inherit !important;
      font-size: clamp(12px, 0.75em, 16px) !important;
      font-weight: 500 !important;
      font-style: normal !important;
      line-height: 1.3 !important;
      letter-spacing: normal !important;
      text-transform: none !important;
      text-decoration: none !important;
      text-indent: 0 !important;
      white-space: normal !important;
      transform: none !important;
      opacity: 1 !important;
      visibility: inherit !important;
    }
    ${MARK} { display: inline !important; float: none !important; position: static !important; }
    ${MARK}::after {
      content: " (" attr(words) ")" / "" !important;
      display: inline !important;
      font-size: max(12px, 0.85em) !important;
      font-weight: 500 !important;
      color: inherit !important;
      text-decoration: none !important;
    }
    [${CLEARS}]::after { clear: both !important; }
    [${ROW}] { flex-wrap: wrap !important; }
    [${ROW}]::after { flex: 0 0 100% !important; }
  `;

  const plain = (text) => text.replace(/\s+/g, ' ').trim();
  const isInline = (style) => style.display === 'inline' || style.display === 'contents';
  const isFlexRow = (style) => /flex$/.test(style.display) && style.flexDirection.startsWith('row');

  class NumberNotes {
    constructor(options) {
      this.options = options;
      this.seen = new WeakMap(); // place read -> its text then, so unchanged places are not read again
      this.hosts = new Map(); // element with a note -> its text when the note was made
      this.split = new Map(); // text node of a sentence -> the marks and rest of the text after it
      this.titled = new Set(); // elements without room, which show their words on pointing
      this.roots = new Map(); // document and open shadow roots -> removes our CSS there
      this.observer = new MutationObserver((records) => this.onChange(records));
      this.onResize = () => {
        this.clear();
        this.later();
      };
      window.addEventListener('resize', this.onResize);
      this.look();
    }

    stop() {
      clearTimeout(this.timer);
      this.observer.disconnect();
      window.removeEventListener('resize', this.onResize);
      this.clear();
      this.roots.forEach((removeRules) => removeRules());
      this.roots.clear();
    }

    clear() {
      [...this.hosts.keys()].forEach((el) => this.removeNote(el));
      this.seen = new WeakMap();
    }

    removeNote(el) {
      el.removeAttribute(NOTE);
      el.removeAttribute(ROW);
      el.removeAttribute(CLEARS);
      for (const [start, parts] of this.split) if (parts.host === el) this.join(start, parts);
      if (this.titled.delete(el)) el.removeAttribute('title');
      this.hosts.delete(el);
    }

    /** Puts our marks into a sentence. The page's own text node stays in place and keeps the first part. */
    markBeside(host, spots) {
      // From the end, so that the earlier places stay right.
      for (const { node, offset, words } of [...spots].reverse()) {
        const mark = document.createElement(MARK);
        mark.setAttribute('words', words);
        const parts = this.split.get(node) ?? { host, nodes: [], changed: false };
        if (offset < node.data.length) parts.nodes.unshift(node.splitText(offset));
        node.after(mark);
        parts.nodes.unshift(mark);
        this.split.set(node, parts);
      }
    }

    join(start, { nodes, changed }) {
      this.split.delete(start);
      const rest = nodes.filter((node) => node.nodeType === Node.TEXT_NODE);
      // When the page wrote a new sentence or removed it, the rest of the old one must go.
      if (!changed && start.isConnected && rest.length) start.data += rest.map((node) => node.data).join('');
      nodes.forEach((node) => node.remove());
    }

    /** A price that changed must not keep its old words, even for a moment. */
    onChange(records) {
      for (const { type, target } of records) {
        if (type === 'characterData' && this.split.has(target)) this.split.get(target).changed = true;
      }
      for (const { target } of records) {
        const el = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
        for (let host = el; host; host = host.parentElement) {
          if (this.hosts.has(host) && this.hosts.get(host) !== host.textContent) this.removeNote(host);
        }
      }
      this.observer.takeRecords(); // our own changes
      this.later();
    }

    later() {
      const now = Date.now();
      this.waitingSince = this.waitingSince || now;
      clearTimeout(this.timer);
      const wait = Math.max(0, Math.min(WAIT_MS, this.waitingSince + LONGEST_WAIT_MS - now));
      this.timer = setTimeout(() => this.look(), wait);
    }

    look() {
      this.waitingSince = 0;
      for (const root of SugamStill.roots()) {
        if (this.roots.has(root)) continue;
        this.roots.set(root, SugamStill.addRules(root, RULES));
        this.observer.observe(root, { childList: true, characterData: true, subtree: true });
      }
      this.hosts.forEach((_, el) => {
        if (!el.isConnected) this.removeNote(el);
      });

      this.styles = new Map();
      const places = new Set();
      for (const root of this.roots.keys()) {
        const walker = document.createTreeWalker(root.body || root, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const node = walker.currentNode;
          if (/[\d०-९]/.test(node.data) && node.parentElement) {
            const place = this.placeOf(node.parentElement);
            if (place) places.add(place);
          }
        }
      }
      const notes = new Map();
      for (const place of places) this.read(place, notes);
      this.show(notes);
      this.styles = null;
    }

    style(el) {
      let style = this.styles.get(el);
      if (!style) {
        style = getComputedStyle(el);
        this.styles.set(el, style);
      }
      return style;
    }

    /** The largest element around a number whose text is still short, or its paragraph when that is long. */
    placeOf(el) {
      let place = null;
      for (let up = el; up && up !== document.body; up = up.parentElement) {
        if (plain(up.textContent).length > SHORT) break;
        if (!isInline(this.style(up))) place = up;
      }
      // Part of a long sentence, such as a link: read the whole sentence.
      place ??= this.blockOf(el);
      if (!place) return null;
      const text = place.textContent;
      if (this.seen.get(place) === text) return null;
      if (!MONEY.test(text) && !LONG_DIGITS.test(text)) return null;
      return place.closest(SKIP) ? null : place;
    }

    blockOf(el) {
      let block = el;
      while (block && isInline(this.style(block))) block = block.parentElement;
      return block;
    }

    isOldPrice(el, place) {
      for (let up = el; up; up = up.parentElement) {
        if (/^(DEL|S|STRIKE)$/.test(up.tagName) || this.style(up).textDecorationLine.includes('line-through'))
          return true;
        if (up === place) return false;
      }
      return false;
    }

    /** Copies for screen readers, such as Amazon's, are squeezed into one pixel. */
    isOffScreenCopy(el, place) {
      for (let up = el; up; up = up.parentElement) {
        const style = this.style(up);
        if (style.position === 'absolute' && (parseFloat(style.width) <= 1 || /^rect\((0|1)px/.test(style.clip)))
          return true;
        if (up === place) return false;
      }
      return false;
    }

    /** Joins the pieces of text of a place, marking the edges of elements, and finds the amounts. */
    read(place, notes) {
      this.seen.set(place, place.textContent);
      const isLong = plain(place.textContent).length > SHORT;
      const pieces = [];
      let text = '';
      let last = null;
      const walker = document.createTreeWalker(place, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode;
        const el = node.parentElement;
        if (el.closest(SKIP) || (isLong && this.blockOf(el) !== place)) continue;
        if (this.isOffScreenCopy(el, place)) continue;
        if (last && last !== el) text += SugamNumberWords.SEP;
        last = el;
        if (this.isOldPrice(el, place)) {
          text += `|${SugamNumberWords.SEP}`;
          continue;
        }
        pieces.push({ el, node, start: text.length });
        text += node.data.replace(/\s+/g, ' ');
      }

      const found = [];
      if (this.options.showWords !== false) found.push(...SugamNumberWords.findAmounts(text, this.options.lang));
      if (this.options.chunkDigits !== false) found.push(...SugamNumberWords.findLongNumbers(text));
      found.sort((a, b) => a.start - b.start);
      const blocks = found.map((amount) => {
        const digit = amount.start + text.slice(amount.start).search(/[\d०-९]/);
        amount.el = pieces.findLast((piece) => piece.start <= digit).el;
        return this.blockOf(amount.el);
      });
      found.forEach((amount, i) => {
        const block = blocks[i];
        const label = text.slice(amount.start, amount.end).replaceAll(SugamNumberWords.SEP, '').trim();
        const isAlone = blocks.filter((other) => other === block).length === 1;
        const isBeside = !this.options.keepWhole && this.isSentence(block, isAlone ? label : null);
        const host = isBeside ? block : this.hostOf(amount.el, found.length);
        if (!host) return;
        if (!notes.has(host)) notes.set(host, { under: [], beside: [] });
        const { under, beside } = notes.get(host);
        if (isBeside) beside.push({ ...this.spotAfter(amount.end, pieces), words: amount.words });
        else if (!under.some((other) => other.words === amount.words)) under.push({ label, words: amount.words });
      });
    }

    /** Words around the amount, or several amounts, need each explanation right beside its number. */
    isSentence(block, onlyAmount) {
      if (!block || block === document.body || /flex|grid/.test(this.style(block).display)) return false;
      if (!onlyAmount) return true;
      const others = plain(block.textContent).replace(onlyAmount, '');
      return (others.match(/\p{L}/gu) ?? []).length > SENTENCE;
    }

    /** The place in the page's own text, which may hold more blank space than the text we read. */
    spotAfter(end, pieces) {
      const { node, start } = pieces.findLast((piece) => piece.start < end);
      let left = end - start;
      let offset = 0;
      for (const [part] of node.data.matchAll(/\s+|\S/g)) {
        if (left <= 0) break;
        left -= 1;
        offset += part.length;
      }
      return { node, offset };
    }

    /** The element under which the words are shown. */
    hostOf(el, amounts) {
      let host = this.blockOf(el);
      if (!host || host === document.body) return null;
      // One price in a row with its old price and discount: the words go under the row, not inside it.
      if (amounts === 1 && this.isInPriceRow(host)) {
        host = this.blockOf(host.parentElement);
      }
      // Much more follows the price in the same box: the words would end up far away from it.
      const rest = [...host.children].some(
        (child) => !child.contains(el) && !isInline(this.style(child)) && plain(child.textContent).length > SHORT
      );
      if (rest || !this.isFree(host)) {
        host = el;
        if (!isInline(this.style(el)) || !this.isFree(el)) return null;
      }
      return host;
    }

    isInPriceRow(el) {
      const row = el.parentElement;
      if (!row) return false; // directly inside a shadow root
      const { display, float } = this.style(el);
      if (!display.startsWith('inline-') && float === 'none' && !isFlexRow(this.style(row))) return false;
      const text = plain(row.textContent);
      if (text.length > ROW_LENGTH) return false;
      // A badge such as "Win ₹1000" beside other things keeps its words to itself.
      return !/\p{L}/u.test(el.textContent) || /%/.test(text) || !!row.querySelector('del, s, strike');
    }

    /** The page may use ::after itself. An empty one that only clears floats can be shared. */
    isFree(el) {
      if (el.hasAttribute(NOTE)) return true;
      const after = getComputedStyle(el, '::after');
      return /^(none|normal)$/.test(after.content) || (/^"\s*"$/.test(after.content) && after.position === 'static');
    }

    show(notes) {
      const before = new Map();
      for (const host of notes.keys()) before.set(host, this.hosts.has(host) ? null : this.boxes(host));
      for (const [host, { under, beside }] of notes) {
        if (under.length) {
          const isPriceOnly = under.length === 1 && plain(host.textContent).length <= SHORT;
          const note = under.map(({ label, words }) => (isPriceOnly ? words : `${label} = ${words}`)).join(' · ');
          // The page's own empty ::after held its floats; ours must go on doing that.
          if (!this.hosts.has(host) && getComputedStyle(host, '::after').clear === 'both')
            host.setAttribute(CLEARS, '');
          host.setAttribute(NOTE, note);
          if (isFlexRow(this.style(host))) host.setAttribute(ROW, '');
        }
        this.markBeside(host, beside);
        this.hosts.set(host, host.textContent);
      }
      // Where the words do not fit in a fixed box, they would cover something else: show them on pointing instead.
      const tooBig = [...notes.keys()].filter((host) => before.get(host) && !this.fits(before.get(host)));
      for (const host of tooBig) {
        const { under, beside } = notes.get(host);
        this.removeNote(host);
        if (host.title) continue;
        host.title = [...new Set([...under, ...beside].map(({ words }) => words))].join(' · ');
        this.titled.add(host);
        this.hosts.set(host, host.textContent);
      }
      this.observer.takeRecords(); // our own changes
    }

    boxes(host) {
      const boxes = [];
      for (let el = host, i = 0; el && el !== document.body && i < 6; el = el.parentElement, i++) {
        boxes.push({ el, over: el.scrollHeight - el.clientHeight, wide: el.scrollWidth - el.clientWidth });
      }
      return boxes;
    }

    fits(boxes) {
      return boxes.every(({ el, over, wide }) => {
        const { overflowY } = this.style(el);
        if (isInline(this.style(el)) || this.style(el).display.startsWith('table') || /auto|scroll/.test(overflowY))
          return true;
        // A "read more" box cuts its text by design, and grows when it is opened.
        if (over > 2 && /hidden|clip/.test(overflowY)) return true;
        return (
          el.scrollHeight - el.clientHeight <= Math.max(over, 0) + 2 &&
          el.scrollWidth - el.clientWidth <= Math.max(wide, 0) + 2
        );
      });
    }
  }

  SugamFeatures.numbersHelper = {
    setupNumbersHelper(options = {}) {
      this.teardownNumbersHelper();
      this.numberNotes = new NumberNotes({
        ...options,
        lang: this.settings?.language || 'en',
        // Translation works on whole sentences, so none may be split while it is on.
        keepWhole: !!this.settings?.translate?.enabled
      });
    },

    teardownNumbersHelper() {
      this.numberNotes?.stop();
      this.numberNotes = null;
    }
  };
})();
