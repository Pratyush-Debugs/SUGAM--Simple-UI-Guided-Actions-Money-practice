/**
 * SUGAM - Number words
 * Finds rupee amounts in a piece of text and says them in plain Indian words.
 * Kept free of DOM code so it can be unit-tested.
 *
 * A wrong amount is worse than no amount, so when unsure SUGAM stays silent:
 *  - It is money only with a mark beside it: ₹, Rs, INR, रु, रुपये, rupees or "/-".
 *  - "₹49,999"               -> "49 thousand 999 rupees". Amounts under 1,000 need no help.
 *  - "₹5.84 Lakh"            -> "5 lakh 84 thousand rupees". "₹2 lakh" is already in words.
 *  - "₹7.57 - 8.96 Lakh"     -> "7 lakh 57 thousand to 8 lakh 96 thousand rupees".
 *  - "Rs. 40,000 to Rs. 75 lakh" -> the lakh belongs to the second amount only.
 *  - "₹500 - 2 lakh", "₹1,23,45", "₹1500mAh" -> unclear: silent.
 * SEP marks the edge of an element, so "₹49,999" beside "44% off" is never read as one number.
 */

/* eslint-disable no-control-regex -- SEP is a control character on purpose, as pages never contain it. */
const SugamNumberWords = {
  SEP: '\u0001',
  SMALLEST: 1000,

  VOCAB: {
    en: { crore: 'crore', lakh: 'lakh', thousand: 'thousand', rupees: 'rupees', paise: 'paise', to: 'to' },
    hi: { crore: 'करोड़', lakh: 'लाख', thousand: 'हज़ार', rupees: 'रुपये', paise: 'पैसे', to: 'से' }
  },

  // Longest first. [pattern, multiplier]
  UNITS: [
    ['lakh crores?|lac crores?|लाख करोड़|लाख करोड़', 1e12],
    ['thousand crores?|हज़ार करोड़|हजार करोड़|हज़ार करोड़|हजार करोड़', 1e10],
    ['lakhs?|lacs?|लाख', 1e5],
    ['crores?|करोड़|करोड़|करोड', 1e7],
    ['thousand|हज़ार|हज़ार|हजार', 1e3],
    ['trillions?|tn|ट्रिलियन', 1e12],
    ['billions?|bn|बिलियन', 1e9],
    ['millions?|mn|मिलियन', 1e6],
    ['cr', 1e7],
    ['lpa|l', 1e5],
    ['k', 1e3]
  ],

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
    for (const [size, name] of [
      [1e7, 'crore'],
      [1e5, 'lakh'],
      [1e3, 'thousand']
    ]) {
      const count = Math.floor(rest / size);
      rest %= size;
      if (count > 0) parts.push(`${SugamNumberWords.groupIndian(count)} ${vocab[name]}`);
    }
    if (rest > 0) parts.push(`${rest}`);
    const rupeeText = parts.length > 0 ? `${parts.join(' ')} ${vocab.rupees}` : '';
    if (paise > 0) return rupeeText ? `${rupeeText} ${paise} ${vocab.paise}` : `${paise} ${vocab.paise}`;
    return rupeeText || `0 ${vocab.rupees}`;
  },

  /** Indian (1,50,000) or western (150,000) commas. "1,23,45" is neither. */
  hasGoodCommas(raw) {
    const whole = raw.split('.')[0];
    return !whole.includes(',') || /^\d{1,2}(,\d{2})*,\d{3}$/.test(whole) || /^\d{1,3}(,\d{3})+$/.test(whole);
  },

  _patterns: null,

  patterns() {
    if (this._patterns) return this._patterns;
    const gap = '[\\s\\u0001]{0,4}';
    const sign = '(?<![\\p{L}\\p{M}\\d])(?:₹|rs\\.?|inr|रुपये|रुपए|रूपये|रु\\.?|रू\\.?)';
    const number = '\\d+(?:,\\d+)*(?:\\.\\d+|\\u0001?\\.\\u0001?\\d{2}(?!\\d))?';
    const unit = `(?:${this.UNITS.map(([words]) => words).join('|')})(?![\\p{L}\\p{M}\\d])`;
    this._patterns = {
      sign: new RegExp(`${sign}${gap}$`, 'iu'),
      number: new RegExp(number, 'uy'),
      unit: new RegExp(`(${gap}-?)(${unit})`, 'iuy'),
      after: new RegExp(`\\.?${gap}(?:रुपये|रुपए|रूपये|rupees|/-)`, 'iuy'),
      range: new RegExp(`${gap}(?:-|–|—|to|से)${gap}`, 'iuy'),
      nextSign: new RegExp(`${sign}${gap}`, 'iuy')
    };
    return this._patterns;
  },

  match(name, text, at) {
    const pattern = this.patterns()[name];
    pattern.lastIndex = at;
    return pattern.exec(text);
  },

  /** Reads "5.84 Lakh" at a place in the text. Returns null when the number is not clear. */
  readAmount(text, at) {
    const found = this.match('number', text, at);
    if (!found) return null;
    const raw = found[0].replace(/\u0001/g, '');
    const number = parseFloat(raw.replace(/,/g, ''));
    const decimals = (raw.split('.')[1] || '').replace(/0+$/, '').length;
    let end = at + found[0].length;
    if (!this.hasGoodCommas(raw)) return null;

    let multiplier = 0;
    const unit = this.match('unit', text, end);
    if (unit) {
      const word = unit[2].toLowerCase();
      const acrossEdge = unit[1].includes(this.SEP);
      // "₹1,299" beside a size button "L" is not lakh, and "₹850.50 Cr" may be a credit in a bank statement.
      const isLetter = /^(l|k|lpa)$/.test(word);
      if (isLetter && acrossEdge) {
        if (number < this.SMALLEST) return null;
      } else if (word === 'cr' && /\.\d\d$/.test(raw) && number >= 100) {
        return null;
      } else if (!(isLetter && number >= this.SMALLEST)) {
        multiplier = this.UNITS.find(([words]) => new RegExp(`^(?:${words})$`, 'iu').test(word))[1];
        end += unit[0].length;
        // "6.01 Lakh लाख": the same unit twice
        const again = this.match('unit', text, end);
        if (again && new RegExp(`^(?:${this.UNITS.find(([, m]) => m === multiplier)[0]})$`, 'iu').test(again[2])) {
          end += again[0].length;
        } else if (again) {
          return null; // "5 lakh million"
        }
      }
    }
    // "1500mAh", "12%", "1.2.3", "10:30", "1,200,": a different kind of number, unless the comma ends a phrase.
    if (!multiplier && /^(?:[\p{L}\p{M}\d%:]|[.,/]\d)/u.test(text.slice(end, end + 3))) return null;
    return { number, decimals, multiplier, value: Math.round(number * (multiplier || 1) * 100) / 100, end };
  },

  /** Indian units with whole numbers ("2 lakh") are words already. */
  needsWords(amount) {
    if (amount.value < this.SMALLEST) return false;
    if (!amount.multiplier || amount.decimals > 0) return true;
    return [1e12, 1e9, 1e6, 1e3].includes(amount.multiplier) && !amount.isIndian;
  },

  /**
   * Finds the rupee amounts in a text that deserve help.
   * @returns {{start:number, end:number, words:string}[]} places in `text`, with the words for each
   */
  findAmounts(text, lang = 'en') {
    const vocab = this.VOCAB[lang] || this.VOCAB.en;
    // Devanagari digits have the same length, so places in the text stay right.
    const plain = text.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
    const found = [];
    let croreAt = -1;
    for (let at = 0; at < plain.length; at++) {
      if (!/\d/.test(plain[at]) || /[\d.,]/.test(plain[at - 1] || '')) {
        // "Rs.1,500": the dot belongs to the sign.
        if (!/\d/.test(plain[at]) || !/(?:rs|रु|रू)\.$/iu.test(plain.slice(0, at))) continue;
      }
      const sign = this.patterns().sign.exec(plain.slice(Math.max(0, at - 12), at));
      const first = this.readAmount(plain, at);
      if (!first) {
        at += this.match('number', plain, at)[0].length - 1;
        continue;
      }
      first.isIndian = /lakh|lac|crore|thousand|लाख|करोड|हज/i.test(plain.slice(at, first.end));
      let end = first.end;
      let second = null;
      let unclear = false;

      const range = this.match('range', plain, end);
      if (range) {
        const from = end + range[0].length;
        const nextSign = this.match('nextSign', plain, from);
        const start = from + (nextSign ? nextSign[0].length : 0);
        const next = /\d/.test(plain[start] || '') ? this.readAmount(plain, start) : null;
        const isYear = next && !nextSign && !next.multiplier && /^(?:19|20)\d\d$/.test(String(next.number));
        if (next && !isYear) {
          if (!first.multiplier && next.multiplier) {
            // "7.57 - 8.96 Lakh" and "1,882–1,943 crore" share their unit. "Rs. 40,000 to Rs. 75 lakh" does not:
            // the second has its own sign and the first number is larger. Anything else is unclear.
            const isSmaller = first.number < next.number;
            if (isSmaller && !nextSign) {
              first.multiplier = next.multiplier;
              first.isIndian = /lakh|lac|crore|thousand|लाख|करोड|हज/i.test(plain.slice(start, next.end));
              first.value = Math.round(first.number * next.multiplier * 100) / 100;
            } else if (isSmaller || !nextSign || first.number < this.SMALLEST) {
              unclear = true;
            }
          }
          if (next.value > first.value || unclear) {
            second = next;
            second.isIndian = /lakh|lac|crore|thousand|लाख|करोड|हज/i.test(plain.slice(start, next.end));
            end = next.end;
          }
        } else if (!next && nextSign) {
          unclear = true;
        }
      }

      const after = this.match('after', plain, end);
      const isMoney = !!sign || !!after;
      if (after && !after[0].includes(this.SEP)) end += after[0].length;
      const started = sign ? at - sign[0].length : at;
      at = end - 1;
      if (!isMoney || unclear) continue;
      // After "Rs 16,198 crore", a later "Rs 15,849" in the same text usually means crore too.
      const sameText = croreAt >= 0 && !plain.slice(croreAt, started).includes(this.SEP);
      if (!first.multiplier && !second && sameText && first.value < 1e5) continue;
      if (first.multiplier >= 1e7) croreAt = end;
      if (!this.needsWords(first) && !(second && this.needsWords(second))) continue;
      // The page already explains the amount in its own brackets.
      if (/^[\s\u0001]*\([^)]*(?:lakh|crore|thousand|hundred|rupee|लाख|करोड|हज)/iu.test(plain.slice(end, end + 80)))
        continue;
      const last = this.formatAmountInWords((second || first).value, vocab);
      let words = last;
      if (second) {
        const from = this.formatAmountInWords(first.value, vocab);
        words = from && last && `${from.replace(` ${vocab.rupees}`, '')} ${vocab.to} ${last}`;
      }
      if (words) found.push({ start: started, end, words });
    }
    return found;
  },

  /**
   * Finds 10, 12 and 16 digit numbers that stand alone (phone, Aadhaar, card) and spaces their digits.
   * Hashes, file names and web addresses are left alone.
   */
  findLongNumbers(text) {
    const found = [];
    for (const match of text.matchAll(/(?<![^\s([“"':\u0001])\d+(?=$|[\s)\]”"',;:!?\u0001]|\.(?:\s|$))/gu)) {
      const raw = match[0];
      if (![10, 12, 16].includes(raw.length)) continue;
      if (this.patterns().sign.test(text.slice(Math.max(0, match.index - 12), match.index))) continue;
      const isTollFree = /^1(?:800|860)/.test(raw) && raw.length === 10; // 1800 222 248
      let words = raw.match(/\d{4}/g).join(' ');
      if (raw.length === 10)
        words = raw.replace(isTollFree ? /^(.{4})(.{3})/ : /^(.{5})/, isTollFree ? '$1 $2 ' : '$1 ');
      found.push({ start: match.index, end: match.index + raw.length, words });
    }
    return found;
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamNumberWords };
}
