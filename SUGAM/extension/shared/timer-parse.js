/**
 * SUGAM - Timer parsing
 * Reads a countdown shown as "mm:ss" or "h:mm:ss" (or "hh:mm:ss") and says how much time is left.
 * Kept free of DOM code so it can be unit-tested.
 */

const SugamTimerParse = {
  // The look-arounds stop "01:59:44" from being read as the shorter "01:59", and stop longer
  // strings of digits and colons (for example "1:02:03:04") from matching at all.
  PATTERN: /(?<![\d:])(\d{1,2}):([0-5]\d)(?::([0-5]\d))?(?![\d:])/,

  /**
   * @returns {{hours:number, minutes:number, seconds:number, totalSeconds:number}|null}
   */
  parse(text) {
    const match = String(text || '').match(SugamTimerParse.PATTERN);
    if (!match) return null;
    const hasHours = match[3] !== undefined;
    const first = parseInt(match[1], 10);
    const second = parseInt(match[2], 10);
    const hours = hasHours ? first : 0;
    const minutes = hasHours ? second : first;
    const seconds = hasHours ? parseInt(match[3], 10) : second;
    // "mm:ss" with more than 59 minutes is not a clock reading we understand.
    if (!hasHours && minutes > 59) return null;
    return { hours, minutes, seconds, totalSeconds: hours * 3600 + minutes * 60 + seconds };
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
