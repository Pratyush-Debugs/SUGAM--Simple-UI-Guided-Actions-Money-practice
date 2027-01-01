const { test, expect } = require('./fixtures');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// The landing page links straight to the UPI practice, so it must work as a plain web page too
// (no extension, no chrome.storage). This serves the built site the way Vercel does: /sandbox, with no slash at the end.
const ROOT = path.resolve(__dirname, '../../../..');
const SITE = path.join(ROOT, 'dist');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

test('UPI practice works as a plain web page, outside the extension', async ({ browser }) => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-site.js')]);
  const server = http.createServer((req, res) => {
    const file = path.join(
      SITE,
      req.url === '/sandbox' ? '/sandbox/index.html' : path.normalize(decodeURIComponent(req.url))
    );
    if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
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
  page.on('response', (r) => r.status() >= 400 && errors.push(r.url()));
  await page.goto(`http://127.0.0.1:${server.address().port}/sandbox`);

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
