const test = require('node:test');
const assert = require('node:assert/strict');
const { SugamNumberWords } = require('../../shared/number-words.js');

const words = (text, lang) => SugamNumberWords.findAmounts(text, lang).map((a) => a.words);
const says = (text, ...expected) => assert.deepEqual(words(text), expected, text);
const silent = (...texts) => texts.forEach((text) => assert.deepEqual(words(text), [], text));
const E = SugamNumberWords.SEP; // the edge of an element

test('says plain rupee amounts of 1,000 or more', () => {
  says('Fee ₹2,500 only', '2 thousand 500 rupees');
  says('₹1,00,000', '1 lakh rupees');
  says('Rs. 1,50,000.', '1 lakh 50 thousand rupees');
  says('Rs.10,000 and above', '10 thousand rupees');
  says('INR 12,50,00,000', '12 crore 50 lakh rupees');
  says('₹1,299.50', '1 thousand 299 rupees 50 paise');
  says('₹62,990.00', '62 thousand 990 rupees');
  says('₹1,275,000', '12 lakh 75 thousand rupees'); // western commas
  says('₹\u00a0 4998', '4 thousand 998 rupees');
  silent('₹948', '₹750', '₹99.50', '₹0.50');
});

test('says amounts marked after the number, and in Hindi', () => {
  says('1,50,000/- per year', '1 lakh 50 thousand rupees');
  says('रु2500/-', '2 thousand 500 rupees');
  says('84,000 रुपये', '84 thousand rupees');
  says('₹१,५०,०००', '1 lakh 50 thousand rupees');
  says('6.01 Lakh लाख रुपये', '6 lakh 1 thousand rupees');
  assert.deepEqual(words('₹1,50,000', 'hi'), ['1 लाख 50 हज़ार रुपये']);
  assert.deepEqual(words('₹7.57 - 8.96 लाख', 'hi'), ['7 लाख 57 हज़ार से 8 लाख 96 हज़ार रुपये']);
});

test('says decimals of lakh and crore; whole ones are words already', () => {
  says('₹5.84 Lakh', '5 lakh 84 thousand rupees');
  says('₹6.67 L onroad', '6 lakh 67 thousand rupees');
  says('₹16.5 Lacs', '16 lakh 50 thousand rupees');
  says('₹1.25 Cr', '1 crore 25 lakh rupees');
  says('2.2LPA INR 2.2LPA', '2 lakh 20 thousand rupees');
  says('₹63,825.80 crore', '63,825 crore 80 lakh rupees');
  says('₹5K', '5 thousand rupees');
  silent('₹1,457 crore', 'Rs. 2 lakh', '₹1 lakh crore', '₹3 करोड़', '₹5 cr.', '₹50-crore', '₹1,457crore');
});

test('converts international units', () => {
  says('Rs. 5 million', '50 lakh rupees');
  says('₹1 million (US$12,000)', '10 lakh rupees');
  says('₹7.71 trillion', '7,71,000 crore rupees');
  says('₹2.5 billion in 2024', '250 crore rupees');
});

test('ranges: a shared unit, separate units, and unclear ones', () => {
  says('₹7.57 - 8.96 Lakh', '7 lakh 57 thousand to 8 lakh 96 thousand rupees');
  says(`Rs.${E} 6.46 - 10.10 Lakh`, '6 lakh 46 thousand to 10 lakh 10 thousand rupees');
  says('Rs. 40,000 to Rs. 75 lakh', '40 thousand to 75 lakh rupees');
  says('Rs.10,000 to 15,000', '10 thousand to 15 thousand rupees');
  says('₹2,000 - 3 months', '2 thousand rupees');
  says('₹1,500 to 2024', '1 thousand 500 rupees');
  // Film pages on Wikipedia: the crore belongs to both numbers.
  silent('₹1,882–1,943 crore', '₹850–852 crore');
  says('₹1,622–1,800.5 crore', '1,622 crore to 1,800 crore 50 lakh rupees');
  silent('₹1,882 – ₹1,943 crore', 'Rs. 40,000 to 75 lakh');
  silent('₹500 - 2 Lakh', '₹10 - ₹15.5 Lakh', '₹10-20 के नोट');
});

test('amounts split over elements are read as one, and neighbours are not mixed in', () => {
  says(`₹${E}9,456/Month`, '9 thousand 456 rupees');
  says(`₹${E}62,990${E}.${E}00`, '62 thousand 990 rupees');
  says(`upto${E} ₹1.5 ${E}Lakh`, '1 lakh 50 thousand rupees');
  says(`₹49,999${E}44% off`, '49 thousand 999 rupees');
  says(`₹1,299${E}L${E}XL`, '1 thousand 299 rupees');
  says(`₹1.5 Crores${E}₹15,748 per sq.ft.`, '1 crore 50 lakh rupees', '15 thousand 748 rupees');
  // On a live insurer's page the unit sits in its own element.
  silent(`₹ ${E}2,60,464${E} Cr.`);
  says(`₹${E}1,154.5${E}Cr`, '1,154 crore 50 lakh rupees');
  silent(`₹10${E}Lakh`, `₹6.5${E}L`);
});

test('never calls something money without a money mark, and stays silent when unsure', () => {
  silent('(5,27,969)', '1,50,000 farmers', '12,345 visitors', '5 million people', '306.7K Views', '1 L milk');
  silent('₹1,23,45', '₹1500mAh', '₹1,500%', 'Class 10 Lakhmir Singh', 'Class 12 RS Agarwal', 'अरुणाचल 5000');
  silent('₹850.50 Cr', '$1,500', 'Offers 1500', 'Items 1,2,3 and 7', '₹5,000:30');
  silent('₹2,500 (two thousand five hundred rupees)');
});

test('an amount without a unit after one in crore is left alone (the unit is probably shared)', () => {
  silent('around Rs 16,198 crore by 2026, of which Rs 15,849 would be box office and Rs 349 crore advertising');
  says('Grant of ₹1 lakh and ₹5,000 a month', '5 thousand rupees');
});

test('gives the place of each amount', () => {
  const text = 'Fee ₹2,500 and Rs. 1,50,000 in all';
  assert.deepEqual(
    SugamNumberWords.findAmounts(text).map((a) => text.slice(a.start, a.end)),
    ['₹2,500', 'Rs. 1,50,000']
  );
});

test('spaces out phone, Aadhaar and card numbers only when they stand alone', () => {
  const spaced = (text) => SugamNumberWords.findLongNumbers(text).map((n) => n.words);
  assert.deepEqual(spaced('Call 9876543210 now'), ['98765 43210']);
  assert.deepEqual(spaced('Aadhaar 123456789012.'), ['1234 5678 9012']);
  assert.deepEqual(spaced('Card:1234567812345678'), ['1234 5678 1234 5678']);
  assert.deepEqual(spaced('Toll free 1800222248'), ['1800 222 248']);
  for (const text of ['hash-1234567890-abc', '/id/1234567890', 'a1234567890', '+919876543210', '12345', '₹1234567890'])
    assert.deepEqual(spaced(text), [], text);
});

test('formatAmountInWords handles edges', () => {
  const vocab = SugamNumberWords.VOCAB.en;
  assert.equal(SugamNumberWords.formatAmountInWords(0, vocab), '0 rupees');
  assert.equal(SugamNumberWords.formatAmountInWords(1e16, vocab), null);
  assert.equal(SugamNumberWords.formatAmountInWords(99.999, vocab), '100 rupees');
  assert.equal(SugamNumberWords.groupIndian(771000), '7,71,000');
});
