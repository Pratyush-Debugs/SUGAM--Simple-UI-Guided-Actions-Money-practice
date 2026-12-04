const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SugamOfflineDict } = require('../../shared/offline-dict.js');

const DICT_DIR = path.resolve(__dirname, '../../shared/dict');

async function loadBucketFromDisk(bucket) {
  const file = path.join(DICT_DIR, `${bucket}.json`);
  if (!fs.existsSync(file)) return {};
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

test('bundled offline dictionary files exist for a-z and include LICENSE.txt', () => {
  assert.ok(fs.existsSync(path.join(DICT_DIR, 'LICENSE.txt')));
  for (let code = 97; code <= 122; code++) {
    const letter = String.fromCharCode(code);
    assert.ok(fs.existsSync(path.join(DICT_DIR, `${letter}.json`)), `missing ${letter}.json`);
  }
});

test('offline dictionary resolves general English words, inflections, and @aliases', async () => {
  const hospital = await SugamOfflineDict.lookup('hospital', loadBucketFromDisk);
  assert.ok(hospital);
  assert.equal(hospital.source, 'local');
  assert.match(hospital.meaning, /health|patient|treatment/i);

  const running = await SugamOfflineDict.lookup('running', loadBucketFromDisk);
  assert.ok(running);
  assert.ok(running.meaning.length > 5);

  const citizens = await SugamOfflineDict.lookup('citizens.', loadBucketFromDisk);
  assert.ok(citizens);
  assert.equal(citizens.matchedTerm, 'citizen');

  const directly = await SugamOfflineDict.lookup('directly', loadBucketFromDisk);
  assert.ok(directly);
  assert.ok(directly.meaning.length > 5);

  const empowerment = await SugamOfflineDict.lookup('empowerment', loadBucketFromDisk);
  assert.ok(empowerment);
  assert.ok(empowerment.meaning.length > 5);
});

test('offline dictionary handles short phrases and returns null for unknown gibberish', async () => {
  const phrase = await SugamOfflineDict.lookup('the mountain', loadBucketFromDisk);
  assert.ok(phrase);
  assert.equal(phrase.matchedTerm, 'mountain');

  const missing = await SugamOfflineDict.lookup('xyznonexistentword', loadBucketFromDisk);
  assert.equal(missing, null);
});
