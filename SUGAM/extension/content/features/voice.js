/**
 * SUGAM - Speak (spoken commands)
 * One button on the page: press it, say one thing, and the helper starts. The hidden page voice/listener.js
 * hears the words. Every command also has a picture to tap. Nothing here pays, submits or fills in a box,
 * and there is no button on bank, payment and password pages.
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

(() => {
  const CHECK = 1000; // ms between two looks at whether the page now asks for a password or a code
  const STAY = 20000; // ms that a result stays, longer while it is being used
  const FIRST_PICTURES = 4;

  // Helpers that are simply switched on in the settings.
  const SETTING_OF = {
    still: 'stillPage',
    hindi: 'translate',
    numbers: 'numbersHelper',
    ruler: 'readingRuler',
    letters: 'dyslexiaFont'
  };
  const NAME_OF = {
    read: 'tileReadAloud',
    easy: 'voEasy',
    form: 'tileFormWizard',
    still: 'tileStill',
    bigger: 'voBigger',
    hindi: 'voHindi',
    numbers: 'voNumbers',
    ruler: 'tileRuler',
    letters: 'voLetters',
    break: 'takeABreak',
    stopReading: 'voStopReading',
    undo: 'voUndo',
    off: 'voOff'
  };
  const nameOf = (action) => t(NAME_OF[action]);

  const STYLE = `
    .vo-speak {
      position: fixed; right: 24px; bottom: 84px; z-index: 2147483645; pointer-events: auto;
      display: flex; align-items: center; gap: 10px; min-height: 60px; padding: 10px 24px; cursor: pointer;
      background: #59366E; color: #FAF8F5; border: 3px solid #FAF8F5; border-radius: 999px;
      font-size: 20px; font-weight: 700; box-shadow: 0 4px 16px rgba(0,0,0,0.3);
    }
    .vo-speak:hover { background: #432854; }
    .vo-card {
      position: fixed; right: 24px; bottom: 84px; z-index: 2147483647; pointer-events: auto;
      width: min(400px, calc(100vw - 32px)); max-height: calc(100vh - 110px); overflow-y: auto;
      background: #FAF8F5; color: #29252D; border: 3px solid #59366E; border-radius: 18px;
      padding: 14px 18px 18px; font-size: 17px; line-height: 1.5; box-shadow: 0 8px 28px rgba(0,0,0,0.3);
    }
    .vo-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }
    .vo-title { margin: 6px 0 0; font-size: 21px; line-height: 1.4; font-weight: 700; color: #59366E; }
    .vo-heard { margin: 2px 0 0; }
    .vo-close {
      flex: none; width: 44px; height: 44px; border: none; border-radius: 10px; background: none; color: #59366E;
      font-size: 20px; font-weight: 700; cursor: pointer;
    }
    .vo-level { height: 10px; margin: 12px 0 0; border-radius: 5px; background: #E7DDF0; overflow: hidden; }
    .vo-level div { height: 100%; width: 100%; background: #59366E; transform: scaleX(0); transform-origin: left; }
    .vo-main {
      display: block; width: 100%; min-height: 52px; margin-top: 14px; padding: 10px 16px; cursor: pointer;
      border: 2px solid #59366E; border-radius: 12px; background: #59366E; color: #FAF8F5;
      font-size: 18px; font-weight: 700;
    }
    .vo-main.vo-plain { background: #FAF8F5; color: #59366E; }
    .vo-pictures { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 14px; }
    .vo-picture {
      display: flex; flex-direction: column; align-items: center; gap: 2px; min-height: 104px; padding: 10px 6px;
      cursor: pointer; text-align: center; background: #FFFFFF; color: #29252D; border: 2px solid #CDBBDB;
      border-radius: 12px; font-size: 16px; font-weight: 700; line-height: 1.35;
    }
    .vo-picture .vo-icon { font-size: 30px; line-height: 1.2; }
    .vo-picture small { font-size: 14px; font-weight: 400; color: #5A5360; }
    .vo-picture:hover { background: #E7DDF0; }
    .vo-speak:focus-visible, .vo-card button:focus-visible { outline: 3px solid #29252D; outline-offset: 2px; }
  `;

  const element = (tag, className, text = '') => {
    const el = document.createElement(tag);
    el.className = className;
    el.textContent = text;
    return el;
  };

  SugamFeatures.voice = {
    /* ---------- The Speak button ---------- */

    /** The button appears in tabs that are already open as soon as the microphone has been allowed. */
    watchVoiceSetting() {
      chrome.storage.onChanged.addListener((changes, area) => {
        const next = area === 'sync' && changes.sugamSettings?.newValue;
        if (!next || !this.settings || !!next.voice?.enabled === !!this.settings.voice?.enabled) return;
        this.settings.voice = next.voice;
        if (next.voice?.enabled && this.isMasterOn) this.setupVoiceButton();
        else this.teardownVoice();
      });
    },

    setupVoiceButton() {
      clearInterval(this.voiceCheck);
      this.voiceCheck = setInterval(() => this.updateVoiceButton(), CHECK);
      this.updateVoiceButton();
    },

    updateVoiceButton() {
      if (!chrome.runtime?.id) return clearInterval(this.voiceCheck); // the extension was updated or removed
      const isOff = SensitiveDetector.isVoiceOff();
      if (isOff && this.voicePort) this.startVoice(); // stops listening and says why
      const button = this.shadowRoot?.getElementById('sugam-speak');
      if (isOff || this.voiceCard || this.wizardModalElem || this.calmOverlayElem) return button?.remove();
      if (button) {
        button.lastChild.textContent = t('tileVoice');
        return;
      }
      const speak = element('button', 'vo-speak');
      speak.id = 'sugam-speak';
      const icon = element('span', '', '🎤');
      icon.setAttribute('aria-hidden', 'true');
      speak.append(icon, element('span', '', t('tileVoice')));
      speak.addEventListener('click', () => this.startVoice());
      this.voiceRoot().appendChild(speak);
    },

    voiceRoot() {
      const root = this.ensureShadowHost();
      if (!root.getElementById('sugam-voice-style')) {
        const style = element('style', '', STYLE);
        style.id = 'sugam-voice-style';
        root.appendChild(style);
      }
      return root;
    },

    teardownVoice({ keepVoice = false } = {}) {
      clearInterval(this.voiceCheck);
      this.shadowRoot?.getElementById('sugam-speak')?.remove();
      if (!keepVoice) this.closeVoiceCard();
    },

    /* ---------- Listening ---------- */

    async startVoice() {
      this.stopListening();
      if (SensitiveDetector.isVoiceOff()) return this.showVoiceCard({ title: t('voOffHere') });
      if (this.isSiteDisabled) return this.showVoiceCard({ title: t('siteDisabled') });
      if (!this.isMasterOn) {
        const turnOn = () => {
          this.toggleMasterSwitch(true);
          this.startVoice();
        };
        return this.showVoiceCard({ title: t('voSugamOff'), buttons: [[t('voTurnOn'), turnOn]] });
      }

      // SUGAM must not hear its own voice. The reading waits, and its bar offers Continue.
      if (this.reader && !this.reader.isPaused) this.reader.pause();
      SugamSpeech.stop();

      const run = (this.voiceRun = (this.voiceRun || 0) + 1);
      this.showVoiceCard({ title: t('voReady'), pictures: FIRST_PICTURES });
      const isReady = await chrome.runtime.sendMessage({ action: 'VOICE_LISTENER' }).catch(() => false);
      if (run !== this.voiceRun) return;
      if (!isReady) return this.voiceFailed();
      const port = (this.voicePort = chrome.runtime.connect({ name: 'sugam-voice' }));
      port.onMessage.addListener((message) => port === this.voicePort && this.onVoice(message));
      port.onDisconnect.addListener(() => port === this.voicePort && this.voiceFailed());
      port.postMessage({ type: 'start' });
      // Another tab is in front now: nobody is speaking to this page.
      this.onVoiceHidden = () => document.hidden && this.closeVoiceCard();
      document.addEventListener('visibilitychange', this.onVoiceHidden);
    },

    stopListening() {
      this.voiceRun = (this.voiceRun || 0) + 1;
      document.removeEventListener('visibilitychange', this.onVoiceHidden);
      const port = this.voicePort;
      this.voicePort = null;
      port?.disconnect();
    },

    onVoice({ type, level, text, action, near, noMicrophone }) {
      if (type === 'level') {
        const bar = this.voiceCard?.querySelector('.vo-level div');
        if (bar) bar.style.transform = `scaleX(${Math.min(1, level * 2).toFixed(2)})`;
      }
      if (type === 'listening') {
        const finish = () => this.voicePort?.postMessage({ type: 'finish' });
        this.showVoiceCard({
          title: t('voListening'),
          isListening: true,
          buttons: [[t('voFinished'), finish]],
          pictures: FIRST_PICTURES
        });
      }
      if (type === 'needs-microphone') {
        this.closeVoiceCard();
        chrome.runtime.sendMessage({ action: 'VOICE_SETUP' }).catch(() => {});
      }
      if (type === 'replaced') this.closeVoiceCard(); // Speak was pressed on another page
      if (type === 'failed') this.voiceFailed(noMicrophone);
      if (type === 'heard') {
        this.stopListening();
        this.voiceHeard({ text, action, near });
      }
    },

    voiceHeard({ text, action, near }) {
      if (action) {
        this.voiceMisses = 0;
        return this.doVoice(action, text);
      }
      const again = [t('voAgain'), () => this.startVoice()];
      if (near.length) {
        return this.showVoiceCard({ title: t('voMean'), heard: text, pictures: near, buttons: [again] });
      }
      this.voiceMisses = (this.voiceMisses || 0) + 1;
      this.showVoiceCard({
        title: t(this.voiceMisses > 1 ? 'voMissTap' : 'voMiss'),
        pictures: this.voiceMisses > 1 ? Infinity : FIRST_PICTURES,
        buttons: [again]
      });
    },

    voiceFailed(noMicrophone = false) {
      this.stopListening();
      this.showVoiceCard({ title: t(noMicrophone ? 'voNoMicrophone' : 'voFailed'), pictures: Infinity });
    },

    /* ---------- Doing what was asked ---------- */

    async doVoice(action, heard = '') {
      this.stopListening();
      if (SensitiveDetector.isVoiceOff()) return this.showVoiceCard({ title: t('voOffHere') });
      const say = (title, more = {}) => this.showVoiceCard({ title, heard, isResult: true, ...more });
      const undo = [[t('voUndo'), () => this.undoVoice()]];

      switch (action) {
        case 'refuse':
          return say(t('voRefuse'));
        case 'read':
          this.closeVoiceCard();
          this.voiceUndo = () => {
            this.teardownReadAloud();
            return t('voStopped');
          };
          return this.startReadAloud();
        case 'stopReading':
          this.teardownReadAloud();
          return say(t('voStopped'));
        case 'form':
          this.closeVoiceCard();
          return this.openFormWizard();
        case 'break':
          this.closeVoiceCard();
          return this.triggerCalmMoment();
        case 'easy':
          return this.openEasyCards(say);
        case 'bigger': {
          const size = await chrome.runtime.sendMessage({ action: 'VOICE_ZOOM' }).catch(() => null);
          if (!size) return this.voiceFailed();
          if (size.to <= size.from) return say(t('voBiggest'));
          await this.keepVoiceUndo({ zoom: size.from, host: location.hostname });
          return say(t('voIsBigger'), { buttons: undo });
        }
        case 'undo':
          return this.undoVoice();
        case 'off': {
          const yes = () => {
            this.toggleMasterSwitch(false);
            const back = () => {
              this.closeVoiceCard();
              this.toggleMasterSwitch(true);
            };
            say(t('voAllOff'), { heard: '', buttons: [[t('voUndo'), back]] });
          };
          return say(t('voAskOff'), {
            isResult: false,
            buttons: [
              [t('voYesOff'), yes],
              [t('voNo'), () => this.closeVoiceCard()]
            ]
          });
        }
        default: {
          const problem = action === 'hindi' && (await this.hindiProblem());
          if (problem) return say(...problem);
          const key = SETTING_OF[action];
          const before = (await this.savedSettings())[key];
          const isOnAlready = !!before?.enabled && (action !== 'hindi' || before.targetLanguage !== 'en');
          const wanted = action === 'hindi' ? { enabled: true, targetLanguage: 'hi' } : { enabled: true };
          await this.changeSetting(key, { ...before, ...wanted });
          const name = nameOf(action);
          if (isOnAlready) {
            const turnOff = async () => {
              await this.changeSetting(key, { ...before, enabled: false });
              say(t('voIsOff', { name }), { heard: '' });
            };
            return say(t('voIsAlready', { name }), { buttons: [[t('voTurnOff'), turnOff]] });
          }
          await this.keepVoiceUndo({ key, before: before ?? { enabled: false }, name: NAME_OF[action] });
          return say(t('voIsOn', { name }), { buttons: undo });
        }
      }
    },

    async savedSettings() {
      return (await this.getStorageData(['sugamSettings']))?.sugamSettings || this.settings;
    },

    async changeSetting(key, value) {
      const settings = { ...(await this.savedSettings()), [key]: value };
      await this.saveStorageSettings(settings);
      this.handleMessage({ action: 'SETTINGS_UPDATED', settings }, () => {});
    },

    /** Chrome opens the side panel only shortly after a press. When that time is over, one button opens it. */
    async openEasyCards(say) {
      const open = async () => {
        const reply = await chrome.runtime.sendMessage({ action: 'OPEN_SIDE_PANEL' }).catch(() => null);
        if (reply?.success) this.closeVoiceCard();
        return !!reply?.success;
      };
      if (await open()) return;
      say(t('voEasyPress'), { isResult: false, buttons: [[t('voEasyOpen'), open]] });
    },

    /** Why Hindi cannot start now: [title, more] for the card, or null when it can. */
    async hindiProblem() {
      const source = await SugamLocalTranslate.pageLanguage(document, document.body?.innerText?.slice(0, 500) || '');
      if (source === 'hi') return [t('voHindiAlready')];
      const state = await SugamLocalTranslate.availability(source, 'hi');
      if (state === 'available') return null;
      if (!SugamLocalTranslate.isUsable(state)) return [t('translateUnavailable')];
      // Chrome gets a language only after a press.
      const getHindi = async () => {
        const show = (title) => this.showVoiceCard({ title });
        show(t('voReady'));
        try {
          const onProgress = (percent) => this.voiceCard && show(t('translateDownloading', { percent }));
          (await SugamLocalTranslate.open({ source, target: 'hi', onProgress })).destroy();
          this.doVoice('hindi');
        } catch (error) {
          show(error.message);
        }
      };
      return [t('voHindiOnce'), { isResult: false, buttons: [[t('voHindiGet'), getHindi]] }];
    },

    /* ---------- Undo ---------- */

    /** Kept in the browser, so that Undo also works after the next page has opened. */
    async keepVoiceUndo(record) {
      this.voiceUndo = null;
      await chrome.storage.local.set({ sugamVoiceUndo: record });
    },

    async undoVoice() {
      const say = (title) => this.showVoiceCard({ title, isResult: true });
      const here = this.voiceUndo;
      this.voiceUndo = null;
      if (here) return say(here());
      const { sugamVoiceUndo: last } = await chrome.storage.local.get('sugamVoiceUndo');
      await chrome.storage.local.remove('sugamVoiceUndo');
      if (last?.key) {
        await this.changeSetting(last.key, last.before);
        return say(t('voIsOff', { name: t(last.name) }));
      }
      if (last?.zoom && last.host === location.hostname) {
        await chrome.runtime.sendMessage({ action: 'VOICE_ZOOM', to: last.zoom });
        return say(t('voSizeBack'));
      }
      return say(t('voNoUndo'));
    },

    /* ---------- The card ---------- */

    /**
     * @param {{ title: string, heard?: string, buttons?: [string, Function][], isListening?: boolean,
     *   pictures?: number|string[], isResult?: boolean }} card `pictures`: how many, or which actions.
     *   A result goes away by itself.
     */
    showVoiceCard({ title, heard = '', buttons = [], isListening = false, pictures = 0, isResult = false }) {
      const root = this.voiceRoot();
      const hadFocus = !!root.activeElement?.closest('#sugam-voice, #sugam-speak');
      clearTimeout(this.voiceTimer);

      // The card itself stays, so that a screen reader hears its new title.
      let card = this.voiceCard;
      if (!card?.isConnected) {
        card = this.voiceCard = element('div', 'vo-card');
        card.id = 'sugam-voice';
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-label', t('tileVoice'));
        const head = element('div', 'vo-head');
        const words = element('div', '');
        words.setAttribute('role', 'status');
        const close = element('button', 'vo-close', '✕');
        close.setAttribute('aria-label', t('close'));
        close.addEventListener('click', () => this.closeVoiceCard());
        head.append(words, close);
        card.append(head, element('div', 'vo-body'));
        root.appendChild(card);
        root.getElementById('sugam-speak')?.remove();
      }
      const words = card.querySelector('[role="status"]');
      words.replaceChildren(element('p', 'vo-title', title));
      if (heard) words.append(element('p', 'vo-heard', t('voHeard', { text: heard })));

      const body = element('div', 'vo-body');
      if (isListening) {
        const level = element('div', 'vo-level');
        level.setAttribute('aria-hidden', 'true');
        level.append(element('div', ''));
        body.append(level);
      }
      const isChoice = Array.isArray(pictures);
      if (isChoice) body.append(this.voicePictures(pictures));
      buttons.forEach(([label, onClick], index) => {
        const button = element('button', `vo-main${index || isChoice ? ' vo-plain' : ''}`, label);
        button.addEventListener('click', onClick);
        body.append(button);
      });
      if (!isChoice && pictures) {
        const all = SugamVoiceCommands.choices.map(({ action }) => action);
        body.append(this.voicePictures(all.slice(0, pictures)));
        if (pictures < all.length) {
          const more = element('button', 'vo-main vo-plain', t('voAll'));
          more.addEventListener('click', () => {
            const grid = this.voicePictures(all);
            body.querySelector('.vo-pictures').replaceWith(grid);
            more.remove();
            grid.children[FIRST_PICTURES].focus();
          });
          body.append(more);
        }
      }
      card.querySelector('.vo-body').replaceWith(body);
      if (hadFocus) (body.querySelector('button') ?? card.querySelector('.vo-close')).focus();

      const hideLater = () => {
        const isUsed = card.matches(':hover') || card.querySelector(':focus-visible');
        if (isUsed) this.voiceTimer = setTimeout(hideLater, 3000);
        else this.closeVoiceCard();
      };
      if (isResult) this.voiceTimer = setTimeout(hideLater, STAY);
    },

    voicePictures(actions) {
      const grid = element('div', 'vo-pictures');
      for (const action of actions) {
        const { icon, phrases } = SugamVoiceCommands.find(action);
        const [hindi, latin] = phrases[0];
        const picture = element('button', 'vo-picture');
        picture.dataset.action = action;
        const sign = element('span', 'vo-icon', icon);
        sign.setAttribute('aria-hidden', 'true');
        const words = element('small', '', `“${SugamI18n.currentLang === 'hi' ? hindi : latin}”`);
        picture.append(sign, element('span', '', nameOf(action)), words);
        picture.addEventListener('click', () => this.doVoice(action));
        grid.append(picture);
      }
      return grid;
    },

    closeVoiceCard() {
      this.stopListening();
      clearTimeout(this.voiceTimer);
      if (!this.voiceCard) return;
      const hadFocus = this.voiceCard.contains(this.shadowRoot?.activeElement);
      this.voiceCard.remove();
      this.voiceCard = null;
      if (this.isMasterOn) {
        if (this.settings.voice?.enabled) this.updateVoiceButton();
        if (hadFocus) this.shadowRoot?.getElementById('sugam-speak')?.focus();
      } else if (this.shadowHost && !this.wizardModalElem && !this.reader) {
        // With SUGAM off, nothing of it may stay on the page.
        this.shadowHost.remove();
        this.shadowHost = null;
        this.shadowRoot = null;
      }
    }
  };
})();
