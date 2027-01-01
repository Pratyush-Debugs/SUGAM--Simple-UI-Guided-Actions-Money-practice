/**
 * SUGAM - Stop the movement: the part that runs inside one page or frame.
 *
 * It holds or finishes animations, pauses videos that started by themselves, and swaps moving
 * pictures for still ones. It never touches the page's own timers (see still-mainworld.js).
 * The background worker also puts this file into frames, so it must not depend on other SUGAM files.
 */

if (!globalThis.SugamStill) {
  globalThis.SugamStill = {
    active: false,
    stopped: new Set(), // the elements that were moving and are now still
    undoList: [], // functions that put things back
    userVideos: new WeakSet(),
    checkedImages: new WeakSet(),
    allowed: new WeakSet(), // things the person asked to see moving again
    sweepInterval: null,
    holds: [],
    hints: new Map(), // search boxes whose grey hint keeps changing
    heldScrolls: new WeakSet(),
    holdCount: 0,

    LOADING: '[role="progressbar"], [aria-busy="true"], [class*="spinner" i], [class*="loader" i]',

    start() {
      if (!this.active) {
        this.active = true;
        document.querySelectorAll('video').forEach((v) => {
          // Playing with sound and not by itself: the person most likely pressed play.
          if (!v.paused && !v.muted && !v.autoplay) this.userVideos.add(v);
        });
        this.onAnimation = (e) => e.target.getAnimations?.().forEach((a) => this.calmAnimation(a));
        this.onPlay = (e) => this.calmVideo(e.target, navigator.userActivation?.isActive);
        document.addEventListener('animationstart', this.onAnimation, true);
        document.addEventListener('transitionrun', this.onAnimation, true);
        document.addEventListener('play', this.onPlay, true);
        this.onPressed = (e) => this.onPress(e);
        document.addEventListener('pointerdown', this.onPressed, true);
        document.addEventListener('keydown', this.onPressed, true);
        this.holdHints();
      }
      this.sweep();
      this.keepSweeping();
      return this.stopped.size;
    },

    /** Also called after the page's timers are cleared, because that clears SUGAM's own timer too. */
    keepSweeping() {
      clearInterval(this.sweepInterval);
      if (this.active) this.sweepInterval = setInterval(() => this.sweep(), 1000);
    },

    stop() {
      if (!this.active) return;
      this.active = false;
      clearInterval(this.sweepInterval);
      document.removeEventListener('animationstart', this.onAnimation, true);
      document.removeEventListener('transitionrun', this.onAnimation, true);
      document.removeEventListener('play', this.onPlay, true);
      document.removeEventListener('pointerdown', this.onPressed, true);
      document.removeEventListener('keydown', this.onPressed, true);
      clearTimeout(this.pressTimer);
      this.hintWatch.disconnect();
      this.hints.clear();
      this.undoList.reverse().forEach((undo) => {
        try {
          undo();
        } catch {
          /* the element is gone */
        }
      });
      this.undoList = [];
      this.holds = [];
      this.heldScrolls = new WeakSet();
      this.stopped.clear();
      this.checkedImages = new WeakSet();
    },

    isOurs(el) {
      return el.id === 'sugam-root' || el.id === 'sugam-covers';
    },

    /** A small "please wait" sign may keep turning. Big page sections are sometimes named "loader" too. */
    isLoadingSign(el) {
      const sign = el.closest(this.LOADING);
      return !!sign && sign.clientWidth <= 200 && sign.clientHeight <= 200;
    },

    /** The document and every open web component inside it. */
    roots() {
      const roots = [document];
      for (let i = 0; i < roots.length && i < 200; i++) {
        for (const el of roots[i].querySelectorAll('*')) {
          if (el.shadowRoot && !this.isOurs(el)) roots.push(el.shadowRoot);
        }
      }
      return roots;
    },

    sweep() {
      if (!this.active) return;
      for (const root of this.roots()) {
        root.getAnimations?.().forEach((a) => this.calmAnimation(a));
        root.querySelectorAll('video').forEach((v) => {
          if (!v.paused) this.calmVideo(v, false);
        });
        root.querySelectorAll('marquee').forEach((m) => {
          if (this.stopped.has(m)) return;
          m.stop?.();
          this.note(m, () => m.start?.());
        });
        root.querySelectorAll('svg').forEach((svg) => {
          if (this.stopped.has(svg) || svg.ownerSVGElement || this.isLoadingSign(svg)) return;
          if (!svg.querySelector('animate, animateTransform, animateMotion')) return;
          svg.pauseAnimations();
          this.note(svg, () => svg.unpauseAnimations());
        });
        root.querySelectorAll('img').forEach((img) => this.checkGif(img));
      }
    },

    note(el, undo) {
      this.stopped.add(el);
      if (undo) this.undoList.push(undo);
    },

    calmAnimation(animation) {
      if (!this.active || animation.playState !== 'running') return;
      const target = animation.effect?.target;
      if (!target || this.allowed.has(target) || this.isLoadingSign(target)) return;
      const host = target.getRootNode().host;
      if (host && this.isOurs(host)) return;
      if (animation.timeline !== document.timeline) return; // tied to scrolling: moves only when the person scrolls
      try {
        const timing = animation.effect.getComputedTiming();
        if (timing.iterations <= 2) {
          // An entrance or a slide change: jump to its end, so that nothing stays half shown.
          if (timing.endTime > 1500) this.note(target);
          animation.finish();
          return;
        }
        if (animation.currentTime < timing.delay) animation.currentTime = timing.delay;
        animation.pause();
        this.showAtItsClearest(animation, target, timing);
        this.note(target, () => animation.play());
      } catch {
        /* the browser refused: the screen check will find it if it still moves */
      }
    },

    /** A blinking or fading thing must not be held at the moment when it is invisible. */
    showAtItsClearest(animation, target, timing) {
      const opacity = (el) => parseFloat(getComputedStyle(el).opacity);
      const length = Number(timing.duration);
      if (opacity(target) > 0.5 || !length) return;
      // In a fading slide show the other slides are meant to be hidden.
      const shown = [...(target.parentElement?.children || [])].some(
        (el) => el !== target && el.className === target.className && opacity(el) > 0.5
      );
      if (shown) return;
      let best = { at: animation.currentTime, value: opacity(target) };
      for (let step = 0; step < 8; step++) {
        const at = timing.delay + (length * step) / 8;
        animation.currentTime = at;
        const value = opacity(target);
        if (value > best.value) best = { at, value };
      }
      animation.currentTime = best.at;
    },

    calmVideo(video, byPerson) {
      if (!this.active || video.tagName !== 'VIDEO' || this.allowed.has(video)) return;
      if (byPerson) this.userVideos.add(video);
      if (this.userVideos.has(video)) return;
      video.pause();
      if (!this.stopped.has(video)) this.note(video, () => video.play().catch(() => {}));
    },

    /** GIFs are recognised by address. Other moving pictures are found by the screen check. */
    async checkGif(img) {
      const src = img.currentSrc || img.src;
      if (this.checkedImages.has(img) || !/\.gif($|[?#])|^data:image\/gif/i.test(src)) return;
      if (!img.complete || img.clientWidth < 16 || img.clientHeight < 16) return;
      this.checkedImages.add(img);
      if (await this.hasOneFrame(src)) return;
      if (this.active) this.stillPicture(img);
    },

    async hasOneFrame(src) {
      try {
        const bytes = new Uint8Array(await (await fetch(src, { cache: 'force-cache' })).arrayBuffer());
        let frames = 0;
        for (let i = 0; i < bytes.length - 2; i++) {
          if (bytes[i] === 0x21 && bytes[i + 1] === 0xf9 && bytes[i + 2] === 0x04) frames++;
        }
        return frames <= 1;
      } catch {
        return false; // from another website: cannot look, so treat it as moving
      }
    },

    /** Shows one still frame of a picture or canvas in the same place. */
    stillPicture(el) {
      if (this.allowed.has(el) || el.dataset.sugamStilled) return false;
      const width = el.naturalWidth || el.width;
      const height = el.naturalHeight || el.height;
      if (!width || !height) return false;
      const copy = document.createElement('canvas');
      copy.width = width;
      copy.height = height;
      try {
        copy.getContext('2d').drawImage(el, 0, 0, width, height);
      } catch {
        return false;
      }
      if (el.tagName === 'CANVAS' && this.isBlank(copy)) return false;
      const look = getComputedStyle(el);
      for (const name of [
        'display position top right bottom left margin padding border border-radius float flex align-self',
        'vertical-align object-fit object-position box-sizing z-index transform opacity max-width max-height grid-area'
      ]
        .join(' ')
        .split(' ')) {
        copy.style.setProperty(name, look.getPropertyValue(name));
      }
      copy.style.width = look.width;
      copy.style.height = look.height;
      copy.setAttribute('role', 'img');
      copy.setAttribute('aria-label', el.getAttribute('alt') || el.getAttribute('aria-label') || '');
      copy.dataset.sugamStilled = 'copy';
      const before = [el.style.getPropertyValue('display'), el.style.getPropertyPriority('display')];
      el.style.setProperty('display', 'none', 'important');
      el.dataset.sugamStilled = 'original';
      el.after(copy);
      this.note(el, () => {
        copy.remove();
        delete el.dataset.sugamStilled;
        el.style.setProperty('display', ...before);
        if (!before[0]) el.style.removeProperty('display');
      });
      return true;
    },

    isBlank(canvas) {
      try {
        return !canvas
          .getContext('2d')
          .getImageData(0, 0, canvas.width, canvas.height)
          .data.some((v) => v !== 0);
      } catch {
        return false;
      }
    },

    /** Adds rules that win over what the page's own scripts write on an element. */
    addRules(root, text) {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(text);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
      return () => {
        root.adoptedStyleSheets = root.adoptedStyleSheets.filter((s) => s !== sheet);
      };
    },

    /**
     * Holds the given properties of some elements at their present value. `zone` is the banner they
     * belong to: while the person presses something in it, such as its arrows, the hold is let go.
     * @param {{el: Element, names: string[]}[]} parts
     */
    hold(parts, zone) {
      const hold = { parts, zone, remove: null };
      this.holds.push(hold);
      this.applyHold(hold);
      this.note(zone);
      this.undoList.push(() => this.releaseHold(hold));
    },

    applyHold(hold) {
      if (hold.remove) return;
      const rules = new Map(); // root -> text
      for (const { el, names } of hold.parts) {
        if (!el.isConnected) continue;
        const look = getComputedStyle(el);
        const id = String(++this.holdCount);
        const text = names.map((n) => `${n}: ${look.getPropertyValue(n)} !important;`).join(' ');
        const root = el.getRootNode();
        rules.set(root, `${rules.get(root) || ''}[data-sugam-pin="${id}"] { ${text} }\n`);
        hold.ids = (hold.ids || []).concat([[el, id]]);
      }
      hold.ids?.forEach(([el, id]) => el.setAttribute('data-sugam-pin', id));
      const removers = [...rules].map(([root, text]) => this.addRules(root, text));
      hold.remove = () => removers.forEach((remove) => remove());
    },

    releaseHold(hold) {
      hold.remove?.();
      hold.remove = null;
      hold.ids?.forEach(([el, id]) => {
        if (el.getAttribute('data-sugam-pin') === id) el.removeAttribute('data-sugam-pin');
      });
      hold.ids = null;
    },

    /** The person used a banner's own buttons: let it answer, then hold it again. */
    onPress(e) {
      if (!e.isTrusted) return;
      const pressed = this.holds.filter((hold) => hold.zone.contains(e.target));
      if (!pressed.length) return;
      pressed.forEach((hold) => this.releaseHold(hold));
      clearTimeout(this.pressTimer);
      this.pressTimer = setTimeout(() => {
        if (this.active) this.holds.forEach((hold) => this.applyHold(hold));
      }, 1500);
    },

    /** Holds a whole banner: its slides, their positions and which of them is shown. */
    holdBanner(banner) {
      banner.getAnimations({ subtree: true }).forEach((a) => this.calmAnimation(a));
      const names = ['transform', 'translate', 'left', 'margin-left', 'opacity', 'visibility', 'display', 'z-index'];
      const parts = [];
      let level = [banner];
      for (let depth = 0; depth < 6 && parts.length < 300; depth++) {
        level.forEach((el) => {
          if (this.allowed.has(el) || el.matches('button, script, style, video')) return;
          parts.push({ el, names });
          if (el.scrollWidth > el.clientWidth + 4 && !/visible/.test(getComputedStyle(el).overflowX))
            this.holdScroll(el);
        });
        level = level.flatMap((el) => [...el.children]);
      }
      this.hold(parts.slice(0, 300), banner);
    },

    /** Some search boxes type their own hint letter by letter. The fullest hint seen so far is kept in place. */
    holdHints() {
      this.hintWatch = new MutationObserver((changes) => {
        for (const el of new Set(changes.map((change) => change.target))) {
          const hint = this.hints.get(el) || { changes: 0, text: '' };
          this.hints.set(el, hint);
          const now = el.getAttribute('placeholder') || '';
          if (now.length > hint.text.length) hint.text = now;
          if (++hint.changes < 3) continue;
          this.note(el);
          if (now !== hint.text) el.setAttribute('placeholder', hint.text);
        }
      });
      this.hintWatch.observe(document, { subtree: true, attributes: true, attributeFilter: ['placeholder'] });
    },

    /** Stops a strip that a script scrolls sideways. The person can still scroll it. */
    holdScroll(el) {
      if (this.heldScrolls.has(el)) return;
      this.heldScrolls.add(el);
      let { scrollLeft, scrollTop } = el;
      let lastTouch = 0;
      const touched = (e) => {
        if (e.isTrusted) lastTouch = Date.now();
      };
      const onScroll = () => {
        if (Date.now() - lastTouch < 1000) {
          ({ scrollLeft, scrollTop } = el);
        } else if (el.scrollLeft !== scrollLeft || el.scrollTop !== scrollTop) {
          el.scrollLeft = scrollLeft;
          el.scrollTop = scrollTop;
        }
      };
      const inputs = ['wheel', 'touchmove', 'pointerdown', 'keydown'];
      // Arrow buttons usually sit beside the strip, so presses near it count too.
      const near = el.parentElement || el;
      inputs.forEach((name) => near.addEventListener(name, touched, { passive: true }));
      el.addEventListener('scroll', onScroll);
      this.note(el, () => {
        inputs.forEach((name) => near.removeEventListener(name, touched));
        el.removeEventListener('scroll', onScroll);
      });
    }
  };
}
