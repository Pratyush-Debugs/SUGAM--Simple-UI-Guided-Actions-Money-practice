/**
 * SUGAM - Translate page (in place)
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 *
 * Replaces the page's own text with Hindi (or English) right where it stands, using Chrome's
 * on-device translator (shared/local-translate.js). No key is needed and the text never leaves
 * the device. Only text that is on screen (or about to be) is translated, so long pages stay fast.
 * Turning Translate off, or the master switch off, puts every original word back exactly.
 *
 * The popup gets the one-time language pack when Translate is turned on. Even then, Chrome lets each
 * website translate only after a press on that website, so a card with one button is shown there.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.translatePage = {
  setupTranslatePage(options = {}) {
    this.teardownTranslatePage();
    if (isPageSensitive()) return; // never rewrite banking, payment or password pages

    const target = options.targetLanguage === 'en' ? 'en' : 'hi';
    const run = { target, stopped: false, records: [], queue: [], seen: new WeakSet() };
    // Remembered across turning other helpers on and off, so the page is not translated twice.
    this.translateCache = this.translateCache || new Map();
    this.translateRun = run;
    this.translateStarted = this.startTranslating(run).catch(() => {});
  },

  /** For the popup: is a button waiting for a press on the page? */
  async translateStatus() {
    await this.translateStarted;
    return { needsPress: this.isTranslateCardOpen() };
  },

  isTranslateCardOpen() {
    return !!this.voiceCard && this.voiceCard.dataset.about === 'translate';
  },

  /** The card that says why this page is not translated yet. Closed by the person, it stays closed here. */
  showTranslateCard(source, target, state) {
    if (this.translateCardClosed || this.voiceCard) return;
    const canStart = SugamLocalTranslate.isUsable(state);
    const again = () => this.setupTranslatePage(this.settings.translate);
    this.showVoiceCard({
      about: 'translate',
      title: t(canStart ? 'voHindiOnce' : 'translateNotHere'),
      buttons: canStart ? [this.translateButton(source, target, again)] : [],
      isResult: !canStart
    });
    if (!canStart) this.translateCardClosed = true; // said once
  },

  /** Chrome gets a language only after a press. Returns the button for the card: [label, onPress]. */
  translateButton(source, target, onReady) {
    const press = async () => {
      const show = (title) => this.showVoiceCard({ about: 'translate', title });
      show(t('voReady'));
      try {
        const onProgress = (percent) => this.isTranslateCardOpen() && show(t('translateDownloading', { percent }));
        (await SugamLocalTranslate.open({ source, target, onProgress })).destroy();
        if (this.isTranslateCardOpen()) this.closeVoiceCard();
        onReady();
      } catch (error) {
        show(error.message);
      }
    };
    return [t(target === 'hi' ? 'voHindiGet' : 'translateGetEnglish'), press];
  },

  async startTranslating(run) {
    const source = await SugamLocalTranslate.pageLanguage(document, document.body?.innerText?.slice(0, 500) || '');
    if (run.stopped || source === run.target) return;
    const state = await SugamLocalTranslate.availability(source, run.target);
    if (run.stopped) return;
    if (state !== 'available') {
      run.hasAsked = true;
      return this.showTranslateCard(source, run.target, state);
    }
    const translator = await SugamLocalTranslate.open({ source, target: run.target, timeoutMs: 10000 });
    if (run.stopped) {
      translator.destroy();
      return;
    }
    run.translator = translator;
    run.source = source;

    const skip =
      'script, style, noscript, textarea, input, select, option, code, pre, svg, [contenteditable="true"], [translate="no"], .notranslate, #sugam-root, .sugam-bionic-bold';

    // Text on screen (plus some margin) is translated first; the rest waits until it scrolls near.
    run.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          run.observer.unobserve(entry.target);
          for (const node of entry.target.childNodes) {
            if (node.nodeType === 3 && this.isTranslatable(node, run)) run.queue.push(node);
          }
        }
        this.drainTranslateQueue(run);
      },
      { rootMargin: '600px' }
    );
    const watch = (root) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const parents = new Set();
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const parent = node.parentElement;
        if (parent && !parent.closest(skip) && this.isTranslatable(node, run)) parents.add(parent);
      }
      parents.forEach((parent) => run.observer.observe(parent));
    };
    run.skip = skip;
    watch(document.body);

    // Content the site adds later (menus, loaded articles) is translated too.
    let pending = null;
    run.mutations = new MutationObserver((changes) => {
      for (const change of changes) {
        for (const added of change.addedNodes) {
          if (added.nodeType === 1 && !added.closest(skip)) (pending ||= new Set()).add(added);
        }
      }
      if (pending && !run.timer) {
        run.timer = setTimeout(() => {
          run.timer = null;
          const batch = pending;
          pending = null;
          if (!run.stopped) batch.forEach((el) => el.isConnected && watch(el));
        }, 400);
      }
    });
    run.mutations.observe(document.body, { childList: true, subtree: true });
  },

  /** Is this text worth translating: real words, in the page's language, and not yet done? */
  isTranslatable(node, run) {
    if (run.seen.has(node) || node.parentElement?.closest(run.skip || 'script, style')) return false;
    const text = node.nodeValue;
    if (!text || !/\p{L}{2}/u.test(text)) return false;
    const hasDevanagari = /[ऀ-ॿ]/.test(text);
    return run.target === 'hi' ? !hasDevanagari && /[A-Za-z]/.test(text) : hasDevanagari;
  },

  async drainTranslateQueue(run) {
    if (run.draining) return;
    run.draining = true;
    try {
      while (!run.stopped && run.queue.length > 0) {
        const node = run.queue.shift();
        if (!node.isConnected || run.seen.has(node)) continue;
        run.seen.add(node);
        const original = node.nodeValue;
        const core = original.trim();
        const key = `${run.source}|${run.target}|${core}`;
        let translated = this.translateCache.get(key);
        if (translated === undefined) {
          try {
            translated = await run.translator.translate(core);
          } catch {
            continue; // one stubborn piece of text must not stop the rest
          }
          this.translateCache.set(key, translated);
        }
        // The page may have changed this text while we were translating: then leave it alone.
        if (run.stopped || !node.isConnected || node.nodeValue !== original) continue;
        const lead = original.slice(0, original.indexOf(core));
        const trail = original.slice(lead.length + core.length);
        node.nodeValue = lead + translated + trail;
        run.records.push({ node, original });
      }
    } finally {
      run.draining = false;
    }
  },

  teardownTranslatePage() {
    const run = this.translateRun;
    if (!run) return;
    run.stopped = true;
    if (this.isTranslateCardOpen()) this.closeVoiceCard();
    else if (run.hasAsked) this.translateCardClosed = true;
    run.observer?.disconnect();
    run.mutations?.disconnect();
    clearTimeout(run.timer);
    for (const { node, original } of run.records) {
      if (node.isConnected) node.nodeValue = original;
    }
    run.translator?.destroy();
    this.translateRun = null;
  }
};
