/** The panel shows four helpers at a time. The wheel, the button and the keyboard all reach the rest. */
const { test, expect } = require('./fixtures');
const { openPopup } = require('./fixtures-popup');

const FOURS = [
  ['stillPage', 'formWizard', 'readingRuler', 'dyslexiaFont'],
  ['translate', 'explainWord', 'summariser', 'moneyPractice'],
  ['voice', 'numbersHelper', 'readAloud', 'bionicRead']
];

/** The helpers that are wholly in view. */
const inView = (popup) =>
  popup.evaluate(() => {
    const view = document.getElementById('tiles-grid').getBoundingClientRect();
    return [...document.querySelectorAll('.helper-tile')]
      .filter((tile) => {
        const box = tile.getBoundingClientRect();
        return box.top >= view.top - 1 && box.bottom <= view.bottom + 1;
      })
      .map((tile) => tile.dataset.feature);
  });
const shows = (popup, four) => expect.poll(() => inView(popup)).toEqual(four);

test.beforeEach(async ({ page, server }) => {
  await page.goto(`${server}/sample-article.html`);
});

test('four helpers at a time, by the button, the wheel, a swipe and the keyboard', async ({
  context,
  serviceWorker
}) => {
  const popup = await openPopup({ context, serviceWorker });
  await popup.setViewportSize({ width: 540, height: 600 });
  const more = popup.locator('#btn-more');
  await shows(popup, FOURS[0]);
  await more.click();
  await shows(popup, FOURS[1]);
  await more.click();
  await shows(popup, FOURS[2]);
  await expect(more).toHaveText('Back to the top');
  await more.click();
  await shows(popup, FOURS[0]);

  await popup.mouse.move(250, 300);
  for (const [step, four] of [
    [100, 1],
    [100, 2],
    [-100, 1]
  ]) {
    await popup.mouse.wheel(0, step);
    await shows(popup, FOURS[four]);
    await popup.waitForTimeout(400);
  }
  for (let n = 0; n < 12; n++) await popup.mouse.wheel(0, 4); // a swipe on a touchpad: many small steps
  await shows(popup, FOURS[2]);
  await popup.waitForTimeout(400);
  await shows(popup, FOURS[2]);

  await popup.locator('#btn-tile-still').focus();
  await shows(popup, FOURS[0]);
});

test('one button changes the language of the whole panel, its options and Help', async ({ context, serviceWorker }) => {
  const popup = await openPopup({ context, serviceWorker });
  const language = popup.locator('#btn-language');
  await expect(language).toHaveText('हिंदी');
  await language.click();
  await expect(language).toHaveText('English');

  // No English word is left, except names and short forms that have no Hindi word.
  const names =
    /SUGAM|Chrome|English|OpenDyslexic|Atkinson Hyperlegible|Lexend|Noto Sans Devanagari|Hindi|UPI|OTP|PIN|px|%/g;
  const english = () =>
    popup.evaluate(() =>
      [...document.querySelectorAll('body *')]
        .filter((el) => el.checkVisibility() && !el.matches('script, select'))
        .flatMap((el) => [
          ...[...el.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent),
          el.getAttribute('aria-label') || '',
          el.getAttribute('placeholder') || ''
        ])
        .concat([...document.querySelectorAll('.modal-overlay:not(.hidden) option')].map((one) => one.textContent))
    );
  const left = async () =>
    (await english()).map((text) => text.replace(names, '')).filter((text) => /[a-z]/i.test(text));
  expect(await left()).toEqual([]);
  const buttons = popup.locator('.tile-gear-btn, #btn-comfort-settings, #btn-help');
  for (let n = 0; n < (await buttons.count()); n++) {
    await buttons.nth(n).evaluate((button) => button.click());
    expect({ n, left: await left() }).toEqual({ n, left: [] });
    await popup.locator('.modal-overlay:not(.hidden) .modal-btn-primary').click();
  }
  await language.click();
  await expect(popup.locator('#txt-help-btn')).toHaveText('Help');
});

test('Help keeps the phone number, and says so when there is none', async ({ context, serviceWorker }) => {
  const popup = await openPopup({ context, serviceWorker });
  await popup.locator('#btn-help').click();
  await popup.locator('#btn-call-helper').click();
  await expect(popup.locator('#help-note')).toContainText('save it first');
  await popup.locator('#input-trusted-phone').fill('9876543210');
  await popup.locator('#btn-save-phone').click();
  await expect(popup.locator('#help-note')).toHaveText('The number is saved.');
  await expect(popup.locator('#txt-trusted-contact')).toHaveText('Phone: 9876543210');
});
