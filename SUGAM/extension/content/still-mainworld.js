/**
 * SUGAM - Stop the movement: the part that must run in the page's own script world.
 *
 * sliders(): uses the stop command of common slider libraries. This can be undone.
 * timers():  last resort. Clears the page's timers and limits new ones. It cannot be undone without
 *            a page refresh, and it is refused where there are private fields or typed text.
 */

if (!window.__sugamStill) {
  Object.defineProperty(window, '__sugamStill', {
    configurable: true,
    value: {
      undoList: [],
      done: new WeakSet(),

      sliders() {
        let count = 0;
        const attempt = (el, stop) => {
          if (!el || this.done.has(el)) return;
          try {
            const undo = stop();
            if (!undo) return;
            this.done.add(el);
            this.undoList.push(undo);
            count++;
          } catch {
            /* not the library it looked like */
          }
        };
        const $ = window.jQuery;

        document.querySelectorAll('.swiper, .swiper-container, swiper-container').forEach((el) =>
          attempt(el, () => {
            const autoplay = el.swiper?.autoplay;
            if (!autoplay?.running) return null;
            autoplay.stop();
            return () => autoplay.start();
          })
        );
        // Slick keeps its slider on the element, so this works even when the site hides its jQuery.
        document.querySelectorAll('.slick-initialized').forEach((el) =>
          attempt(el, () => {
            const slider = el.slick;
            if (!slider?.options?.autoplay) return null;
            slider.autoPlayClear();
            slider.options.autoplay = false;
            slider.paused = true;
            return () => {
              slider.options.autoplay = true;
              slider.paused = false;
              slider.autoPlay();
            };
          })
        );
        // The React version of Slick keeps its slider in React's own notes on the element.
        document.querySelectorAll('.slick-slider.slick-initialized').forEach((el) =>
          attempt(el, () => {
            let fiber = el[Object.keys(el).find((key) => /^__react(Fiber|InternalInstance)\$/.test(key))];
            for (let n = 0; fiber && n < 4 && !fiber.stateNode?.autoPlay; n++) fiber = fiber.return;
            const slider = fiber?.stateNode;
            if (!slider?.autoPlay || !slider.pause || !slider.props?.autoplay) return null;
            slider.pause('paused');
            return () => slider.autoPlay('play');
          })
        );
        // The slideshow that comes with Shopify's own shop themes.
        document.querySelectorAll('slideshow-component').forEach((el) =>
          attempt(el, () => {
            if (!el.pause || !el.play || !el.autoplay) return null;
            const before = el.autoplayButtonIsSetToPlay;
            el.autoplayButtonIsSetToPlay = false; // otherwise it starts again when the mouse leaves
            el.pause();
            return () => {
              el.autoplayButtonIsSetToPlay = before;
              el.play();
            };
          })
        );
        document.querySelectorAll('.carousel').forEach((el) =>
          attempt(el, () => {
            const slider = window.bootstrap?.Carousel?.getInstance(el) || $?.(el).data('bs.carousel');
            if (!slider?.pause) return null;
            slider.pause();
            // Moving the mouse away calls cycle() again, so it is switched off on this slider only.
            slider.cycle = () => {};
            slider.nextWhenVisible = () => {};
            return () => {
              delete slider.cycle;
              delete slider.nextWhenVisible;
              slider.cycle();
            };
          })
        );
        document.querySelectorAll('.owl-loaded').forEach((el) =>
          attempt(el, () => {
            if (!$?.(el).data('owl.carousel')?.settings?.autoplay) return null;
            $(el).trigger('stop.owl.autoplay');
            return () => $(el).trigger('play.owl.autoplay');
          })
        );
        document.querySelectorAll('.flickity-enabled').forEach((el) =>
          attempt(el, () => {
            const slider = window.Flickity?.data(el);
            if (!slider?.options?.autoPlay) return null;
            slider.stopPlayer();
            return () => slider.playPlayer();
          })
        );
        document.querySelectorAll('lottie-player, dotlottie-player, dotlottie-wc').forEach((el) =>
          attempt(el, () => {
            (el.dotLottie || el).pause();
            return () => (el.dotLottie || el).play();
          })
        );
        attempt(window.lottie, () => {
          if (!window.lottie.getRegisteredAnimations?.().length) return null;
          window.lottie.pause();
          return () => window.lottie.play();
        });
        return count;
      },

      mustNotTouchTimers() {
        const isPrivate = (el) =>
          el.type === 'password' ||
          /one-time-code|cc-|password/.test(el.autocomplete || '') ||
          /otp|cvv|cvc|card.?num|passw/i.test(`${el.name} ${el.id} ${el.placeholder}`);
        const isTyped = (el) => /^(text|email|tel|number|textarea|date)$/.test(el.type) && el.value !== el.defaultValue;
        return [...document.querySelectorAll('input, textarea')].some((el) => isPrivate(el) || isTyped(el));
      },

      timers() {
        if (this.timersCleared) return true;
        if (this.mustNotTouchTimers()) return false;
        this.timersCleared = true;
        const later = window.setTimeout.bind(window);
        const frame = window.requestAnimationFrame.bind(window);
        const lastTimer = later(() => {}, 0);
        for (let id = 0; id <= lastTimer; id++) window.clearTimeout(id);
        const lastFrame = frame(() => {});
        for (let id = Math.max(0, lastFrame - 20000); id <= lastFrame; id++) window.cancelAnimationFrame(id);

        // New work is allowed when it is short, so buttons and menus still answer. Endless chains end.
        let depth = 0;
        let frames = 0;
        window.setInterval = () => later(() => {}, 0);
        window.setTimeout = (fn, ms, ...args) => {
          const next = depth + 1;
          if (next > 5 || typeof fn !== 'function') return later(() => {}, 0);
          return later(() => {
            const before = depth;
            depth = next;
            try {
              fn(...args);
            } finally {
              depth = before;
            }
          }, ms);
        };
        window.requestAnimationFrame = (fn) => {
          const next = frames + 1;
          if (next > 90) return frame(() => {});
          return frame((time) => {
            const before = frames;
            frames = next;
            try {
              fn(time);
            } finally {
              frames = before;
            }
          });
        };
        return true;
      },

      undo() {
        this.undoList.forEach((undo) => {
          try {
            undo();
          } catch {
            /* the slider is gone */
          }
        });
        this.undoList = [];
        this.done = new WeakSet();
      }
    }
  });
}
