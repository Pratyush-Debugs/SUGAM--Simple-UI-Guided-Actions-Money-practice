const test = require('node:test');
const assert = require('node:assert/strict');
const { SugamTimerParse } = require('../../shared/timer-parse.js');

test('reads mm:ss as minutes and seconds', () => {
  assert.deepEqual(SugamTimerParse.parse('04:59'), { hours: 0, minutes: 4, seconds: 59, totalSeconds: 299 });
  assert.equal(SugamTimerParse.parse('Time left 9:05 remaining').totalSeconds, 545);
});

test('reads h:mm:ss as hours first (Everhour shows 01:59:44, not 1 minute 59 seconds)', () => {
  assert.deepEqual(SugamTimerParse.parse('01:59:44'), { hours: 1, minutes: 59, seconds: 44, totalSeconds: 7184 });
  assert.equal(SugamTimerParse.parse('02:00:00').totalSeconds, 7200);
  assert.equal(SugamTimerParse.parse('00:05:00').totalSeconds, 300);
});

test('ignores text that is not a clock reading', () => {
  assert.equal(SugamTimerParse.parse('no time here'), null);
  assert.equal(SugamTimerParse.parse('1:02:03:04'), null);
  assert.equal(SugamTimerParse.parse('75:30'), null);
  assert.equal(SugamTimerParse.parse('12:75'), null);
  assert.equal(SugamTimerParse.parse(null), null);
});

test('describe picks the right sentence', () => {
  const d = (text) => SugamTimerParse.describe(SugamTimerParse.parse(text));
  assert.deepEqual(d('00:00'), { key: 'timerEnded', values: {} });
  assert.deepEqual(d('00:42'), { key: 'timerLessThanMinute', values: {} });
  assert.deepEqual(d('01:00'), { key: 'timerOneMinuteLeft', values: {} });
  assert.deepEqual(d('04:59'), { key: 'timerMinutesLeft', values: { minutes: 5 } });
  assert.deepEqual(d('01:59:44'), { key: 'timerHoursLeft', values: { hours: 2, minutes: 0 } });
  assert.deepEqual(d('1:29:59'), { key: 'timerHoursLeft', values: { hours: 1, minutes: 30 } });
  assert.deepEqual(d('01:00:00'), { key: 'timerMinutesLeft', values: { minutes: 60 } });
  assert.deepEqual(d('02:00:00'), { key: 'timerHoursLeft', values: { hours: 2, minutes: 0 } });
});

test('reads countdowns drawn as labelled boxes', () => {
  const p = (text) => SugamTimerParse.parse(text);
  // Nectar-style boxes, each label printed twice (one copy for phones, one for computers).
  assert.deepEqual(p('0DAYSDAYS::20HRSHRS::37MINMIN::18SECSEC'), {
    hours: 20,
    minutes: 37,
    seconds: 18,
    totalSeconds: 74238
  });
  assert.equal(p('05h 12m 33s').totalSeconds, 5 * 3600 + 12 * 60 + 33);
  assert.equal(p('Ends in 1 d 02 h 10 m').hours, 26);
  assert.equal(p('12 mins 4 secs').totalSeconds, 724);
  assert.equal(p('3 hrs 5 min 2 sec left').minutes, 5);
});

test('a single labelled number is not a clock', () => {
  assert.equal(SugamTimerParse.parse('60 Hrs Playback'), null);
  assert.equal(SugamTimerParse.parse('5 min read'), null);
  assert.equal(SugamTimerParse.parse('Delivery in 10 mins'), null);
  assert.equal(SugamTimerParse.parse('2 days 3 hours'), null, 'needs minutes or seconds');
});
