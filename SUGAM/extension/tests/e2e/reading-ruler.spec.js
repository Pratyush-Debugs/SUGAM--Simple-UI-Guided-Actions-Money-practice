const { test, expect, waitForSugam } = require('./fixtures');

test('the reading ruler does not fog the page: clear band, light dimming', async ({
  page,
  server,
  sugam,
  setSettings
}) => {
  await setSettings({ readingRuler: { enabled: true, height: 70, dimmingStrength: 0.45 } });
  await page.goto(`${server}/sample-article.html`);
  await waitForSugam(sugam);

  const alphas = await page.evaluate(() => {
    const root = document.querySelector('#sugam-root').shadowRoot;
    const alpha = (selector) => {
      const color = getComputedStyle(root.querySelector(selector)).backgroundColor;
      const m = color
        .match(/rgba?\(([^)]+)\)/)[1]
        .split(',')
        .map(Number);
      return m.length === 4 ? m[3] : 1;
    };
    return { band: alpha('#sugam-ruler-guide'), dim: alpha('#sugam-ruler-top') };
  });
  expect(alphas.band, 'the line being read must stay clear').toBeLessThanOrEqual(0.2);
  expect(alphas.dim, 'the rest of the page is only lightly dimmed').toBeLessThanOrEqual(0.3);
  expect(alphas.dim).toBeGreaterThan(0.05);
});
