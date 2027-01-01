/**
 * SUGAM - Timer parsing
 * Reads a countdown shown as "mm:ss", "h:mm:ss", or labelled parts such as "0 DAYS 15 HRS 7 MIN 56 SEC",
 * and says how much time is left.
 * Kept free of DOM code so it can be unit-tested.
 */

const SugamTimerParse = {
  // The look-arounds stop "01:59:44" from being read as the shorter "01:59", and stop longer
  // strings of digits and colons (for example "1:02:03:04") from matching at all.
  PATTERN: /(?<![\d:])(\d{1,2}):([0-5]\d)(?::([0-5]\d))?(?![\d:])/,

  // Countdowns drawn as labelled boxes: "0 DAYS : 15 HRS : 7 MIN : 56 SEC", "05h 12m 33s".
  // A label may be printed twice (one copy for phones, one for computers), hence the (?:\2)*.
  UNIT_PATTERN: /(\d{1,3})\s*(days?|d|hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)(?:\2)*(?![a-z])/gi,

  /**
   * @returns {{hours:number, minutes:number, seconds:number, totalSeconds:number}|null}
   */
  parse(text) {
    const value = String(text || '');
    const match = value.match(SugamTimerParse.PATTERN);
    if (match) {
      const hasHours = match[3] !== undefined;
      const first = parseInt(match[1], 10);
      const second = parseInt(match[2], 10);
      const hours = hasHours ? first : 0;
      const minutes = hasHours ? second : first;
      const seconds = hasHours ? parseInt(match[3], 10) : second;
      // "mm:ss" with more than 59 minutes is not a clock reading we understand.
      if (!hasHours && minutes > 59) return null;
      return SugamTimerParse._result(0, hours, minutes, seconds);
    }
    return SugamTimerParse._parseUnits(value);
  },

  /**
   * Reads at least two labelled parts in order (days, hours, minutes, seconds) that sit next to each
   * other, so "60 Hrs Playback" or "5 min read" alone is never taken for a clock.
   */
  _parseUnits(text) {
    const rank = (unit) => {
      const u = unit.toLowerCase();
      if (u.startsWith('d')) return 0;
      if (u.startsWith('h')) return 1;
      if (u.startsWith('m')) return 2;
      return 3;
    };
    const parts = [...text.matchAll(SugamTimerParse.UNIT_PATTERN)].map((m) => ({
      value: parseInt(m[1], 10),
      rank: rank(m[2]),
      start: m.index,
      end: m.index + m[0].length
    }));

    for (let i = 0; i < parts.length; i++) {
      const run = [parts[i]];
      for (let j = i + 1; j < parts.length; j++) {
        const prev = run[run.length - 1];
        const gap = text.slice(prev.end, parts[j].start);
        if (parts[j].rank !== prev.rank + 1 || !/^[\s:|,.-]*$/.test(gap)) break;
        run.push(parts[j]);
      }
      if (run.length < 2 || run[run.length - 1].rank < 2) continue; // needs minutes or seconds
      const by = [0, 0, 0, 0];
      for (const part of run) by[part.rank] = part.value;
      if (by[2] > 59 && run[0].rank < 2) continue;
      if (by[3] > 59) continue;
      return SugamTimerParse._result(by[0], by[1], by[2], by[3]);
    }
    return null;
  },

  _result(days, hours, minutes, seconds) {
    const allHours = days * 24 + hours;
    return { hours: allHours, minutes, seconds, totalSeconds: allHours * 3600 + minutes * 60 + seconds };
  },

  /** Hindi digits become ordinary digits. */
  plainDigits(text) {
    return String(text || '').replace(/[\u0966-\u096f]/g, (c) => String(c.charCodeAt(0) - 0x966));
  },

  // Prices and percentages: "25,300.85", "-0.46%", "₹ 499". They also fall, but they are not clocks.
  FIGURE:
    /[₹$€£]\s?\d[\d,.]*|(?<![\d.])\d[\d,]*\.\d+(?![\d.])\s*%?|\d+\s?%|(?<![\d,])\d{1,3}(?:,\d{2,3})*,\d{3}(?![\d,])/g,

  withoutFigures(text) {
    return SugamTimerParse.plainDigits(text).replace(SugamTimerParse.FIGURE, ' ');
  },

  isFigure(text) {
    return SugamTimerParse.withoutFigures(text) !== SugamTimerParse.plainDigits(text);
  },

  numbers(text) {
    return (SugamTimerParse.withoutFigures(text).match(/\d+/g) || []).map(Number);
  },

  UNIT_WORDS: [
    ['days?|d|दिन', 86400],
    ['hours?|hrs?|h|घंटे|घंटा|घण्टे', 3600],
    ['minutes?|mins?|m|मिनट|मि', 60],
    ['seconds?|secs?|s|सेकंड|सेकेंड|से', 1]
  ],

  /** True when the text holds nothing except numbers, unit words and separators. */
  isOnlyClock(text) {
    const units = SugamTimerParse.UNIT_WORDS.map(([words]) => words).join('|');
    // Two plain steps. One combined pattern would take practically forever on a long row of digits.
    const rest = SugamTimerParse.plainDigits(text).replace(new RegExp(units, 'gi'), ' ');
    return /^[\d\s:|,.\-–•]+$/.test(rest);
  },

  /**
   * Reads a clock whose numbers may be spread over boxes: "0 2 : 1 5 : 0 9", "02 Days 10 Hrs",
   * "Days 02 Hours 10". Returns null rather than guess.
   */
  parseClock(text) {
    const plain = SugamTimerParse.withoutFigures(text).replace(/\s+/g, ' ').trim();
    if (!SugamTimerParse.isOnlyClock(plain)) return SugamTimerParse.parse(plain);
    let parts = plain.match(/\d+/g) || [];
    if (parts.length >= 4 && parts.length % 2 === 0 && parts.every((p) => p.length === 1)) {
      parts = parts.filter((_, i) => i % 2 === 0).map((p, i) => p + parts[i * 2 + 1]); // one box per digit
    }
    const sizes = [];
    for (const word of plain.match(/[^\d\s:|,.\-–•]+/g) || []) {
      const unit = SugamTimerParse.UNIT_WORDS.find(([words]) => new RegExp(`^(?:${words})$`, 'i').test(word));
      if (unit && !sizes.includes(unit[1])) sizes.push(unit[1]); // a label may be printed twice
    }
    const usual = { 2: [60, 1], 3: [3600, 60, 1], 4: [86400, 3600, 60, 1] }[parts.length];
    const units = sizes.length === parts.length ? sizes : sizes.length === 0 ? usual : null;
    if (!units || parts.length < 2) return null;
    const values = parts.map(Number);
    if (units.some((size, i) => i > 0 && values[i] >= (size === 3600 ? 24 : 60))) return null;
    const total = values.reduce((sum, value, i) => sum + value * units[i], 0);
    return SugamTimerParse._result(0, Math.floor(total / 3600), Math.floor((total % 3600) / 60), total % 60);
  },

  /** True when the numbers fell at least twice and never rose over the last few readings. */
  isCountingDown(history) {
    let falls = 0;
    for (let n = 1; n < history.length; n++) {
      const a = history[n - 1];
      const b = history[n];
      if (a.length !== b.length) return false;
      const at = a.findIndex((value, i) => value !== b[i]);
      if (at < 0) continue;
      const wraps = a.length === 1 && a[0] <= 2 && (b[0] === 59 || b[0] === 58 || b[0] === 9);
      if (b[at] > a[at] && !wraps) return false;
      // The last number of a clock falls by a second or so, unless a larger number changed too.
      if (at === a.length - 1 && !wraps && a[at] - b[at] > 5) return false;
      falls++;
    }
    return falls >= 2;
  },

  /** Sorts a clock by the words near it. Real signs win, and without any sign it is "unsure". */
  kindOf({ nearby = '', page = '', host = '', longForm = false, secondsLeft = 0 }) {
    const REAL =
      /\bseats?\b|session|\bexam|\bquiz|\bquestions?\b|booking|(?<!rights )reserv|\bhold(ing)?\b|\bheld\b|checkout|(complete|finish|make) (the |your )?payment|payment (window|session|time|expires)|pay (within|before)|auction|\bbids?\b|log(ged)? ?out|परीक्षा|सत्र|भुगतान/i;
    const SALE =
      /\bsales?\b|\boffers?\b|\bdeals?\b|discount|% ?off|coupon|hurry|[₹$€£] ?\d|₹|\brs\.? ?\d|\bprices?\b|\bbundles?\b|\bshipping\b|limited time|\border\b|\bsave\b|shop now|\bbuy\b|सेल|ऑफर|छूट/i;
    const EVENT =
      /launch|festival|olympi|new year|\bmatch\b|(starts?|begins?|opens?) in|ceremony|opening|\bgames\b|until|countdown to|नव वर्ष/i;
    if (/(^|\.)(gov|nic)\.in$|(^|\.)gov$/.test(host)) return 'real';
    // Something that is days away is no reason to hurry on this page, unless it is a deadline to apply.
    if (secondsLeft > 2 * 86400 && !/\bexam|regist|admission|appl(y|ication)|last date|परीक्षा|आवेदन/i.test(nearby)) {
      return SALE.test(nearby) ? 'sale' : 'event';
    }
    if (REAL.test(nearby) || /\bexam\b|\bquiz\b|online[ -]test|mock[ -]?test|checkout|payment/i.test(page))
      return 'real';
    if (SALE.test(nearby)) return 'sale';
    if (longForm) return 'real'; // someone may be filling in an application
    if (EVENT.test(`${nearby} ${page}`)) return 'event';
    return 'unsure';
  },

  /**
   * Picks the sentence for the time left. Always rounded down, so that SUGAM never promises time
   * that the person does not have.
   * @returns {{key:string, values:object}}
   */
  describe(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    if (totalSeconds <= 0) return { key: 'timerEnded', values: {} };
    if (minutes < 1) return { key: 'timerLessThanMinute', values: {} };
    if (minutes === 1) return { key: 'timerOneMinuteLeft', values: {} };
    if (minutes < 60) return { key: 'timerMinutesLeft', values: { minutes } };
    if (minutes < 1440)
      return { key: 'timerHoursLeft', values: { hours: Math.floor(minutes / 60), minutes: minutes % 60 } };
    const days = Math.floor(minutes / 1440);
    return { key: days === 1 ? 'timerOneDayLeft' : 'timerDaysLeft', values: { days } };
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamTimerParse };
}
