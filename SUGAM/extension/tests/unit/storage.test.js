const test = require('node:test');
const assert = require('node:assert/strict');
const { installFakeChrome } = require('./helpers.js');
const { SugamStorage, SUGAM_DEFAULT_SETTINGS, sugamDeepMerge } = require('../../shared/storage.js');

test('removes the cloud AI settings and key left by an older version, and hashes a plain PIN', async () => {
  const fake = installFakeChrome();
  const legacy = JSON.parse(JSON.stringify(SUGAM_DEFAULT_SETTINGS));
  legacy.summariser = {
    enabled: true,
    useGemini: false,
    geminiApiKey: 'AIzaSy-legacy-key-1234567',
    cloudConsent: 'yes'
  };
  legacy.translate.useGemini = false;
  legacy.caregiverLock = { enabled: true, pin: '4321' };
  fake.storage.sync.data.sugamSettings = legacy;
  fake.storage.local.data.sugamSecrets = { geminiApiKey: 'AIzaSy-legacy-key-1234567' };

  const settings = await SugamStorage.getSettings();
  assert.deepEqual(settings.summariser, { enabled: true });
  assert.equal('useGemini' in settings.translate, false);
  assert.equal('sugamSecrets' in fake.storage.local.data, false);

  const synced = JSON.stringify(fake.storage.sync.data);
  assert.equal(synced.includes('AIzaSy-legacy-key'), false);
  assert.equal(synced.includes('cloudConsent'), false);
  assert.equal(synced.includes('4321'), false);
  assert.equal(await SugamStorage.verifyCaregiverPin('4321'), true);
  assert.equal(await SugamStorage.verifyCaregiverPin('1234'), false);
});

test('saving settings writes them to synced storage', async () => {
  const fake = installFakeChrome();
  const settings = await SugamStorage.getSettings();
  settings.language = 'hi';
  await SugamStorage.saveSettings(settings);
  assert.equal(fake.storage.sync.data.sugamSettings.language, 'hi');
});

test('caregiver PIN is hashed, verified, and validated', async () => {
  const fake = installFakeChrome();
  await SugamStorage.setCaregiverPin('2468');

  const lock = fake.storage.sync.data.sugamSettings.caregiverLock;
  assert.equal(lock.enabled, true);
  assert.ok(lock.pinHash && lock.pinSalt);
  assert.equal(JSON.stringify(fake.storage.sync.data).includes('2468'), false);
  assert.equal(await SugamStorage.verifyCaregiverPin('2468'), true);
  assert.equal(await SugamStorage.verifyCaregiverPin('2469'), false);
  assert.equal(await SugamStorage.verifyCaregiverPin('abcd'), false);
  await assert.rejects(() => SugamStorage.setCaregiverPin('12'), /4 digits/);

  // Same PIN, new salt -> different hash
  const firstHash = lock.pinHash;
  await SugamStorage.setCaregiverPin('2468');
  assert.notEqual(fake.storage.sync.data.sugamSettings.caregiverLock.pinHash, firstHash);

  await SugamStorage.clearCaregiverPin();
  assert.equal(await SugamStorage.verifyCaregiverPin('2468'), false);
});

test('a quick preset saved by an older version is removed', async () => {
  const fake = installFakeChrome();
  const old = JSON.parse(JSON.stringify(SUGAM_DEFAULT_SETTINGS));
  old.preset = 'calm';
  old.language = 'hi';
  fake.storage.sync.data.sugamSettings = old;

  const settings = await SugamStorage.getSettings();
  assert.equal('preset' in settings, false);
  assert.equal('preset' in fake.storage.sync.data.sugamSettings, false);
  assert.equal(settings.language, 'hi');
});

test('"Take your time" saved by an older version becomes "Stop the movement"', async () => {
  const fake = installFakeChrome();
  const old = JSON.parse(JSON.stringify(SUGAM_DEFAULT_SETTINGS));
  delete old.stillPage;
  old.timerFreeze = { enabled: true, level: 2, sessionAlerts: true, autoSaveForms: false };
  fake.storage.sync.data.sugamSettings = old;

  const settings = await SugamStorage.getSettings();
  assert.deepEqual(settings.stillPage, { enabled: true, autoSaveForms: false });
  assert.equal('timerFreeze' in fake.storage.sync.data.sugamSettings, false);
});

test('deep merge replaces arrays and merges objects without mutating inputs', () => {
  const base = { a: { b: 1, c: [1, 2] }, d: 1 };
  const out = sugamDeepMerge(base, { a: { c: [3] } });
  assert.deepEqual(out, { a: { b: 1, c: [3] }, d: 1 });
  assert.deepEqual(base, { a: { b: 1, c: [1, 2] }, d: 1 });
});

test('a language that is no longer offered falls back instead of breaking the extension', async () => {
  const fake = installFakeChrome();
  const old = JSON.parse(JSON.stringify(SUGAM_DEFAULT_SETTINGS));
  old.language = 'or';
  old.translate.targetLanguage = 'or';
  fake.storage.sync.data.sugamSettings = old;

  const settings = await SugamStorage.getSettings();
  assert.equal(settings.language, 'en');
  assert.equal(settings.translate.targetLanguage, 'hi');
});

test('the trusted person and the last pages move from synced storage to this computer', async () => {
  const fake = installFakeChrome();
  const old = JSON.parse(JSON.stringify(SUGAM_DEFAULT_SETTINGS));
  old.trustedPerson = { name: 'Asha', phone: '9000000001' };
  old.whereWasI = { enabled: true, lastVisited: [{ url: 'https://private.example/', title: 'Private' }] };
  fake.storage.sync.data.sugamSettings = old;

  const settings = await SugamStorage.getSettings();
  assert.equal(settings.trustedPerson.phone, '9000000001');
  assert.equal(settings.whereWasI.lastVisited.length, 1);
  const synced = JSON.stringify(fake.storage.sync.data);
  assert.equal(synced.includes('9000000001') || synced.includes('private.example'), false);
  const again = await SugamStorage.getSettings();
  assert.deepEqual([again.trustedPerson.phone, again.whereWasI.lastVisited.length], ['9000000001', 1]);
});

test('two changes at the same time are both kept, also beside a change from elsewhere', async () => {
  const fake = installFakeChrome();
  await SugamStorage.getSettings();
  await Promise.all([
    SugamStorage.updateSettings({ language: 'hi' }),
    SugamStorage.updateSettings({ readingRuler: { enabled: true } })
  ]);
  fake.storage.sync.data.sugamSettings.masterSwitch = false; // another tab
  await SugamStorage.updateSettings({ readingRuler: { height: 60 } });
  const saved = fake.storage.sync.data.sugamSettings;
  assert.deepEqual(
    [saved.language, saved.readingRuler.enabled, saved.readingRuler.height, saved.masterSwitch],
    ['hi', true, 60, false]
  );
});

test('a saved Dark or High contrast becomes Cream', async () => {
  const fake = installFakeChrome();
  for (const colorTheme of ['dark', 'high-contrast']) {
    fake.storage.sync.data.sugamSettings = { visualComfort: { colorTheme } };
    assert.equal((await SugamStorage.getSettings()).visualComfort.colorTheme, 'cream');
  }
});

test('typed text saved by an older version is removed, and nothing else', async () => {
  const fake = installFakeChrome();
  Object.assign(fake.storage.local.data, {
    'sugam_draft_/': { a: 1 },
    'sugam_wz_answers_/form': { a: 1 },
    'sugam_wz_answers_https://a.example/form': { a: 1 },
    sugamPrivate: {}
  });
  await SugamStorage.removeOldDrafts();
  assert.deepEqual(Object.keys(fake.storage.local.data), ['sugam_wz_answers_https://a.example/form', 'sugamPrivate']);
});
