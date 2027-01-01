const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { JSDOM } = require('jsdom');

const SANDBOX = path.resolve(__dirname, '../../sandbox');
const read = (file) => fs.readFileSync(path.join(SANDBOX, file), 'utf8');
const page = { window: {} };
vm.createContext(page);
for (const file of ['data/lessons.js', 'data/hindi.js']) vm.runInContext(read(file), page);
const { SUGAM_DATA, SUGAM_HINDI } = page.window;

// These hold codes, not text for people.
const CODES = ['id', 'kind', 'practiceType', 'scenarioKind', 'correct', 'tone', 'upiId'];

function lessonTexts(value, key = '', found = new Set()) {
  if (typeof value === 'string') {
    const isStatusCode = key === 'status' && /^[a-z]+$/.test(value);
    if (!CODES.includes(key) && !isStatusCode && /[A-Za-z]/.test(value)) found.add(value);
  } else if (value && typeof value === 'object') {
    for (const [name, item] of Object.entries(value)) lessonTexts(item, Array.isArray(value) ? key : name, found);
  }
  return found;
}

function screenTexts() {
  const found = new Set();
  for (const [, , text] of read('app.js').matchAll(/\btr\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
    found.add(text.replace(/\\(.)/g, '$1'));
  }
  const { document } = new JSDOM(read('index.html')).window;
  document.querySelectorAll('[data-tr]').forEach((el) => found.add(el.textContent.trim()));
  document.querySelectorAll('[data-tr-label]').forEach((el) => found.add(el.getAttribute('aria-label')));
  return found;
}

test('every text of the SafePay Trainer has Hindi, and no Hindi is left over', () => {
  const texts = new Set([...lessonTexts(SUGAM_DATA.tracks), ...screenTexts()]);
  const isPhoneNumber = (text) => /^\+91 /.test(text);
  assert.deepEqual(
    [...texts].filter((text) => !SUGAM_HINDI[text] && !isPhoneNumber(text)),
    []
  );
  assert.deepEqual(
    Object.keys(SUGAM_HINDI).filter((text) => !texts.has(text)),
    []
  );
});

test('the Hindi keeps every {place}, amount and helpline number', () => {
  const marks = (text) => (text.match(/\{\w+\}|₹[\d,]+|1930|[a-z]+\.gov\.in/g) || []).sort();
  for (const [english, hindi] of Object.entries(SUGAM_HINDI)) {
    assert.match(hindi, /[\u0900-\u097f]/, english);
    assert.deepEqual(marks(hindi), marks(english), english);
  }
});

test('the SafePay Trainer asks nothing from the internet and shows no countdown', () => {
  const files = ['index.html', 'styles.css', 'app.js'].map(read).join('\n');
  assert.doesNotMatch(files, /(?:src|href|url)\s*[=(]\s*["']?https?:/);
  assert.doesNotMatch(files, /setInterval/);
});

test('lessons.json is the same as lessons.js', () => {
  assert.deepEqual(JSON.parse(read('data/lessons.json')), JSON.parse(JSON.stringify(SUGAM_DATA)));
});
