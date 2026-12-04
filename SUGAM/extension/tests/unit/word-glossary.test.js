const test = require('node:test');
const assert = require('node:assert/strict');
const { SugamWordGlossary } = require('../../shared/word-glossary.js');
const { SugamI18n } = require('../../shared/i18n.js');

globalThis.SugamI18n = SugamI18n;

test('extractExplainableText normalizes punctuation and rejects invalid selections', () => {
  assert.equal(SugamWordGlossary.extractExplainableText('  "pension," '), 'pension');
  assert.equal(SugamWordGlossary.extractExplainableText('KYC.'), 'KYC');
  assert.equal(SugamWordGlossary.extractExplainableText('a'), '');
  assert.equal(SugamWordGlossary.extractExplainableText('...'), '');
  assert.equal(
    SugamWordGlossary.extractExplainableText('one two three four five six seven'),
    ''
  );
  assert.equal(SugamWordGlossary.extractExplainableText('x'.repeat(61)), '');
});

test('lookup finds exact, inflected, and variant words in English, Hindi, and Odia', () => {
  const kycEn = SugamWordGlossary.lookup('KYC', 'en');
  assert.ok(kycEn);
  assert.equal(kycEn.source, 'local');
  assert.match(kycEn.meaning, /ID card/i);

  const benHi = SugamWordGlossary.lookup('beneficiaries', 'hi');
  assert.ok(benHi);
  assert.equal(benHi.matchedTerm, 'beneficiary');
  assert.match(benHi.meaning, /लाभ|पैसे/);

  const penOr = SugamWordGlossary.lookup('penalties.', 'or');
  assert.ok(penOr);
  assert.equal(penOr.matchedTerm, 'penalty');
  assert.ok(penOr.meaning.length > 0);

  const authEn = SugamWordGlossary.lookup('authorised', 'en');
  assert.ok(authEn);
  assert.equal(authEn.matchedTerm, 'authorization');
});

test('lookup handles short phrases and Indian currency numbers', () => {
  const phrase = SugamWordGlossary.lookup('disability certificate', 'en');
  assert.ok(phrase);
  assert.equal(phrase.matchedTerm, 'disability');

  SugamI18n.setLanguage('en');
  const amount = SugamWordGlossary.lookup('₹1,50,000', 'en');
  assert.ok(amount);
  assert.match(amount.meaning, /1 lakh 50 thousand rupees/i);
});

test('lookup returns null for unknown words', () => {
  assert.equal(SugamWordGlossary.lookup('xyznonexistentword', 'en'), null);
});
