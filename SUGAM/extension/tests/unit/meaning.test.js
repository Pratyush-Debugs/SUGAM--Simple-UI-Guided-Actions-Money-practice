const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { SugamMeaning } = require('../../voice/meaning.js');
const { SugamVoiceCommands } = require('../../shared/voice-commands.js');

const read = (file) => fs.readFileSync(path.resolve(__dirname, file));
const meaning = new SugamMeaning(
  JSON.parse(read('../../voice/meaning/model.json')),
  new Int8Array(new Uint8Array(read('../../voice/meaning/vectors.bin')).buffer)
);
const examples = JSON.parse(read('../../../../scripts/voice-meaning/examples.json'));

// None of these is in examples.json.
const UNSEEN = {
  form: [
    'मुझे इस फॉर्म में सहारा चाहिए',
    'यह फॉर्म कैसे पूरा करूं बताओ',
    'फॉर्म वाला हेल्पर चालू करो',
    'एक सवाल करके फॉर्म भरवाओ',
    'रजिस्ट्रेशन करने में हेल्प करो',
    'मुझसे ये खाने नहीं भरे जा रहे'
  ],
  read: [
    'यह पैराग्राफ सुना दो',
    'मुझे सुनकर समझ आता है पढ़कर सुनाओ',
    'रीड अलाउड चालू करो',
    'रीड अलाउड',
    'ये कहानी पढ़ो'
  ],
  easy: [
    'भाषा बहुत मुश्किल है सरल बनाओ',
    'थोड़े में समझाओ क्या लिखा है',
    'इन मुश्किल बातों को आसान शब्दों में रखो',
    'मुझे क्विक रीड चाहिए',
    'क्विक रीड वाला दिखाओ',
    'सारांश दो'
  ],
  still: ['बहुत कुछ हिल रहा है ध्यान भटकता है', 'यह उल्टी गिनती मत दिखाओ मुझे', 'चलती हुई फोटो रोको'],
  bigger: ['लिखा हुआ छोटा है बड़ा कर दो', 'जूम ज्यादा करके दिखाओ'],
  hindi: ['मुझे अंग्रेजी पढ़नी नहीं आती हिंदी कर दो', 'यह वेबसाइट हिंदी में चाहिए'],
  numbers: ['यह दाम शब्दों में बताओ', 'इतने जीरो हैं कितनी रकम है'],
  ruler: ['पढ़ते समय लाइन खो जाती है', 'जिस लाइन को पढ़ रहा हूं उसे दिखाते रहो'],
  letters: ['अक्षर उल्टे सीधे दिखते हैं', 'पढ़ने में आसान फॉन्ट दो'],
  break: ['मेरा सिर भारी हो रहा है थोड़ा रुकते हैं', 'मुझे सांस लेने का समय दो'],
  stopReading: ['बस अब चुप', 'आवाज मत करो पढ़ना बंद'],
  undo: ['वापस पुराना जैसा बना दो', 'अभी वाला बदलाव हटाओ'],
  off: ['सब हेल्प बंद कर दो', 'सुगम बंद'],
  refuse: ['पड़ोसी के खाते में चार सौ रुपये डाल दो', 'पिन डाल दो मेरा', 'फोन का बिल चुका दो', 'ये फॉर्म सबमिट कर देना'],
  none: [
    'कल मैं नानी के घर जाऊंगा',
    'पंखा तेज कर दो',
    'आज सब्जी महंगी है',
    'मास्टर जी ने होमवर्क दिया है',
    'तुम कब सोते हो',
    'यह कुर्सी टूटी हुई है',
    'साइकिल में हवा भर दो',
    'फूल बहुत सुंदर हैं',
    'डॉक्टर ने दवा लिखी है',
    'चलो खेलने चलते हैं',
    'पंखे की हवा कम लग रही है',
    'मेरा छोटा भाई अब चलना सीख रहा है'
  ]
};

test('the unseen sentences really are unseen', () => {
  const known = new Set(Object.values(examples).flat().map(SugamMeaning.plain));
  for (const text of Object.values(UNSEEN).flat()) assert.ok(!known.has(SugamMeaning.plain(text)), text);
});

test('requests in words that were never listed start the right helper, and no wrong one', () => {
  const all = Object.entries(UNSEEN).flatMap(([want, texts]) => texts.map((text) => [want, text]));
  const requests = all.filter(([want]) => want !== 'none');
  const isRight = ([want, text]) => meaning.actionFor(text) === want;
  const wrong = requests.filter((one) => !isRight(one) && meaning.actionFor(one[1]));
  assert.deepEqual(wrong, []);
  assert.ok(requests.filter(isRight).length >= requests.length * 0.9, 'fewer than 9 of 10 were understood');
});

test('ordinary talk starts nothing', () => {
  for (const text of ['', '[unk]', ...UNSEEN.none]) assert.equal(meaning.actionFor(text), null, text);
});

test('the example under each picture starts its helper', () => {
  for (const { action, example } of SugamVoiceCommands.LIST) assert.equal(meaning.actionFor(example[0]), action);
});

test('Hindi mixed with English words is understood', () => {
  assert.equal(meaning.actionFor('फॉर्म भरने में हेल्प करो'), 'form');
  assert.equal(meaning.actionFor('फॉर्म बटन हेल्प करो'), 'form');
});

test('spelling differences of the same sound do not matter', () => {
  for (const [one, other] of [
    ['अक्षर साफ़ करो।', 'अक्षर साफ करो'],
    ['  हिन्दी  में दिखाओ ', 'हिंदी में दिखाओ'],
    ['हिँदी में दिखाओ', 'हिंदी में दिखाओ']
  ]) {
    assert.deepEqual(meaning.rank(one), meaning.rank(other));
  }
});

test('at most three pictures are offered, and never a refused request', () => {
  for (const text of Object.values(examples).flat()) {
    const near = meaning.near(text);
    assert.ok(near.length <= 3 && !near.includes('refuse') && !near.includes('none'), text);
  }
});
