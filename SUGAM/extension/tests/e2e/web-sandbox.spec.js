const { test, expect } = require('./fixtures');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

// The landing page links straight to the UPI practice, so it must work as a plain web page too
// (no extension, no chrome.storage). This serves the built site by the rules in vercel.json, in Vercel's order:
// addresses without .html, then files, then rewrites.
const ROOT = path.resolve(__dirname, '../../../..');
const SITE = path.join(ROOT, 'dist');
const TYPES = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.woff2': 'font/woff2'
};

const { rewrites } = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));

function findFile(url) {
  const isFile = (file) => file.startsWith(SITE) && fs.existsSync(file) && fs.statSync(file).isFile();
  for (const name of [url, `${url}.html`, path.join(url, 'index.html')]) {
    if (isFile(path.join(SITE, name))) return path.join(SITE, name);
  }
  const rule = rewrites.find(({ source }) => source === url);
  if (!rule) return null;
  const target = path.join(SITE, rule.destination);
  return [target, `${target}.html`, path.join(target, 'index.html')].find(isFile) || null;
}

let server;
let site;
test.beforeAll(async () => {
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-site.js')]);
  server = http.createServer((req, res) => {
    const url = path.normalize(decodeURIComponent(req.url.split('?')[0]));
    if (/(\.html|.\/)$/.test(url)) {
      res.writeHead(308, { Location: url.replace(/(\/index)?\.html$|\/$/, '') || '/' });
      return res.end();
    }
    const file = findFile(url);
    if (!file) {
      res.statusCode = 404;
      return res.end();
    }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.end(fs.readFileSync(file));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  site = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

/** A page that notes everything that goes wrong on it. */
async function openPage(browser) {
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => r.status() >= 400 && errors.push(r.url()));
  return { page, errors };
}

for (const address of [
  '/',
  '/sandbox',
  '/sandbox/upi-practice',
  '/SUGAM/extension/sandbox/index.html',
  '/showcase',
  '/sandbox/showcase'
]) {
  test(`${address} opens with its styles, and every link on it opens`, async ({ browser }) => {
    const { page, errors } = await openPage(browser);
    await page.goto(site + address);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => [...document.styleSheets].length)).toBeGreaterThan(0);
    const links = await page.evaluate(() => [...document.links].map((a) => a.href.split('#')[0]));
    for (const link of new Set(links.filter((href) => href.startsWith(site)))) {
      expect((await page.request.get(link)).status(), link).toBe(200);
    }
    expect(errors).toEqual([]);
    await page.close();
  });
}

test('UPI practice works as a plain web page, outside the extension', async ({ browser }) => {
  const { page, errors } = await openPage(browser);
  await page.goto(`${site}/sandbox`);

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

  await page.close();
});
