/**
 * SUGAM - Form Wizard (4.9)
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.formWizard = {
  /**
   * 4.9 Form Wizard
   * Converts complex forms into "One question per page" steps.
   * Follows GOV.UK practice and COGA error-prevention guidelines:
   * - Start screen: "What you will need"
   * - Step-by-step questions with progress bar and dictation support
   * - Friendly, specific errors ("needs 10 digits, you typed 9")
   * - Check your answers review screen with Change links
   * - Handoff sets native values; SUGAM NEVER submits forms!
   */
  detectFormFields() {
    return SugamFormModel.pickMainFields(document, {
      isSensitive: isFieldSensitive,
      fallbackLabel: t('wzQuestion')
    });
  },

  /** The questions the wizard asks: one per field, except that a group of radios or checkboxes is one question. */
  detectFormQuestions() {
    return SugamFormModel.buildQuestions(this.detectFormFields(), {
      isSensitive: isFieldSensitive,
      fallbackLabel: t('wzQuestion')
    });
  },

  /** Questions SUGAM only points at: private details, files, CAPTCHAs and the site's own controls. */
  isNoticeQuestion(q) {
    return ['private', 'file', 'captcha', 'custom'].includes(q.kind);
  },

  /** What the page currently holds for a question, in the shape the wizard stores answers. */
  currentAnswer(q) {
    const el = q.elements[0];
    if (q.kind === 'choice') {
      const i = q.elements.findIndex(SugamFormModel.isChecked);
      return i >= 0 ? String(i) : undefined;
    }
    if (q.kind === 'multi') {
      const picked = q.elements
        .map((member, i) => (SugamFormModel.isChecked(member) ? String(i) : null))
        .filter((i) => i !== null);
      return picked.length ? picked : undefined;
    }
    if (q.kind === 'check') return el.checked ? 'yes' : undefined;
    if (this.isNoticeQuestion(q)) return undefined;
    if (q.kind === 'select') {
      // Kept as words: two options can share one value, and lists can be refilled by the site.
      const option = el.selectedOptions[0];
      return option && !SugamFormModel.isPlaceholderOption(option) ? SugamFormModel.text(option) : undefined;
    }
    return el.value || undefined;
  },

  /** Puts an answer into the real page. Radios and checkboxes are ticked, their own values are never changed. */
  applyAnswer(q, answer) {
    if (this.isNoticeQuestion(q) || answer === undefined) return;
    const tick = (member, wanted) => {
      if (SugamFormModel.isChecked(member) !== wanted) member.click(); // a real click runs the site's own handlers
    };
    if (q.kind === 'choice') {
      const chosen = q.elements[Number(answer)];
      if (chosen) tick(chosen, true);
    } else if (q.kind === 'multi') {
      const chosen = new Set((Array.isArray(answer) ? answer : []).map(Number));
      q.elements.forEach((member, i) => tick(member, chosen.has(i)));
    } else if (q.kind === 'check') {
      tick(q.elements[0], answer === 'yes');
    } else if (q.kind === 'select') {
      const el = q.elements[0];
      const option = SugamFormModel.selectOptions(el).find((o) => o.label === answer)?.element;
      if (!option || option.selected) return; // setting it again could make the site clear later answers
      option.selected = true;
      this.announceChange(el);
    } else if (q.elements[0].value !== answer) {
      this.setNativeValue(q.elements[0], answer);
    }
  },

  /** Did the page keep the answer? Some sites reject or rewrite what is put in a box. */
  answerWasKept(q, answer) {
    if (this.isNoticeQuestion(q) || answer === undefined || answer === '') return true;
    const now = this.currentAnswer(q);
    if (q.kind === 'check') return (now === 'yes') === (answer === 'yes');
    if (Array.isArray(answer)) return String(now || '') === String([...answer]);
    const plain = (v) =>
      String(v ?? '')
        .replace(/[^\p{L}\p{N}\p{M}]/gu, '')
        .toLowerCase(); // sites add dashes, capitals
    return plain(now) === plain(answer);
  },

  /** Waits until the page has stopped changing, e.g. while it loads districts for a chosen state. */
  pageSettled(quiet = 450, limit = 4000) {
    return new Promise((resolve) => {
      let timer;
      const done = () => {
        observer.disconnect();
        clearTimeout(timer);
        clearTimeout(cap);
        resolve();
      };
      const restart = (records) => {
        if (records.every((r) => this.shadowHost?.contains(r.target))) return;
        clearTimeout(timer);
        timer = setTimeout(done, quiet);
      };
      const observer = new MutationObserver(restart);
      const cap = setTimeout(done, limit);
      for (const root of SugamFormModel.rootsOf(document)) {
        observer.observe(root, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['class', 'style', 'hidden', 'disabled']
        });
      }
      timer = setTimeout(done, quiet);
    });
  },

  /** An answer as words, for the "Check your answers" screen. */
  answerText(q, answer) {
    if (answer === undefined || answer === '' || (Array.isArray(answer) && answer.length === 0)) return '';
    if (q.kind === 'choice') return q.options[Number(answer)]?.label || '';
    if (q.kind === 'multi')
      return answer
        .map((i) => q.options[Number(i)]?.label)
        .filter(Boolean)
        .join(', ');
    if (q.kind === 'check') return answer === 'yes' ? t('wzYes') : t('wzNo');
    return String(answer);
  },

  setupFormWizardLauncher() {
    this.teardownFormWizardLauncher();
    this.renderFormWizardLauncher();
    // Many sites build their form after the page has loaded, so keep the button up to date.
    let timer = null;
    this.formWizardObserver = new MutationObserver((records) => {
      if (timer || records.every((r) => this.shadowHost?.contains(r.target))) return;
      timer = setTimeout(() => {
        timer = null;
        if (this.formWizardObserver && !this.wizardModalElem) this.renderFormWizardLauncher();
      }, 1000);
    });
    this.formWizardObserver.observe(document.body || document.documentElement, { childList: true, subtree: true });
  },

  renderFormWizardLauncher() {
    const questions = this.detectFormQuestions();
    if (this.formWizardPillElem?.isConnected && this.formWizardPillElem.dataset.count === String(questions.length))
      return;
    this.formWizardPillElem?.remove();
    this.formWizardPillElem = null;
    // One lone box is almost always a search box or a cookie choice, not a form worth a wizard.
    if (questions.length < 2) return;

    const shadow = this.ensureShadowHost();
    const launcherPill = document.createElement('div');
    launcherPill.id = 'sugam-wz-pill';
    launcherPill.dataset.count = String(questions.length);
    launcherPill.className = 'sugam-floating-wizard-pill pointer-all';
    launcherPill.setAttribute('role', 'button');
    launcherPill.setAttribute('tabindex', '0');
    launcherPill.setAttribute('aria-label', t('wzLauncherLabel'));
    launcherPill.innerHTML = `
      <span style="font-size: 18px;" aria-hidden="true">📝</span>
      <span>${t('wzLauncher', { n: questions.length })}</span>
    `;

    launcherPill.addEventListener('click', () => {
      this.openFormWizard();
    });

    launcherPill.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.openFormWizard();
      }
    });

    shadow.appendChild(launcherPill);
    this.formWizardPillElem = launcherPill;
  },

  teardownFormWizardLauncher() {
    this.formWizardObserver?.disconnect();
    this.formWizardObserver = null;
    if (this.formWizardPillElem) {
      this.formWizardPillElem.remove();
      this.formWizardPillElem = null;
    }
  },

  teardownFormWizard({ keepWizard = false } = {}) {
    this.teardownFormWizardLauncher();
    if (keepWizard) return;
    if (this.wizardModalElem) {
      this.wizardModalElem.remove();
      this.wizardModalElem = null;
      this.stopQuestion();
    }
  },

  /** Ends the voice that reads a question (an option of the Form Wizard). */
  stopQuestion() {
    if (this.spokenQuestion) SugamSpeech.stop();
    this.spokenQuestion = null;
  },

  /** A small card near the top of the page, instead of a harsh alert. */
  showWizardNotice(html) {
    const shadow = this.ensureShadowHost();
    shadow.querySelector('.sugam-wz-notice')?.remove();
    const notice = document.createElement('div');
    notice.className = 'sugam-wz-notice pointer-all';
    notice.setAttribute('role', 'status');
    notice.style.cssText =
      'position:fixed; top:24px; left:50%; transform:translateX(-50%); width:min(440px, 92vw); padding:18px 20px;' +
      'background:#FAF9F6; color:#1E1E1E; border:2.5px solid #1E5A3E; border-radius:14px; font-size:16px;' +
      'line-height:1.5; box-shadow:0 8px 24px rgba(0,0,0,0.3); z-index:2147483646;';
    notice.innerHTML = `
      <strong style="color:#1E5A3E;">📝 ${t('wzName')}</strong>
      <div style="margin:6px 0 12px;">${html}</div>
      <button class="sugam-badge-btn" id="sugam-notice-close" style="min-height:40px;">${t('close')}</button>
    `;
    shadow.appendChild(notice);
    notice.querySelector('#sugam-notice-close').addEventListener('click', () => notice.remove());
  },

  openFormWizard() {
    let questions = this.detectFormQuestions();

    if (questions.length === 0) {
      const foreign = SugamFormModel.hasForeignFrame(document);
      this.showWizardNotice(t(foreign ? 'wzOtherFrame' : 'wzNoFields'));
      return;
    }

    if (this.wizardModalElem) {
      this.wizardModalElem.remove();
    }

    const shadow = this.ensureShadowHost();
    let currentStep = -1; // -1: "What you will need" start screen; 0..N-1: Questions; N: Review screen
    const answers = {}; // by question key, so an answer stays with its question when the page changes

    // Start from what the page already holds, then add a saved draft for this page if there is one.
    const readPage = () => {
      questions.forEach((q) => {
        const current = this.currentAnswer(q);
        if (current !== undefined && answers[q.key] === undefined) answers[q.key] = current;
      });
    };
    readPage();
    // With the website's name, so that one website never gets the answers given to another.
    const draftKey = `sugam_wz_answers_${location.origin}${location.pathname}`;
    try {
      chrome.storage.local.get([draftKey], (res) => Object.assign(answers, res?.[draftKey]));
    } catch {
      /* storage unavailable: start without a saved draft */
    }

    const close = () => {
      container.remove();
      this.stopQuestion();
      if (this.wizardModalElem === container) this.wizardModalElem = null;
    };
    const isOpen = () => this.wizardModalElem === container && container.isConnected;

    /**
     * Puts one chosen option on the page straight away, then looks at the form again. Choosing a state
     * loads its districts, and choosing a form type shows or hides other questions.
     */
    const applyChoice = async (q) => {
      const answer = answers[q.key];
      if (!['select', 'choice', 'multi', 'check'].includes(q.kind) || answer === undefined) return;
      if (this.answerWasKept(q, answer)) return;
      this.applyAnswer(q, answer);
      await this.pageSettled();
      if (isOpen()) lookAgain();
    };
    const lookAgain = () => {
      const found = this.detectFormQuestions();
      if (found.length) questions = found;
      readPage();
    };

    const container = document.createElement('div');
    container.id = 'sugam-wizard-modal';
    container.className = 'sugam-wizard-modal pointer-all';
    container.setAttribute('role', 'dialog');
    container.setAttribute('aria-modal', 'true');
    container.setAttribute('aria-label', t('wzName'));
    container.innerHTML = `
      <style>
        .sugam-wizard-modal {
          position: fixed;
          top: 0;
          left: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(30, 30, 30, 0.8);
          backdrop-filter: blur(5px);
          z-index: 2147483647;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
        }
        .sugam-wz-card {
          background: #FAF9F6;
          color: #1E1E1E;
          border-radius: 20px;
          padding: 32px;
          max-width: 600px;
          width: 100%;
          border: 3.5px solid #1E5A3E;
          box-shadow: 0 16px 40px rgba(0,0,0,0.35);
          display: flex;
          flex-direction: column;
          max-height: 90vh;
          overflow-y: auto;
        }
        .sugam-wz-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 16px;
        }
        .sugam-wz-step {
          font-size: 14px;
          font-weight: 800;
          color: #1E5A3E;
          background: #EAF3ED;
          padding: 6px 14px;
          border-radius: 999px;
        }
        .sugam-progress-bar {
          width: 100%;
          height: 8px;
          background: #EAF3ED;
          border-radius: 999px;
          overflow: hidden;
          margin-bottom: 24px;
        }
        .sugam-progress-fill {
          height: 100%;
          background: #1E5A3E;
          transition: width 0.3s ease;
        }
        .sugam-wz-label {
          font-size: 22px;
          font-weight: 800;
          color: #1E1E1E;
          margin-bottom: 8px;
          display: block;
          line-height: 1.3;
        }
        .sugam-wz-hint {
          font-size: 15px;
          color: #4F4D47;
          margin-bottom: 16px;
        }
        .sugam-input-row {
          display: flex;
          gap: 10px;
          align-items: center;
          margin-bottom: 8px;
        }
        .sugam-wz-input, .sugam-wz-select, .sugam-wz-textarea {
          width: 100%;
          padding: 14px 16px;
          border: 2.5px solid #1E5A3E;
          border-radius: 12px;
          font-size: 18px;
          color: #1E1E1E;
          background: #FFFFFF;
          min-height: 52px;
          font-family: inherit;
        }
        .sugam-wz-input:focus, .sugam-wz-select:focus, .sugam-wz-textarea:focus {
          outline: 3px solid #1E5A3E;
          outline-offset: 2px;
        }
        .sugam-mic-btn {
          background: #EAF3ED;
          color: #1E5A3E;
          border: 2px solid #1E5A3E;
          border-radius: 12px;
          padding: 12px 16px;
          font-weight: 700;
          font-size: 14px;
          cursor: pointer;
          min-height: 52px;
          white-space: nowrap;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .sugam-mic-note { margin: 8px 0 0; font-size: 14px; }
        .sugam-mic-btn:hover { background: #FAF9F6; }
        .sugam-val-hint {
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 16px;
          min-height: 20px;
        }
        .sugam-val-hint.error { color: #C62828; }
        .sugam-val-hint.ok { color: #1E5A3E; }
        .sugam-wz-btns {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
          margin-top: 24px;
          border-top: 1.5px solid #AECAB8;
          padding-top: 20px;
        }
        .sugam-wz-btn {
          padding: 14px 22px;
          border-radius: 12px;
          font-weight: 800;
          font-size: 16px;
          cursor: pointer;
          min-height: 48px;
        }
        .sugam-wz-btn-primary { background: #1E5A3E; color: #FAF9F6; border: none; }
        .sugam-wz-btn-primary:hover { background: #164530; }
        .sugam-wz-btn-secondary { background: #EAF3ED; color: #1E5A3E; border: 2px solid #1E5A3E; }
        .sugam-wz-btn-link { background: transparent; border: none; color: #4F4D47; font-size: 14px; text-decoration: underline; cursor: pointer; padding: 8px; }
        .sugam-wz-btn-link:hover { color: #1E5A3E; }
        .sugam-review-list {
          max-height: 320px;
          overflow-y: auto;
          margin-bottom: 20px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .sugam-review-item {
          background: #FFFFFF;
          border: 1.5px solid #AECAB8;
          border-radius: 10px;
          padding: 12px 16px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }
        .sugam-wz-choices { border: 0; margin: 0; padding: 0; min-width: 0; }
        .sugam-wz-choice {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border: 2px solid #AECAB8;
          border-radius: 12px;
          margin-bottom: 10px;
          font-size: 18px;
          cursor: pointer;
          background: #FFFFFF;
        }
        .sugam-wz-choice:focus-within { outline: 3px solid #1E5A3E; outline-offset: 2px; }
        .sugam-wz-choice input { width: 22px; height: 22px; accent-color: #1E5A3E; flex: none; }
        .sugam-review-item strong { color: #1E5A3E; font-size: 15px; }
        .sugam-review-item span { color: #1E1E1E; font-size: 15px; }
        .sugam-btn-change {
          background: #EAF3ED;
          color: #1E5A3E;
          border: 1.5px solid #1E5A3E;
          border-radius: 8px;
          padding: 6px 14px;
          font-weight: 700;
          font-size: 13px;
          cursor: pointer;
        }
      </style>
      <div class="sugam-wz-card">
        <div class="sugam-wz-header">
          <span class="sugam-wz-step" id="sugam-wz-step-num">${t('wizardStartTitle')}</span>
          <button class="sugam-badge-btn" id="sugam-wz-close" aria-label="${t('wzCloseLabel')}">✕ ${t('close')}</button>
        </div>
        <div class="sugam-progress-bar" id="sugam-progress-bar">
          <div class="sugam-progress-fill" id="sugam-progress-fill" style="width: 0%;"></div>
        </div>
        <div id="sugam-wz-body"></div>
        <div class="sugam-wz-btns" id="sugam-wz-btns"></div>
      </div>
    `;

    shadow.appendChild(container);
    this.wizardModalElem = container;

    // Close handler
    container.querySelector('#sugam-wz-close').addEventListener('click', close);

    // Typing and focus in the wizard stay in the wizard. Some sites watch every key press, and pop-up
    // libraries pull the cursor back to their own form.
    ['keydown', 'keyup', 'keypress', 'input', 'change', 'focusin', 'focusout'].forEach((name) => {
      container.addEventListener(name, (e) => {
        if (!(e.altKey && e.shiftKey)) e.stopPropagation(); // SUGAM's own shortcuts still work
      });
    });
    container.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches('#sugam-curr-field:not(textarea), .sugam-wz-choice input')) {
        e.preventDefault();
        container.querySelector('#wz-act-next')?.click();
      }
      if (e.key !== 'Tab') return;
      const stops = Array.from(container.querySelectorAll('button, input, select, textarea')).filter(
        (el) => !el.disabled && el.offsetWidth
      );
      const edge = e.shiftKey ? stops[0] : stops[stops.length - 1];
      if (e.target === edge) {
        e.preventDefault();
        (e.shiftKey ? stops[stops.length - 1] : stops[0]).focus();
      }
    });

    // Field validation helper
    const validateCurrentField = (q, val) => {
      const el = q.elements[0];
      const names = `${el.name} ${el.id} ${q.label}`;
      const type = (el.type || 'text').toLowerCase();
      const pattern = el.getAttribute('pattern') || '';
      const value = (val || '').trim();

      if (q.required && !value) {
        return { ok: false, msg: t('wzRequired') };
      }

      // An STD or country code, a landline or an extension is not a 10-digit mobile number.
      const shortNumber =
        /\b(std|isd|ext|extension|landline|area|country)\b|code/i.test(names) ||
        (el.maxLength > 0 && el.maxLength < 10);
      const isMobile = type === 'tel' || pattern.includes('[0-9]{10}') || /phone|mobile/i.test(`${el.name} ${el.id}`);
      if (isMobile && !shortNumber) {
        const digits = value.replace(/\D/g, '');
        if (value && digits.length < 10) {
          const diff = 10 - digits.length;
          return {
            ok: false,
            msg: t('wzPhoneDigits', { typed: digits.length, more: diff })
          };
        }
      }

      if (type === 'email' || /email/i.test(`${el.name} ${el.id}`)) {
        if (value && (!value.includes('@') || !value.includes('.'))) {
          return { ok: false, msg: t('wzEmail') };
        }
      }

      if (/pincode|postal|zip/i.test(`${el.name} ${el.id}`)) {
        const digits = value.replace(/\D/g, '');
        if (value && digits.length < 6) {
          return {
            ok: false,
            msg: t('wzPincode', { typed: digits.length, more: 6 - digits.length })
          };
        }
      }

      // Finally the rules the site itself set (pattern, min, max, step, length).
      const problem = SugamFormModel.validityProblem(el, value);
      if (problem) return { ok: false, msg: t('wzInvalidValue', { why: problem }) };

      return { ok: true, msg: '' };
    };

    // Speech recognition handler
    const startDictation = (inputElem, micBtn) => {
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SpeechRec) {
        alert(t('wzNoDictation'));
        return;
      }
      try {
        const recognition = new SpeechRec();
        recognition.lang = this.settings.language === 'hi' ? 'hi-IN' : 'en-IN';
        recognition.continuous = false;
        recognition.interimResults = false;

        micBtn.textContent = `🔴 ${t('wzListening')}`;
        micBtn.style.backgroundColor = '#FFEBEE';
        micBtn.style.color = '#C62828';

        recognition.onresult = (evt) => {
          const speechText = evt.results[0][0].transcript;
          inputElem.value = (inputElem.value ? inputElem.value + ' ' : '') + speechText;
          inputElem.dispatchEvent(new Event('input', { bubbles: true }));
        };
        recognition.onerror = () => {
          micBtn.textContent = `🎙️ ${t('wzDictate')}`;
          micBtn.style.backgroundColor = '';
          micBtn.style.color = '';
        };
        recognition.onend = () => {
          micBtn.textContent = `🎙️ ${t('wzDictate')}`;
          micBtn.style.backgroundColor = '';
          micBtn.style.color = '';
        };
        recognition.start();
      } catch (e) {
        console.warn('Speech recognition error', e);
      }
    };

    // Main Step Renderer
    const renderCurrentScreen = () => {
      const body = container.querySelector('#sugam-wz-body');
      const stepNum = container.querySelector('#sugam-wz-step-num');
      const progressFill = container.querySelector('#sugam-progress-fill');
      const footerBtns = container.querySelector('#sugam-wz-btns');

      // SCREEN 1: "What you will need" (Spec 4.9.2)
      if (currentStep === -1) {
        stepNum.textContent = t('wzStartStep');
        progressFill.style.width = '5%';

        const requiredItems = questions.filter((q) => q.kind !== 'captcha' && (q.required || q.kind === 'private'));
        let reqListHtml = '';
        if (requiredItems.length > 0) {
          reqListHtml = `
            <div style="background:#EAF3ED; border:1px solid #AECAB8; border-radius:12px; padding:16px; margin:16px 0;">
              <strong style="color:#1E5A3E; font-size:16px; display:block; margin-bottom:8px;">${t('wzItemsNeeded')}</strong>
              <ul style="padding-left:20px; line-height:1.6; font-size:15px;">
                ${requiredItems.map((q) => `<li>${esc(q.label)}</li>`).join('')}
              </ul>
            </div>
          `;
        }

        body.innerHTML = `
          <h2 class="sugam-wz-label">${t('wzWelcome')}</h2>
          <p class="sugam-wz-hint">
            ${questions.length === 1 ? t('wzIntroOne') : t('wzIntro', { n: questions.length })}
          </p>
          ${reqListHtml}
          <div style="font-size:14px; color:#1E5A3E; margin-top:8px;">
            ${t('wzPromise')}
          </div>
        `;

        footerBtns.innerHTML = `
          <button class="sugam-wz-btn-link" id="wz-act-cancel">${t('wzCancel')}</button>
          <button class="sugam-wz-btn sugam-wz-btn-primary" id="wz-act-start">${t('wzStartQ1')}</button>
        `;

        container.querySelector('#wz-act-start').addEventListener('click', () => {
          currentStep = 0;
          renderCurrentScreen();
        });
        container.querySelector('#wz-act-cancel').addEventListener('click', close);
        setTimeout(() => container.querySelector('#wz-act-start')?.focus(), 50);
        return;
      }

      // SCREEN 3: Review Screen - "Check your answers" (Spec 4.9.6)
      if (currentStep >= questions.length) {
        stepNum.textContent = t('wizardCheckAnswers');
        progressFill.style.width = '100%';

        let reviewItemsHtml = '';
        questions.forEach((q, idx) => {
          const isNotice = this.isNoticeQuestion(q);
          const answered = this.answerText(q, answers[q.key]);
          const val = isNotice
            ? q.kind === 'file'
              ? t('wzFileEnter')
              : q.kind === 'captcha'
                ? t('wzCaptchaEnter')
                : q.kind === 'custom'
                  ? t('wzCustomEnter')
                  : t('wzPrivateEnter')
            : answered
              ? esc(answered)
              : `<em>${t('wzNotAnswered')}</em>`;

          reviewItemsHtml += `
            <div class="sugam-review-item">
              <div>
                <strong>${esc(q.label)}</strong>
                <div style="margin-top:2px;">${val}</div>
              </div>
              ${!isNotice ? `<button class="sugam-btn-change" data-idx="${idx}">${t('wizardChange')}</button>` : ''}
            </div>
          `;
        });

        body.innerHTML = `
          <h2 class="sugam-wz-label">${t('wizardCheckAnswers')}</h2>
          <p class="sugam-wz-hint">${t('wzReviewHint')}</p>
          <div class="sugam-review-list">${reviewItemsHtml}</div>
          <div style="background:#FDF6E7; border:1.5px solid #E2BE6B; border-radius:10px; padding:12px; font-size:14px; color:#1E1E1E;">
            ${t('wzFillNote')}
          </div>
        `;

        footerBtns.innerHTML = `
          <button class="sugam-wz-btn sugam-wz-btn-secondary" id="wz-act-back-review">← ${t('back')}</button>
          <button class="sugam-wz-btn sugam-wz-btn-primary" id="wz-act-fill">${t('wzFill')}</button>
        `;

        // Change button handlers
        container.querySelectorAll('.sugam-btn-change').forEach((btn) => {
          btn.addEventListener('click', () => {
            currentStep = parseInt(btn.dataset.idx, 10);
            renderCurrentScreen();
          });
        });

        container.querySelector('#wz-act-back-review').addEventListener('click', () => {
          currentStep = questions.length - 1;
          renderCurrentScreen();
        });

        container.querySelector('#wz-act-fill').addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          // Choices first: they can add, refill or clear other boxes. Typed answers go in last.
          for (let i = 0; i < questions.length && isOpen(); i++) await applyChoice(questions[i]);
          if (!isOpen()) return;
          questions.forEach((q) => this.applyAnswer(q, answers[q.key]));
          close();
          try {
            chrome.storage.local.remove(draftKey); // finished: nothing needs to stay saved
          } catch {
            /* storage unavailable: nothing was saved */
          }

          // Show the real form and its own submit button. The person presses it, never SUGAM.
          const last = questions[questions.length - 1].elements.slice(-1)[0];
          const submit = 'button[type="submit"], input[type="submit"], button:not([type])';
          const target = last.closest('form')?.querySelector(submit) || last;
          target.scrollIntoView({ behavior: 'smooth', block: 'center' });
          target.style.outline = '4px solid #1E5A3E';
          target.style.outlineOffset = '4px';
          target.focus();
          this.announceToScreenReader(t('wizardDoneHandoff'));

          // Be honest about anything the site did not keep.
          await this.pageSettled(300, 1500);
          const lost = this.detectFormQuestions().filter((q) => !this.answerWasKept(q, answers[q.key]));
          if (lost.length) {
            const items = lost.map((q) => `<li>${esc(q.label)}</li>`).join('');
            this.showWizardNotice(`${t('wzPleaseCheck')}<ul style="padding-left:20px;">${items}</ul>`);
          }
        });
        return;
      }

      // SCREEN 2: Individual Question Steps (Spec 4.9.3 - 4.9.5)
      const q = questions[currentStep];
      const el = q.elements[0];
      const label = q.label;
      const isNotice = this.isNoticeQuestion(q);
      const isChoiceKind = q.kind === 'choice' || q.kind === 'multi' || q.kind === 'check';
      const tag = (el.tagName || '').toLowerCase();
      const type = (el.type || 'text').toLowerCase();
      const placeholder = el.placeholder || '';
      const saved = answers[q.key];
      const val = isChoiceKind || isNotice ? '' : (saved ?? el.value ?? '');

      const pct = Math.round(((currentStep + 1) / questions.length) * 100);
      stepNum.textContent = t('wizardStepOf', { current: currentStep + 1, total: questions.length });
      progressFill.style.width = `${pct}%`;

      // Rules the site set on a box (number range, length) are passed on to the wizard's own box.
      const ruleAttrs = ['min', 'max', 'step', 'maxlength', 'minlength']
        .filter((name) => el.hasAttribute(name))
        .map((name) => `${name}="${esc(el.getAttribute(name))}"`)
        .join(' ');

      const noticeCard = (title, body) => `
          <div style="background:#FFF3E0; border:2px solid #E65100; padding:18px; border-radius:12px; margin-bottom:16px;">
            <strong style="color:#BF360C; font-size:16px; display:block; margin-bottom:6px;">${title}</strong>
            <p style="font-size:15px; line-height:1.5;">${body}</p>
          </div>
        `;

      const choiceRow = (inputType, groupName, value, text, checked) => `
          <label class="sugam-wz-choice">
            <input type="${inputType}" name="${groupName}" value="${esc(value)}" ${checked ? 'checked' : ''} />
            <span>${esc(text)}</span>
          </label>
        `;

      const dictateNote = `<p class="sugam-mic-note">${t('wzDictateNote')}</p>`;
      let inputWidgetHtml = '';

      if (q.kind === 'private') {
        inputWidgetHtml = noticeCard(`🔒 ${t('wzPrivateTitle')}`, t('wzPrivateBody'));
      } else if (q.kind === 'file') {
        inputWidgetHtml = noticeCard(`📎 ${t('wzFileTitle')}`, t('wzFileBody'));
      } else if (q.kind === 'captcha') {
        inputWidgetHtml = noticeCard(`🔤 ${t('wzCaptchaTitle')}`, t('wzCaptchaBody'));
      } else if (q.kind === 'custom') {
        inputWidgetHtml = noticeCard(`👆 ${t('wzCustomTitle')}`, t('wzCustomBody'));
      } else if (q.kind === 'choice') {
        const rows = q.options
          .map((o, i) => choiceRow('radio', 'sugam-choice', String(i), o.label, String(saved) === String(i)))
          .join('');
        inputWidgetHtml = `<fieldset class="sugam-wz-choices" id="sugam-curr-choice">${rows}</fieldset>`;
      } else if (q.kind === 'multi') {
        const picked = new Set((Array.isArray(saved) ? saved : []).map(String));
        const rows = q.options
          .map((o, i) => choiceRow('checkbox', 'sugam-choice', String(i), o.label, picked.has(String(i))))
          .join('');
        inputWidgetHtml = `<fieldset class="sugam-wz-choices" id="sugam-curr-choice">${rows}</fieldset>`;
      } else if (q.kind === 'check') {
        const rows =
          choiceRow('radio', 'sugam-choice', 'yes', t('wzYes'), saved === 'yes') +
          choiceRow('radio', 'sugam-choice', 'no', t('wzNo'), saved === 'no');
        inputWidgetHtml = `<fieldset class="sugam-wz-choices" id="sugam-curr-choice">${rows}</fieldset>`;
      } else if (tag === 'select') {
        // The same list as the page, but its "Please select" line is never taken as an answer.
        const optionsHtml =
          `<option value="">${esc(t('wzChooseOne'))}</option>` +
          SugamFormModel.selectOptions(el)
            .map(
              (o) => `<option value="${esc(o.label)}" ${o.label === saved ? 'selected' : ''}>${esc(o.label)}</option>`
            )
            .join('');
        inputWidgetHtml = `
          <select class="sugam-wz-select" id="sugam-curr-field">${optionsHtml}</select>
        `;
      } else if (tag === 'textarea') {
        inputWidgetHtml = `
          <div class="sugam-input-row">
            <textarea class="sugam-wz-textarea" id="sugam-curr-field" rows="4" ${ruleAttrs} placeholder="${esc(placeholder)}">${esc(val)}</textarea>
            <button class="sugam-mic-btn" id="sugam-mic-btn" type="button" aria-label="${t('wzDictateLabel')}">🎙️ ${t('wzDictate')}</button>
          </div>
          ${dictateNote}
        `;
      } else {
        // Standard text, email, tel, number, date, time, colour or range input
        inputWidgetHtml = `
          <div class="sugam-input-row">
            <input class="sugam-wz-input" id="sugam-curr-field" type="${type}" ${ruleAttrs} placeholder="${esc(placeholder)}" value="${esc(val)}" />
            <button class="sugam-mic-btn" id="sugam-mic-btn" type="button" aria-label="${t('wzDictateLabel')}">🎙️ ${t('wzDictate')}</button>
          </div>
          ${dictateNote}
        `;
      }

      const groupHint = q.kind === 'multi' ? t('wzChooseAny') : isChoiceKind ? t('wzChooseOne') : '';
      body.innerHTML = `
        <label class="sugam-wz-label" ${isChoiceKind || isNotice ? '' : 'for="sugam-curr-field"'}>${esc(label)} ${q.required ? '<span style="color:#C62828;">*</span>' : ''}</label>
        ${groupHint ? `<div class="sugam-wz-hint">${groupHint}</div>` : ''}
        ${placeholder && !isNotice && !isChoiceKind ? `<div class="sugam-wz-hint">${esc(placeholder)}</div>` : ''}
        ${inputWidgetHtml}
        <div class="sugam-val-hint" id="sugam-val-hint"></div>
      `;

      footerBtns.innerHTML = `
        <button class="sugam-wz-btn-link" id="wz-act-save-later">${esc(t('wzSaveLater'))}</button>
        <div style="display:flex; gap:10px;">
          <button class="sugam-wz-btn sugam-wz-btn-secondary" id="wz-act-prev" ${currentStep === 0 ? 'style="display:none;"' : ''}>← ${t('back')}</button>
          <button class="sugam-wz-btn sugam-wz-btn-primary" id="wz-act-next">
            ${currentStep === questions.length - 1 ? t('wzReviewAnswers') : t('wzNextQuestion')}
          </button>
        </div>
      `;

      // Focus and listen to input
      const currentInput = body.querySelector('#sugam-curr-field');
      const choiceBox = body.querySelector('#sugam-curr-choice');
      const hintEl = body.querySelector('#sugam-val-hint');
      const micBtn = body.querySelector('#sugam-mic-btn');

      // What the person has entered on this screen, in the shape the wizard stores answers.
      const readAnswer = () => {
        if (isNotice) return undefined;
        if (choiceBox) {
          const ticked = Array.from(choiceBox.querySelectorAll('input:checked')).map((box) => box.value);
          if (q.kind === 'multi') return ticked;
          return ticked[0];
        }
        return currentInput ? currentInput.value : undefined;
      };

      if (q.kind === 'select' && SugamFormModel.selectOptions(el).length === 0) {
        // The site is still loading this list (districts for a state): show it as soon as it arrives.
        const waiting = new MutationObserver(() => {
          if (!currentInput.isConnected) waiting.disconnect();
          else if (SugamFormModel.selectOptions(el).length) {
            waiting.disconnect();
            renderCurrentScreen();
          }
        });
        waiting.observe(el, { childList: true, subtree: true });
      }

      if (micBtn && currentInput) {
        micBtn.addEventListener('click', () => startDictation(currentInput, micBtn));
      }

      if (this.settings.formWizard?.speakQuestions && this.spokenQuestion !== q.label) {
        this.spokenQuestion = q.label; // the same question can be drawn again
        const { rate, pitch } = this.settings.readAloud || {};
        SugamSpeech.say(q.label, { lang: document.documentElement.lang, rate, pitch });
      }

      if (currentInput) {
        setTimeout(() => currentInput.focus(), 50);

        currentInput.addEventListener('input', () => {
          const check = validateCurrentField(q, currentInput.value);
          if (!check.ok) {
            hintEl.textContent = check.msg;
            hintEl.className = 'sugam-val-hint error';
          } else {
            hintEl.textContent = '';
            hintEl.className = 'sugam-val-hint ok';
          }
        });
      } else if (choiceBox) {
        setTimeout(() => (choiceBox.querySelector('input:checked') || choiceBox.querySelector('input'))?.focus(), 50);
      }

      const showError = (msg) => {
        hintEl.textContent = msg;
        hintEl.className = 'sugam-val-hint error';
        (currentInput || choiceBox?.querySelector('input'))?.focus();
      };

      const rememberAnswer = () => {
        if (isNotice) return;
        const answer = readAnswer();
        const nothing = answer === undefined || answer.length === 0;
        answers[q.key] = nothing && (choiceBox || q.kind === 'select') ? undefined : answer;
      };

      // Navigation actions
      container.querySelector('#wz-act-next').addEventListener('click', async (e) => {
        const nextBtn = e.currentTarget;
        if (nextBtn.disabled) return;
        if (!isNotice) {
          const answer = readAnswer();
          if (q.required && (choiceBox || q.kind === 'select') && !answer?.length) {
            showError(t('wzChooseRequired'));
            return;
          }
          if (currentInput && q.kind !== 'select') {
            const check = validateCurrentField(q, answer);
            if (!check.ok) {
              showError(check.msg);
              return;
            }
          }
        }
        rememberAnswer();
        const order = questions.map((item) => item.key);
        nextBtn.disabled = true;
        await applyChoice(q);
        if (!isOpen()) return;
        lookAgain(); // a slow site may have added questions since the last look
        // Carry on after this question, or after the nearest earlier one if the site took it away.
        const now = questions.map((item) => item.key);
        const nearest = order.slice(0, order.indexOf(q.key) + 1).findLast((key) => now.includes(key));
        const at = now.indexOf(nearest);
        currentStep = at + 1;
        renderCurrentScreen();
      });

      container.querySelector('#wz-act-prev').addEventListener('click', () => {
        rememberAnswer();
        if (currentStep > 0) {
          currentStep--;
          renderCurrentScreen();
        }
      });

      container.querySelector('#wz-act-save-later').addEventListener('click', () => {
        rememberAnswer();
        // Save locally
        try {
          chrome.storage.local.set({ [draftKey]: answers });
        } catch {
          /* storage unavailable: the draft is simply not saved */
        }
        close();
        alert(t('wzSaved'));
      });
    };

    // Start by displaying the start screen
    renderCurrentScreen();
  },

  getFieldLabel(el) {
    return SugamFormModel.labelFor(el, t('wzQuestion'));
  },

  setNativeValue(element, value) {
    if (!element) return;
    const valueSetter = Object.getOwnPropertyDescriptor(element, 'value')?.set;
    const prototype = Object.getPrototypeOf(element);
    const prototypeValueSetter = Object.getOwnPropertyDescriptor(prototype, 'value')?.set;

    if (prototypeValueSetter && valueSetter !== prototypeValueSetter) {
      prototypeValueSetter.call(element, value);
    } else if (valueSetter) {
      valueSetter.call(element, value);
    } else {
      element.value = value;
    }
    this.announceChange(element);
  },

  /** Tells the site a box has changed, as if a person had used it. Many sites check a box when it is left. */
  announceChange(element) {
    element.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    element.dispatchEvent(new Event('change', { bubbles: true, composed: true }));
    if (element.tagName === 'SELECT') element.dispatchEvent(new Event('chosen:updated', { bubbles: true }));
    element.dispatchEvent(new FocusEvent('blur'));
    element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
  }
};
