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

test('the PIN code of an address is not a secret, a bank PIN is', () => {
  const inLabel = (label) =>
    new JSDOM(`<label for="x">${label}</label><input id="x" name="a">`).window.document.querySelector('input');
  for (const field of [
    box('name="pincode" placeholder="PIN Code"'),
    box('name="pin_code"'),
    box('name="permanentPinCode"'),
    box('name="a" aria-label="Postal PIN code"'),
    inLabel('PIN Code')
  ]) {
    assert.equal(detector.isSensitiveField(field), false, field.outerHTML);
  }
  for (const field of [
    box('name="pin"'),
    box('name="upi_pin"'),
    box('name="a" placeholder="ATM PIN code"'),
    box('name="a" placeholder="Enter 4 digit PIN code"'),
    box('type="password" name="pincode"')
  ]) {
    assert.equal(detector.isSensitiveField(field), true, field.outerHTML);
  }
});

test('every Indian bank address ending in .bank.in is private', () => {
  for (const host of ['sbi.bank.in', 'www.hdfc.bank.in', 'retail.onlinesbi.sbi.bank.in']) {
    assert.equal(detector.isSensitiveDomain(`https://${host}/`), true, host);
  }
  assert.equal(detector.isSensitiveDomain('https://www.riverbank.in/'), false);
});
