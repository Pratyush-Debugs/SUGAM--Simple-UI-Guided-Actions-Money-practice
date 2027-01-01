const test = require('node:test');
const assert = require('node:assert/strict');
require('../../content/features/still-page.js');
require('../../content/features/read-aloud.js');

test('"Stop the movement" leaves the page alone while it is being read', async () => {
  globalThis.document = { hidden: false };
  globalThis.isPageSensitive = () => false;
  const asked = [];
  const engine = {
    ...globalThis.SugamFeatures.readAloud,
    ...globalThis.SugamFeatures.stillPage,
    still: { checking: false },
    clocks: [],
    clocksReady: async () => {},
    mayShowLiveFigures: () => false,
    askBackground: async (message) => void asked.push(message.step)
  };

  engine.reader = {};
  assert.equal(engine.isStillBusy(), true);
  assert.equal(await engine.clearPageTimers(), false);
  assert.deepEqual(asked, []);

  engine.reader = null;
  assert.equal(engine.isStillBusy(), false);
});
