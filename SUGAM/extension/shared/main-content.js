/**
 * SUGAM - Main content
 * Finds the text a person actually came to read on a page (the article, the body of a form page)
 * and leaves out everything around it: site title, menus, toolbars, tabs, side boxes, footers,
 * cookie banners, edit links and reference numbers. Read Aloud and the Easy cards both use it.
 * Takes the document as a parameter so it can be unit-tested.
 */

const SugamMainContent = {
  // Never part of the main text, wherever they sit.
  SKIP:
    'nav, aside, footer, form, button, select, textarea, input, script, style, noscript, template, svg, iframe, canvas, audio, video, dialog, ' +
    '[hidden], [aria-hidden="true"], [role="navigation"], [role="banner"], [role="complementary"], [role="contentinfo"], ' +
    '[role="search"], [role="toolbar"], [role="menu"], [role="menubar"], [role="dialog"], #sugam-root, ' +
    'sup.reference, .mw-editsection, .mw-jump-link, .reflist, .references, .navbox, .infobox, .hatnote, .toc, #toc, .catlinks, .printfooter, .noprint',

  // Class or id names (split at - and _) that mark page furniture.
  FURNITURE:
    /(^|[-_])(nav|navbar|navigation|menu|breadcrumbs?|sidebar|footer|cookie|consent|banner|advert|adsbygoogle|promo|share|social|related|toolbar|pagination|skip|toc|navbox|hatnote|editsection|reflist|references?|catlinks|printfooter|noprint|portlet)([-_]|$)/i,

  // Where the main text usually lives, most specific first.
  SPECIFIC:
    '#mw-content-text, .post-content, .entry-content, .article-body, .article-content, #article-body, #main-content, article',
  GENERAL: 'main, [role="main"], #content, .content',

  BLOCKS: 'p, li, h1, h2, h3, h4, h5, h6, blockquote, dd, dt, figcaption',

  isFurniture(el) {
    const names = [...el.classList, el.id].filter(Boolean);
    return names.some((name) => SugamMainContent.FURNITURE.test(name));
  },

  /** A page-level <header> (site title and menus) is skipped; the header of an article is not. */
  isPageHeader(el) {
    return el.matches('header') && !el.closest('article, main, [role="main"]');
  },

  /** Is `el` part of the main text: not skipped itself, nor inside something that is, up to `root`? */
  isContent(el, root, cache) {
    if (cache.has(el)) return cache.get(el);
    let result = true;
    if (el.matches(SugamMainContent.SKIP) || SugamMainContent.isPageHeader(el)) result = false;
    else if (el !== root && SugamMainContent.isFurniture(el)) result = false;
    else if (SugamMainContent.isHidden(el)) result = false;
    else if (el !== root && el.parentElement) result = SugamMainContent.isContent(el.parentElement, root, cache);
    cache.set(el, result);
    return result;
  },

  isHidden(el) {
    try {
      const style = el.ownerDocument.defaultView.getComputedStyle(el);
      return style.display === 'none' || style.visibility === 'hidden';
    } catch {
      return false;
    }
  },

  /** The words in a block, without the parts that are not content (reference numbers, edit links). */
  textOf(block, root, cache) {
    const doc = block.ownerDocument;
    const walker = doc.createTreeWalker(block, 4 /* SHOW_TEXT */);
    let text = '';
    let linkText = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const parent = node.parentElement;
      if (!parent || !SugamMainContent.isContent(parent, root, cache)) continue;
      text += node.nodeValue;
      if (parent.closest('a')) linkText += node.nodeValue.trim().length;
    }
    text = text.replace(/\s+/g, ' ').trim();
    return { text, linkText };
  },

  /** The blocks of text under `root`, in reading order. */
  blocksOf(root) {
    const cache = new Map();
    const blocks = [];
    for (const block of root.querySelectorAll(SugamMainContent.BLOCKS)) {
      if (!SugamMainContent.isContent(block, root, cache)) continue;
      // Take the smallest blocks, so a list item holding a paragraph is not read twice.
      if (block.querySelector(SugamMainContent.BLOCKS)) continue;
      const { text, linkText } = SugamMainContent.textOf(block, root, cache);
      if (text.length < 2) continue;
      // A line that is nearly all links is a menu, not something to read.
      if (linkText / text.length > 0.8) continue;
      blocks.push({ el: block, text });
    }
    return blocks;
  },

  weight(root) {
    return SugamMainContent.blocksOf(root).reduce((sum, block) => sum + block.text.length, 0);
  },

  /** Picks the element that holds the main text. */
  pickContainer(doc) {
    const best = (selector) => {
      let top = null;
      let topWeight = 150; // too little text to be the main text
      for (const el of doc.querySelectorAll(selector)) {
        if (SugamMainContent.isPageHeader(el) || el.closest(SugamMainContent.SKIP)) continue;
        const weight = SugamMainContent.weight(el);
        if (weight > topWeight) {
          top = el;
          topWeight = weight;
        }
      }
      return top && { el: top, weight: topWeight };
    };

    let found = best(SugamMainContent.GENERAL) || best(SugamMainContent.SPECIFIC);
    if (found) {
      // Narrow down to the article itself when it holds most of the text (drops titles and tabs).
      const inner = best(SugamMainContent.SPECIFIC);
      if (inner && found.el.contains(inner.el) && inner.weight >= found.weight * 0.6) found = inner;
      return found.el;
    }

    // No obvious container: use the parent of the longest run of paragraphs.
    const sums = new Map();
    for (const p of doc.querySelectorAll('p')) {
      if (!p.parentElement || p.closest(SugamMainContent.SKIP) || p.textContent.trim().length < 60) continue;
      sums.set(p.parentElement, (sums.get(p.parentElement) || 0) + p.textContent.length);
    }
    let top = null;
    for (const [parent, sum] of sums) if (!top || sum > sums.get(top)) top = parent;
    return top || doc.body;
  },

  /** The main text of the page, one block per line. */
  extract(doc, { maxChars = 10000 } = {}) {
    const root = SugamMainContent.pickContainer(doc);
    const lines = [];
    let length = 0;
    for (const block of SugamMainContent.blocksOf(root)) {
      lines.push(block.text);
      length += block.text.length + 2;
      if (length >= maxChars) break;
    }
    // Pages with no real paragraphs (a table, a few buttons): fall back to what is on screen.
    const text = lines.join('\n\n');
    return (text.length >= 20 ? text : root.innerText || root.textContent || '').slice(0, maxChars);
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamMainContent };
}
