const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { SugamPageMap } = require('../../shared/page-map.js');

const TEXT =
  'Students in classes 9 to 12 can apply for this scholarship. The form is short, and nothing has to be paid. ';
const MENU = '<nav><h2>Menu</h2>' + '<a href="/a">A link</a>'.repeat(6) + '</nav>';
const docOf = (html) =>
  new JSDOM(`<!doctype html><body>${html}</body>`, { url: 'https://site.example/x' }).window.document;
const names = (sections) => sections.map(({ text }) => text);

test('headings of the main part, without the title, menus, side boxes, footers and hidden ones', () => {
  const doc = docOf(`<header><h1><a href="/">Portal</a></h1></header>${MENU}
    <main><h1>How to apply</h1><p>${TEXT.repeat(3)}</p><h2>Who can <b>apply</b> <span class="mw-editsection">[edit]</span></h2><p>${TEXT}</p>
    <h2 style="display:none">Hidden</h2><aside><h2>Adverts</h2></aside><h3>Income</h3><p>${TEXT}</p>
    <div role="heading" aria-level="2">Last date</div><p>${TEXT}</p></main><footer><h2>Links</h2></footer>`);
  const { title, sections, start } = SugamPageMap.read(doc);
  assert.equal(title.text, 'How to apply');
  assert.equal(start, title.el);
  assert.deepEqual(names(sections), ['Who can apply', 'Income', 'Last date']);
  assert.deepEqual(names(SugamPageMap.mainSections(sections)), ['Who can apply', 'Last date']);
});

test('on a page of news the main part begins at the first heading, also when it is a link', () => {
  const news = (n) => `<h2><a href="/${n}">News ${n}</a></h2><ul><li><a href="/x${n}">Story ${n}</a></li></ul>`;
  const doc = docOf(`${MENU}<main>${news(1)}${news(2)}<h2>More</h2><p>${TEXT.repeat(3)}</p></main>`);
  assert.equal(SugamPageMap.read(doc).start.textContent, 'News 1');
});

test('a page without headings still has a main part', () => {
  const doc = docOf(`${MENU}<main><p id="p">${TEXT.repeat(3)}</p></main>`);
  const { sections, start } = SugamPageMap.read(doc);
  assert.deepEqual(sections, []);
  assert.equal(start.id, 'p');
  assert.equal(SugamPageMap.stopsBefore(doc, start), 6);
});

test("the website's own skip button counts only when it leads to a real place at the main part", () => {
  const own = (link, before = '', id = 'main') => {
    const doc = docOf(`${link}${MENU}${before}<main id="${id}"><h1>Title</h1><p>${TEXT.repeat(3)}</p></main>`);
    return SugamPageMap.hasOwnSkipLink(doc, SugamPageMap.read(doc));
  };
  assert.equal(own('<a href="#main">सीधे जाएं</a>'), true, 'known by where it leads, in any language');
  assert.equal(own('<a href="#start">Skip</a>', '<a name="start"></a>'), true);
  assert.equal(own('<a href="#nothing">Skip to main content</a>'), false, 'a broken one');
  assert.equal(own('<a href="#">Top</a>'), false);
  assert.equal(own('<a href="/main">Main</a>'), false);
});

test('the search box of the website, never another box', () => {
  const box = (html, isSensitive) => SugamPageMap.searchBox(docOf(html), isSensitive)?.id;
  assert.equal(box('<input id="n" name="name"><input id="s" type="search">'), 's');
  assert.equal(box('<form role="search"><input id="s"></form>'), 's');
  assert.equal(box('<input id="s" placeholder="यहां खोजें">'), 's');
  assert.equal(box('<input id="n" name="email"><input type="password" name="q" id="p">'), undefined);
  assert.equal(
    box('<input id="s" name="q">', () => true),
    undefined
  );
});

test('the home page, unless the person is on it', () => {
  const home = (here, html = '') => SugamPageMap.homeUrl(docOf(html), here);
  assert.equal(home('https://site.example/a/b?c=1'), 'https://site.example/');
  assert.equal(home('https://site.example/?c=1#x'), '');
  assert.equal(home('https://site.example/index.html'), '');
  assert.equal(home('https://site.example/hi/a', '<a rel="home" href="/hi/">x</a>'), 'https://site.example/hi/');
  assert.equal(
    home('https://site.example/a', '<a rel="home" href="https://other.example/">x</a>'),
    'https://site.example/'
  );
  assert.equal(home('file:///a.html'), '');
});
