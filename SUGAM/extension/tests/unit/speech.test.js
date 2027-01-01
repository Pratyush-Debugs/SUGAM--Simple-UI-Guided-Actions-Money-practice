const test = require('node:test');
const assert = require('node:assert/strict');
const { SugamSpeech } = require('../../shared/speech.js');

const spoken = (text, lang = 'en', options) => SugamSpeech.spoken(text, lang, options);
const says = (pairs, lang) => {
  for (const [text, expected] of Object.entries(pairs)) assert.equal(spoken(text, lang), expected, text);
};

test('amounts are spoken whole, with "rupees" at the end', () => {
  says({
    '₹49,999': '49 thousand 999 rupees',
    '₹1,50,000 only': '1 lakh 50 thousand rupees only',
    '₹25': '25 rupees',
    '₹1,299.50': '1 thousand 299 rupees 50 paise',
    '₹5.84 Lakh': '5.84 lakh rupees',
    '₹1,492.62 crore': '1492.62 crore rupees',
    '₹2 Cr': '2 crore rupees',
    '₹500/-': '500 rupees',
    'Rs. 6000/- per year': '6 thousand rupees per year',
    'INR 2,000': '2 thousand rupees',
    '500 rupees': '500 rupees',
    '₹6.46 - 10.10 Lakh': '6.46 to 10.10 lakh rupees',
    '₹500 - 2 items': '500 rupees - 2 items',
    '1,50,000 farmers': '1 lakh 50 thousand farmers',
    'in 2026, 48,000 km': 'in 2026, 48,000 km',
    '₹1,23,45': '₹1,23,45'
  });
  says({ 'शुल्क ₹1,500 है': 'शुल्क 1 हज़ार 500 रुपये है', '₹२ लाख': '2 लाख रुपये' }, 'hi');
  assert.equal(spoken('₹49,999', 'en', { amounts: false }), '49,999 rupees');
});

test('codes and card numbers are never spoken; ordinary numbers are', () => {
  for (const text of [
    'Your OTP is 482913.',
    '482913 is your OTP',
    'Card number 4111 1111 1111 1111',
    'Aadhaar 1234 5678 9012',
    'UPI PIN: 1234',
    'Password 99887766'
  ]) {
    assert.match(spoken(text), /hidden number/, text);
    assert.doesNotMatch(spoken(text), /\d{3}/, text);
  }
  for (const text of ['PIN code 751001', '2020 2021 2022 2023', 'Call 1800 11 5526', 'Call 98765 43210']) {
    assert.equal(spoken(text), text);
  }
});

test('a web address is spoken as its site name', () => {
  assert.equal(spoken('See https://www.pib.gov.in/a/b?c=1 now'), 'See pib.gov.in now');
});

test('text is cut at sentences, never inside an amount or an abbreviation', () => {
  const cut = (text, max) => SugamSpeech.split(text, max).map(({ start, end }) => text.slice(start, end));
  assert.deepEqual(cut('It costs Rs. 2500.75 in all. Dr. Rao of the U.S. Army came! क्या यह ठीक है। हाँ'), [
    'It costs Rs. 2500.75 in all.',
    'Dr. Rao of the U.S. Army came!',
    'क्या यह ठीक है।',
    'हाँ'
  ]);
  const long = 'The price is now ₹ 1,50,000 for every student and family, '.repeat(20);
  const parts = cut(long);
  assert.ok(parts.every((part) => part.length <= 200));
  assert.ok(parts.every((part) => (part.match(/₹/g) || []).length === (part.match(/₹ 1,50,000/g) || []).length));
  assert.equal(parts.join(' ').replace(/\s+/g, ' ').trim(), long.trim());
  assert.ok(cut('अ'.repeat(900)).every((part) => part.length <= 200));
});

test('the language comes from the text, not only from the page', () => {
  assert.equal(SugamSpeech.langOf('यह योजना किसानों के लिए है', 'en'), 'hi');
  assert.equal(SugamSpeech.langOf('PM-Kisan योजना', 'en'), 'hi');
  assert.equal(SugamSpeech.langOf('Apply online today', 'hi'), 'en');
  assert.equal(SugamSpeech.langOf('Apply online today', 'en-GB'), 'en-GB');
  assert.equal(SugamSpeech.langOf('ही योजना शेतकऱ्यांसाठी आहे', 'mr'), 'mr');
  assert.equal(SugamSpeech.langOf('2026', 'hi'), 'hi');
});

test('only a voice of the right language is picked', () => {
  const voices = [
    { lang: 'en-US', default: true },
    { lang: 'en-GB', default: false }
  ];
  assert.equal(SugamSpeech.pickVoice(voices, 'en'), voices[0]);
  assert.equal(SugamSpeech.pickVoice(voices, 'en-GB'), voices[1]);
  assert.equal(SugamSpeech.pickVoice(voices, 'en-IN'), voices[0]);
  assert.equal(SugamSpeech.pickVoice(voices, 'hi'), null);
});
