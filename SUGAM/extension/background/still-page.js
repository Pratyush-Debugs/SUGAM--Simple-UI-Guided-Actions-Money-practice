/**
 * SUGAM - Stop the movement: background part.
 * Reaches into the page's frames, and compares pictures of the visible page to find what still moves.
 * The pictures are compared in memory only. They are never saved or sent anywhere.
 */

const SugamStillWorker = {
  last: null, // the newest picture, kept in memory only

  /** Runs one step in every frame SUGAM may enter. Frames from other websites are skipped by Chrome. */
  async run(tabId, step) {
    // injectImmediately: do not wait for slow adverts to finish loading.
    const target = { tabId, allFrames: true };
    const dom = (func) => chrome.scripting.executeScript({ target, injectImmediately: true, func }).catch(() => []);
    const main = (func) =>
      chrome.scripting.executeScript({ target, world: 'MAIN', injectImmediately: true, func }).catch(() => []);
    const total = (results) => results.reduce((sum, r) => sum + (Number(r.result) || 0), 0);

    if (step === 'gentle') {
      await chrome.scripting
        .executeScript({ target, injectImmediately: true, files: ['content/still-dom.js'] })
        .catch(() => {});
      await chrome.scripting
        .executeScript({ target, world: 'MAIN', injectImmediately: true, files: ['content/still-mainworld.js'] })
        .catch(() => {});
      const sliders = total(await main(() => window.__sugamStill?.sliders()));
      const inFrames = total(
        (await dom(() => globalThis.SugamStill?.start())).filter((r) => r.frameId !== 0) // the page counts its own
      );
      return { sliders, inFrames };
    }
    if (step === 'readFrames') {
      // The words on the links and buttons of each frame, for content/features/cookie-banner.js.
      const read = () =>
        [...document.querySelectorAll('a, button, [role="button"]')].map((el) => el.innerText).join(' ');
      return (await dom(read)).filter((r) => r.frameId !== 0).map((r) => r.result || '');
    }
    if (step === 'timers') {
      const results = await main(() => !!window.__sugamStill?.timers());
      await dom(() => globalThis.SugamStill?.keepSweeping());
      return { cleared: results.some((r) => r.frameId === 0 && r.result), anywhere: results.some((r) => r.result) };
    }
    this.last = null;
    await main(() => window.__sugamStill?.undo());
    await dom(() => globalThis.SugamStill?.stop());
    return {};
  },

  /**
   * Takes a few pictures at uneven gaps and returns the boxes (in page pixels) that changed.
   * Returns null when Chrome does not allow a picture, e.g. the tab is not in front.
   * With `sinceLast`, one new picture is compared with the last one, to find slow banners.
   */
  async look(tab, { gaps = [560, 740], width, sinceLast = false, ignore = [] }) {
    const shots = [];
    if (sinceLast) {
      gaps = [];
      if (this.last?.tabId === tab.id) shots.push(this.last.shot);
    }
    for (const gap of [0, ...gaps]) {
      if (gap) await new Promise((resolve) => setTimeout(resolve, gap));
      const shot = await this.picture(tab);
      if (!shot) return null;
      shots.push(shot);
    }
    this.last = { tabId: tab.id, shot: shots.at(-1) };
    const scale = shots[0].width / width;
    const size = Math.round(20 * scale);
    const columns = Math.ceil(shots[0].width / size);
    const rows = Math.ceil(shots[0].height / size);
    const changed = new Uint8Array(columns * rows);
    // Places that may change: SUGAM's own notes and covers, and a real time limit.
    const areas = ignore.map((r) => [r.left - 3, r.top - 3, r.right + 3, r.bottom + 3].map((v) => v * scale));
    const isIgnored = (x, y) => areas.some((r) => x >= r[0] && y >= r[1] && x <= r[2] && y <= r[3]);
    for (let n = 1; n < shots.length; n++) {
      if (shots[n].width !== shots[0].width || shots[n].height !== shots[0].height) return null;
      const a = shots[n - 1].data;
      const b = shots[n].data;
      const counts = new Uint16Array(columns * rows);
      for (let i = 0, pixel = 0; i < a.length; i += 4, pixel++) {
        if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 40) continue;
        const x = pixel % shots[0].width;
        const y = (pixel - x) / shots[0].width;
        if (!isIgnored(x, y)) counts[Math.floor(y / size) * columns + Math.floor(x / size)]++;
      }
      counts.forEach((count, cell) => {
        if (count > 6) changed[cell] = 1;
      });
    }
    return this.boxes(changed, columns, rows).map(([x1, y1, x2, y2]) => ({
      left: (x1 * size) / scale,
      top: (y1 * size) / scale,
      right: ((x2 + 1) * size) / scale,
      bottom: ((y2 + 1) * size) / scale
    }));
  },

  async picture(tab) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const current = await chrome.tabs.get(tab.id);
        if (!current.active) return null;
        const url = await chrome.tabs.captureVisibleTab(current.windowId, { format: 'png' });
        const bitmap = await createImageBitmap(await (await fetch(url)).blob());
        const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d', { willReadFrequently: true });
        context.drawImage(bitmap, 0, 0);
        return context.getImageData(0, 0, bitmap.width, bitmap.height);
      } catch {
        // Chrome allows two pictures a second: wait, then try once more.
        await new Promise((resolve) => setTimeout(resolve, 600));
      }
    }
    return null;
  },

  /** Joins neighbouring changed cells into boxes. */
  boxes(changed, columns, rows) {
    const found = [];
    for (let start = 0; start < changed.length; start++) {
      if (!changed[start]) continue;
      const box = [columns, rows, 0, 0];
      const queue = [start];
      changed[start] = 0;
      while (queue.length) {
        const cell = queue.pop();
        const x = cell % columns;
        const y = (cell - x) / columns;
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], y);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], y);
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= columns || ny >= rows || !changed[ny * columns + nx]) continue;
            changed[ny * columns + nx] = 0;
            queue.push(ny * columns + nx);
          }
        }
      }
      found.push(box);
    }
    return found;
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamStillWorker };
}
