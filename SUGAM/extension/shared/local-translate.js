/**
 * SUGAM - On-device translation
 * Uses the translator that is built into Chrome (the Translator API). It needs no key and no
 * internet connection once Chrome has downloaded the language pack, and the text never leaves
 * the device. Hindi and English are supported.
 * Everything here goes through globalThis, so it can be unit-tested with a stand-in translator.
 */

const SugamLocalTranslate = {
  /** Largest piece sent to the translator at once (Chrome limits the size of one request). */
  CHUNK_SIZE: 900,

  /** @returns {Promise<'unsupported'|'unavailable'|'downloadable'|'downloading'|'available'>} */
  async availability(source, target) {
    const api = globalThis.Translator;
    if (!api || typeof api.availability !== 'function') return 'unsupported';
    try {
      return await api.availability({ sourceLanguage: source, targetLanguage: target });
    } catch {
      return 'unavailable';
    }
  },

  isUsable(state) {
    return state === 'available' || state === 'downloadable' || state === 'downloading';
  },

  /** Best guess of the language of `text`; English when Chrome cannot tell (or has no detector). */
  async detectLanguage(text) {
    const api = globalThis.LanguageDetector;
    try {
      if (api && (await api.availability()) === 'available') {
        const detector = await api.create();
        const [best] = await detector.detect(String(text).slice(0, 500));
        if (best && best.confidence >= 0.6 && best.detectedLanguage && best.detectedLanguage !== 'und') {
          return best.detectedLanguage;
        }
      }
    } catch {
      // Detection is a nicety; fall through to English.
    }
    return 'en';
  },

  /** Splits text at paragraph, then sentence, then word breaks so no piece is longer than `max`. */
  chunk(text, max = SugamLocalTranslate.CHUNK_SIZE) {
    const pieces = [];
    let current = '';
    const push = (part) => {
      if (current && current.length + part.length + 1 > max) {
        pieces.push(current);
        current = '';
      }
      current = current ? `${current} ${part}` : part;
    };
    for (const sentence of String(text).split(/(?<=[.!?।॥])\s+|\n+/)) {
      const s = sentence.trim();
      if (!s) continue;
      if (s.length <= max) {
        push(s);
        continue;
      }
      for (let i = 0; i < s.length; i += max) push(s.slice(i, i + max));
    }
    if (current) pieces.push(current);
    return pieces;
  },

  /** The language the page is written in: its <html lang>, else Chrome's guess from the text. */
  async pageLanguage(doc = globalThis.document, sampleText = '') {
    const declared = String(doc?.documentElement?.getAttribute('lang') || '')
      .toLowerCase()
      .split('-')[0];
    if (/^[a-z]{2,3}$/.test(declared)) return declared;
    return SugamLocalTranslate.detectLanguage(sampleText);
  },

  /**
   * Opens a translator that can be used many times; call destroy() when finished.
   * @param {{source?:string, target:string, onProgress?:(percent:number)=>void, timeoutMs?:number}} options
   *   onProgress is told how much of the one-time language pack has been downloaded (0-100).
   *   timeoutMs is how long to wait for Chrome to get the language pack ready.
   * @returns {Promise<{translate:(text:string)=>Promise<string>, destroy:()=>void}>}
   */
  async open({ source = 'en', target, onProgress, timeoutMs = 90000 } = {}) {
    const api = globalThis.Translator;
    if (!api) throw new Error('This browser has no built-in translator.');
    // If Chrome never starts (or finishes) the one-time language pack download, stop waiting
    // instead of leaving the person looking at a spinner for ever.
    let timer;
    const stalled = new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error('The language pack did not download. Check your internet connection and try again.')),
        timeoutMs
      );
    });
    let translator;
    try {
      translator = await Promise.race([
        api.create({
          sourceLanguage: source,
          targetLanguage: target,
          monitor(monitor) {
            monitor.addEventListener('downloadprogress', (event) => {
              if (onProgress) onProgress(Math.round((event.loaded || 0) * 100));
            });
          }
        }),
        stalled
      ]);
    } finally {
      clearTimeout(timer);
    }
    return {
      async translate(text) {
        const out = [];
        for (const piece of SugamLocalTranslate.chunk(text)) out.push(await translator.translate(piece));
        return out.join('\n\n');
      },
      destroy() {
        if (typeof translator.destroy === 'function') translator.destroy();
      }
    };
  },

  /** Translates `text` in one go (opens a translator, uses it, closes it). */
  async translate(text, options = {}) {
    const translator = await SugamLocalTranslate.open(options);
    try {
      return await translator.translate(text);
    } finally {
      translator.destroy();
    }
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamLocalTranslate };
}
