const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { SensitiveDetector } = require('../../shared/sensitive-detector.js');

const isOff = (url, body = '') => SensitiveDetector.isVoiceOff(new JSDOM(body).window.document, url);

test('voice is off on bank and payment addresses', () => {
  for (const url of [
    'https://sbi.bank.in/',
    'https://www.hdfc.bank.in/',
    'https://netbanking.hdfcbank.com/login',
    'https://pay.google.com/',
    'https://shop.example/checkout/address',
    'https://shop.example/payment'
  ]) {
    assert.equal(isOff(url), true, url);
  }
  for (const url of [
    'https://en.wikipedia.org/wiki/Bank',
    'https://news.example/upi-payments-rise',
    'https://x.example/shopping'
  ]) {
    assert.equal(isOff(url), false, url);
  }
});

test('voice is off where a secret is asked for, however the box is named', () => {
  for (const box of [
    '<input type="password">',
    '<input name="txtOTP">',
    '<input id="userMpin">',
    '<input name="a" placeholder="Enter UPI PIN">',
    '<input name="cardNumber">',
    '<input autocomplete="cc-number">',
    '<label>OTP भरें <input name="x1"></label>',
    '<label>ओटीपी <input name="x1"></label>'
  ]) {
    assert.equal(isOff('https://a.example/', box), true, box);
  }
});

test('ordinary boxes do not switch voice off', () => {
  for (const box of [
    '<input name="pincode" placeholder="PIN code">',
    '<input name="txtPinCode">',
    '<input name="shopping">',
    '<input name="footprint">',
    '<input name="opinion">',
    '<input name="mobile" autocomplete="one-time-code">',
    '<input type="hidden" name="otp">'
  ]) {
    assert.equal(isOff('https://a.example/', box), false, box);
  }
});
