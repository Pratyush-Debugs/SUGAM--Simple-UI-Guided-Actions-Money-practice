/**
 * SUGAM - Number words
 * Decides which numbers on a page get a plain-words helper and writes that helper text.
 * Kept free of DOM code so it can be unit-tested.
 *
 * Rules (a wrong amount is worse than no amount, so when unsure we leave the text alone):
 *  - "₹2,500", "Rs. 1,50,000", "INR 99.50"      -> spelled out in Indian units.
 *  - "₹5 million", "Rs 7.71 trillion"            -> converted to Indian units (50 lakh, ...).
 *  - "₹1,457 crore", "Rs 2 lakh", "₹5k"           -> already in words or unclear: left alone.
 *  - "1,50,000" with no currency sign            -> spelled out (Indian comma grouping only).
 *  - "1,50,000 crore", "12,345"                   -> left alone.
 *  - Isolated 10/12/16 digit numbers (phone, Aadhaar, card) get spaces; hashes, IDs, dates do not.
 */

const SugamNumberWords = {
  VOCAB: {
    en: { crore: 'crore', lakh: 'lakh', thousand: 'thousand', rupees: 'rupees', paise: 'paise' },
    hi: { crore: 'करोड़', lakh: 'लाख', thousand: 'हज़ार', rupees: 'रुपये', paise: 'पैसे' }
  },

  // Unit words that may follow an amount, in English or Hindi.
  INDIAN_UNITS: [
    'crores',
    'crore',
    'cr',
    'करोड़',
    'करोड',
    'lakhs',
    'lakh',
    'lacs',
    'lac',
    'लाख',
    'thousand',
    'हज़ार',
    'हजार'
  ],
  INTERNATIONAL_UNITS: {
    trillions: 1e12,
    trillion: 1e12,
    tn: 1e12,
    ट्रिलियन: 1e12,
    billions: 1e9,
    billion: 1e9,
    bn: 1e9,
    बिलियन: 1e9,
    millions: 1e6,
    million: 1e6,
    mn: 1e6,
    मिलियन: 1e6
  },

  CURRENCY_BEFORE: /(?:₹|\bRs\.?|\bINR)\s*$/i,

  // A number: plain digits, or digits grouped with commas (1,457 / 1,50,000), optional decimals.
  // Not inside a longer word/number (hashes, IDs, "v1.5", "1,2,3" lists), and not "5k".
  NUMBER: /(?<![\w]|\d,|\d\.)(?:\d{1,3}(?:,\d{2,3})+|\d+)(?:\.\d+)?(?!\w|,\d|\.\d)/gu,

  /** 771000 -> "7,71,000" (Indian grouping) */
  groupIndian(n) {
    const s = String(Math.trunc(n));
    if (s.length <= 3) return s;
    return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3);
  },

  /** @returns {string|null} words for a rupee amount, or null when it is too large to say exactly */
  formatAmountInWords(value, vocab) {
    if (!Number.isFinite(value) || value < 0 || value > 9e15) return null;
    let rupees = Math.floor(value);
    let paise = Math.round((value - rupees) * 100);
    if (paise === 100) {
      rupees += 1;
      paise = 0;
    }
    const parts = [];
    let rest = rupees;
    const crore = Math.floor(rest / 1e7);
    rest %= 1e7;
    const lakh = Math.floor(rest / 1e5);
    rest %= 1e5;
    const thousand = Math.floor(rest / 1e3);
    rest %= 1e3;
    if (crore > 0) parts.push(`${SugamNumberWords.groupIndian(crore)} ${vocab.crore}`);
    if (lakh > 0) parts.push(`${lakh} ${vocab.lakh}`);
    if (thousand > 0) parts.push(`${thousand} ${vocab.thousand}`);
    if (rest > 0) parts.push(`${rest}`);
    const rupeeText = parts.length > 0 ? `${parts.join(' ')} ${vocab.rupees}` : '';
    if (paise > 0) return rupeeText ? `${rupeeText} ${paise} ${vocab.paise}` : `${paise} ${vocab.paise}`;
    return rupeeText || `0 ${vocab.rupees}`;
  },

  /** Finds a unit word at the start of `text` ("  crore", " million."). */
  readUnit(text) {
    const lead = text.match(/^\s{0,3}/)[0].length;
    const rest = text.slice(lead);
    if (!rest) return null;
    const stop = '(?![\\p{L}\\p{M}\\p{N}])';
    const words = SugamNumberWords.INDIAN_UNITS.concat(Object.keys(SugamNumberWords.INTERNATIONAL_UNITS));
    const re = new RegExp(`^(${words.join('|')})${stop}`, 'iu');
    const m = rest.match(re);
    if (!m) return null;
    const word = m[1].toLowerCase();
    const multiplier = SugamNumberWords.INTERNATIONAL_UNITS[word];
    return { length: lead + m[1].length, word, multiplier: multiplier || null };
  },

  /**
   * Adds plain-words help to the numbers in one piece of text.
   * @param {string} text
   * @param {{lang?:string, showWords?:boolean, chunkDigits?:boolean, currencyBefore?:boolean, tail?:string}} options
   *   currencyBefore: a currency sign sits just before this text (in the previous element).
   *   tail: the text that comes right after this text (in the next element).
   * @returns {{text:string, changed:boolean}}
   */
  annotate(text, options = {}) {
    const vocab = SugamNumberWords.VOCAB[options.lang] || SugamNumberWords.VOCAB.en;
    const showWords = options.showWords !== false;
    const chunkDigits = options.chunkDigits !== false;
    const tail = options.tail || '';
    const re = new RegExp(SugamNumberWords.NUMBER.source, 'gu');
    let out = '';
    let last = 0;
    let match;
    // After "Rs 16,198 crore", a later "Rs 15,849" in the same text usually means crore too.
    let sawIndianUnit = false;

    while ((match = re.exec(text)) !== null) {
      const raw = match[0];
      const start = match.index;
      const end = start + raw.length;
      const before = text.slice(0, start);
      const after = text.slice(end);
      const hasSign =
        SugamNumberWords.CURRENCY_BEFORE.test(before) || (options.currencyBefore === true && before.trim() === '');
      // The unit may sit in the next element when this number ends the text.
      const unit = SugamNumberWords.readUnit(after) || (after.trim() === '' ? SugamNumberWords.readUnit(tail) : null);
      const unitInText = unit && SugamNumberWords.readUnit(after) !== null;
      const value = parseFloat(raw.replace(/,/g, ''));
      let note = null;
      let insertAt = end;

      if (showWords && Number.isFinite(value)) {
        const decimals = (raw.split('.')[1] || '').length;
        if (unit && !unit.multiplier) sawIndianUnit = true;
        if (unit) {
          // Only "₹ <number> million/billion/trillion" is worth converting, and only when the unit is
          // in the same text so the note lands after it. Indian units are already words.
          if (hasSign && unit.multiplier && unitInText && value > 0) {
            note = SugamNumberWords.formatAmountInWords(Math.round(value * unit.multiplier), vocab);
            insertAt = end + unit.length;
          }
        } else if (hasSign) {
          if (value >= 1 && decimals <= 2 && !sawIndianUnit) note = SugamNumberWords.formatAmountInWords(value, vocab);
        } else if (/^\d{1,2}(?:,\d{2})+,\d{3}(?:\.\d{1,2})?$/.test(raw) && value >= 1000) {
          note = SugamNumberWords.formatAmountInWords(value, vocab);
        }
        // The page already explains the amount in its own brackets.
        if (note && /^\s*\([^)]*(?:lakh|crore|thousand|hundred|rupee|₹|Rs)/i.test(text.slice(insertAt))) note = null;
      }

      if (note) {
        out += text.slice(last, insertAt) + ` (${note})`;
        last = insertAt;
        continue;
      }

      if (chunkDigits && !hasSign && !unit && /^\d+$/.test(raw) && [10, 12, 16].includes(raw.length)) {
        const okBefore = start === 0 || /[\s([“"']/.test(text[start - 1]);
        const okAfter = end === text.length || /[\s)\]”"',;:!?]/.test(text[end]) || /^\.(?:\s|$)/.test(text.slice(end));
        if (okBefore && okAfter) {
          const groups = raw.length === 10 ? [5, 5] : raw.length === 12 ? [4, 4, 4] : [4, 4, 4, 4];
          let pos = 0;
          const spaced = groups.map((g) => raw.slice(pos, (pos += g))).join(' ');
          out += text.slice(last, start) + spaced;
          last = end;
        }
      }
    }

    out += text.slice(last);
    return { text: out, changed: out !== text };
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamNumberWords };
}
