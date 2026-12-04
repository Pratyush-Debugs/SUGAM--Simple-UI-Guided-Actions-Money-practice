const test = require('node:test');
const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { SugamMainContent } = require('../../shared/main-content.js');

const extract = (html) => SugamMainContent.extract(new JSDOM(`<!doctype html><body>${html}</body>`).window.document);

const LONG =
  'Wikipedias are places where people work together to write encyclopedias in different languages. We use Simple English words and grammar here.';

test('a Wikipedia-style page: only the article text, not the title bar, tabs, menus or edit links', () => {
  const text = extract(`
    <header class="vector-header"><a href="/">Wikipedia Simple English</a><form><input value="Search Wikipedia"></form>
      <a>Give to Wikipedia</a> <a>Create account</a> <a>Log in</a></header>
    <main id="content" class="mw-body">
      <h1 id="firstHeading">Main Page</h1>
      <div class="vector-page-toolbar"><a>Read</a> <a>View source</a> <a>View history</a></div>
      <div id="siteSub">From Simple English Wikipedia, the free encyclopedia</div>
      <div id="mw-content-text">
        <p>${LONG}<sup class="reference">[1]</sup></p>
        <div class="navbox"><p>Related navigation boxes that should not be read aloud at all.</p></div>
        <p>There are 286,868 articles on the Simple English Wikipedia. All of the pages are free to use for everyone. <span class="mw-editsection">[edit]</span></p>
        <p><a>How to write Simple English pages</a> · <a>Useful pages</a> · <a>Simple talk</a> · <a>Categories</a> · <a>Help</a></p>
      </div>
    </main>
    <footer>This page was last changed on 4 December. Privacy policy. Terms of use.</footer>`);
  assert.equal(
    text,
    `${LONG}\n\nThere are 286,868 articles on the Simple English Wikipedia. All of the pages are free to use for everyone.`
  );
});

test('a news article: headline and body, without menus, share buttons, ads and comments', () => {
  const text = extract(`
    <nav><ul><li><a>Home</a></li><li><a>World</a></li><li><a>Sport</a></li></ul></nav>
    <div class="cookie-banner"><p>We use cookies to make this site better for you every day.</p></div>
    <article>
      <header><h1>Scholarship opens for students</h1></header>
      <div class="share-buttons"><button>Share</button><a>Tweet</a></div>
      <p>The state government has opened applications for a new scholarship for students of every district, with a monthly amount of ₹1,500.</p>
      <p>Students must apply online before October 24 and keep their documents ready, including an income certificate.</p>
      <aside class="related"><h2>Related stories you may like</h2><p>Ten tips for a better resume that help you stand out from others.</p></aside>
    </article>
    <section class="comments"><p>Great news, thank you for sharing this with everyone here today!</p></section>
    <footer><p>Copyright 2026 The Daily News. All rights reserved.</p></footer>`);
  assert.match(text, /^Scholarship opens for students\n\nThe state government/);
  assert.match(text, /October 24 and keep their documents ready/);
  assert.doesNotMatch(text, /Home|cookies|Share|Tweet|Related stories|Ten tips|Great news|Copyright/);
});

test('a page with no main/article tag: finds the run of paragraphs', () => {
  const text = extract(`
    <div class="top"><span>Brand</span><a>Menu</a><a>Login</a></div>
    <div class="wrap">
      <div class="left"><p>Short side note here.</p></div>
      <div class="body">
        <p>${LONG} Every paragraph here is long enough to count as real reading text for a person.</p>
        <p>Another long paragraph follows, with enough words in it that it also counts as text a person wants to read.</p>
      </div>
    </div>`);
  assert.match(text, /^Wikipedias are places/);
  assert.match(text, /Another long paragraph follows/);
  assert.doesNotMatch(text, /Brand|Login|Short side note/);
});

test('hidden text is not read, and the text is capped', () => {
  const text = extract(
    `<main><p>${LONG}</p><p style="display:none">Secret hidden words that nobody can see on this page.</p></main>`
  );
  assert.equal(text, LONG);
  const big = SugamMainContent.extract(
    new JSDOM(`<body><main>${`<p>${LONG}</p>`.repeat(200)}</main></body>`).window.document,
    { maxChars: 500 }
  );
  assert.ok(big.length <= 500);
});

test('a page with almost no text falls back to what is there', () => {
  assert.match(extract('<main><button>Pay now</button><p>Hi</p></main>'), /Hi|Pay now/);
});
