/**
 * SUGAM - Read Aloud (4.8)
 * Reads the main text of the page one sentence at a time, and marks the sentence being read.
 * A small bar with Pause and Stop is on the page while it reads; the Esc key also stops it.
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

(() => {
  const MARK = 'sugam-reading';
  const NO_START = 5000; // a muted tab gives neither sound nor an error
  const NOTE_TIME = 8000;
  const LONG_NOTE_TIME = 30000; // for steps to follow

  class Reader {
    /** @param parts [{ text, lang, voice, at }], `at` being the place of each letter on the page */
    constructor(parts, { options, onEnd, onState }) {
      Object.assign(this, { parts, options, onEnd, onState });
      this.id = `read-${Date.now()}-${Math.random()}`;
      this.index = 0;
      this.isPaused = false;
      this.path = location.pathname;
    }

    async start() {
      // Another tab, or a Listen button, has begun to speak: it has the voice now.
      this.onTaken = (changes, area) => {
        const taken = area === 'local' && changes.sugamReading?.newValue;
        if (taken && taken !== this.id) this.end({ isTaken: true });
      };
      chrome.storage.onChanged.addListener(this.onTaken);
      await SugamSpeech.takeVoice(this.id);
      this.speak();
    }

    speak() {
      if (this.isOver || this.isPaused) return;
      const part = this.parts[this.index];
      // A site can change to another page without loading it again.
      if (!part || location.pathname !== this.path) return this.end({ isFinished: !part });
      const utterance = SugamSpeech.utterance(part.text, part.lang, part.voice, this.options());
      this.current = utterance;
      const isOld = () => this.current !== utterance || this.isOver;
      utterance.onstart = () => {
        clearTimeout(this.timer);
        if (!isOld()) this.mark(part);
      };
      utterance.onend = () => {
        if (isOld()) return;
        this.index += 1;
        this.speak();
      };
      utterance.onerror = ({ error }) => {
        if (isOld()) return;
        clearTimeout(this.timer);
        // Chrome speaks only after a click on the page: the Continue button is that click.
        if (error === 'not-allowed') return this.pause();
        this.index += 1; // one sentence that fails must not end the reading
        this.speak();
      };
      clearTimeout(this.timer);
      this.timer = setTimeout(() => !isOld() && this.end({ message: 'readNoSound' }), NO_START);
      window.speechSynthesis.speak(utterance);
    }

    /** Chrome's own pause can get stuck, so this stops and later says the sentence again. */
    pause() {
      this.isPaused = true;
      this.current = null;
      clearTimeout(this.timer);
      window.speechSynthesis.cancel();
      this.onState();
    }

    resume() {
      this.isPaused = false;
      this.onState();
      this.speak();
    }

    end({ isTaken = false, isFinished = false, message = '' } = {}) {
      if (this.isOver) return;
      this.isOver = true;
      clearTimeout(this.timer);
      chrome.storage.onChanged.removeListener(this.onTaken);
      CSS.highlights?.delete(MARK);
      if (!isTaken) {
        window.speechSynthesis.cancel();
        chrome.storage.local.remove('sugamReading'); // an open popup hears this and shows "Off"
      }
      this.onEnd(message, isFinished);
    }

    mark({ at }) {
      const places = at?.filter(Boolean) ?? [];
      if (!places.length || !CSS.highlights) return;
      const [[first, from], [last, to]] = [places[0], places.at(-1)];
      const range = new Range();
      try {
        range.setStart(first, from);
        range.setEnd(last, to + 1);
      } catch {
        return; // the page has changed this sentence meanwhile
      }
      const isSeen = ({ top, bottom }) => bottom > 0 && top < window.innerHeight - 90; // above the bar
      const box = range.getBoundingClientRect();
      // Follow the reading, but not when the person has moved elsewhere on the page.
      const isFollowing = !this.range || isSeen(this.range.getBoundingClientRect());
      if (isFollowing && box.height && !(box.top > 0 && box.bottom < window.innerHeight - 90)) {
        first.parentElement?.scrollIntoView({ block: 'center' });
      }
      this.range = range;
      CSS.highlights.set(MARK, new Highlight(range));
    }
  }

  SugamFeatures.readAloud = {
    isReading() {
      return !!this.reader;
    },

    /**
     * Starts reading the main text, or the selected text. A reading that is going on is replaced.
     * @returns {Promise<{ reading: boolean }>}
     */
    async startReadAloud(mode = 'main') {
      this.teardownReadAloud();
      const run = (this.readRun = (this.readRun || 0) + 1);
      const isSecret = mode === 'selection' && isFieldSensitive(document.activeElement);
      if (isSecret) return this.sayReadNote(t('readSecret'));

      const pageLang = document.documentElement.lang;
      const selected = mode === 'selection' ? String(window.getSelection() || '').trim() : '';
      const blocks = mode === 'selection' ? [{ text: selected }] : SugamMainContent.blocks(document);
      const parts = blocks.flatMap(({ text, at }) =>
        SugamSpeech.split(text).map(({ start, end }) => ({
          text: text.slice(start, end),
          lang: SugamSpeech.langOf(text.slice(start, end), pageLang),
          at: at?.slice(start, end)
        }))
      );
      if (!parts.length) return this.sayReadNote(t('readNoText'));

      const voices = await SugamSpeech.localVoices();
      if (run !== this.readRun) return { reading: this.isReading() };
      const silent = new Map(); // language without a voice -> letters in it
      let letters = 0;
      for (const part of parts) {
        part.voice = SugamSpeech.pickVoice(voices, part.lang);
        letters += part.text.length;
        if (!part.voice) silent.set(part.lang, (silent.get(part.lang) || 0) + part.text.length);
      }
      const [lang, size] = [...silent].sort((a, b) => b[1] - a[1])[0] ?? ['', 0];
      const noVoice = lang && SugamSpeech.noVoiceMessage(lang);
      if (size > letters / 2) return this.sayReadNote(noVoice);

      this.reader = new Reader(
        parts.filter((part) => part.voice),
        {
          options: () => ({
            rate: this.settings.readAloud?.rate,
            pitch: this.settings.readAloud?.pitch,
            amounts: this.settings.readAloud?.readAmountsInWords !== false
          }),
          onState: () => this.renderReadBar(),
          onEnd: (message, isFinished) => {
            this.reader = null;
            this.removeReadBar();
            // Some sentences were in a language that could not be read: say so at the end.
            if (message) this.sayReadNote(t(message));
            else if (noVoice && isFinished) this.sayReadNote(noVoice);
          }
        }
      );
      this.renderReadBar();
      this.reader.start();
      return { reading: true };
    },

    teardownReadAloud() {
      this.readRun = (this.readRun || 0) + 1;
      this.reader?.end();
      this.removeReadBar();
    },

    readBar() {
      this.removeReadBar();
      const bar = document.createElement('div');
      bar.id = 'sugam-read-bar';
      bar.className = 'sugam-read-bar pointer-all';
      this.ensureShadowHost().appendChild(bar);
      return bar;
    },

    renderReadBar() {
      const hadFocus = this.shadowRoot?.activeElement?.closest('#sugam-read-bar');
      const bar = this.readBar();
      bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', t('tileReadAloud'));
      const button = (label, onClick) => {
        const el = document.createElement('button');
        el.className = 'sugam-read-btn';
        el.textContent = label;
        el.addEventListener('click', onClick);
        bar.appendChild(el);
        return el;
      };
      const { isPaused } = this.reader;
      const main = button(t(isPaused ? 'readContinue' : 'readPause'), () =>
        isPaused ? this.reader?.resume() : this.reader?.pause()
      );
      button(t('readStop'), () => this.teardownReadAloud());
      if (hadFocus) main.focus();
    },

    /** A short note in the place of the bar. It goes away by itself. */
    sayReadNote(message) {
      const bar = this.readBar();
      bar.setAttribute('role', 'status');
      bar.textContent = message;
      this.readNoteTimer = setTimeout(() => this.removeReadBar(), message.length > 120 ? LONG_NOTE_TIME : NOTE_TIME);
      return { reading: false };
    },

    removeReadBar() {
      clearTimeout(this.readNoteTimer);
      const bar = this.shadowRoot?.getElementById('sugam-read-bar');
      if (!bar) return;
      bar.remove();
      // With SUGAM off, nothing of it may stay on the page.
      if (!this.isMasterOn && !this.wizardModalElem && !this.explainCardElem && !this.voiceCard) {
        this.shadowHost.remove();
        this.shadowHost = null;
        this.shadowRoot = null;
      }
    }
  };
})();
