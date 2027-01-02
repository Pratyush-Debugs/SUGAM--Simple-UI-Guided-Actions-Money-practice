const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { SugamMeaning } = require('../../voice/meaning.js');

const read = (file) => fs.readFileSync(path.resolve(__dirname, '../../voice', file));
const meaning = new SugamMeaning(
  JSON.parse(read('meaning/model.json')),
  new Int8Array(new Uint8Array(read('meaning/vectors.bin')).buffer)
);

/** voice/listener.js with no microphone. Each ear can be given words in the form the speech engine gives them. */
function open() {
  const sandbox = {
    SugamMeaning,
    performance,
    setTimeout: () => 0,
    clearTimeout() {},
    clearInterval() {},
    chrome: { runtime: { onConnect: { addListener() {} } } }
  };
  const { Session, Ear } = vm.runInNewContext(`${read('listener.js')}; ({ Session, Ear })`, sandbox);
  const sent = [];
  const session = new Session((message) => sent.push(message));
  const ear = () => {
    const on = {};
    const recognizer = { on: (name, handler) => (on[name] = handler), retrieveFinalResult() {}, remove() {} };
    session.ears.push(new Ear(session, recognizer));
    return {
      partial: (partial) => on.partialresult({ result: { partial } }),
      result: (text) => on.result({ result: { text } })
    };
  };
  session.meaning = meaning;
  return { session, free: ear(), leaning: ear(), answer: () => sent.find(({ type }) => type === 'heard') };
}

test('a clear request starts its helper without "I have finished"', () => {
  const { free, leaning, answer } = open();
  free.result('फॉर्म भरने में हेल्प करो');
  leaning.result('फॉर्म भरने में हेल्प करो');
  assert.equal(answer().action, 'form');
  assert.deepEqual([...answer().near], []);
});

test('nothing starts while the other ear is in the middle of a word', () => {
  const { free, leaning, answer } = open();
  leaning.partial('फॉर्म भरने में मदद करो');
  free.result('फॉर्म भरने में मदद करो');
  assert.equal(answer(), undefined);
  leaning.result('फॉर्म भरने में मदद करो');
  assert.equal(answer().action, 'form');
});

test('a request said in two parts still counts', () => {
  const { session, free, leaning, answer } = open();
  for (const ear of [free, leaning]) ear.result('फॉर्म');
  session.finish();
  for (const ear of [free, leaning]) ear.result('भरने में मदद करो');
  assert.equal(answer().action, 'form');
});

test('a request after other words still counts', () => {
  const { free, leaning, answer } = open();
  for (const ear of [free, leaning]) ear.result('गई');
  for (const ear of [free, leaning]) ear.result('पढ़कर सुनाओ');
  assert.equal(answer().action, 'read');
});

test('when only one ear hears a request in ordinary talk, nothing starts', () => {
  const { session, free, leaning, answer } = open();
  free.result('राजधानी में आज बैठक हुई');
  leaning.result('आज ब्रेक');
  session.finish();
  free.result('');
  leaning.result('');
  assert.equal(answer().action, null);
  assert.equal(answer().text, 'राजधानी में आज बैठक हुई');
});
