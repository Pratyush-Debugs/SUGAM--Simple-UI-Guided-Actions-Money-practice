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

  /**
   * Picks the sentence to show: seconds only, one minute, several minutes, or hours and minutes.
   * @returns {{key:string, values:object}}
   */
  describe(parsed) {
    const totalMinutes = Math.ceil(parsed.totalSeconds / 60);
    if (parsed.totalSeconds === 0) return { key: 'timerEnded', values: {} };
    if (parsed.totalSeconds < 60) return { key: 'timerLessThanMinute', values: {} };
    if (parsed.totalSeconds > 3600) {
      // Rounded up to the minute like the minutes case, so 1:29:59 reads "1 h 30 min".
      return { key: 'timerHoursLeft', values: { hours: Math.floor(totalMinutes / 60), minutes: totalMinutes % 60 } };
    }
    if (totalMinutes === 1) return { key: 'timerOneMinuteLeft', values: {} };
    return { key: 'timerMinutesLeft', values: { minutes: totalMinutes } };
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamTimerParse };
}
