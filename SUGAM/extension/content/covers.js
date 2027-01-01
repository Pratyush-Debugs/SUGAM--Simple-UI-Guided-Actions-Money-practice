/**
 * SUGAM - Still covers
 * Hides something on the page (a ticking clock, a moving advert) and shows a still label in exactly
 * the same place. The page's layout does not move, and the site's own code keeps running underneath.
 */

const SugamCovers = {
  host: null,
  items: new Map(), // element -> { label, id, removeRules }
  count: 0,
  interval: null,

  add(el, text, { onShow, small = false } = {}) {
    if (this.items.has(el)) {
      this.setText(el, text);
      return;
    }
    this.ensureHost();
    const label = document.createElement('button');
    label.type = 'button';
    label.className = small ? 'cover small' : 'cover';
    label.innerHTML = '<span class="words"></span><span class="show"></span>';
    label.addEventListener('click', () => onShow?.());
    this.host.shadowRoot.append(label);
    const item = { label, id: String(++this.count) };
    this.items.set(el, item);
    this.hide(el, item);
    this.setText(el, text);
    this.place();
  },

  /**
   * Hides the element but keeps its place. Its size is fixed as well: a hidden clock goes on ticking,
   * and digits of different widths would push the things beside it to and fro.
   */
  hide(el, item) {
    item.removeRules?.();
    const look = getComputedStyle(el);
    const size =
      look.display === 'inline'
        ? ''
        : `box-sizing: border-box !important; width: ${el.offsetWidth}px !important; height: ${el.offsetHeight}px !important; flex: none !important;`;
    const me = `[data-sugam-covered="${item.id}"]`;
    el.setAttribute('data-sugam-covered', item.id);
    item.removeRules = SugamStill.addRules(
      el.getRootNode(),
      `${me}, ${me} * { visibility: hidden !important; } ${me} { ${size} }`
    );
  },

  setText(el, text) {
    const label = this.items.get(el)?.label;
    if (!label || label.dataset.text === text + t('coverShow')) return;
    label.dataset.text = text + t('coverShow');
    label.querySelector('.words').textContent = text;
    label.querySelector('.show').textContent = t('coverShow');
    label.title = `${text} ${t('coverShow')}`;
  },

  has(el) {
    return this.items.has(el);
  },

  remove(el) {
    const item = this.items.get(el);
    if (!item) return;
    item.label.remove();
    item.removeRules();
    el.removeAttribute('data-sugam-covered');
    this.items.delete(el);
    if (this.items.size) return;
    clearInterval(this.interval);
    this.host?.remove();
    this.host = null;
    window.removeEventListener('scroll', this.onMove, true);
    window.removeEventListener('resize', this.onResize);
  },

  ensureHost() {
    if (this.host?.isConnected) return;
    this.host = document.createElement('div');
    this.host.id = 'sugam-covers';
    this.host.style.cssText = 'position:absolute; top:0; left:0; width:0; height:0; z-index:2147483640;';
    this.host.attachShadow({ mode: 'open' }).innerHTML = `
      <style>
        .cover {
          position: absolute; box-sizing: border-box; margin: 0; padding: 4px 8px; overflow: hidden; cursor: pointer;
          display: flex; flex-wrap: wrap; align-items: center; align-content: center; justify-content: center; gap: 2px 8px;
          background: #FAF8F5; color: #29252D; border: 2px solid #59366E; border-radius: 8px;
          font: 600 15px/1.3 "SUGAM Lexend", Lexend, "Segoe UI", "Noto Sans Devanagari", sans-serif; text-align: center;
        }
        .cover[hidden] { display: none; }
        .show { color: #59366E; text-decoration: underline; }
        .small { font-size: 12px; padding: 0 4px; border-width: 1px; }
        .small .show { display: none; }
        .cover:focus-visible { outline: 3px solid #59366E; outline-offset: 2px; }
      </style>`;
    document.documentElement.append(this.host);
    this.onMove = () => this.place();
    window.addEventListener('scroll', this.onMove, true);
    this.onResize = () => {
      this.items.forEach((item, el) => {
        item.removeRules(); // let the page choose the new size first
        item.removeRules = null;
        this.hide(el, item);
      });
      this.place();
    };
    window.addEventListener('resize', this.onResize);
    this.keepPlacing();
  },

  /** Also called after the page's timers are cleared, because that clears SUGAM's own timer too. */
  keepPlacing() {
    clearInterval(this.interval);
    if (this.host) this.interval = setInterval(() => this.place(), 400);
  },

  place() {
    for (const [el, { label, id }] of this.items) {
      if (!el.isConnected) {
        this.remove(el);
        continue;
      }
      if (el.getAttribute('data-sugam-covered') !== id) el.setAttribute('data-sugam-covered', id);
      const r = el.getBoundingClientRect();
      const hidden = r.width < 4 || r.height < 4 || this.isBehindSomething(el, r);
      if (label.hidden !== hidden) label.hidden = hidden;
      if (hidden) continue;
      const box = `left:${r.left + scrollX}px;top:${r.top + scrollY}px;width:${r.width}px;height:${r.height}px;`;
      if (label.dataset.box !== box) {
        label.dataset.box = box;
        label.style.cssText = box;
      }
    }
  },

  /** True when the page shows a menu or dialog on top, or the element is scrolled out of its own box. */
  isBehindSomething(el, r) {
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; // off screen: nothing to see
    const top = document.elementsFromPoint(x, y).find((hit) => !SugamStill.isOurs(hit));
    const host = el.getRootNode().host;
    return !!top && top !== el && !top.contains(el) && !el.contains(top) && !(host && top.contains(host));
  }
};
