const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const loaded = require('../../shared/sensitive-detector.js');

const detector = loaded.SensitiveDetector || loaded;
const box = (attrs) => new JSDOM(`<input ${attrs}>`).window.document.querySelector('input');

test('a mobile or email box that only blocks browser suggestions is not private', () => {
  assert.equal(detector.isSensitiveField(box('type="tel" name="mobile_number" autocomplete="one-time-code"')), false);
  assert.equal(detector.isSensitiveField(box('type="email" name="email" autocomplete="new-password"')), false);
});

test('real codes and passwords stay private, whatever they are called', () => {
  for (const attrs of [
    'type="text" name="code" autocomplete="one-time-code"',
    'type="tel" autocomplete="one-time-code"',
    'type="text" name="mobile_otp" autocomplete="one-time-code"',
    'type="text" name="mobileVerificationCode" autocomplete="one-time-code"',
    'type="text" name="emailPassword" autocomplete="new-password"',
    'type="password" name="email"'
  ]) {
    assert.equal(detector.isSensitiveField(box(attrs)), true, attrs);
  }
});
