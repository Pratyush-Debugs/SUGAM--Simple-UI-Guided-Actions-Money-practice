const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { SugamVoiceCommands: voice } = require('../../shared/voice-commands.js');
const { SensitiveDetector } = require('../../shared/sensitive-detector.js');

test('every phrase, in both spellings, starts its own command', () => {
  for (const { action, phrases } of voice.LIST) {
    for (const form of phrases.flat()) assert.equal(voice.actionFor(form), action, form);
  }
});

test('one phrase belongs to one command only', () => {
  const all = voice.LIST.flatMap(({ phrases }) => phrases.flat().map((form) => voice.plain(form)));
  assert.equal(new Set(all).size, all.length);
});

test('spelling differences of the same sound do not matter', () => {
  assert.equal(voice.actionFor('अक्षर साफ़ करो।'), 'letters');
  assert.equal(voice.actionFor('  हिंदी  में दिखाओ '), 'hindi');
  assert.equal(voice.actionFor('हिँदी में दिखाओ'), 'hindi');
});

test('part of a phrase, or more than a phrase, starts nothing', () => {
  for (const text of ['', '[unk]', 'बंद करो', 'टेक्स्ट', 'कल स्कूल बंद है', 'सब बंद करो मत', 'पैसे कितने लगेंगे']) {
    assert.equal(voice.actionFor(text), null, text);
  }
});

test('what was misheard on a real laptop leads to the right picture', () => {
  assert.deepEqual(voice.near('टेक्स्ट'), ['bigger']);
  assert.deepEqual(voice.near('बंद टेक्स्ट'), ['bigger']);
  assert.ok(voice.near('फॉर्म भरने में बंद करो').includes('form'));
  assert.ok(voice.near('फॉर्म में बताओ').includes('numbers'));
});

test('words that say nothing, and refused requests, offer no picture', () => {
  for (const text of ['', 'करो', 'पैसे', 'ओटीपी भरो']) assert.deepEqual(voice.near(text), [], text);
  for (const { phrases } of voice.LIST) {
    for (const [hindi] of phrases) {
      assert.ok(voice.near(hindi).length <= 3);
      assert.ok(!voice.near(hindi).includes('refuse'));
    }
  }
});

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
