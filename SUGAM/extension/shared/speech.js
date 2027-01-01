/**
 * SUGAM - Speech
 * Everything that speaks (Read aloud, the Easy cards, Explain this word, Money practice) uses this file.
 *
 *  - Only voices on the computer are used. An online voice would send the text to Google or Microsoft.
 *  - The language is taken from the text itself: a page marked English may hold Hindi.
 *  - Amounts are rewritten first: "₹5.84 Lakh" -> "5.84 lakh rupees", "₹49,999" -> "49 thousand 999 rupees".
 *  - Codes and card numbers are never spoken.
 */

const SugamSpeech = {
  MAX_PART: 200,

  // Writing systems that tell the language. Latin letters are taken as the page's own language.
  SCRIPTS: [
    ['hi', /\p{Script=Devanagari}/gu],
    ['or', /\p{Script=Oriya}/gu],
    ['bn', /\p{Script=Bengali}/gu],
    ['ta', /\p{Script=Tamil}/gu],
    ['te', /\p{Script=Telugu}/gu],
    ['kn', /\p{Script=Kannada}/gu],
    ['ml', /\p{Script=Malayalam}/gu],
    ['gu', /\p{Script=Gujarati}/gu],
    ['pa', /\p{Script=Gurmukhi}/gu],
    ['ur', /\p{Script=Arabic}/gu]
  ],
  SAME_SCRIPT: { mr: 'hi', ne: 'hi', sa: 'hi', as: 'bn', ar: 'ur', fa: 'ur' },

  base(lang) {
    return (lang || '').toLowerCase().split(/[-_]/)[0];
  },

  /** The language of a piece of text. `pageLang` decides only where the letters allow it. */
  langOf(text, pageLang = '') {
    const page = this.base(pageLang);
    const latin = (text.match(/\p{Script=Latin}/gu) || []).length;
    for (const [lang, letters] of this.SCRIPTS) {
      const count = (text.match(letters) || []).length;
      // Hindi text often holds English names, such as "PM-Kisan योजना".
      if (count && count >= latin / 2) return this.SAME_SCRIPT[page] === lang ? pageLang : lang;
    }
    const isLatinPage = page && !this.SAME_SCRIPT[page] && !this.SCRIPTS.some(([lang]) => lang === page);
    if (!latin) return pageLang || 'en'; // only numbers
    return isLatinPage ? pageLang : 'en';
  },

  /** The name of a language, for messages. */
  languageName(lang, uiLang = 'en') {
    try {
      return new Intl.DisplayNames([uiLang], { type: 'language' }).of(this.base(lang));
    } catch {
      return lang;
    }
  },

  /** The voices on this computer. Chrome gives an empty list until it has loaded them. */
  async localVoices() {
    const synth = window.speechSynthesis;
    if (!synth) return [];
    if (!synth.getVoices().length) {
      await new Promise((resolve) => {
        synth.addEventListener?.('voiceschanged', resolve, { once: true });
        setTimeout(resolve, 1000);
      });
    }
    return synth.getVoices().filter((voice) => voice.localService);
  },

  pickVoice(voices, lang) {
    const wanted = (lang || '').toLowerCase().replace('_', '-');
    const code = (voice) => voice.lang.toLowerCase().replace('_', '-');
    const same = voices.filter((voice) => this.base(voice.lang) === this.base(lang));
    const exact = same.filter((voice) => code(voice) === wanted);
    const from = exact.length ? exact : same;
    return from.find((voice) => voice.default) || from[0] || null;
  },

  /* ---------- What is said ---------- */

  _amount: null,

  amountPattern() {
    if (this._amount) return this._amount;
    const sign = '(?<![\\p{L}\\p{M}\\d])(?:₹|rs\\.?|inr|रु\\.?|रू\\.?)\\s*';
    const number = '\\d+(?:,\\d+)*(?:\\.\\d+)?';
    const unit = `(?:\\s*(${SugamNumberWords.UNITS.map(([words]) => words).join('|')})(?![\\p{L}\\p{M}\\d]))?`;
    const after = '\\s*(?:/-|rupees(?!\\p{L})|रुपये|रुपए|रूपये)';
    this._amount = new RegExp(
      `${sign}(${number})(?:\\s*(?:-|–|—|to|से)\\s*(${number}))?${unit}(?:${after})?|` +
        `(?<![\\d.,])(${number})${unit}${after}`,
      'giu'
    );
    return this._amount;
  },

  /** Amounts in the words of `lang`. With `inWords` off, only the sign is said: "49,999 rupees". */
  sayAmounts(text, lang, inWords = true) {
    const vocab = SugamNumberWords.VOCAB[this.base(lang)];
    if (!vocab) return text; // no words for this language yet
    const plain = text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
    const say = (raw, unit) => {
      if (unit) return `${raw.replace(/,/g, '')} ${unit}`;
      if (!inWords) return raw;
      const value = parseFloat(raw.replace(/,/g, ''));
      return SugamNumberWords.formatAmountInWords(value, vocab)?.replace(new RegExp(` ${vocab.rupees}$`), '') ?? raw;
    };
    const unitWord = (word) => {
      const short = { l: 'lakh', lpa: 'lakh', cr: 'crore', k: 'thousand' }[word?.toLowerCase()];
      return short ? vocab[short] : word?.toLowerCase();
    };
    const spoken = plain.replace(this.amountPattern(), (whole, first, second, unit1, lone, unit2) => {
      const raw = first ?? lone;
      const unit = unitWord(unit1 ?? unit2);
      if (!SugamNumberWords.hasGoodCommas(raw)) return whole;
      const end = (words) => (words.includes(vocab.paise) ? words : `${words} ${vocab.rupees}`);
      if (!second) return end(say(raw, unit));
      if (unit) return `${raw} ${vocab.to} ${second} ${unit} ${vocab.rupees}`;
      // "₹500 - 2 items": the second number is not money.
      if (parseFloat(second.replace(/,/g, '')) <= parseFloat(raw.replace(/,/g, ''))) {
        return `${end(say(raw))}${whole.slice(whole.indexOf(raw) + raw.length)}`;
      }
      return end(`${say(raw)} ${vocab.to} ${say(second)}`);
    });
    if (!inWords) return spoken;
    // "1,50,000 farmers": an English voice may not know Indian commas.
    return spoken.replace(/(?<![\d,.])\d{1,2}(?:,\d{2})+,\d{3}(?![\d,]|\.\d)/g, (raw) => say(raw));
  },

  /** Leaves out one-time codes, PINs, passwords and long card, Aadhaar or account numbers. */
  hideCodes(text, lang) {
    const hidden = this.base(lang) === 'hi' ? 'छिपा हुआ नंबर' : 'hidden number';
    return text
      .replace(/(?<![\d,.])\d(?:[ -]?\d){11,18}(?![\d,])/g, (digits) => {
        const groups = digits.split(/[ -]/);
        const areYears = groups.length > 1 && groups.every((group) => /^(19|20)\d\d$/.test(group));
        return areYears ? digits : hidden;
      })
      .replace(
        /((?:\b(?:otp|cvv|cvc|password|passcode|(?:one[- ]time|verification|security) code)\b|\bPIN\b(?!\s*code)|ओटीपी|पासवर्ड)[^\d.।]{0,25})\d(?:[ -]?\d){2,7}(?!\d)/gi,
        (whole, before) => (/\bpin\b/.test(before) ? whole : `${before}${hidden}`)
      )
      .replace(
        /(?<![\d,.])\d{3,8}(?=\s+(?:is|as)\s+(?:your|the)\b[^.]{0,30}\b(?:otp|pin|code|password|passcode)\b)/gi,
        hidden
      );
  },

  /** The exact words for the voice. */
  spoken(text, lang, { amounts = true } = {}) {
    const clean = text
      .replace(/\*\*/g, '')
      .replace(/(?:https?:\/\/|www\.)([^\s/]+)\S*/gi, (_, host) => host.replace(/^www\./, ''));
    return this.sayAmounts(this.hideCodes(clean, lang), lang, amounts);
  },

  /* ---------- Parts ---------- */

  // A full stop after these does not end a sentence.
  ABBREVIATION:
    /(?:^|[\s("'])(?:\p{L}|(?:\p{L}\.)+\p{L}|Rs|No|Dr|Mr|Mrs|Ms|Smt|Shri|St|Sr|Jr|vs|Govt|Dept|Ltd|Pvt|approx|रु|डॉ)\.$/iu,

  /** Cuts a text into sentences, and a long sentence at its commas. Returns places in `text`. */
  split(text, max = this.MAX_PART) {
    const parts = [];
    const add = (start, end) => {
      while (end - start > max) {
        const room = text.slice(start, start + max);
        // After a comma, or else between two words that are not part of one number or amount.
        const cut =
          Math.max(...[...room.matchAll(/[,;:–—]\s(?!\d)/g)].map((m) => m.index + 1), 0) ||
          Math.max(...[...room.matchAll(/[^\s\d₹.]\s(?=\D)/gu)].map((m) => m.index + 1), 0) ||
          max;
        parts.push({ start, end: start + cut });
        start += cut;
        while (/\s/.test(text[start] || '')) start += 1;
      }
      if (/[\p{L}\p{N}]/u.test(text.slice(start, end))) parts.push({ start, end });
    };
    let start = 0;
    for (const { 0: mark, index } of text.matchAll(/[.!?।]+["'”’)\]]*(?=\s)|\n+/g)) {
      if (index < start) continue;
      const end = index + mark.length;
      if (mark === '.' && this.ABBREVIATION.test(text.slice(Math.max(0, end - 20), end))) continue;
      add(start, end);
      start = end;
      while (/\s/.test(text[start] || '')) start += 1;
    }
    if (start < text.length) add(start, text.length);
    return parts;
  },

  /* ---------- Speaking ---------- */

  /**
   * All tabs share one voice. Writing who speaks now lets another tab stop by itself (see read-aloud.js);
   * only then is its last sentence cut off.
   */
  async takeVoice(id) {
    await globalThis.chrome?.storage?.local?.set({ sugamReading: id });
    await new Promise((resolve) => setTimeout(resolve, 80));
    window.speechSynthesis.cancel();
  },

  utterance(text, lang, voice, { rate = 0.9, pitch = 1, amounts = true } = {}) {
    const utterance = new SpeechSynthesisUtterance(this.spoken(text, lang, { amounts }));
    utterance.voice = voice;
    utterance.lang = voice.lang;
    utterance.rate = rate;
    utterance.pitch = pitch;
    return utterance;
  },

  _run: 0,

  stop() {
    this._run += 1;
    window.speechSynthesis?.cancel();
  },

  /**
   * Speaks a short text. When this computer has no voice for it, the button that was pressed says so.
   * @returns {Promise<boolean>} true when it was spoken to the end
   */
  async say(text, { lang = '', button = null, ...options } = {}) {
    const run = ++this._run;
    const voices = await this.localVoices();
    const language = this.langOf(text, lang);
    const voice = this.pickVoice(voices, language);
    if (!voice) {
      if (button) {
        button.textContent = this.noVoiceMessage(language);
        button.removeAttribute('aria-label');
      }
      return false;
    }
    const id = `say-${Date.now()}-${Math.random()}`;
    // Something else has begun to speak, or Speak is listening, here or in another tab: this must stop.
    const changed = globalThis.chrome?.storage?.onChanged;
    const onTaken = (changes, area) => {
      const taken = area === 'local' && changes.sugamReading?.newValue;
      if (taken && taken !== id && run === this._run) this._run += 1;
    };
    changed?.addListener(onTaken);
    try {
      await this.takeVoice(id);
      return await this._sayParts(run, text, language, voice, options);
    } finally {
      changed?.removeListener(onTaken);
    }
  },

  async _sayParts(run, text, language, voice, options) {
    for (const { start, end } of this.split(text)) {
      if (run !== this._run) return false;
      const utterance = this.utterance(text.slice(start, end), language, voice, options);
      await new Promise((resolve) => {
        utterance.onend = resolve;
        utterance.onerror = resolve;
        window.speechSynthesis.speak(utterance);
      });
    }
    return run === this._run;
  },

  /** Windows can add a Hindi voice itself, so there the message also says how. */
  noVoiceMessage(lang) {
    const message = SugamI18n.get('readNoVoice', { language: this.languageName(lang, SugamI18n.currentLang) });
    const canAdd = this.base(lang) === 'hi' && /Windows/.test(globalThis.navigator?.userAgent);
    return canAdd ? `${message} ${SugamI18n.get('readAddVoice')}` : message;
  }
};

if (typeof module !== 'undefined') {
  globalThis.SugamNumberWords ??= require('./number-words.js').SugamNumberWords;
  module.exports = { SugamSpeech };
}
