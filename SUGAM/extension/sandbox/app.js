/* SUGAM — SafePay Trainer
 * Reusable 4-screen lesson player driven by data/lessons.js (window.SUGAM_DATA)
 * Words: English in this file and in data/lessons.js, Hindi in data/hindi.js. Every text shown goes through tr().
 * Voice: shared/speech.js (only voices on the computer). Progress: localStorage.
 */

(async function () {
  'use strict';

  const settings = await SugamStorage.getSettings();
  const lang = settings.language === 'hi' ? 'hi' : 'en';
  SugamI18n.setLanguage(lang);

  /** The text in the chosen language, with {places} filled in. */
  function tr(english, values = {}) {
    const text = (lang === 'hi' && window.SUGAM_HINDI[english]) || english;
    return text.replace(/\{(\w+)\}/g, (whole, name) => values[name] ?? whole);
  }

  /** Lesson data with every text translated. Ids and types are not in the Hindi list, so they stay. */
  function translateData(value) {
    if (typeof value === 'string') return tr(value);
    if (Array.isArray(value)) return value.map(translateData);
    if (value && typeof value === 'object') {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, translateData(item)]));
    }
    return value;
  }

  const STORAGE_KEY = 'sugam_safepay_progress_v1';
  const DATA = translateData(window.SUGAM_DATA);
  const ALL_LESSONS = DATA.tracks.flatMap((track) =>
    track.lessons.map((lesson) => ({ ...lesson, trackId: track.id, trackTitle: track.title }))
  );
  const TOTAL_LESSONS = ALL_LESSONS.length;

  const ICONS = {
    arrowLeft: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"></path><path d="m12 19-7-7 7-7"></path></svg>`,
    arrowRight: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>`,
    check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>`,
    volume: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>`,
    info: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>`,
    shield: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>`,
    phoneOff: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7 2 2 0 0 1 1.72 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91"></path><line x1="22" y1="2" x2="2" y2="22"></line></svg>`,
    copy: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`,
    chevronDown: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"></path></svg>`,
    chevronUp: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"></path></svg>`
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { completedLessonIds: [], readAloudEnabled: false };
      }
      const parsed = JSON.parse(raw);
      return {
        completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
        readAloudEnabled: Boolean(parsed.readAloudEnabled)
      };
    } catch {
      return { completedLessonIds: [], readAloudEnabled: false };
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.progress));
    } catch {
      // Ignore storage quota errors
    }
  }

  const state = {
    view: 'home', // "home" | "lesson"
    activeLessonId: null,
    step: 0, // 0: Golden Rule, 1: Example, 2: Practice, 3: Recap
    expandedTracks: { 'track-1': false, 'track-2': false, 'track-3': false },
    progress: loadProgress(),
    practice: {}
  };

  const root = document.getElementById('appRoot');
  const globalProgressText = document.getElementById('globalProgressText');
  const globalProgressFill = document.getElementById('globalProgressFill');
  const globalProgressBarWrap = document.getElementById('globalProgressBarWrap');
  const readAloudToggle = document.getElementById('readAloudToggle');
  const brandHomeBtn = document.getElementById('brandHomeBtn');
  const resetProgressBtn = document.getElementById('resetProgressBtn');
  const resetConfirm = document.getElementById('resetConfirm');
  const resetCancelBtn = document.getElementById('resetCancelBtn');
  const resetConfirmBtn = document.getElementById('resetConfirmBtn');
  const resetStatus = document.getElementById('resetStatus');

  const liveStatus = document.getElementById('liveStatus');
  const voiceNote = document.getElementById('voiceNote');

  function stopSpeaking() {
    SugamSpeech.stop();
    voiceNote.hidden = true;
  }

  /** Reads a text aloud. When this computer has no voice for the language, a note says so. */
  function speak(text) {
    voiceNote.hidden = true;
    SugamSpeech.say(text, {
      lang: lang === 'hi' ? 'hi-IN' : 'en-IN',
      button: {
        set textContent(message) {
          voiceNote.textContent = message;
          voiceNote.hidden = false;
        },
        removeAttribute() {}
      }
    });
  }

  function getCurrentScreenText() {
    if (state.view === 'home') {
      return tr(
        'SafePay Trainer. Short lessons for practicing safe payments, spotting scams, and knowing what to do next. Choose a track to begin.'
      );
    }
    const lesson = getLessonById(state.activeLessonId);
    if (!lesson) return '';
    if (state.step === 0) return `${lesson.title}. ${tr('Golden rule:')} ${lesson.goldenRule}`;
    if (state.step === 1) return `${lesson.title}. ${tr('Example:')} ${lesson.exampleText}`;
    if (state.step === 2) return `${lesson.title}. ${tr('Practice:')} ${lesson.practiceConfig.prompt}`;
    return `${lesson.title}. ${tr('Recap.')} ${lesson.recap.join(' ')}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function syncChrome() {
    const completedCount = state.progress.completedLessonIds.filter((id) =>
      ALL_LESSONS.some((l) => l.id === id)
    ).length;
    const pct = Math.round((completedCount / TOTAL_LESSONS) * 100);
    globalProgressText.textContent = tr('{done} of {total} Lessons Completed', {
      done: completedCount,
      total: TOTAL_LESSONS
    });
    globalProgressFill.style.width = `${pct}%`;
    globalProgressBarWrap.setAttribute('aria-valuenow', String(completedCount));

    readAloudToggle.setAttribute('aria-pressed', String(state.progress.readAloudEnabled));
  }

  function getLessonById(id) {
    return ALL_LESSONS.find((l) => l.id === id) || ALL_LESSONS[0];
  }

  function getNextLessonId(currentId) {
    const idx = ALL_LESSONS.findIndex((l) => l.id === currentId);
    if (idx === -1 || idx + 1 >= ALL_LESSONS.length) return null;
    return ALL_LESSONS[idx + 1].id;
  }

  function resetPracticeState(lesson) {
    if (lesson.practiceType === 'mock-upi-payment') {
      state.practice = {
        phase: 'verify', // verify | moment | pin | done
        pin: '',
        coach: ''
      };
    } else if (lesson.practiceType === 'sorting') {
      state.practice = { index: 0, coach: '', feedbackOk: '', done: false };
    } else if (lesson.practiceType === 'status-choice') {
      state.practice = { index: 0, coach: '', feedbackOk: '', done: false };
    } else if (lesson.practiceType === 'history-verify') {
      state.practice = { tab: 'home', visitedHistory: false, coach: '', done: false };
    } else if (lesson.practiceType === 'safe-or-stop') {
      state.practice = {
        mainDone: false,
        followUpDone: !lesson.practiceConfig.followUpQuestion,
        coach: '',
        done: false
      };
    } else if (lesson.practiceType === 'escape-script') {
      state.practice = { endedCall: false, copiedId: '', done: false };
    } else if (lesson.practiceType === 'ordered-checklist') {
      const steps = lesson.practiceConfig.steps;
      // Stable gentle scramble so order requires calm reading
      const displayOrder = [steps[2], steps[0], steps[3], steps[1]];
      state.practice = { selectedIds: [], displayOrder, coach: '', done: false };
    } else if (lesson.practiceType === 'recovery-scam') {
      state.practice = { coach: '', done: false };
    } else {
      state.practice = { done: true };
    }
  }

  function goHome() {
    stopSpeaking();
    state.view = 'home';
    state.activeLessonId = null;
    render();
    root.focus();
  }

  function openLesson(lessonId) {
    stopSpeaking();
    const lesson = getLessonById(lessonId);
    state.view = 'lesson';
    state.activeLessonId = lesson.id;
    state.step = 0;
    resetPracticeState(lesson);
    render();
    if (state.progress.readAloudEnabled) {
      speak(`${lesson.title}. ${tr('Golden rule:')} ${lesson.goldenRule}`);
    }
    root.focus();
  }

  /** The recap opens only after the practice. A finished lesson can be read in any order. */
  function canOpenRecap() {
    return Boolean(state.practice.done) || state.progress.completedLessonIds.includes(state.activeLessonId);
  }

  function goToStep(stepIdx) {
    if (stepIdx === 3 && !canOpenRecap()) return;
    stopSpeaking();
    state.step = stepIdx;
    render();
    const lesson = getLessonById(state.activeLessonId);
    if (state.progress.readAloudEnabled) {
      if (stepIdx === 0) speak(lesson.goldenRule);
      if (stepIdx === 1) speak(lesson.exampleText);
      if (stepIdx === 2) speak(lesson.practiceConfig.prompt);
      if (stepIdx === 3) speak(`${tr('Recap.')} ${lesson.recap.join(' ')}`);
    }
    root.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }

  function renderHome() {
    const trackCards = DATA.tracks
      .map((track, idx) => {
        const doneInTrack = track.lessons.filter((l) => state.progress.completedLessonIds.includes(l.id)).length;
        const totalInTrack = track.lessons.length;
        const pct = Math.round((doneInTrack / totalInTrack) * 100);
        const nextLesson =
          track.lessons.find((l) => !state.progress.completedLessonIds.includes(l.id)) || track.lessons[0];
        const ctaLabel =
          doneInTrack === 0 ? tr('Start track') : doneInTrack === totalInTrack ? tr('Review track') : tr('Continue');
        const isExpanded = Boolean(state.expandedTracks[track.id]);

        const lessonRows = track.lessons
          .map((lesson) => {
            const isDone = state.progress.completedLessonIds.includes(lesson.id);
            return `
            <button type="button" class="lesson-row" data-open-lesson="${escapeHtml(lesson.id)}">
              <span class="lesson-row-left">
                <span class="lesson-status-dot ${isDone ? 'done' : ''}" aria-hidden="true">${isDone ? ICONS.check : ''}</span>
                <span class="lesson-id tabular">${escapeHtml(lesson.id)}</span>
                <span>${escapeHtml(lesson.title)}</span>
              </span>
              <span class="lesson-meta-label">${isDone ? tr('Completed') : tr('Open')}</span>
            </button>
          `;
          })
          .join('');

        return `
        <article class="track-card">
          <div class="track-top">
            <div>
              <div class="track-kicker">${tr('Track {n}', { n: idx + 1 })}</div>
              <h2 class="track-title">${escapeHtml(track.title)}</h2>
            </div>
            <div class="track-counter tabular">${tr('{done} / {total} completed', { done: doneInTrack, total: totalInTrack })}</div>
          </div>
          <p class="track-desc">${escapeHtml(track.description)}</p>
          <div class="track-progress-bar" aria-hidden="true">
            <div class="track-progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="track-actions">
            <button type="button" class="btn btn-primary" data-open-lesson="${escapeHtml(nextLesson.id)}">
              ${ctaLabel}
              ${ICONS.arrowRight}
            </button>
            <button type="button" class="btn btn-ghost" data-toggle-track="${escapeHtml(track.id)}" aria-expanded="${isExpanded}">
              ${isExpanded ? tr('Hide lessons') : tr('View {n} lessons', { n: totalInTrack })}
              ${isExpanded ? ICONS.chevronUp : ICONS.chevronDown}
            </button>
          </div>
          <div class="lesson-list" ${isExpanded ? '' : 'hidden'}>
            ${lessonRows}
          </div>
        </article>
      `;
      })
      .join('');

    root.innerHTML = `
      <section>
        <div class="home-header">
          <h1 class="home-title">${tr('SafePay Trainer')}</h1>
          <p class="home-intro">${tr('Short lessons for practicing safe payments, spotting scams, and knowing what to do next.')}</p>
          <div class="routine-strip">
            ${ICONS.shield}
            <span>${tr('Pause, Verify, Act')}</span>
          </div>
        </div>
        <div class="track-list">
          ${trackCards}
        </div>
      </section>
    `;

    root.querySelectorAll('[data-open-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => openLesson(btn.dataset.openLesson));
    });
    root.querySelectorAll('[data-toggle-track]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggleTrack;
        state.expandedTracks[id] = !state.expandedTracks[id];
        renderHome();
      });
    });
  }

  function renderExampleMock(lesson) {
    const mock = lesson.exampleMock;
    if (!mock) return '';

    if (mock.kind === 'payment-preview') {
      return `
        <div class="phone-frame" aria-label="${tr('Mock phone preview')}">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Pay via UPI')}</span>
              <span>${tr('Practice')}</span>
            </div>
            <div>
              <div class="phone-merchant">${escapeHtml(mock.merchantName)}</div>
              <div class="phone-upi">${escapeHtml(mock.upiId)}</div>
            </div>
            <div class="phone-amount">₹${escapeHtml(mock.amount)}</div>
            <div class="phone-message-box">${escapeHtml(mock.note)}</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'two-way-compare') {
      return `
        <div class="compare-grid">
          <div class="compare-card">
            <div class="compare-title">${escapeHtml(mock.outLabel)}</div>
            <div class="compare-detail">${escapeHtml(mock.outDetail)}</div>
            <div class="compare-rule">${escapeHtml(mock.outRule)}</div>
          </div>
          <div class="compare-card safe">
            <div class="compare-title">${escapeHtml(mock.inLabel)}</div>
            <div class="compare-detail">${escapeHtml(mock.inDetail)}</div>
            <div class="compare-rule">${escapeHtml(mock.inRule)}</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'status-compare') {
      return `
        <div class="compare-grid">
          <div class="status-box pending">
            <div class="status-title">${escapeHtml(mock.pendingTitle)}</div>
            <p class="phone-note">${escapeHtml(mock.pendingDetail)}</p>
          </div>
          <div class="status-box failed">
            <div class="status-title">${escapeHtml(mock.failedTitle)}</div>
            <p class="phone-note">${escapeHtml(mock.failedDetail)}</p>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'history-preview') {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${escapeHtml(mock.heading)}</span>
              <span>${tr('History')}</span>
            </div>
            <div class="txn-list">
              ${mock.rows
                .map(
                  (r) => `
                <div class="txn-row">
                  <div>
                    <div class="txn-name">${escapeHtml(r.name)}</div>
                    <div class="txn-meta">${escapeHtml(r.status)}</div>
                  </div>
                  <div class="txn-amount">${escapeHtml(r.amount)}</div>
                </div>
              `
                )
                .join('')}
            </div>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'collect-preview') {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Incoming request')}</span>
              <span>${tr('Unverified')}</span>
            </div>
            <div class="phone-badge">${tr('Collect request')}</div>
            <div class="phone-merchant">${escapeHtml(mock.sender)}</div>
            <div class="phone-amount">₹${escapeHtml(mock.amount)}</div>
            <div class="phone-message-box">${escapeHtml(mock.note)}</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'call-preview') {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Incoming call')}</span>
              <span>${tr('Unverified')}</span>
            </div>
            <div class="phone-merchant">${escapeHtml(mock.caller)}</div>
            <div class="phone-message-box">"${escapeHtml(mock.script)}"</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'chat-preview' || mock.kind === 'recovery-preview') {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Message')}</span>
              <span>${tr('Unverified')}</span>
            </div>
            <div class="phone-merchant">${escapeHtml(mock.sender)}</div>
            <div class="phone-message-box">"${escapeHtml(mock.message)}"</div>
            ${mock.portalNote ? `<div class="status-box success"><p class="phone-note">${escapeHtml(mock.portalNote)}</p></div>` : ''}
          </div>
        </div>
      `;
    }

    if (mock.kind === 'screenshot-preview') {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Chat image')}</span>
              <span>${tr('Screenshot')}</span>
            </div>
            <div class="phone-badge">${escapeHtml(mock.sender)}</div>
            <div class="status-box pending">
              <div class="status-title">${tr('Claimed: {amount}', { amount: escapeHtml(mock.claimedAmount) })}</div>
              <p class="phone-note">${tr('Always verify inside your own bank app.')}</p>
            </div>
            <div class="phone-message-box">"${escapeHtml(mock.note)}"</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'popup-preview') {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Pop-up alert')}</span>
              <span>${tr('Offer')}</span>
            </div>
            <div class="phone-merchant">${escapeHtml(mock.title)}</div>
            <div class="phone-message-box">${escapeHtml(mock.note)}</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === 'script-preview') {
      return `
        <div class="script-card">
          <div class="step-kicker">${tr('Calm refusal script')}</div>
          <div class="script-text">"${escapeHtml(mock.script)}"</div>
        </div>
      `;
    }

    if (mock.kind === 'checklist-preview') {
      return `
        <div class="checklist-pool">
          ${mock.steps
            .map(
              (s, i) => `
            <div class="check-option selected">
              <span class="order-badge tabular">${i + 1}</span>
              <span>${escapeHtml(s)}</span>
            </div>
          `
            )
            .join('')}
        </div>
      `;
    }

    return '';
  }

  function renderFeedback(coachText, safeText) {
    if (coachText) {
      return `
        <div class="feedback-box coach">
          ${ICONS.info}
          <div>${escapeHtml(coachText)}</div>
        </div>
      `;
    }
    if (safeText) {
      return `
        <div class="feedback-box safe">
          ${ICONS.check}
          <div>${escapeHtml(safeText)}</div>
        </div>
      `;
    }
    return '';
  }

  function renderPracticeBody(lesson) {
    const cfg = lesson.practiceConfig;
    const p = state.practice;

    // 1.1 Mock UPI Payment with mandatory 3-second pause
    if (lesson.practiceType === 'mock-upi-payment') {
      let inner = '';
      if (p.phase === 'verify') {
        inner = `
          <div class="phone-message-box">${tr('Confirm the receiver is {name} and the amount is {amount}.', { name: `<strong>${escapeHtml(cfg.merchantName)}</strong>`, amount: `<strong>₹${escapeHtml(cfg.amount)}</strong>` })}</div>
          <button type="button" class="btn btn-primary btn-large" id="checkNameBtn">${tr('Check Name and Amount')}</button>
        `;
      } else if (p.phase === 'moment') {
        // No numbers and no moving bar: a countdown is what SUGAM hides on other pages.
        inner = `
          <div class="moment-box">
            <div class="moment-title">${tr('Take a moment')}</div>
            <div class="phone-note">${tr('Read the name and the amount above once more. There is no hurry.')}</div>
          </div>
          <button type="button" class="btn btn-primary btn-large" id="momentDoneBtn">${tr('I have checked them')}</button>
        `;
      } else if (p.phase === 'pin') {
        const dots = [0, 1, 2, 3]
          .map((i) => `<span class="pin-dot ${i < p.pin.length ? 'filled' : ''}"></span>`)
          .join('');
        const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'Clear', '0', 'Pay'];
        inner = `
          <div class="phone-badge">${tr('Practice PIN (any 4 digits)')}</div>
          <div class="pin-dots" role="img" aria-label="${tr('{n} of 4 digits entered', { n: p.pin.length })}">${dots}</div>
          <div class="keypad">
            ${keys
              .map((k) => {
                if (k === 'Clear')
                  return `<button type="button" class="key-btn" data-key="clear">${tr('Clear')}</button>`;
                if (k === 'Pay')
                  return `<button type="button" class="key-btn confirm" data-key="pay" ${p.pin.length < 4 ? 'disabled' : ''}>${tr('Pay')}</button>`;
                return `<button type="button" class="key-btn tabular" data-key="${k}">${k}</button>`;
              })
              .join('')}
          </div>
        `;
      } else if (p.phase === 'done') {
        inner = `
          <div class="status-box success">
            <div class="status-title">${tr('Practice payment complete')}</div>
            <p class="phone-note">${tr('{amount} paid calmly to {name} after checking and pausing.', { amount: `₹${escapeHtml(cfg.amount)}`, name: escapeHtml(cfg.merchantName) })}</p>
          </div>
        `;
      }

      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Pay via UPI')}</span>
              <span>${tr('Practice')}</span>
            </div>
            <div>
              <div class="phone-merchant">${escapeHtml(cfg.merchantName)}</div>
              <div class="phone-upi">${escapeHtml(cfg.upiId)}</div>
            </div>
            <div class="phone-amount">₹${escapeHtml(cfg.amount)}</div>
            ${inner}
          </div>
        </div>
        ${p.done ? renderFeedback('', tr('Nice work. You followed the exact 4-step routine without rushing.')) : ''}
      `;
    }

    // 1.2 Sorting
    if (lesson.practiceType === 'sorting') {
      if (p.done) {
        return `
          <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
          ${renderFeedback('', tr('All 4 scenarios sorted calmly. Sending money needs a PIN. Receiving money never does.'))}
        `;
      }
      const item = cfg.items[p.index];
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="sorting-card">
          <div class="sorting-progress tabular">${tr('Scenario {n} of {total}', { n: p.index + 1, total: cfg.items.length })}</div>
          <div class="sorting-scenario">${escapeHtml(item.scenario)}</div>
          <div class="sorting-amount tabular">${escapeHtml(item.amountText)}</div>
          <div class="practice-options-row">
            <button type="button" class="btn btn-primary" data-sort-choice="needs-pin">${tr('Needs PIN')}</button>
            <button type="button" class="btn btn-secondary" data-sort-choice="no-pin">${tr('No PIN needed')}</button>
          </div>
        </div>
        ${renderFeedback(p.coach, p.feedbackOk)}
      `;
    }

    // 1.3 Pending / Failed status choice
    if (lesson.practiceType === 'status-choice') {
      if (p.done) {
        return `
          <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
          ${renderFeedback('', tr('Both screens handled calmly. Always check your history before retrying any payment.'))}
        `;
      }
      const step = cfg.steps[p.index];
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span class="tabular">${tr('Screen {n} of {total}', { n: p.index + 1, total: cfg.steps.length })}</span>
              <span>${tr('Practice')}</span>
            </div>
            <div class="status-box ${escapeHtml(step.status)}">
              <div class="status-title">${escapeHtml(step.statusTitle)}</div>
              <p class="phone-note">${escapeHtml(step.message)}</p>
            </div>
            <div>
              <div class="phone-merchant">${escapeHtml(step.merchant)}</div>
              <div class="phone-amount">₹${escapeHtml(step.amount)}</div>
            </div>
          </div>
        </div>
        <div class="practice-options">
          ${step.options
            .map(
              (opt) => `
            <button type="button" class="btn btn-secondary" data-status-opt="${escapeHtml(opt.id)}">
              ${escapeHtml(opt.label)}
            </button>
          `
            )
            .join('')}
        </div>
        ${renderFeedback(p.coach, p.feedbackOk)}
      `;
    }

    // 1.4 Check Your Own History
    if (lesson.practiceType === 'history-verify') {
      const tabContent =
        p.tab === 'home'
          ? `
            <div class="phone-message-box">${escapeHtml(cfg.claimText)}</div>
            <div class="phone-note">${tr('Tap the {tab} tab above to verify inside your own app.', { tab: `<strong>${tr('History')}</strong>` })}</div>
          `
          : `
            <div class="txn-list">
              ${cfg.transactions
                .map(
                  (t) => `
                <div class="txn-row">
                  <div>
                    <div class="txn-name">${escapeHtml(t.name)}</div>
                    <div class="txn-meta">${escapeHtml(t.time)} · ${escapeHtml(t.status)}</div>
                  </div>
                  <div class="txn-amount">${escapeHtml(t.amount)}</div>
                </div>
              `
                )
                .join('')}
            </div>
            <div class="phone-note">${tr('Notice: {name} ({amount}) is not in your History.', { name: escapeHtml(cfg.claimName), amount: `₹${escapeHtml(cfg.claimAmount)}` })}</div>
          `;

      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Your UPI app')}</span>
              <span>${tr('Practice')}</span>
            </div>
            <div class="phone-tabs">
              <button type="button" class="phone-tab ${p.tab === 'home' ? 'active' : ''}" data-history-tab="home">${tr('Home')}</button>
              <button type="button" class="phone-tab ${p.tab === 'history' ? 'active' : ''}" data-history-tab="history">${tr('History')}</button>
            </div>
            ${tabContent}
          </div>
        </div>
        ${
          p.visitedHistory
            ? `
          <div class="sorting-card">
            <div class="sorting-scenario">${escapeHtml(cfg.question)}</div>
            <div class="practice-options">
              ${cfg.options
                .map(
                  (opt) => `
                <button type="button" class="btn btn-secondary" data-history-opt="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }
        ${renderFeedback(p.coach, p.done ? tr("Good check. You trusted your own Transaction History instead of someone else's screenshot.") : '')}
      `;
    }

    // 2.1 - 2.6 Safe or Stop
    if (lesson.practiceType === 'safe-or-stop') {
      const followUp = cfg.followUpQuestion;
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${escapeHtml(cfg.badge)}</span>
              <span>${tr('Unverified')}</span>
            </div>
            <div class="phone-merchant">${escapeHtml(cfg.sender)}</div>
            ${cfg.amount ? `<div class="phone-amount">${escapeHtml(cfg.amount)}</div>` : ''}
            <div class="phone-message-box">"${escapeHtml(cfg.message)}"</div>
          </div>
        </div>
        ${
          !p.mainDone
            ? `
          <div class="practice-options">
            ${cfg.options
              .map(
                (opt) => `
              <button type="button" class="btn btn-secondary btn-large" data-scam-opt="${escapeHtml(opt.id)}">
                ${escapeHtml(opt.label)}
              </button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
        ${
          p.mainDone && followUp && !p.followUpDone
            ? `
          <div class="sorting-card">
            <div class="sorting-scenario">${escapeHtml(followUp.question)}</div>
            <div class="practice-options">
              ${followUp.options
                .map(
                  (opt) => `
                <button type="button" class="btn btn-secondary" data-followup-opt="${escapeHtml(opt.id)}">${escapeHtml(opt.label)}</button>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }
        ${renderFeedback(p.coach, p.done ? tr('Well done. You paused, spotted the trick, and chose the safe action.') : '')}
      `;
    }

    // 3.1 Escape reflex & refusal scripts
    if (lesson.practiceType === 'escape-script') {
      if (!p.endedCall) {
        return `
          <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
          <div class="phone-frame">
            <div class="phone-notch"></div>
            <div class="phone-screen">
              <div class="phone-header">
                <span>${tr('Active call')}</span>
                <span>${tr('Unverified')}</span>
              </div>
              <div class="phone-merchant">${escapeHtml(cfg.caller)}</div>
              <div class="phone-message-box">"${escapeHtml(cfg.callerLine)}"</div>
              <button type="button" class="btn btn-primary btn-large" id="endCallBtn">
                ${ICONS.phoneOff}
                ${tr('End call')}
              </button>
            </div>
          </div>
        `;
      }

      return `
        <p class="practice-prompt">${tr('The call is ended. Pick a refusal script to copy or read aloud so it feels easy to use.')}</p>
        ${renderFeedback('', tr('You ended the call calmly. Hanging up on pressure is safe, not rude.'))}
        ${cfg.scripts
          .map(
            (s) => `
          <div class="script-card">
            <div class="script-text">"${escapeHtml(s.text)}"</div>
            <div class="script-actions">
              <button type="button" class="btn btn-secondary" data-copy-script="${escapeHtml(s.id)}">
                ${ICONS.copy}
                ${p.copiedId === s.id ? tr('Copied') : tr('Copy script')}
              </button>
              <button type="button" class="btn btn-ghost" data-speak-text="${escapeHtml(s.text)}">
                ${ICONS.volume}
                ${tr('Read aloud')}
              </button>
            </div>
          </div>
        `
          )
          .join('')}
      `;
    }

    // 3.2 First-Hour Ordered Checklist
    if (lesson.practiceType === 'ordered-checklist') {
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="checklist-pool">
          ${p.displayOrder
            .map((step) => {
              const selectedIdx = p.selectedIds.indexOf(step.id);
              const isSelected = selectedIdx !== -1;
              return `
                <button type="button" class="check-option ${isSelected ? 'selected' : ''}" data-check-step="${escapeHtml(step.id)}" ${isSelected ? 'disabled' : ''}>
                  <span class="order-badge tabular">${isSelected ? selectedIdx + 1 : '?'}</span>
                  <span>${escapeHtml(step.label)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
        ${renderFeedback(p.coach, p.done ? tr("Checklist complete. Keep this calm order in mind—it is the scammer's fault, never yours.") : '')}
      `;
    }

    // 3.3 Recovery scam & official portals
    if (lesson.practiceType === 'recovery-scam') {
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${tr('Follow-up message')}</span>
              <span>${tr('Unverified')}</span>
            </div>
            <div class="phone-merchant">${escapeHtml(cfg.sender)}</div>
            <div class="phone-message-box">"${escapeHtml(cfg.message)}"</div>
          </div>
        </div>
        ${
          !p.done
            ? `
          <div class="practice-options">
            ${cfg.options
              .map(
                (opt) => `
              <button type="button" class="btn btn-secondary btn-large" data-recovery-opt="${escapeHtml(opt.id)}">
                ${escapeHtml(opt.label)}
              </button>
            `
              )
              .join('')}
          </div>
        `
            : ''
        }
        ${renderFeedback(p.coach, p.done ? tr('Blocked calmly. Real cybercrime help in India is always free.') : '')}
        <div class="resource-panel">
          <div class="resource-title">${escapeHtml(cfg.resourceTitle)}</div>
          ${cfg.resources
            .map(
              (r) => `
            <div class="resource-item">
              <div class="resource-name">${escapeHtml(r.name)}</div>
              <div class="resource-detail">${escapeHtml(r.detail)}</div>
            </div>
          `
            )
            .join('')}
        </div>
      `;
    }

    return '';
  }

  function renderLesson() {
    const lesson = getLessonById(state.activeLessonId);
    const stepLabels = [tr('Rule'), tr('Example'), tr('Practice'), tr('Recap')];
    const isCompleted = state.progress.completedLessonIds.includes(lesson.id);
    const nextLessonId = getNextLessonId(lesson.id);

    let stepContent = '';

    if (state.step === 0) {
      stepContent = `
        <div class="step-kicker">${tr('Step 1 of 4 · The Golden Rule')}</div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)}</h1>
        <div class="golden-rule-box">
          <p class="golden-rule-text">${escapeHtml(lesson.goldenRule)}</p>
          <div class="speak-row">
            <button type="button" class="btn btn-secondary" data-speak-text="${escapeHtml(lesson.goldenRule)}">
              ${ICONS.volume}
              ${tr('Read rule aloud')}
            </button>
          </div>
        </div>
      `;
    } else if (state.step === 1) {
      stepContent = `
        <div class="step-kicker">${tr('Step 2 of 4 · The Example')}</div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)}</h1>
        <p class="example-text">${escapeHtml(lesson.exampleText)}</p>
        ${renderExampleMock(lesson)}
      `;
    } else if (state.step === 2) {
      stepContent = `
        <div class="step-kicker">${tr('Step 3 of 4 · Interactive Practice')}</div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)}</h1>
        <div id="practiceArea">${renderPracticeBody(lesson)}</div>
      `;
    } else if (state.step === 3) {
      stepContent = `
        <div class="step-kicker">${tr('Step 4 of 4 · Calm Recap')}</div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)}</h1>
        <ul class="recap-list">
          ${lesson.recap
            .map(
              (line) => `
            <li class="recap-item">
              <span class="recap-check" aria-hidden="true">${ICONS.check}</span>
              <span>${escapeHtml(line)}</span>
            </li>
          `
            )
            .join('')}
        </ul>
        ${isCompleted ? renderFeedback('', tr('Lesson completed. Your progress is saved in this browser.')) : ''}
      `;
    }

    const backBtn =
      state.step > 0
        ? `<button type="button" class="btn btn-secondary" id="prevStepBtn">${ICONS.arrowLeft} ${tr('Back')}</button>`
        : `<button type="button" class="btn btn-secondary" id="backHomeBtn">${ICONS.arrowLeft} ${tr('Home')}</button>`;

    let forwardBtn = '';
    if (state.step < 2) {
      forwardBtn = `<button type="button" class="btn btn-primary" id="nextStepBtn">${tr('Next')} ${ICONS.arrowRight}</button>`;
    } else if (state.step === 2) {
      const canContinue = canOpenRecap();
      forwardBtn = `<button type="button" class="btn btn-primary" id="nextStepBtn" ${canContinue ? '' : 'disabled'}>${tr('Continue to recap')} ${ICONS.arrowRight}</button>`;
    } else if (state.step === 3) {
      if (!isCompleted) {
        forwardBtn = `<button type="button" class="btn btn-primary" id="completeLessonBtn">${tr('Complete Lesson')} ${ICONS.check}</button>`;
      } else if (nextLessonId) {
        forwardBtn = `<button type="button" class="btn btn-primary" id="nextLessonBtn">${tr('Next lesson')} ${ICONS.arrowRight}</button>`;
      } else {
        forwardBtn = `<button type="button" class="btn btn-primary" id="backHomeBtnFinish">${tr('Back to home')}</button>`;
      }
    }

    root.innerHTML = `
      <section>
        <div class="lesson-topbar">
          <button type="button" class="btn btn-ghost" id="topBackHomeBtn">
            ${ICONS.arrowLeft}
            ${tr('All tracks')}
          </button>
          <span class="lesson-meta-label tabular">${escapeHtml(lesson.trackTitle)} · ${tr('Lesson {id}', { id: escapeHtml(lesson.id) })}</span>
        </div>

        <article class="lesson-card">
          ${stepContent}
          <div class="lesson-nav">
            ${backBtn}
            ${forwardBtn}
          </div>
        </article>

        <nav class="stepper" aria-label="${tr('Lesson steps')}">
          ${stepLabels
            .map((label, idx) => {
              const cls = idx === state.step ? 'active' : idx < state.step ? 'done' : '';
              return `
                <button type="button" class="step-pill ${cls}" data-step-idx="${idx}" ${idx === state.step ? 'aria-current="step"' : ''} ${idx === 3 && !canOpenRecap() ? 'disabled' : ''}>
                  <span>${idx + 1}. ${label}</span>
                  <span class="step-bar"></span>
                </button>
              `;
            })
            .join('')}
        </nav>
      </section>
    `;

    bindLessonEvents(lesson, nextLessonId);
  }

  /**
   * Redraws the practice after a press, and keeps the keyboard where it was. When that button is gone,
   * the next thing to press gets the focus.
   */
  function updatePractice() {
    const active = document.activeElement;
    const data = active && [...active.attributes].find((attribute) => attribute.name.startsWith('data-'));
    const same = active?.id ? `#${active.id}` : data && `[${data.name}="${CSS.escape(data.value)}"]`;
    renderLesson();
    const next =
      (same && root.querySelector(`${same}:not(:disabled)`)) ||
      (!state.practice.done && root.querySelector('#practiceArea button:not(:disabled)')) ||
      document.getElementById('nextStepBtn');
    next.focus({ preventScroll: true });
    next.scrollIntoView({ block: 'nearest' });
    const said = root.querySelector('.feedback-box, .moment-box')?.innerText.trim() || '';
    if (liveStatus.textContent !== said) liveStatus.textContent = said;
  }

  function bindLessonEvents(lesson, nextLessonId) {
    const topBack = document.getElementById('topBackHomeBtn');
    if (topBack) topBack.addEventListener('click', goHome);

    const backHome = document.getElementById('backHomeBtn');
    if (backHome) backHome.addEventListener('click', goHome);

    const backHomeFinish = document.getElementById('backHomeBtnFinish');
    if (backHomeFinish) backHomeFinish.addEventListener('click', goHome);

    const prevBtn = document.getElementById('prevStepBtn');
    if (prevBtn) prevBtn.addEventListener('click', () => goToStep(state.step - 1));

    const nextBtn = document.getElementById('nextStepBtn');
    if (nextBtn) nextBtn.addEventListener('click', () => goToStep(state.step + 1));

    const completeBtn = document.getElementById('completeLessonBtn');
    if (completeBtn) {
      completeBtn.addEventListener('click', () => {
        if (!state.progress.completedLessonIds.includes(lesson.id)) {
          state.progress.completedLessonIds.push(lesson.id);
          saveProgress();
          syncChrome();
        }
        renderLesson();
      });
    }

    const nextLessonBtn = document.getElementById('nextLessonBtn');
    if (nextLessonBtn && nextLessonId) {
      nextLessonBtn.addEventListener('click', () => openLesson(nextLessonId));
    }

    root.querySelectorAll('[data-step-idx]').forEach((btn) => {
      btn.addEventListener('click', () => goToStep(Number(btn.dataset.stepIdx)));
    });

    root.querySelectorAll('[data-speak-text]').forEach((btn) => {
      btn.addEventListener('click', () => speak(btn.dataset.speakText));
    });

    // Practice-specific bindings
    const p = state.practice;
    const cfg = lesson.practiceConfig;

    if (lesson.practiceType === 'mock-upi-payment') {
      const checkNameBtn = document.getElementById('checkNameBtn');
      if (checkNameBtn) {
        checkNameBtn.addEventListener('click', () => {
          p.phase = 'moment';
          updatePractice();
        });
      }
      const momentDoneBtn = document.getElementById('momentDoneBtn');
      if (momentDoneBtn) {
        momentDoneBtn.addEventListener('click', () => {
          p.phase = 'pin';
          updatePractice();
        });
      }

      root.querySelectorAll('[data-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const key = btn.dataset.key;
          if (key === 'clear') {
            p.pin = '';
          } else if (key === 'pay' && p.pin.length === 4) {
            p.phase = 'done';
            p.done = true;
          } else if (/^\d$/.test(key) && p.pin.length < 4) {
            p.pin += key;
          }
          updatePractice();
        });
      });
    }

    if (lesson.practiceType === 'sorting') {
      root.querySelectorAll('[data-sort-choice]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.sortChoice;
          const item = cfg.items[p.index];
          if (choice === item.correct) {
            p.coach = '';
            if (p.index + 1 < cfg.items.length) {
              p.index += 1;
              p.feedbackOk = tr('Good choice. Here is the next scenario.');
            } else {
              p.feedbackOk = '';
              p.done = true;
            }
          } else {
            p.feedbackOk = '';
            p.coach = item.coachText;
          }
          updatePractice();
        });
      });
    }

    if (lesson.practiceType === 'status-choice') {
      root.querySelectorAll('[data-status-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const step = cfg.steps[p.index];
          const opt = step.options.find((o) => o.id === btn.dataset.statusOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = '';
            if (p.index + 1 < cfg.steps.length) {
              p.index += 1;
              p.feedbackOk = tr('Calm choice. Now look at the next screen.');
            } else {
              p.feedbackOk = '';
              p.done = true;
            }
          } else {
            p.feedbackOk = '';
            p.coach = opt.coachText;
          }
          updatePractice();
        });
      });
    }

    if (lesson.practiceType === 'history-verify') {
      root.querySelectorAll('[data-history-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          p.tab = btn.dataset.historyTab;
          if (p.tab === 'history') p.visitedHistory = true;
          updatePractice();
        });
      });
      root.querySelectorAll('[data-history-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const opt = cfg.options.find((o) => o.id === btn.dataset.historyOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = '';
            p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          updatePractice();
        });
      });
    }

    if (lesson.practiceType === 'safe-or-stop') {
      root.querySelectorAll('[data-scam-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const opt = cfg.options.find((o) => o.id === btn.dataset.scamOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = '';
            p.mainDone = true;
            if (p.followUpDone) p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          updatePractice();
        });
      });
      root.querySelectorAll('[data-followup-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const opt = cfg.followUpQuestion.options.find((o) => o.id === btn.dataset.followupOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = '';
            p.followUpDone = true;
            p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          updatePractice();
        });
      });
    }

    if (lesson.practiceType === 'escape-script') {
      const endCallBtn = document.getElementById('endCallBtn');
      if (endCallBtn) {
        endCallBtn.addEventListener('click', () => {
          p.endedCall = true;
          p.done = true;
          updatePractice();
        });
      }
      root.querySelectorAll('[data-copy-script]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const script = cfg.scripts.find((s) => s.id === btn.dataset.copyScript);
          if (!script) return;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(script.text).catch(() => {});
          }
          p.copiedId = script.id;
          updatePractice();
        });
      });
    }

    if (lesson.practiceType === 'ordered-checklist') {
      root.querySelectorAll('[data-check-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const step = cfg.steps.find((s) => s.id === btn.dataset.checkStep);
          if (!step) return;
          const expectedOrder = p.selectedIds.length + 1;
          if (step.order === expectedOrder) {
            p.coach = '';
            p.selectedIds.push(step.id);
            if (p.selectedIds.length === cfg.steps.length) {
              p.done = true;
            }
          } else {
            const nextStep = cfg.steps.find((s) => s.order === expectedOrder);
            p.coach = tr('Pause—step {n} comes next: "{label}" Try tapping that one.', {
              n: expectedOrder,
              label: nextStep.label
            });
          }
          updatePractice();
        });
      });
    }

    if (lesson.practiceType === 'recovery-scam') {
      root.querySelectorAll('[data-recovery-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const opt = cfg.options.find((o) => o.id === btn.dataset.recoveryOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = '';
            p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          updatePractice();
        });
      });
    }
  }

  function render() {
    syncChrome();
    if (state.view === 'home') {
      renderHome();
    } else {
      renderLesson();
    }
  }

  // Global controls
  brandHomeBtn.addEventListener('click', goHome);

  readAloudToggle.addEventListener('click', () => {
    state.progress.readAloudEnabled = !state.progress.readAloudEnabled;
    saveProgress();
    syncChrome();
    if (state.progress.readAloudEnabled) {
      speak(getCurrentScreenText());
    } else {
      stopSpeaking();
    }
  });

  if (resetProgressBtn && resetConfirm && resetCancelBtn && resetConfirmBtn && resetStatus) {
    resetProgressBtn.addEventListener('click', () => {
      resetStatus.hidden = true;
      resetProgressBtn.hidden = true;
      resetConfirm.hidden = false;
      resetCancelBtn.focus();
    });

    resetCancelBtn.addEventListener('click', () => {
      resetConfirm.hidden = true;
      resetProgressBtn.hidden = false;
      resetProgressBtn.focus();
    });

    resetConfirmBtn.addEventListener('click', () => {
      stopSpeaking();
      state.progress.completedLessonIds = [];
      saveProgress();
      resetConfirm.hidden = true;
      resetProgressBtn.hidden = false;
      resetStatus.textContent = tr('Progress reset to 0 of {total} lessons.', { total: TOTAL_LESSONS });
      resetStatus.hidden = false;
      if (state.view === 'lesson' && state.activeLessonId) {
        const lesson = getLessonById(state.activeLessonId);
        resetPracticeState(lesson);
        state.step = 0;
      }
      render();
      root.focus();
    });
  }

  // Language
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-tr]').forEach((el) => {
    el.textContent = tr(el.textContent.trim());
  });
  document.querySelectorAll('[data-tr-label]').forEach((el) => {
    el.setAttribute('aria-label', tr(el.getAttribute('aria-label')));
  });
  document.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang));
    btn.addEventListener('click', async () => {
      if (btn.dataset.lang === lang) return;
      stopSpeaking();
      settings.language = btn.dataset.lang;
      await SugamStorage.saveSettings(settings);
      location.reload();
    });
  });
  window.addEventListener('pagehide', stopSpeaking);

  // Boot
  render();
})();
