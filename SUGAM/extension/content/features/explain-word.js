/**
 * SUGAM - Explain This Word (5.5)
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 *
 * Highlights any confusing word or short phrase to show an instant, plain-language
 * explanation card beside the selection. Uses the curated on-device glossary first (EN / HI / OR)
 * and falls back to the bundled offline English dictionary via the background worker (zero network).
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.explainWord = {
  setupWordExplanation() {
    this.teardownWordExplanation();

    this._explainMouseDownHandler = (e) => {
      if (this._isEventInsideShadow(e)) return;
      if (this.explainCardElem) {
        this.dismissWordExplanation();
      }
    };

    this._explainMouseUpHandler = (e) => {
      if (this._isEventInsideShadow(e)) return;
      this._processWordSelection(e);
    };

    this._explainKeyUpHandler = (e) => {
      if (e.key === 'Escape') {
        this.dismissWordExplanation();
        return;
      }
      if (e.shiftKey || e.key.startsWith('Arrow')) {
        this._processWordSelection(null);
      }
    };

    document.addEventListener('mousedown', this._explainMouseDownHandler, true);
    document.addEventListener('mouseup', this._explainMouseUpHandler);
    document.addEventListener('keyup', this._explainKeyUpHandler);
  },

  _isEventInsideShadow(e) {
    if (!e || !this.shadowHost) return false;
    if (e.target === this.shadowHost) return true;
    if (typeof e.composedPath === 'function') {
      return e.composedPath().includes(this.shadowHost);
    }
    return false;
  },

  _isSelectionRestricted(selection) {
    const active = document.activeElement;
    if (active) {
      const tag = (active.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || active.isContentEditable) {
        return true;
      }
      if (typeof isFieldSensitive === 'function' && isFieldSensitive(active)) {
        return true;
      }
    }

    for (const node of [selection.anchorNode, selection.focusNode]) {
      if (!node) continue;
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (!el) continue;
      if (el.closest('input, textarea, select, [contenteditable="true"], #sugam-root')) {
        return true;
      }
    }

    return false;
  },

  _getSelectionRect(selection, event) {
    if (selection && selection.rangeCount > 0) {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (rect && (rect.width > 0 || rect.height > 0)) {
        return rect;
      }
    }
    const cx = event && typeof event.clientX === 'number' ? event.clientX : window.innerWidth / 2;
    const cy = event && typeof event.clientY === 'number' ? event.clientY : 120;
    return { left: cx, right: cx, top: cy, bottom: cy + 20, width: 0, height: 20 };
  },

  async _processWordSelection(event) {
    if (!this.isMasterOn || this.isSiteDisabled || !this.settings?.explainWord?.enabled) {
      return;
    }

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) {
      return;
    }

    if (this._isSelectionRestricted(selection)) {
      this.dismissWordExplanation();
      return;
    }

    const word = SugamWordGlossary.extractExplainableText(selection.toString());
    if (!word) {
      return;
    }

    const rect = this._getSelectionRect(selection, event);
    const langPref = this.settings.explainWord?.lang || 'match';
    const targetLang = langPref === 'simple-en' ? 'en' : this.settings.language || 'en';

    const requestId = (this._explainRequestId || 0) + 1;
    this._explainRequestId = requestId;

    // Tier 1: Instant on-device plain-language glossary (EN / HI / OR)
    const localResult = SugamWordGlossary.lookup(word, targetLang);
    if (localResult) {
      this._renderWordExplanationCard(localResult, rect, targetLang);
      this.announceToScreenReader(`${localResult.word}: ${localResult.meaning}`);
      return;
    }

    // Tier 2: Bundled offline English dictionary (read from extension storage, zero network)
    if (chrome?.runtime?.sendMessage) {
      try {
        const reply = await new Promise((resolve) => {
          chrome.runtime.sendMessage({ action: 'LOOKUP_OFFLINE_WORD', word }, (res) => {
            if (chrome.runtime.lastError) {
              resolve(null);
            } else {
              resolve(res);
            }
          });
        });

        if (this._explainRequestId !== requestId || !this.isMasterOn || !this.settings?.explainWord?.enabled) {
          return;
        }

        if (reply?.result?.meaning) {
          this._renderWordExplanationCard(reply.result, rect, targetLang);
          this.announceToScreenReader(`${reply.result.word}: ${reply.result.meaning}`);
          return;
        }
      } catch {
        // Fall through to honest offline fallback message
      }
    }

    if (this._explainRequestId !== requestId || !this.isMasterOn || !this.settings?.explainWord?.enabled) {
      return;
    }

    const notFound = {
      word,
      meaning: t('ewNotFound', { word }),
      example: '',
      source: 'local',
      notFound: true
    };
    this._renderWordExplanationCard(notFound, rect, targetLang);
    this.announceToScreenReader(notFound.meaning);
  },

  _renderWordExplanationCard(data, rect, targetLang) {
    if (this.explainCardElem) {
      this.explainCardElem.remove();
      this.explainCardElem = null;
    }

    const shadow = this.ensureShadowHost();
    const card = document.createElement('div');
    card.id = 'sugam-explain-card';
    card.className = 'sugam-explain-card pointer-all';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-labelledby', 'sugam-explain-word-title');

    const style = document.createElement('style');
    style.textContent = `
      .sugam-explain-card {
        position: fixed;
        top: 16px;
        left: 16px;
        width: 340px;
        max-width: calc(100vw - 24px);
        background-color: #FAF8F5;
        color: #29252D;
        border: 2.5px solid #59366E;
        border-radius: 16px;
        padding: 16px 18px;
        box-shadow: 0 10px 28px rgba(41, 37, 45, 0.24);
        z-index: 2147483646;
        font-size: 15px;
        line-height: 1.55;
      }
      .sugam-explain-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 8px;
      }
      .sugam-explain-title-wrap {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .sugam-explain-kicker {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #59366E;
      }
      .sugam-explain-word {
        margin: 0;
        font-size: 19px;
        font-weight: 800;
        color: #29252D;
        word-break: break-word;
      }
      .sugam-explain-close {
        flex-shrink: 0;
        min-width: 44px;
        min-height: 44px;
        background-color: #F3EDF7;
        color: #59366E;
        border: 1.5px solid #E7DDF0;
        border-radius: 10px;
        font-size: 18px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .sugam-explain-close:hover { background-color: #E7DDF0; }
      .sugam-explain-close:focus-visible,
      .sugam-explain-listen:focus-visible {
        outline: 3px solid #59366E;
        outline-offset: 2px;
      }
      .sugam-explain-meaning {
        margin: 0 0 10px 0;
        font-size: 15.5px;
        color: #29252D;
      }
      .sugam-explain-example {
        background-color: #F3EDF7;
        border-left: 4px solid #59366E;
        border-radius: 8px;
        padding: 8px 12px;
        margin-bottom: 10px;
        font-size: 14px;
        color: #29252D;
      }
      .sugam-explain-example-label {
        font-weight: 700;
        color: #59366E;
        margin-right: 4px;
      }
      .sugam-explain-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-top: 6px;
        flex-wrap: wrap;
      }
      .sugam-explain-listen {
        min-height: 44px;
        padding: 8px 14px;
        background-color: #59366E;
        color: #FAF8F5;
        border: none;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .sugam-explain-listen:hover { background-color: #432854; }
      .sugam-explain-source {
        font-size: 12px;
        color: #5A5362;
      }
    `;

    const header = document.createElement('div');
    header.className = 'sugam-explain-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'sugam-explain-title-wrap';

    const kicker = document.createElement('span');
    kicker.className = 'sugam-explain-kicker';
    kicker.textContent = `💡 ${t('ewTitle')}`;

    const wordTitle = document.createElement('h3');
    wordTitle.id = 'sugam-explain-word-title';
    wordTitle.className = 'sugam-explain-word';
    wordTitle.textContent = data.word;

    titleWrap.append(kicker, wordTitle);

    const closeBtn = document.createElement('button');
    closeBtn.id = 'sugam-explain-close';
    closeBtn.className = 'sugam-explain-close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', t('ewCloseAria'));
    closeBtn.textContent = '✕';
    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.dismissWordExplanation();
    });

    header.append(titleWrap, closeBtn);

    const meaningEl = document.createElement('p');
    meaningEl.id = 'sugam-explain-meaning';
    meaningEl.className = 'sugam-explain-meaning';
    meaningEl.textContent = data.meaning;

    card.append(style, header, meaningEl);

    if (data.example) {
      const exampleEl = document.createElement('div');
      exampleEl.id = 'sugam-explain-example';
      exampleEl.className = 'sugam-explain-example';
      const exLabel = document.createElement('span');
      exLabel.className = 'sugam-explain-example-label';
      exLabel.textContent = t('ewExample');
      const exText = document.createElement('span');
      exText.textContent = data.example;
      exampleEl.append(exLabel, exText);
      card.appendChild(exampleEl);
    }

    if (!data.loading) {
      const footer = document.createElement('div');
      footer.className = 'sugam-explain-footer';

      const listenBtn = document.createElement('button');
      listenBtn.id = 'sugam-explain-listen';
      listenBtn.className = 'sugam-explain-listen';
      listenBtn.type = 'button';
      listenBtn.setAttribute('aria-label', t('ewListenAria', { word: data.word }));
      listenBtn.textContent = `🔊 ${t('ewListen')}`;
      listenBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this._speakWordExplanation(data, targetLang);
      });

      const sourceNote = document.createElement('span');
      sourceNote.id = 'sugam-explain-source';
      sourceNote.className = 'sugam-explain-source';
      sourceNote.textContent = data.source === 'gemini' ? t('ewSourceCloud') : t('ewSourceLocal');

      footer.append(listenBtn, sourceNote);
      card.appendChild(footer);
    }

    shadow.appendChild(card);
    this.explainCardElem = card;

    this._positionWordExplanationCard(card, rect);
  },

  _positionWordExplanationCard(card, rect) {
    const margin = 12;
    const gap = 10;
    const box = card.getBoundingClientRect();
    const cardWidth = box.width || 340;
    const cardHeight = box.height || 180;

    let left = (rect?.left ?? margin) + (rect?.width ? rect.width / 2 - cardWidth / 2 : 0);
    left = Math.max(margin, Math.min(left, window.innerWidth - cardWidth - margin));

    let top = (rect?.bottom ?? 120) + gap;
    if (top + cardHeight > window.innerHeight - margin) {
      const aboveTop = (rect?.top ?? 120) - cardHeight - gap;
      if (aboveTop >= margin) {
        top = aboveTop;
      } else {
        top = Math.max(margin, window.innerHeight - cardHeight - margin);
      }
    }

    card.style.left = `${Math.round(left)}px`;
    card.style.top = `${Math.round(top)}px`;
  },

  _speakWordExplanation(data, targetLang) {
    if (typeof window.speechSynthesis === 'undefined') return;
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    const textToSpeak = data.notFound ? data.word : `${data.word}. ${data.meaning}`;
    const cleanSpeech = textToSpeak.replace(/₹\s*(\d[\d,]*)/g, '$1 rupees');
    const utterance = new SpeechSynthesisUtterance(cleanSpeech);
    utterance.rate = this.settings?.readAloud?.rate || 0.9;
    utterance.pitch = this.settings?.readAloud?.pitch || 1.0;
    if (targetLang === 'hi') utterance.lang = 'hi-IN';
    else if (targetLang === 'or') utterance.lang = 'or-IN';
    else utterance.lang = 'en-IN';
    this._explainSpeaking = true;
    utterance.onend = () => {
      this._explainSpeaking = false;
    };
    utterance.onerror = () => {
      this._explainSpeaking = false;
    };
    window.speechSynthesis.speak(utterance);
  },

  dismissWordExplanation() {
    this._explainRequestId = (this._explainRequestId || 0) + 1;
    if (this._explainSpeaking && typeof window.speechSynthesis !== 'undefined') {
      window.speechSynthesis.cancel();
      this._explainSpeaking = false;
    }
    if (this.explainCardElem) {
      this.explainCardElem.remove();
      this.explainCardElem = null;
    }
  },

  teardownWordExplanation() {
    if (this._explainMouseDownHandler) {
      document.removeEventListener('mousedown', this._explainMouseDownHandler, true);
      this._explainMouseDownHandler = null;
    }
    if (this._explainMouseUpHandler) {
      document.removeEventListener('mouseup', this._explainMouseUpHandler);
      this._explainMouseUpHandler = null;
    }
    if (this._explainKeyUpHandler) {
      document.removeEventListener('keyup', this._explainKeyUpHandler);
      this._explainKeyUpHandler = null;
    }
    this.dismissWordExplanation();
  }
};
