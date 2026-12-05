const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SugamSummariser } = require('../../shared/summarise.js');

const LONG_TEXT = 'The scheme gives ₹500 every month to eligible people. Apply before October 24. '.repeat(3);

test('summarises on the device and bolds numbers', () => {
  const result = SugamSummariser.summarise(LONG_TEXT);
  assert.equal(result.source, 'local');
  assert.ok(result.sentences.length > 0 && result.sentences.length <= 8);
  assert.ok(result.sentences.some((s) => s.includes('**₹500**')));
});

test('never summarises sensitive pages', () => {
  assert.throws(() => SugamSummariser.summarise(LONG_TEXT, { isSensitive: true }), /sensitive/i);
});

test('refuses text that is too short', () => {
  assert.throws(() => SugamSummariser.summarise('Too short.'), /too short/i);
});

test('keeps sentences with money, dates and key words, and drops filler', () => {
  const text = [
    'This portal helps farmers get support from the state.',
    'The weather was pleasant and many visitors came to the fair.',
    'Each farmer gets ₹6,000 every year in three parts.',
    'Our office building was painted blue last spring by workers.',
    'The last date to apply is 31 March.'
  ].join(' ');
  const top = SugamSummariser.summarise(text).sentences.slice(0, 3);
  assert.ok(top.some((s) => s.includes('6,000')));
  assert.ok(top.some((s) => s.includes('last date to apply')));
  assert.ok(top.some((s) => s.includes('portal helps farmers')));
  assert.ok(!top.some((s) => s.includes('painted blue')));
});

test('the summariser makes no network call', () => {
  const source = fs.readFileSync(path.join(__dirname, '../../shared/summarise.js'), 'utf8');
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|https?:\/\//);
});
