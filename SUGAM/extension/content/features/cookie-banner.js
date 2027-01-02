/**
 * SUGAM - Cookie messages (part of "Stop the movement")
 * Hides a cookie message, also one that comes late. It presses nothing, so no choice is made for the person.
 * A message is known by what it says and does, not by the name of the website or of the product behind it.
 * Methods are mixed into SugamEngine, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

(() => {
  const LOOK = 700; // ms between two looks
  const STEP = 32; // pixels between two places to look at: a message can be one line high
  const COOKIE = /cookie|कुकी/i;
  const PRIVACY = /cookie|कुकी|consent|privacy|gdpr/i;
  const CHOICE =
    /consent|privacy|policy|accept|agree|allow|reject|decline|analytics|personali|experience|preferences|settings|स्वीकार|सहमत|गोपनीय|नीति|अनुमति/i;
  const PAYWALL = /subscri|abonn|abbon|membership|\bpay\b|[₹€£$]\s?\d|सदस्यता/i;
  const FRAME_WAIT = 4; // looks to wait until a frame has loaded its words
  const CONTROL = 'a, button, [role="button"], input[type="button"], input[type="submit"]';
  const TYPED =
    'textarea, select, input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="hidden"])';

  // Chrome throws an error when it is asked about an SVG picture.
  const shadowOf = (el) => (el instanceof HTMLElement ? chrome.dom.openOrClosedShadowRoot(el) : null);
  const parentOf = (el) => el.parentElement ?? el.getRootNode().host ?? null;
  const namesOf = (el) => `${el.id} ${el.getAttribute('class') || ''} ${el.getAttribute('aria-label') || ''}`;
  const isVisible = (el) => el.checkVisibility({ visibilityProperty: true, opacityProperty: true });

  /** Every element at this point, from the top down, also inside web components. */
  const elementsAt = (x, y, root = document) =>
    root.elementsFromPoint(x, y).flatMap((el) => {
      if (SugamStill.isOurs(el)) return [];
      const shadow = el.getRootNode() === root && shadowOf(el);
      return shadow ? [...elementsAt(x, y, shadow), el] : [el];
    });

  /** What can be read in an element: the plain words, and the words on its links and buttons. */
  function wordsIn(el) {
    const found = { plain: '', controls: '', buttons: 0, isForm: false };
    const visit = (node, isControl) => {
      if (node.nodeType === Node.TEXT_NODE) {
        found[isControl ? 'controls' : 'plain'] += `${node.data} `;
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE || node.matches('script, style, noscript, template')) return;
      if (!isVisible(node) && getComputedStyle(node).display !== 'contents') return;
      if (node.matches(TYPED)) found.isForm = true;
      const isHere = isControl || node.matches(CONTROL);
      if (isHere && !isControl) {
        const isPlainLink = node.matches('a[href]:not([href^="#"], [href^="javascript"], [role="button"])');
        if (!isPlainLink || /btn|button|accept|close/i.test(namesOf(node))) found.buttons++;
        found.controls += `${node.value || ''} `;
      }
      (shadowOf(node) ?? node).childNodes.forEach((child) => visit(child, isHere));
    };
    visit(el, false);
    for (const key of ['plain', 'controls']) found[key] = found[key].replace(/\s+/g, ' ').trim();
    return found;
  }

  function isCookieMessage(el) {
    if (el.matches('html, body, main, article, [role="main"]') || el.matches(':modal')) return false;
    const inner = shadowOf(el)?.textContent ?? '';
    if (!PRIVACY.test(el.textContent + inner)) return false;
    if (SugamMainContent.holdsPage(el) && el.querySelector('h1, main, article')) return false;
    const { plain, controls, buttons, isForm } = wordsIn(el);
    if (isForm || !buttons || plain.length < 15 || plain.length > 8000 || PAYWALL.test(controls)) return false;
    const names = namesOf(el);
    // "Cookie policy" as a link in a menu is not a message, so there must be a sentence too.
    const saysCookie = COOKIE.test(plain) || (COOKIE.test(controls) && plain.length > 40);
    if (saysCookie) return CHOICE.test(`${plain} ${controls}`) || /cookie|consent|gdpr/i.test(names);
    return PRIVACY.test(plain) && /cookie|consent|gdpr/i.test(names);
  }

  /** Some websites load the message as a page of its own. Its words cannot be read, so its names must be clear. */
  const isCookieFrame = (el) =>
    el.tagName === 'IFRAME' &&
    /cookie|consent|gdpr|\bcmp\b/i.test(`${el.src} ${el.title} ${el.name} ${el.id}`) &&
    !SugamFeatures.stillPage.FRAMES_TO_LEAVE.test(`${el.title} ${el.name} ${el.id}`);

  const floats = (el) => /fixed|sticky/.test(getComputedStyle(el).position);

  SugamFeatures.cookieBanner = {
    setupCookieBanner() {
      this.cookies ??= { changed: [], hidden: [], looks: 0, isLeft: false };
      this.startCookieWatch();
    },

    startCookieWatch() {
      clearInterval(this.cookieTimer);
      this.cookieTimer = setInterval(() => this.lookForCookieMessage(), LOOK);
      this.lookForCookieMessage();
    },

    async lookForCookieMessage() {
      const cookies = this.cookies;
      if (!chrome.runtime?.id) return clearInterval(this.cookieTimer);
      if (!cookies || cookies.isLeft || document.hidden || !document.body) return;
      if (SensitiveDetector.isVoiceOff()) return; // bank, payment and password pages
      // The website may show the message again, or lock the page a moment later.
      cookies.hidden.forEach((el) => this.changeStyle(el, 'display', 'none'));
      const message = this.findCookieMessage();
      if (message && !(await this.mayHideFrame(message))) return;
      if (this.cookies !== cookies) return;
      if (message) this.hideCookieMessage(message);
      else if (cookies.looks > 0) {
        this.freePage();
        this.checkPageAfterHiding();
      }
    },

    /**
     * A message in a frame can only be read by the background page. Where the choice is "accept or pay", it stays.
     * Without access to the frame, its name decides.
     */
    async mayHideFrame(message) {
      const cookies = this.cookies;
      const frame = [message, ...message.querySelectorAll('iframe')].find(isCookieFrame);
      if (!frame) return true;
      if (cookies.isReading) return false;
      cookies.isReading = true;
      const words = (await this.askBackground({ action: 'STILL_RUN', step: 'readFrames' })) || [];
      cookies.isReading = false;
      cookies.reads = (cookies.reads || 0) + 1;
      const choices = words.filter((text) => CHOICE.test(text));
      if (!choices.length) return cookies.reads >= FRAME_WAIT;
      if (!choices.some((text) => PAYWALL.test(text))) return true;
      cookies.isLeft = true;
      return false;
    },

    findCookieMessage() {
      const seen = new Set();
      for (let y = innerHeight - 12; y > 0; y -= STEP) {
        for (const x of [0.5, 0.12, 0.88]) {
          const [top] = elementsAt(innerWidth * x, y);
          const chain = [];
          for (let el = top; el && el !== document.body; el = parentOf(el)) chain.push(el);
          if (top && isCookieFrame(top)) return chain.findLast(floats) ?? top;
          // A message floats over the page, or the page itself names it one.
          const messages = chain.filter(
            (el) => !seen.has(el) && (floats(el) || /cookie|consent|gdpr/i.test(namesOf(el))) && isCookieMessage(el)
          );
          chain.forEach((el) => seen.add(el));
          if (messages.length) return messages.findLast(floats) ?? messages.at(-1);
        }
      }
      return null;
    },

    hideCookieMessage(el) {
      const cookies = this.cookies;
      const isFirst = !cookies.hidden.length;
      const { left, top, right, bottom } = el.getBoundingClientRect();
      // The picture of the page changes here. That is not the page moving by itself.
      (this.noteMarks ||= []).push({ left, top, right, bottom, until: Date.now() + 4000 });
      cookies.hidden.push(el);
      this.changeStyle(el, 'display', 'none');
      this.freePage();
      cookies.looks = 5;
      cookies.needsNote ||= isFirst;
      this.checkPageAfterHiding();
    },

    /**
     * A website that shows nothing until a choice is made would leave the person with an empty page: then the
     * message comes back. A page that is still loading is empty too, so it gets some time first.
     */
    checkPageAfterHiding() {
      const cookies = this.cookies;
      const isEmpty = document.body.innerText.trim().length < 100 && document.images.length < 3;
      if (document.readyState === 'complete') cookies.looks--;
      if (isEmpty && cookies.looks <= 0) return this.showCookieMessage();
      if (isEmpty || !cookies.needsNote) return;
      cookies.needsNote = false;
      this.showCookieNote();
    },

    /** Takes away what the message put over the page: a dark layer, blur, and a lock on scrolling. */
    freePage() {
      for (const [x, y] of [
        [0.5, 0.5],
        [0.1, 0.3],
        [0.9, 0.7]
      ]) {
        for (const el of elementsAt(innerWidth * x, innerHeight * y)) {
          if (el === document.body || el === document.documentElement) break;
          const { width, height } = el.getBoundingClientRect();
          const isLayer =
            /fixed|absolute/.test(getComputedStyle(el).position) &&
            width >= innerWidth * 0.95 &&
            height >= innerHeight * 0.95 &&
            !el.innerText?.trim() &&
            !shadowOf(el) &&
            !el.matches('img, video, canvas, iframe, svg') &&
            !el.querySelector('img, video, canvas, iframe, svg, input');
          if (!isLayer) break;
          this.cookies.hidden.push(el);
          this.changeStyle(el, 'display', 'none');
        }
      }
      for (const el of document.querySelectorAll('body, body > *')) {
        if (getComputedStyle(el).filter.includes('blur')) this.changeStyle(el, 'filter', 'none');
      }
      for (const el of document.querySelectorAll('body > [inert]')) {
        el.inert = false;
        this.cookies.changed.push(() => (el.inert = true));
      }
      const [html, body] = [document.documentElement, document.body];
      const bodyStyle = getComputedStyle(body);
      if (bodyStyle.position === 'fixed') {
        const from = -parseFloat(bodyStyle.top) || 0;
        this.changeStyle(body, 'position', 'static');
        window.scrollTo(0, from);
      }
      if (html.scrollHeight <= innerHeight + 4) return;
      for (const el of [html, body]) {
        if (/hidden|clip/.test(getComputedStyle(el).overflowY)) this.changeStyle(el, 'overflow-y', 'auto');
      }
    },

    /** Changes one style and remembers how to put it back. */
    changeStyle(el, name, value) {
      if (el.style.getPropertyValue(name) === value && el.style.getPropertyPriority(name)) return;
      const hadStyle = el.hasAttribute('style');
      const before = [el.style.getPropertyValue(name), el.style.getPropertyPriority(name)];
      el.style.setProperty(name, value, 'important');
      this.cookies.changed.push(() => {
        el.style.setProperty(name, ...before);
        if (!hadStyle && !el.getAttribute('style')) el.removeAttribute('style');
      });
    },

    putCookieMessageBack() {
      this.cookies?.changed.reverse().forEach((undo) => undo());
      this.removeNote('cookies');
    },

    /** The person wants to see it, or the page does not work without it: it stays until the next page. */
    showCookieMessage() {
      clearInterval(this.cookieTimer);
      this.cookieTimer = null;
      this.putCookieMessageBack();
      this.cookies = { changed: [], hidden: [], looks: 0, isLeft: true };
    },

    showCookieNote() {
      const card = this.ensureNote('cookies');
      const words = t('cookieHidden');
      card.querySelector('.sugam-note-head span').textContent = t('cookieTitle');
      card.querySelector('button').setAttribute('aria-label', t('close'));
      const show = document.createElement('button');
      show.type = 'button';
      show.className = 'sugam-note-action';
      show.textContent = t('cookieShow');
      show.addEventListener('click', () => this.showCookieMessage());
      card.querySelector('.sugam-note-words').replaceChildren(words, show);
      this.announceToScreenReader(words);
      this.shrinkSoon(card);
    },

    teardownCookieBanner() {
      clearInterval(this.cookieTimer);
      this.cookieTimer = null;
      this.putCookieMessageBack();
      this.cookies = null;
    }
  };
})();
