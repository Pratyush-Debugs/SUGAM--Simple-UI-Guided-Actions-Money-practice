const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { SugamVoiceCommands } = require('../../shared/voice-commands.js');

/** voice/listener.js with no microphone. `say` gives it results in the form the speech engine gives them. */
function listen(...results) {
  const sandbox = {
    SugamVoiceCommands,
    performance,
    setTimeout: () => 0,
    clearTimeout() {},
    clearInterval() {},
    chrome: { runtime: { onConnect: { addListener() {} } } }
  };
  const code = fs.readFileSync(path.resolve(__dirname, '../../voice/listener.js'), 'utf8');
  const Session = vm.runInNewContext(`${code}; Session`, sandbox);
  const sent = [];
  const session = new Session((message) => sent.push(message));
  session.recognizer = { retrieveFinalResult() {}, remove() {} };
  for (const words of results) {
    if (session.isOver) break;
    session.onResult({
      text: words.map(([word]) => word).join(' '),
      result: words.map(([word, conf]) => ({ word, conf }))
    });
  }
  if (!session.isOver) {
    session.finish();
    session.answer(session.wholeCommand());
  }
  return sent.at(-1);
}

// A phrase the listener knows for some helper.
const phrase = SugamVoiceCommands.grammar.find((words) => words.includes(' ') && SugamVoiceCommands.actionFor(words));
const words = (text, conf = 1) => text.split(' ').map((word) => [word, conf]);

test('a clear command starts its helper', () => {
  assert.equal(listen(words(phrase)).action, SugamVoiceCommands.actionFor(phrase));
});

test('a command said in two parts still counts', () => {
  const [first, ...rest] = words(phrase);
  assert.equal(listen([first], rest).action, SugamVoiceCommands.actionFor(phrase));
});

test('when the engine is not sure of a word, pictures are offered and nothing starts', () => {
  const heard = listen(words(phrase).map(([word], i) => [word, i ? 1 : 0.5]));
  assert.equal(heard.action, null);
  assert.ok(heard.near.length);
});

test('a sure command after a sure noise word still counts, after an unsure one it does not', () => {
  assert.equal(listen(words('गई', 0.9), words(phrase)).action, SugamVoiceCommands.actionFor(phrase));
  assert.equal(listen(words('गई', 0.4), words(phrase)).action, null);
});

test('words inside other talk start nothing', () => {
  assert.equal(listen(words(`[unk] ${phrase} नहीं`)).action, null);
});
