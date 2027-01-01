/**
 * SUGAM - Main content
 * Finds the text a person actually came to read on a page (the article, the body of a form page)
 * and leaves out everything around it: site title, menus, toolbars, tabs, side boxes, footers,
 * cookie banners, edit links and reference numbers. Read Aloud and the Easy cards both use it.
 *
 * The page is read once, from top to bottom, into blocks: a paragraph, a heading, a table row or the
 * loose text of a <div>. Then the part of the page that holds the main text is chosen.
 * Takes the document as a parameter so it can be unit-tested.
 */

const SugamMainContent = {
  // Never part of the main text, wherever they sit.
  SKIP:
    'nav, aside, footer, button, select, textarea, input, script, style, noscript, template, svg, iframe, canvas, audio, video, dialog, ' +
    '[hidden], [aria-hidden="true"], [role="navigation"], [role="banner"], [role="complementary"], [role="contentinfo"], ' +
    '[role="search"], [role="toolbar"], [role="menu"], [role="menubar"], [role="dialog"], #sugam-root, ' +
    'sup.reference, .mw-editsection, .mw-jump-link, .reflist, .references, .navbox, .infobox, .hatnote, .toc, #toc, .catlinks, .printfooter, .noprint',

  // Class or id names (split at - and _) that mark page furniture.
  FURNITURE:
    /(^|[-_])(nav|navbar|navigation|menu|breadcrumbs?|sidebar|footer|banner|advert|ads?|adsbygoogle|promo|share|social|related|comments|modal|popup|toolbar|pagination|skip|toc|navbox|hatnote|editsection|reflist|references?|catlinks|printfooter|noprint)([-_]|$)/i,
  CONSENT: /cookie|consent|gdpr/i,

  // Where the main text usually lives, most specific first.
  SPECIFIC:
    '#mw-content-text, .post-content, .entry-content, .article-body, .article-content, #article-body, #main-content, article',
  GENERAL: 'main, [role="main"], #content, .content',

  HEADINGS: 'h1, h2, h3, h4, h5, h6',
  ROW_LENGTH: 300,

  /** A page-level <header> (site title and menus) is skipped; the header of an article is not. */
  isPageHeader(el) {
    return el.matches('header') && !el.closest('article, main, [role="main"]');
  },

  textLength(el) {
    let length = 0;
    const walker = el.ownerDocument.createTreeWalker(el, 4 /* SHOW_TEXT */);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(node.parentElement?.tagName))
        length += node.nodeValue.trim().length;
    }
    return length;
  },

  /** Some sites put the whole page in one <form>, or name its wrapper "has-sidebar". */
  holdsPage(el) {
    if (el.querySelector('main, [role="main"]')) return true;
    const share = SugamMainContent.textLength(el) / SugamMainContent.textLength(el.ownerDocument.body);
    return share > (el.querySelector('h1') ? 0.2 : 0.5);
  },

  /** Is this element, with everything in it, left out? */
  isLeftOut(el, style) {
    // A question of an FAQ is often a button inside a heading.
    if (el.matches('button') && el.closest(SugamMainContent.HEADINGS)) return false;
    if (el.matches(SugamMainContent.SKIP) || SugamMainContent.isPageHeader(el)) return true;
    if (SugamMainContent.isHidden(el, style)) return true;
    const names = [...el.classList, el.id].filter(Boolean);
    if (names.some((name) => SugamMainContent.CONSENT.test(name))) return !SugamMainContent.holdsPage(el);
    const isAside =
      el.matches('form') ||
      style?.position === 'fixed' || // pop-ups and bars that float over the page
      // The open tab of a page may be called "menu_0".
      (!el.matches('.tab-pane, [role="tabpanel"]') && names.some((name) => SugamMainContent.FURNITURE.test(name)));
    return isAside && el !== el.ownerDocument.body && !SugamMainContent.holdsPage(el);
  },

  isHidden(el, style) {
    if (el.parentElement?.matches('details:not([open])') && !el.matches('summary')) return true;
    if (!style) return false;
    if (style.display === 'none' || style.visibility === 'hidden') return true;
    // Text only for screen readers: one pixel large, cut to nothing or far off the screen.
    const clips = style.overflow !== 'visible' && style.overflow !== '';
    if (clips && (parseFloat(style.height) <= 1 || parseFloat(style.width) <= 1)) return true;
    if (!/absolute|fixed/.test(style.position)) return false;
    return style.opacity === '0' || parseFloat(style.left) < -900 || parseFloat(style.top) < -900;
  },

  styleOf(el) {
    try {
      return el.ownerDocument.defaultView.getComputedStyle(el);
    } catch {
      return null;
    }
  },

  /**
   * All the blocks of text on the page, in reading order: { el, text, at }.
   * at[i] is the place in the page ([text node, offset]) of the character text[i], so it can be marked.
   */
  readPage(doc) {
    const blocks = [];
    let block = null;
    const trimEnd = () => {
      if (!block?.text.endsWith(' ')) return;
      block.text = block.text.slice(0, -1);
      block.at.pop();
    };
    const finish = () => {
      trimEnd();
      if (block) {
        if (block.text.length > 1 && /[\p{L}\p{N}]/u.test(block.text)) blocks.push(block);
      }
      block = null;
    };
    const gap = (mark = ' ') => {
      if (mark !== ' ') trimEnd();
      if (!block?.text || block.text.endsWith(' ')) return;
      for (const char of mark) {
        block.text += char;
        block.at.push(null);
      }
    };
    const addText = (node, owner, link) => {
      if (!block) {
        if (!node.data.trim()) return;
        block = { el: owner, text: '', at: [], linkText: 0, links: new Set() };
      }
      for (let i = 0; i < node.data.length; i++) {
        const isSpace = /\s/.test(node.data[i]);
        if (isSpace && (!block.text || block.text.endsWith(' '))) continue;
        block.text += isSpace ? ' ' : node.data[i];
        block.at.push([node, i]);
        if (link) block.linkText += 1;
      }
      if (link && node.data.trim()) block.links.add(link);
    };
    const visit = (el, owner, link, inRow) => {
      const style = el === doc.body ? null : SugamMainContent.styleOf(el);
      if (el !== doc.body && SugamMainContent.isLeftOut(el, style)) return;
      if (el.matches('br')) return gap();
      if (el.matches('a')) link = el;
      const display = style?.display || 'block';
      const isInline = inRow || /^(inline|contents|ruby)/.test(display);
      const isRow =
        !inRow &&
        el.matches('tr') &&
        !el.querySelector('table, ul, ol') &&
        el.textContent.trim().length < SugamMainContent.ROW_LENGTH;
      if (!isInline) {
        finish();
        owner = el;
      }
      const isApart = isInline && !/^(inline|contents)$/.test(display);
      if (isApart) gap(inRow && el.matches('td, th') ? ', ' : ' ');
      for (const child of el.childNodes) {
        if (child.nodeType === 3) addText(child, owner, link);
        else if (child.nodeType === 1) visit(child, owner, link, inRow || isRow);
      }
      if (isApart) gap();
      if (!isInline) finish();
    };
    visit(doc.body, doc.body, null, false);
    finish();
    return SugamMainContent.withoutMenus(blocks);
  },

  /** Leaves out lines that are only links (menus, "Read more") and labels that come again and again. */
  withoutMenus(blocks) {
    const isLinks = blocks.map((block) => block.linkText / block.text.length > 0.8 && !block.el.closest('h1'));
    const times = new Map();
    for (const { text } of blocks) times.set(text, (times.get(text) || 0) + 1);
    return blocks.filter(({ text, links, el }, i) => {
      if (text.length < 30 && times.get(text) > 2 && !el.matches('tr')) return false;
      if (!isLinks[i]) return true;
      // One sentence may be a link; several together are a menu.
      return links.size === 1 && text.length >= 30 && !isLinks[i - 1] && !isLinks[i + 1];
    });
  },

  /** Picks the element that holds the main text. */
  pickContainer(doc, blocks = SugamMainContent.readPage(doc)) {
    const weights = new Map();
    const counts = new Map();
    for (const { el, text } of blocks) {
      for (let up = el; up; up = up.parentElement) {
        weights.set(up, (weights.get(up) || 0) + text.length);
        counts.set(up, (counts.get(up) || 0) + 1);
      }
    }
    const weight = (el) => weights.get(el) || 0;
    const best = (selector) => {
      let top = null;
      // Less than 150 letters is too little to be the main text.
      for (const el of doc.querySelectorAll(selector)) if (weight(el) > Math.max(150, weight(top))) top = el;
      return top;
    };

    // The smallest element that still holds most of the text.
    let bulk = doc.body;
    for (let next = bulk; next;) {
      bulk = next;
      next = [...bulk.children].find((child) => counts.get(child) > 1 && weight(child) > weight(bulk) * 0.6);
    }

    let found = best(SugamMainContent.GENERAL) || best(SugamMainContent.SPECIFIC);
    if (!found) return bulk;
    // Narrow down to the article itself when it holds most of the text (drops titles and tabs).
    const inner = best(SugamMainContent.SPECIFIC);
    if (inner && found.contains(inner) && weight(inner) >= weight(found) * 0.6) found = inner;
    // A box called "content" that holds only a small part of the page is not the main text.
    return weight(found) < weight(bulk) * 0.25 ? bulk : found;
  },

  /** The blocks of the main text. The title of the page comes first, also when it stands outside. */
  blocks(doc) {
    const all = SugamMainContent.readPage(doc);
    const root = SugamMainContent.pickContainer(doc, all);
    const main = all.filter(({ el }) => root.contains(el));
    if (!main.length) return all;
    if (!main.some(({ el }) => el.closest('h1'))) {
      const before = all.slice(0, all.indexOf(main[0])).filter(({ el }) => el.closest('h1'));
      if (before.length) main.unshift(before.at(-1));
    }
    return main;
  },

  /** The main text of the page, one block per line. */
  extract(doc, { maxChars = 10000 } = {}) {
    let text = '';
    for (const block of SugamMainContent.blocks(doc)) {
      const next = text ? `${text}\n\n${block.text}` : block.text;
      if (next.length > maxChars) return text || next.slice(0, maxChars);
      text = next;
    }
    return text;
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamMainContent };
}
