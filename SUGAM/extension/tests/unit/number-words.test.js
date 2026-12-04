const test = require('node:test');
const assert = require('node:assert/strict');
const { SugamNumberWords } = require('../../shared/number-words.js');

const run = (text, options) => SugamNumberWords.annotate(text, options).text;

test('spells out plain rupee amounts', () => {
  assert.equal(run('Fee ₹2,500 only'), 'Fee ₹2,500 (2 thousand 500 rupees) only');
  assert.equal(run('₹1,00,000'), '₹1,00,000 (1 lakh rupees)');
  assert.equal(run('Rs. 1,50,000.'), 'Rs. 1,50,000 (1 lakh 50 thousand rupees).');
  assert.equal(run('INR 12,50,00,000'), 'INR 12,50,00,000 (12 crore 50 lakh rupees)');
  assert.equal(run('₹99.50'), '₹99.50 (99 rupees 50 paise)');
  assert.equal(run('₹750'), '₹750 (750 rupees)');
});

test('does not touch amounts that are already in Indian units (the Wikipedia bug)', () => {
  assert.equal(run('₹1,457 crore'), '₹1,457 crore');
  assert.equal(run('₹63,825.80 crore'), '₹63,825.80 crore');
  assert.equal(run('Rs. 2 lakh'), 'Rs. 2 lakh');
  assert.equal(run('₹1 lakh crore'), '₹1 lakh crore');
  assert.equal(run('₹3 करोड़'), '₹3 करोड़');
  assert.equal(run('₹5 cr.'), '₹5 cr.');
});

test('converts international units to Indian units correctly', () => {
  assert.equal(run('Rs. 5 million'), 'Rs. 5 million (50 lakh rupees)');
  assert.equal(run('₹1 million (US$12,000)'), '₹1 million (10 lakh rupees) (US$12,000)');
  assert.equal(run('₹7.71 trillion'), '₹7.71 trillion (7,71,000 crore rupees)');
  assert.equal(run('₹2.5 billion in 2024'), '₹2.5 billion (250 crore rupees) in 2024');
});

test('leaves ambiguous text alone', () => {
  assert.equal(run('₹5k'), '₹5k');
  assert.equal(run('₹1,457crore'), '₹1,457crore');
  assert.equal(run('Items 1,2,3 and 7'), 'Items 1,2,3 and 7');
  assert.equal(run('Rs. 500 credit'), 'Rs. 500 (500 rupees) credit');
  assert.equal(run('5 million people'), '5 million people');
  assert.equal(run('1,50,000 crore'), '1,50,000 crore');
  assert.equal(run('12,345 visitors'), '12,345 visitors');
  assert.equal(run('₹2,500 (two thousand five hundred rupees)'), '₹2,500 (two thousand five hundred rupees)');
  assert.equal(run('₹0.50'), '₹0.50');
});

test('spells out Indian-grouped numbers even without a currency sign', () => {
  assert.equal(run('Population 1,50,000 in town'), 'Population 1,50,000 (1 lakh 50 thousand rupees) in town');
});

test('currency sign or unit in a neighbouring element', () => {
  assert.equal(run('1,457', { currencyBefore: true }), '1,457 (1 thousand 457 rupees)');
  assert.equal(run('1,457 ', { currencyBefore: true, tail: 'crore' }), '1,457 ');
  assert.equal(run('5', { currencyBefore: true, tail: ' million' }), '5');
  assert.equal(run('5 and 6', { currencyBefore: true }), '5 (5 rupees) and 6');
});

test('Hindi wording', () => {
  assert.equal(run('₹1,50,000', { lang: 'hi' }), '₹1,50,000 (1 लाख 50 हज़ार रुपये)');
});

test('spaces out phone, Aadhaar and card numbers only when they stand alone', () => {
  assert.equal(run('Call 9876543210 now'), 'Call 98765 43210 now');
  assert.equal(run('Aadhaar 123456789012.'), 'Aadhaar 1234 5678 9012.');
  assert.equal(run('Card 1234567812345678'), 'Card 1234 5678 1234 5678');
  assert.equal(run('hash-1234567890-abc'), 'hash-1234567890-abc');
  assert.equal(run('/id/1234567890'), '/id/1234567890');
  assert.equal(run('a1234567890'), 'a1234567890');
  assert.equal(run('+919876543210'), '+919876543210');
  assert.equal(run('12345'), '12345');
  assert.equal(run('₹1234567890'), '₹1234567890 (123 crore 45 lakh 67 thousand 890 rupees)');
});

test('options switch each helper off', () => {
  assert.equal(run('₹2,500 9876543210', { showWords: false }), '₹2,500 98765 43210');
  assert.equal(run('₹2,500 9876543210', { chunkDigits: false }), '₹2,500 (2 thousand 500 rupees) 9876543210');
});

test('formatAmountInWords handles edges', () => {
  const vocab = SugamNumberWords.VOCAB.en;
  assert.equal(SugamNumberWords.formatAmountInWords(0, vocab), '0 rupees');
  assert.equal(SugamNumberWords.formatAmountInWords(1e16, vocab), null);
  assert.equal(SugamNumberWords.formatAmountInWords(99.999, vocab), '100 rupees');
  assert.equal(SugamNumberWords.groupIndian(771000), '7,71,000');
});

test('an amount without a unit after one in crore is left alone (the unit is probably shared)', () => {
  const text = 'around Rs 16,198 crore by 2026, of which Rs 15,849 would be box office and Rs 349 crore advertising';
  assert.equal(run(text), text);
  assert.match(run('Fee Rs 500 and grant Rs 2,500.'), /\(2 thousand 500 rupees\)/);
});
