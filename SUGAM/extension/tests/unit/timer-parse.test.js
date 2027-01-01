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

test('time left is always rounded down, never up', () => {
  const d = (text) => SugamTimerParse.describe(SugamTimerParse.parse(text).totalSeconds);
  assert.deepEqual(d('00:00'), { key: 'timerEnded', values: {} });
  assert.deepEqual(d('00:42'), { key: 'timerLessThanMinute', values: {} });
  assert.deepEqual(d('01:00'), { key: 'timerOneMinuteLeft', values: {} });
  assert.deepEqual(d('04:59'), { key: 'timerMinutesLeft', values: { minutes: 4 } });
  assert.deepEqual(d('01:59:44'), { key: 'timerHoursLeft', values: { hours: 1, minutes: 59 } });
  assert.deepEqual(d('01:00:00'), { key: 'timerHoursLeft', values: { hours: 1, minutes: 0 } });
  assert.deepEqual(SugamTimerParse.describe(50 * 3600), { key: 'timerDaysLeft', values: { days: 2 } });
});

test('reads clocks whose numbers are spread over boxes, in English or Hindi', () => {
  const seconds = (text) => SugamTimerParse.parseClock(text)?.totalSeconds;
  assert.equal(seconds('0 2 : 1 5 : 0 9'), 2 * 3600 + 15 * 60 + 9); // one box per digit
  assert.equal(seconds('01 : 02 : 03 : 04'), 86400 + 2 * 3600 + 3 * 60 + 4);
  assert.equal(seconds('Days 02 Hours 10 Mins 05 Secs 07'), 2 * 86400 + 10 * 3600 + 5 * 60 + 7); // label first
  assert.equal(seconds('०२ घंटे १५ मिनट ०९ सेकंड'), 2 * 3600 + 15 * 60 + 9);
  assert.equal(seconds('Ends in 04:59'), 299);
  assert.equal(seconds('59'), undefined);
  assert.equal(seconds('75 : 80 : 90'), undefined);
});

test('a clock is recognised by numbers that fall, not by its name', () => {
  const down = (...texts) => SugamTimerParse.isCountingDown(texts.map(SugamTimerParse.numbers));
  assert.equal(down('02:15:02', '02:15:01', '02:15:00', '02:14:59'), true);
  assert.equal(down('2', '1', '0', '59'), true); // the seconds box alone
  assert.equal(down('10:01', '10:02', '10:03'), false); // counts up
  assert.equal(down('10:00 AM', '10:00 AM', '10:00 AM'), false);
  assert.equal(down('-26.20 (-0.46%)', '-26.15 (-0.46%)', '-26.10 (-0.45%)'), false); // a share price
  assert.equal(down('12.45', '12.44', '12.43'), false);
  assert.equal(SugamTimerParse.parseClock('12.45'), null);
  assert.equal(SugamTimerParse.parseClock('05.12.33').totalSeconds, 5 * 3600 + 12 * 60 + 33);
  assert.equal(SugamTimerParse.isFigure('25,300.85'), true);
  assert.equal(SugamTimerParse.isFigure('02:10:33'), false);
  assert.equal(down('₹ 950', '₹ 720', '₹ 410'), false); // a price that changes
});

test('a clock is a real limit only with a clear sign; without any sign SUGAM says it is unsure', () => {
  const kind = (nearby, more = {}) => SugamTimerParse.kindOf({ nearby, ...more });
  assert.equal(kind('Flash sale ends in 02:10:33 ₹499'), 'sale');
  assert.equal(kind('Opening ceremony starts in 02 days'), 'event');
  assert.equal(kind('Your seats are held for 09:59. Offer price ₹499'), 'real');
  assert.equal(kind('Time left 29:59'), 'unsure');
  assert.equal(kind('Time left 29:59', { page: 'Online test' }), 'real');
  assert.equal(kind('Time left 29:59', { longForm: true }), 'real');
  assert.equal(kind('Sale ends in 02:10:33. Easy payment plans. All rights reserved'), 'sale');
  assert.equal(kind('Complete your payment in 04:59'), 'real');
  assert.equal(kind('Limited time deal. TIME LEFT: 20 : 14 : 03'), 'sale');
  assert.equal(kind('OMEGA 560 DAYS 23 HOURS', { secondsLeft: 560 * 86400 }), 'event');
  assert.equal(kind('Games to be held in July. 560 DAYS', { secondsLeft: 560 * 86400 }), 'event');
  assert.equal(kind('Exam in 5 days', { secondsLeft: 5 * 86400 }), 'real');
  assert.equal(kind('12:00'), 'unsure');
  assert.equal(kind('Sale ends in 02:10:33', { host: 'portal.gov.in' }), 'real');
  assert.equal(kind('Sale ends in 02:10:33', { longForm: true }), 'sale'); // a product page with many choices
  assert.equal(kind('Sale ends in 02:10:33', { page: 'Checkout' }), 'real');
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

test('long rows of digits or units never slow the page down', () => {
  const began = Date.now();
  for (const piece of ['1', '12 ', '1,', '1.', 'm', 's ', 'days', '12:', '₹1', 'मि']) {
    const text = piece.repeat(120) + 'x';
    SugamTimerParse.isOnlyClock(text);
    SugamTimerParse.parseClock(text);
    SugamTimerParse.numbers(text);
    SugamTimerParse.isFigure(text);
  }
  assert.ok(Date.now() - began < 200, `took ${Date.now() - began} ms`);
});
