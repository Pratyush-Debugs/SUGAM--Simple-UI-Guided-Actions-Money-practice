const { test, expect } = require('./fixtures');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

// The landing page links straight to the UPI practice, so it must work as a plain web page too
// (no extension, no chrome.storage).
const EXTENSION = path.resolve(__dirname, '../..');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

test('UPI practice works as a plain web page, outside the extension', async ({ browser }) => {
  const server = http.createServer((req, res) => {
    const file = path.join(EXTENSION, path.normalize(decodeURIComponent(req.url.split('?')[0])));
    if (!file.startsWith(EXTENSION) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/sandbox/index.html`);

  await expect(page.locator('h1')).toHaveText('SafePay Trainer');

  // There is no popup here, so Hindi is chosen on the page. It is remembered on reload.
  await page.locator('[data-lang="hi"]').click();
  await expect(page.locator('h1')).toHaveText('सुरक्षित भुगतान अभ्यास');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('सुरक्षित भुगतान अभ्यास');
  await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
  expect(
    await page.evaluate(() => document.fonts.ready.then(() => [...document.fonts].some((f) => f.status === 'loaded')))
  ).toBe(true);
  expect(errors).toEqual([]);

  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});
