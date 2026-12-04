const test = require('node:test');
const assert = require('node:assert/strict');
const { SugamLocalTranslate } = require('../../shared/local-translate.js');

function installFakeTranslator(states) {
  const created = [];
  globalThis.Translator = {
    async availability({ sourceLanguage, targetLanguage }) {
      return states[`${sourceLanguage}-${targetLanguage}`] || 'unavailable';
    },
    async create({ sourceLanguage, targetLanguage, monitor }) {
      const listeners = [];
      monitor({ addEventListener: (_, fn) => listeners.push(fn) });
      listeners.forEach((fn) => fn({ loaded: 0.5 }));
      const translator = {
        destroyed: false,
        async translate(text) {
          return `[${targetLanguage}] ${text}`;
        },
        destroy() {
          this.destroyed = true;
        }
      };
      created.push({ sourceLanguage, targetLanguage, translator });
      return translator;
    }
  };
  return created;
}

test.afterEach(() => {
  delete globalThis.Translator;
  delete globalThis.LanguageDetector;
});

test('availability: no built-in translator means unsupported; a language Chrome lacks is unavailable', async () => {
  assert.equal(await SugamLocalTranslate.availability('en', 'hi'), 'unsupported');
  installFakeTranslator({ 'en-hi': 'downloadable' });
  assert.equal(await SugamLocalTranslate.availability('en', 'hi'), 'downloadable');
  assert.equal(await SugamLocalTranslate.availability('en', 'xx'), 'unavailable');
  assert.equal(SugamLocalTranslate.isUsable('downloadable'), true);
  assert.equal(SugamLocalTranslate.isUsable('available'), true);
  assert.equal(SugamLocalTranslate.isUsable('unavailable'), false);
  assert.equal(SugamLocalTranslate.isUsable('unsupported'), false);
});

test('translate sends the text in pieces, reports download progress and cleans up', async () => {
  const created = installFakeTranslator({ 'en-hi': 'available' });
  const progress = [];
  const text = 'First sentence here. Second one follows. ' + 'x'.repeat(50);
  const out = await SugamLocalTranslate.translate(text, { target: 'hi', onProgress: (p) => progress.push(p) });
  assert.match(out, /^\[hi\] First sentence here\. Second one follows\./);
  assert.deepEqual(progress, [50]);
  assert.equal(created[0].sourceLanguage, 'en');
  assert.equal(created[0].translator.destroyed, true);
});

test('chunk keeps every piece within the limit and loses no words', () => {
  const sentence = 'This is a short sentence.';
  const text = Array.from({ length: 200 }, () => sentence).join(' ') + '\n\n' + 'y'.repeat(2500);
  const pieces = SugamLocalTranslate.chunk(text, 900);
  assert.ok(
    pieces.every((p) => p.length <= 900),
    'a piece is too long'
  );
  assert.equal(pieces.join(' ').replace(/\s+/g, ''), text.replace(/\s+/g, ''));
});

test('language detection falls back to English', async () => {
  assert.equal(await SugamLocalTranslate.detectLanguage('hello'), 'en');
  globalThis.LanguageDetector = {
    async availability() {
      return 'available';
    },
    async create() {
      return { detect: async () => [{ detectedLanguage: 'hi', confidence: 0.95 }] };
    }
  };
  assert.equal(await SugamLocalTranslate.detectLanguage('नमस्ते'), 'hi');
  globalThis.LanguageDetector.create = async () => ({
    detect: async () => [{ detectedLanguage: 'hi', confidence: 0.2 }]
  });
  assert.equal(await SugamLocalTranslate.detectLanguage('???'), 'en');
});

test('translate gives up when Chrome never finishes the language pack download', async () => {
  globalThis.Translator = { create: () => new Promise(() => {}) };
  await assert.rejects(
    SugamLocalTranslate.translate('hello', { target: 'hi', timeoutMs: 50 }),
    /language pack did not download/
  );
});

test('open gives a translator that can be used many times, then closed', async () => {
  const created = installFakeTranslator({ 'en-hi': 'available' });
  const translator = await SugamLocalTranslate.open({ target: 'hi' });
  assert.equal(await translator.translate('One.'), '[hi] One.');
  assert.equal(await translator.translate('Two.'), '[hi] Two.');
  assert.equal(created.length, 1, 'one translator is reused');
  translator.destroy();
  assert.equal(created[0].translator.destroyed, true);
});

test("pageLanguage prefers the page's own language, then Chrome's guess, then English", async () => {
  const doc = (lang) => ({ documentElement: { getAttribute: () => lang } });
  assert.equal(await SugamLocalTranslate.pageLanguage(doc('en-IN')), 'en');
  assert.equal(await SugamLocalTranslate.pageLanguage(doc('HI')), 'hi');
  assert.equal(await SugamLocalTranslate.pageLanguage(doc(''), 'some text'), 'en');
  globalThis.LanguageDetector = {
    async availability() {
      return 'available';
    },
    async create() {
      return { detect: async () => [{ detectedLanguage: 'hi', confidence: 0.9 }] };
    }
  };
  assert.equal(await SugamLocalTranslate.pageLanguage(doc(null), 'नमस्ते'), 'hi');
});
