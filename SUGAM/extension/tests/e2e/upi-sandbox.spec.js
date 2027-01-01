const { test, expect } = require('./fixtures');

async function openTrainer(context, serviceWorker, setSettings, language) {
  await setSettings({ language });
  const page = await context.newPage();
  const outside = [];
  page.on('request', (request) => {
    if (/^https?:/.test(request.url())) outside.push(request.url());
  });
  await page.goto(`chrome-extension://${new URL(serviceWorker.url()).host}/sandbox/index.html`);
  await expect(page.locator('.track-card')).toHaveCount(3);
  return { page, outside };
}

const openLesson = (page, id) =>
  page.evaluate((lesson) => document.querySelector(`.lesson-row[data-open-lesson="${lesson}"]`).click(), id);

for (const [lang, title, moment] of [
  ['en', 'SafePay Trainer', 'Take a moment'],
  ['hi', 'सुरक्षित भुगतान अभ्यास', 'थोड़ा रुकें']
]) {
  test(`practice payment works end to end (${lang})`, async ({ context, serviceWorker, setSettings }) => {
    const { page, outside } = await openTrainer(context, serviceWorker, setSettings, lang);
    await expect(page.locator('h1')).toHaveText(title);
    await openLesson(page, '1.1');

    // The recap stays closed until the practice is done.
    await expect(page.locator('[data-step-idx="3"]')).toBeDisabled();
    await page.locator('[data-step-idx="2"]').click();
    await page.locator('#checkNameBtn').click();

    // A still moment: nothing on the page changes by itself.
    await expect(page.locator('.moment-title')).toHaveText(moment);
    const before = await page.locator('body').innerHTML();
    await page.waitForTimeout(1500);
    expect(await page.locator('body').innerHTML()).toBe(before);
    await page.locator('#momentDoneBtn').click();

    // By keyboard: the focus stays on the key that was pressed.
    for (const key of ['7', '7', '4', '1']) {
      await page.locator(`[data-key="${key}"]`).focus();
      await page.keyboard.press('Enter');
      await expect(page.locator(`[data-key="${key}"]`)).toBeFocused();
    }
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.animationName).length)).toBe(0);
    await page.locator('[data-key="pay"]').click();
    await expect(page.locator('#nextStepBtn')).toBeFocused();
    await page.keyboard.press('Enter');
    await page.locator('#completeLessonBtn').click();
    await expect(page.locator('#globalProgressText')).toContainText('1');
    await expect(page.locator('#globalProgressBarWrap')).toHaveAttribute('aria-valuenow', '1');
    expect(outside).toEqual([]);
  });
}

test('all 13 lessons can be finished in Hindi, with no English sentence left', async ({
  context,
  serviceWorker,
  setSettings
}) => {
  const { page } = await openTrainer(context, serviceWorker, setSettings, 'hi');
  const lessons = await page.evaluate(() => window.SUGAM_DATA.tracks.flatMap((track) => track.lessons));
  expect(lessons).toHaveLength(13);
  const english = new Set();
  const look = async () => {
    const lines = (await page.locator('body').innerText()).split('\n');
    for (const line of lines) if (/[a-z]{3}/i.test(line) && !/[\u0900-\u097f]/.test(line)) english.add(line.trim());
  };
  const right = (options) => options.find((option) => option.isCorrect).id;
  await look();

  for (const lesson of lessons) {
    await openLesson(page, lesson.id);
    for (let step = 0; step < 2; step++) {
      await look();
      await page.locator('#nextStepBtn').click();
    }
    await look();
    const cfg = lesson.practiceConfig;
    const press = async (name, value) => {
      await page.locator(`[data-${name}="${value}"]`).click();
      await look();
    };
    if (lesson.practiceType === 'mock-upi-payment') {
      await page.locator('#checkNameBtn').click();
      await look();
      await page.locator('#momentDoneBtn').click();
      for (const key of ['1', '2', '3', '4', 'pay']) await press('key', key);
    } else if (lesson.practiceType === 'sorting') {
      for (const item of cfg.items) {
        await press('sort-choice', item.correct === 'no-pin' ? 'needs-pin' : 'no-pin');
        await press('sort-choice', item.correct);
      }
    } else if (lesson.practiceType === 'status-choice') {
      for (const step of cfg.steps) await press('status-opt', right(step.options));
    } else if (lesson.practiceType === 'history-verify') {
      await press('history-tab', 'history');
      await press('history-opt', right(cfg.options));
    } else if (lesson.practiceType === 'safe-or-stop') {
      await press('scam-opt', cfg.options.find((option) => !option.isCorrect).id);
      await press('scam-opt', right(cfg.options));
      if (cfg.followUpQuestion) await press('followup-opt', right(cfg.followUpQuestion.options));
    } else if (lesson.practiceType === 'escape-script') {
      await page.locator('#endCallBtn').click();
      await look();
    } else if (lesson.practiceType === 'ordered-checklist') {
      await press('check-step', cfg.steps.find((step) => step.order === 3).id);
      for (const step of [...cfg.steps].sort((a, b) => a.order - b.order)) await press('check-step', step.id);
    } else {
      await press('recovery-opt', right(cfg.options));
    }
    await page.locator('#nextStepBtn').click();
    await look();
    await page.locator('#completeLessonBtn').click();
    await page.locator('#topBackHomeBtn').click();
  }
  await expect(page.locator('#globalProgressText')).toHaveText('13 में से 13 पाठ पूरे');
  expect([...english].filter((line) => !['SUGAM', 'rameshteashop@okaxis', '+91 91XXX 88210'].includes(line))).toEqual(
    []
  );
});
