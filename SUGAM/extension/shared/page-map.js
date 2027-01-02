/**
 * SUGAM - Page map
 * Finds the places a person may want to go to on a page: the main part, the headings, the search box and the
 * home page of the website. "Find my way" uses it. Everything is recognised by how the page is built.
 * Takes the document as a parameter so it can be unit-tested.
 */

const SugamPageMap = {
  HEADINGS: 'h1, h2, h3, h4, h5, h6, [role="heading"]',
  FOCUSABLE: 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])',
  FEW_LINKS: 5, // fewer things than this before the main part are not worth a button that skips them
  SHORT_LIST: 7,
  AWAY_TIME: 60000, // ms away from the page before "You were here" is shown

  isVisible(el) {
    return el.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) !== false;
  },

  /** True when the element, or a part of the page that holds it, is hidden, a menu, a side box and so on. */
  isAside(el, seen = new Map()) {
    const { body, documentElement } = el.ownerDocument;
    if (!el.isConnected || el === body || el === documentElement) return false;
    if (!seen.has(el)) {
      const out = SugamMainContent.isLeftOut(el, SugamMainContent.styleOf(el));
      seen.set(el, out || (!!el.parentElement && SugamPageMap.isAside(el.parentElement, seen)));
    }
    return seen.get(el);
  },

  textOf(heading) {
    const copy = heading.cloneNode(true);
    copy
      .querySelectorAll('script, style, svg, sup.reference, .mw-editsection, [hidden], [aria-hidden="true"]')
      .forEach((part) => part.remove());
    return copy.textContent.replace(/\s+/g, ' ').trim();
  },

  /**
   * The main part of the page: { root, start, title, sections }.
   * `start` is where the main part begins, `title` its h1 (or null), `sections` all its headings below the title.
   */
  read(doc) {
    const root = SugamMainContent.pickContainer(doc);
    const seen = new Map();
    const level = (el) => Number(el.getAttribute('aria-level') || el.tagName.match(/^H([1-6])$/)?.[1] || 2);
    const headingsIn = (part) =>
      [...part.querySelectorAll(SugamPageMap.HEADINGS)]
        .map((el) => ({ el, level: level(el), text: SugamPageMap.textOf(el) }))
        .filter(
          ({ el, text }) => /[\p{L}\p{N}]/u.test(text) && SugamPageMap.isVisible(el) && !SugamPageMap.isAside(el, seen)
        );
    const all = headingsIn(doc.body);
    let found = all.filter(({ el }) => root.contains(el));
    // The title may stand just outside. A title that is a link is the name of the website.
    const first = found.find((one) => one.level === 1);
    const before = all.filter(
      ({ el, level: size }) =>
        size === 1 && !el.querySelector('a[href]') && !el.closest('a[href]') && SugamPageMap.isBefore(el, root)
    );
    const title =
      first && found.filter((one) => one.level === 1).length === 1 ? first : (!first && before.at(-1)) || null;
    if (!found.length)
      found = all.filter(({ el }) => !el.querySelector('a[href="/"]') && !SugamPageMap.isBefore(el, root));
    const sections = found.filter((one) => one !== title);
    let start = title?.el || SugamPageMap.firstBlock(doc, root) || root;
    // On a page of news the first headings are links, which the reader of texts leaves out.
    const top = sections[0]?.el;
    if (!title && top && root.contains(top) && SugamPageMap.isBefore(top, start)) start = top;
    return { root, title, sections, start };
  },

  isBefore(el, other) {
    return !!(el.compareDocumentPosition(other) & 4) && !el.contains(other); // 4: `other` follows
  },

  firstBlock(doc, root) {
    return SugamMainContent.readPage(doc).find(({ el }) => root.contains(el))?.el;
  },

  /** The largest headings that divide the page: one heading alone divides nothing. */
  mainSections(sections) {
    for (const size of [1, 2, 3, 4, 5, 6]) {
      const main = sections.filter(({ level }) => level <= size);
      if (main.length > 1) return main;
    }
    return sections;
  },

  /** How many links, buttons and boxes the Tab key would stop at before the main part. */
  stopsBefore(doc, start) {
    return [...doc.querySelectorAll(SugamPageMap.FOCUSABLE)].filter(
      (el) => SugamPageMap.isBefore(el, start) && SugamPageMap.isVisible(el)
    ).length;
  },

  /** The website's own "Skip to main content": one of the first links, leading to a real place at the main part. */
  hasOwnSkipLink(doc, { root, start }) {
    const links = [...doc.querySelectorAll('a[href]')].filter(SugamPageMap.isVisible).slice(0, 4);
    return links.some((link) => {
      const name = link.getAttribute('href').match(/^#(.+)/)?.[1];
      if (!name) return false;
      let id = name;
      try {
        id = decodeURIComponent(name);
      } catch {
        /* not an encoded name */
      }
      const target = doc.getElementById(id) || doc.getElementsByName(id)[0];
      if (!target || target === doc.body || target.closest('nav, [role="navigation"], [role="search"]')) return false;
      if (target.contains(start)) return !target.contains(link);
      if (root.contains(target)) return true;
      // An empty mark just before the main part.
      return (
        SugamPageMap.isBefore(target, start) &&
        SugamPageMap.stopsBefore(doc, start) - SugamPageMap.stopsBefore(doc, target) <= 3
      );
    });
  },

  isSearchBox(el) {
    if (!el.matches?.('input, [role="searchbox"]')) return false;
    if (el.matches('input') && !/^(text|search)$/.test(el.type)) return false;
    if (el.matches('[type="search"], [role="searchbox"]') || el.closest('[role="search"], search')) return true;
    if (/^(q|query|search\w*|keywords?)$/i.test(el.name || el.id)) return true;
    return /search|खोज/i.test(`${el.placeholder || ''} ${el.getAttribute('aria-label') || ''}`);
  },

  /** The website's own search box, when it can be seen. */
  searchBox(doc, isSensitive = () => false) {
    return (
      [...doc.querySelectorAll('input, [role="searchbox"]')].find(
        (el) => SugamPageMap.isSearchBox(el) && !el.disabled && SugamPageMap.isVisible(el) && !isSensitive(el)
      ) || null
    );
  },

  /** The address of the website's home page, or '' when the person is already there. */
  homeUrl(doc, here) {
    const { protocol, origin, href } = new URL(here);
    if (!/^https?:$/.test(protocol)) return '';
    let home = `${origin}/`;
    const own = doc.querySelector('a[rel~="home"][href]')?.getAttribute('href');
    try {
      if (own && new URL(own, here).origin === origin) home = new URL(own, here).href;
    } catch {
      /* not an address */
    }
    const plain = (url) => url.split(/[?#]/)[0].replace(/\/(index\.\w+)?$/, '');
    return plain(home) === plain(href) ? '' : home;
  }
};

if (typeof module !== 'undefined') {
  globalThis.SugamMainContent = globalThis.SugamMainContent || require('./main-content.js').SugamMainContent;
  module.exports = { SugamPageMap };
}
