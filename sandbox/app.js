/* SUGAM — SafePay Trainer
 * Reusable 4-screen lesson player driven by data/lessons.js (window.SUGAM_DATA)
 * Zero external dependencies · localStorage persistence · Web Speech Read-Aloud
 */

(function () {
  "use strict";

  const STORAGE_KEY = "sugam_safepay_progress_v1";
  const DATA = window.SUGAM_DATA;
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
    view: "home", // "home" | "lesson"
    activeLessonId: null,
    step: 0, // 0: Golden Rule, 1: Example, 2: Practice, 3: Recap
    expandedTracks: { "track-1": false, "track-2": false, "track-3": false },
    progress: loadProgress(),
    practice: {},
    pauseTimer: null
  };

  const root = document.getElementById("appRoot");
  const globalProgressText = document.getElementById("globalProgressText");
  const globalProgressFill = document.getElementById("globalProgressFill");
  const globalProgressBarWrap = document.getElementById("globalProgressBarWrap");
  const readAloudToggle = document.getElementById("readAloudToggle");
  const brandHomeBtn = document.getElementById("brandHomeBtn");
  const resetProgressBtn = document.getElementById("resetProgressBtn");
  const resetConfirm = document.getElementById("resetConfirm");
  const resetCancelBtn = document.getElementById("resetCancelBtn");
  const resetConfirmBtn = document.getElementById("resetConfirmBtn");
  const resetStatus = document.getElementById("resetStatus");

  function clearPauseTimer() {
    if (state.pauseTimer) {
      clearInterval(state.pauseTimer);
      state.pauseTimer = null;
    }
  }

  function stopSpeaking() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }

  function getPreferredVoice() {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (!voices.length) return null;
    return (
      voices.find((v) => v.lang && v.lang.toLowerCase() === "en-in") ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en-in")) ||
      voices.find((v) => v.lang && v.lang.toLowerCase() === "en-gb") ||
      voices.find((v) => v.lang && v.lang.toLowerCase() === "en-us") ||
      voices.find((v) => v.lang && v.lang.toLowerCase().startsWith("en")) ||
      voices[0]
    );
  }

  function speak(text) {
    if (!("speechSynthesis" in window) || !text) return;
    try {
      stopSpeaking();
      const synth = window.speechSynthesis;
      if (synth.paused) synth.resume();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 0.94;
      utter.pitch = 1.0;
      const voice = getPreferredVoice();
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      } else {
        utter.lang = "en-US";
      }
      synth.speak(utter);
    } catch {
      // Ignore speech errors in restricted environments
    }
  }

  function getCurrentScreenText() {
    if (state.view === "home") {
      return "SUGAM SafePay Trainer. Calm practice for safe UPI payments. Short, zero-stress lessons designed for everyday muscle memory. Core routine: Pause, Verify, Act. Choose Track 1: Safe UPI Payments, Track 2: Potential Scams, or Track 3: If You Get Scammed.";
    }
    const lesson = getLessonById(state.activeLessonId);
    if (!lesson) return "";
    if (state.step === 0) return `${lesson.title}. Golden rule: ${lesson.goldenRule}`;
    if (state.step === 1) return `${lesson.title}. Example: ${lesson.exampleText}`;
    if (state.step === 2) return `${lesson.title}. Practice: ${lesson.practiceConfig.prompt}`;
    return `${lesson.title}. Recap. ${lesson.recap.join(" ")}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function syncChrome() {
    const completedCount = state.progress.completedLessonIds.filter((id) =>
      ALL_LESSONS.some((l) => l.id === id)
    ).length;
    const pct = Math.round((completedCount / TOTAL_LESSONS) * 100);
    globalProgressText.textContent = `${completedCount} of ${TOTAL_LESSONS} Lessons Completed`;
    globalProgressFill.style.width = `${pct}%`;
    globalProgressBarWrap.setAttribute("aria-valuenow", String(completedCount));

    readAloudToggle.setAttribute("aria-pressed", String(state.progress.readAloudEnabled));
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
    clearPauseTimer();
    if (lesson.practiceType === "mock-upi-payment") {
      state.practice = {
        phase: "verify", // verify | pausing | pin | done
        secondsLeft: lesson.practiceConfig.requirePauseSeconds || 3,
        pin: "",
        coach: ""
      };
    } else if (lesson.practiceType === "sorting") {
      state.practice = { index: 0, coach: "", feedbackOk: "", done: false };
    } else if (lesson.practiceType === "status-choice") {
      state.practice = { index: 0, coach: "", feedbackOk: "", done: false };
    } else if (lesson.practiceType === "history-verify") {
      state.practice = { tab: "home", visitedHistory: false, coach: "", done: false };
    } else if (lesson.practiceType === "safe-or-stop") {
      state.practice = { mainDone: false, followUpDone: !lesson.practiceConfig.followUpQuestion, coach: "", done: false };
    } else if (lesson.practiceType === "escape-script") {
      state.practice = { endedCall: false, copiedId: "", done: false };
    } else if (lesson.practiceType === "ordered-checklist") {
      const steps = lesson.practiceConfig.steps;
      // Stable gentle scramble so order requires calm reading
      const displayOrder = [steps[2], steps[0], steps[3], steps[1]];
      state.practice = { selectedIds: [], displayOrder, coach: "", done: false };
    } else if (lesson.practiceType === "recovery-scam") {
      state.practice = { coach: "", done: false };
    } else {
      state.practice = { done: true };
    }
  }

  function goHome() {
    clearPauseTimer();
    stopSpeaking();
    state.view = "home";
    state.activeLessonId = null;
    render();
    root.focus();
  }

  function openLesson(lessonId) {
    clearPauseTimer();
    stopSpeaking();
    const lesson = getLessonById(lessonId);
    state.view = "lesson";
    state.activeLessonId = lesson.id;
    state.step = 0;
    resetPracticeState(lesson);
    render();
    if (state.progress.readAloudEnabled) {
      speak(`${lesson.title}. Golden rule: ${lesson.goldenRule}`);
    }
    root.focus();
  }

  function goToStep(stepIdx) {
    clearPauseTimer();
    stopSpeaking();
    state.step = stepIdx;
    render();
    const lesson = getLessonById(state.activeLessonId);
    if (state.progress.readAloudEnabled) {
      if (stepIdx === 0) speak(lesson.goldenRule);
      if (stepIdx === 1) speak(lesson.exampleText);
      if (stepIdx === 2) speak(lesson.practiceConfig.prompt);
      if (stepIdx === 3) speak("Recap. " + lesson.recap.join(" "));
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderHome() {
    const trackCards = DATA.tracks.map((track, idx) => {
      const doneInTrack = track.lessons.filter((l) =>
        state.progress.completedLessonIds.includes(l.id)
      ).length;
      const totalInTrack = track.lessons.length;
      const pct = Math.round((doneInTrack / totalInTrack) * 100);
      const nextLesson =
        track.lessons.find((l) => !state.progress.completedLessonIds.includes(l.id)) ||
        track.lessons[0];
      const ctaLabel =
        doneInTrack === 0
          ? "Start track"
          : doneInTrack === totalInTrack
          ? "Review track"
          : "Continue";
      const isExpanded = Boolean(state.expandedTracks[track.id]);

      const lessonRows = track.lessons
        .map((lesson) => {
          const isDone = state.progress.completedLessonIds.includes(lesson.id);
          return `
            <button type="button" class="lesson-row" data-open-lesson="${escapeHtml(lesson.id)}">
              <span class="lesson-row-left">
                <span class="lesson-status-dot ${isDone ? "done" : ""}" aria-hidden="true">${isDone ? ICONS.check : ""}</span>
                <span class="lesson-id tabular">${escapeHtml(lesson.id)}</span>
                <span>${escapeHtml(lesson.title)}</span>
              </span>
              <span class="lesson-meta-label">${isDone ? "Completed" : "Open"}</span>
            </button>
          `;
        })
        .join("");

      return `
        <article class="track-card">
          <div class="track-top">
            <div>
              <div class="track-kicker">Track ${idx + 1}</div>
              <h2 class="track-title">${escapeHtml(track.title)}</h2>
            </div>
            <div class="track-counter tabular">${doneInTrack} / ${totalInTrack} completed</div>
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
              ${isExpanded ? "Hide lessons" : `View ${totalInTrack} lessons`}
              ${isExpanded ? ICONS.chevronUp : ICONS.chevronDown}
            </button>
          </div>
          <div class="lesson-list" ${isExpanded ? "" : "hidden"}>
            ${lessonRows}
          </div>
        </article>
      `;
    }).join("");

    root.innerHTML = `
      <section class="view-enter">
        <div class="home-header">
          <h1 class="home-title">SafePay Trainer</h1>
          <p class="home-intro">Short lessons for practicing safe payments, spotting scams, and knowing what to do next.</p>
          <div class="routine-strip">
            ${ICONS.shield}
            <span>Pause, Verify, Act</span>
          </div>
        </div>
        <div class="track-list">
          ${trackCards}
        </div>
      </section>
    `;

    root.querySelectorAll("[data-open-lesson]").forEach((btn) => {
      btn.addEventListener("click", () => openLesson(btn.dataset.openLesson));
    });
    root.querySelectorAll("[data-toggle-track]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.toggleTrack;
        state.expandedTracks[id] = !state.expandedTracks[id];
        renderHome();
      });
    });
  }

  function renderExampleMock(lesson) {
    const mock = lesson.exampleMock;
    if (!mock) return "";

    if (mock.kind === "payment-preview") {
      return `
        <div class="phone-frame" aria-label="Mock phone preview">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Pay via UPI</span>
              <span>Practice</span>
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

    if (mock.kind === "two-way-compare") {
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

    if (mock.kind === "status-compare") {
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

    if (mock.kind === "history-preview") {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${escapeHtml(mock.heading)}</span>
              <span>History</span>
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
                .join("")}
            </div>
          </div>
        </div>
      `;
    }

    if (mock.kind === "collect-preview") {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Incoming request</span>
              <span>Unverified</span>
            </div>
            <div class="phone-badge">Collect request</div>
            <div class="phone-merchant">${escapeHtml(mock.sender)}</div>
            <div class="phone-amount">₹${escapeHtml(mock.amount)}</div>
            <div class="phone-message-box">${escapeHtml(mock.note)}</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === "call-preview") {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Incoming call</span>
              <span>Unverified</span>
            </div>
            <div class="phone-merchant">${escapeHtml(mock.caller)}</div>
            <div class="phone-message-box">"${escapeHtml(mock.script)}"</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === "chat-preview" || mock.kind === "recovery-preview") {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Message</span>
              <span>Unverified</span>
            </div>
            <div class="phone-merchant">${escapeHtml(mock.sender)}</div>
            <div class="phone-message-box">"${escapeHtml(mock.message)}"</div>
            ${mock.portalNote ? `<div class="status-box success"><p class="phone-note">${escapeHtml(mock.portalNote)}</p></div>` : ""}
          </div>
        </div>
      `;
    }

    if (mock.kind === "screenshot-preview") {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Chat image</span>
              <span>Screenshot</span>
            </div>
            <div class="phone-badge">${escapeHtml(mock.sender)}</div>
            <div class="status-box pending">
              <div class="status-title">Claimed: ${escapeHtml(mock.claimedAmount)}</div>
              <p class="phone-note">Always verify inside your own bank app.</p>
            </div>
            <div class="phone-message-box">"${escapeHtml(mock.note)}"</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === "popup-preview") {
      return `
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Pop-up alert</span>
              <span>Offer</span>
            </div>
            <div class="phone-merchant">${escapeHtml(mock.title)}</div>
            <div class="phone-message-box">${escapeHtml(mock.note)}</div>
          </div>
        </div>
      `;
    }

    if (mock.kind === "script-preview") {
      return `
        <div class="script-card">
          <div class="step-kicker">Calm refusal script</div>
          <div class="script-text">"${escapeHtml(mock.script)}"</div>
        </div>
      `;
    }

    if (mock.kind === "checklist-preview") {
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
            .join("")}
        </div>
      `;
    }

    return "";
  }

  function renderFeedback(coachText, safeText) {
    if (coachText) {
      return `
        <div class="feedback-box coach" role="status">
          ${ICONS.info}
          <div>${escapeHtml(coachText)}</div>
        </div>
      `;
    }
    if (safeText) {
      return `
        <div class="feedback-box safe" role="status">
          ${ICONS.check}
          <div>${escapeHtml(safeText)}</div>
        </div>
      `;
    }
    return "";
  }

  function renderPracticeBody(lesson) {
    const cfg = lesson.practiceConfig;
    const p = state.practice;

    // 1.1 Mock UPI Payment with mandatory 3-second pause
    if (lesson.practiceType === "mock-upi-payment") {
      let inner = "";
      if (p.phase === "verify") {
        inner = `
          <div class="phone-message-box">Confirm the receiver is <strong>${escapeHtml(cfg.merchantName)}</strong> and the amount is <strong>₹${escapeHtml(cfg.amount)}</strong>.</div>
          <button type="button" class="btn btn-primary btn-large" id="startPauseBtn">Check Name and Amount</button>
        `;
      } else if (p.phase === "pausing") {
        const donePct = Math.round(
          (((cfg.requirePauseSeconds || 3) - p.secondsLeft) / (cfg.requirePauseSeconds || 3)) * 100
        );
        inner = `
          <div class="pause-box">
            <div class="pause-label tabular">Calm pause: ${p.secondsLeft}s remaining before PIN unlocks</div>
            <div class="pause-bar-track">
              <div class="pause-bar-fill" style="width:${donePct}%"></div>
            </div>
          </div>
          <div class="phone-note">Breathe slowly and double-check the name above.</div>
        `;
      } else if (p.phase === "pin") {
        const dots = [0, 1, 2, 3]
          .map((i) => `<span class="pin-dot ${i < p.pin.length ? "filled" : ""}"></span>`)
          .join("");
        const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "Clear", "0", "Pay"];
        inner = `
          <div class="phone-badge">Practice PIN (any 4 digits)</div>
          <div class="pin-dots" aria-label="${p.pin.length} of 4 digits entered">${dots}</div>
          <div class="keypad">
            ${keys
              .map((k) => {
                if (k === "Clear") return `<button type="button" class="key-btn" data-key="clear">Clear</button>`;
                if (k === "Pay") return `<button type="button" class="key-btn confirm" data-key="pay" ${p.pin.length < 4 ? "disabled" : ""}>Pay</button>`;
                return `<button type="button" class="key-btn tabular" data-key="${k}">${k}</button>`;
              })
              .join("")}
          </div>
        `;
      } else if (p.phase === "done") {
        inner = `
          <div class="status-box success">
            <div class="status-title">Practice payment complete</div>
            <p class="phone-note">₹${escapeHtml(cfg.amount)} paid calmly to ${escapeHtml(cfg.merchantName)} after checking and pausing.</p>
          </div>
        `;
      }

      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Pay via UPI</span>
              <span>Practice</span>
            </div>
            <div>
              <div class="phone-merchant">${escapeHtml(cfg.merchantName)}</div>
              <div class="phone-upi">${escapeHtml(cfg.upiId)}</div>
            </div>
            <div class="phone-amount">₹${escapeHtml(cfg.amount)}</div>
            ${inner}
          </div>
        </div>
        ${p.done ? renderFeedback("", "Nice work. You followed the exact 4-step routine without rushing.") : ""}
      `;
    }

    // 1.2 Sorting
    if (lesson.practiceType === "sorting") {
      if (p.done) {
        return `
          <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
          ${renderFeedback("", "All 4 scenarios sorted calmly. Sending money needs a PIN. Receiving money never does.")}
        `;
      }
      const item = cfg.items[p.index];
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="sorting-card">
          <div class="sorting-progress tabular">Scenario ${p.index + 1} of ${cfg.items.length}</div>
          <div class="sorting-scenario">${escapeHtml(item.scenario)}</div>
          <div class="sorting-amount tabular">${escapeHtml(item.amountText)}</div>
          <div class="practice-options-row">
            <button type="button" class="btn btn-primary" data-sort-choice="needs-pin">Needs PIN</button>
            <button type="button" class="btn btn-secondary" data-sort-choice="no-pin">No PIN needed</button>
          </div>
        </div>
        ${renderFeedback(p.coach, p.feedbackOk)}
      `;
    }

    // 1.3 Pending / Failed status choice
    if (lesson.practiceType === "status-choice") {
      if (p.done) {
        return `
          <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
          ${renderFeedback("", "Both screens handled calmly. Always check your history before retrying any payment.")}
        `;
      }
      const step = cfg.steps[p.index];
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span class="tabular">Screen ${p.index + 1} of ${cfg.steps.length}</span>
              <span>Practice</span>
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
            <button type="button" class="btn ${opt.isCorrect ? "btn-secondary" : "btn-secondary"}" data-status-opt="${escapeHtml(opt.id)}">
              ${escapeHtml(opt.label)}
            </button>
          `
            )
            .join("")}
        </div>
        ${renderFeedback(p.coach, p.feedbackOk)}
      `;
    }

    // 1.4 Check Your Own History
    if (lesson.practiceType === "history-verify") {
      const tabContent =
        p.tab === "home"
          ? `
            <div class="phone-message-box">${escapeHtml(cfg.claimText)}</div>
            <div class="phone-note">Tap the <strong>History</strong> tab above to verify inside your own app.</div>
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
                .join("")}
            </div>
            <div class="phone-note">Notice: ${escapeHtml(cfg.claimName)} (₹${escapeHtml(cfg.claimAmount)}) is not in your History.</div>
          `;

      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Your UPI app</span>
              <span>Practice</span>
            </div>
            <div class="phone-tabs">
              <button type="button" class="phone-tab ${p.tab === "home" ? "active" : ""}" data-history-tab="home">Home</button>
              <button type="button" class="phone-tab ${p.tab === "history" ? "active" : ""}" data-history-tab="history">History</button>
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
                .join("")}
            </div>
          </div>
        `
            : ""
        }
        ${renderFeedback(p.coach, p.done ? "Good check. You trusted your own Transaction History instead of someone else's screenshot." : "")}
      `;
    }

    // 2.1 - 2.6 Safe or Stop
    if (lesson.practiceType === "safe-or-stop") {
      const followUp = cfg.followUpQuestion;
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>${escapeHtml(cfg.badge)}</span>
              <span>Unverified</span>
            </div>
            <div class="phone-merchant">${escapeHtml(cfg.sender)}</div>
            ${cfg.amount ? `<div class="phone-amount">${escapeHtml(cfg.amount)}</div>` : ""}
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
              .join("")}
          </div>
        `
            : ""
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
                .join("")}
            </div>
          </div>
        `
            : ""
        }
        ${renderFeedback(p.coach, p.done ? "Well done. You paused, spotted the trick, and chose the safe action." : "")}
      `;
    }

    // 3.1 Escape reflex & refusal scripts
    if (lesson.practiceType === "escape-script") {
      if (!p.endedCall) {
        return `
          <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
          <div class="phone-frame">
            <div class="phone-notch"></div>
            <div class="phone-screen">
              <div class="phone-header">
                <span>Active call</span>
                <span>Unverified</span>
              </div>
              <div class="phone-merchant">${escapeHtml(cfg.caller)}</div>
              <div class="phone-message-box">"${escapeHtml(cfg.callerLine)}"</div>
              <button type="button" class="btn btn-primary btn-large" id="endCallBtn">
                ${ICONS.phoneOff}
                End call
              </button>
            </div>
          </div>
        `;
      }

      return `
        <p class="practice-prompt">The call is ended. Pick a refusal script to copy or read aloud so it feels easy to use.</p>
        ${renderFeedback("", "You ended the call calmly. Hanging up on pressure is safe, not rude.")}
        ${cfg.scripts
          .map(
            (s) => `
          <div class="script-card">
            <div class="script-text">"${escapeHtml(s.text)}"</div>
            <div class="script-actions">
              <button type="button" class="btn btn-secondary" data-copy-script="${escapeHtml(s.id)}">
                ${ICONS.copy}
                ${p.copiedId === s.id ? "Copied" : "Copy script"}
              </button>
              <button type="button" class="btn btn-ghost" data-speak-text="${escapeHtml(s.text)}">
                ${ICONS.volume}
                Read aloud
              </button>
            </div>
          </div>
        `
          )
          .join("")}
      `;
    }

    // 3.2 First-Hour Ordered Checklist
    if (lesson.practiceType === "ordered-checklist") {
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="checklist-pool">
          ${p.displayOrder
            .map((step) => {
              const selectedIdx = p.selectedIds.indexOf(step.id);
              const isSelected = selectedIdx !== -1;
              return `
                <button type="button" class="check-option ${isSelected ? "selected" : ""}" data-check-step="${escapeHtml(step.id)}" ${isSelected ? "disabled" : ""}>
                  <span class="order-badge tabular">${isSelected ? selectedIdx + 1 : "?"}</span>
                  <span>${escapeHtml(step.label)}</span>
                </button>
              `;
            })
            .join("")}
        </div>
        ${renderFeedback(p.coach, p.done ? "Checklist complete. Keep this calm order in mind—it is the scammer's fault, never yours." : "")}
      `;
    }

    // 3.3 Recovery scam & official portals
    if (lesson.practiceType === "recovery-scam") {
      return `
        <p class="practice-prompt">${escapeHtml(cfg.prompt)}</p>
        <div class="phone-frame">
          <div class="phone-notch"></div>
          <div class="phone-screen">
            <div class="phone-header">
              <span>Follow-up message</span>
              <span>Unverified</span>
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
              .join("")}
          </div>
        `
            : ""
        }
        ${renderFeedback(p.coach, p.done ? "Blocked calmly. Real cybercrime help in India is always free." : "")}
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
            .join("")}
        </div>
      `;
    }

    return "";
  }

  function renderLesson() {
    const lesson = getLessonById(state.activeLessonId);
    const stepLabels = ["Rule", "Example", "Practice", "Recap"];
    const isCompleted = state.progress.completedLessonIds.includes(lesson.id);
    const nextLessonId = getNextLessonId(lesson.id);

    let stepContent = "";

    if (state.step === 0) {
      stepContent = `
        <div class="step-kicker">Step 1 of 4 · The Golden Rule</div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)}</h1>
        <div class="golden-rule-box">
          <p class="golden-rule-text">${escapeHtml(lesson.goldenRule)}</p>
          <div class="speak-row">
            <button type="button" class="btn btn-secondary" data-speak-text="${escapeHtml(lesson.goldenRule)}">
              ${ICONS.volume}
              Read rule aloud
            </button>
          </div>
        </div>
      `;
    } else if (state.step === 1) {
      stepContent = `
        <div class="step-kicker">Step 2 of 4 · The Example</div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)}</h1>
        <p class="example-text">${escapeHtml(lesson.exampleText)}</p>
        ${renderExampleMock(lesson)}
      `;
    } else if (state.step === 2) {
      stepContent = `
        <div class="step-kicker">Step 3 of 4 · Interactive Practice</div>
        <h1 class="lesson-title">${escapeHtml(lesson.title)}</h1>
        ${renderPracticeBody(lesson)}
      `;
    } else if (state.step === 3) {
      stepContent = `
        <div class="step-kicker">Step 4 of 4 · Calm Recap</div>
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
            .join("")}
        </ul>
        ${
          isCompleted
            ? renderFeedback("", "Lesson completed. Your progress is saved in this browser.")
            : ""
        }
      `;
    }

    const backBtn =
      state.step > 0
        ? `<button type="button" class="btn btn-secondary" id="prevStepBtn">${ICONS.arrowLeft} Back</button>`
        : `<button type="button" class="btn btn-secondary" id="backHomeBtn">${ICONS.arrowLeft} Home</button>`;

    let forwardBtn = "";
    if (state.step < 2) {
      forwardBtn = `<button type="button" class="btn btn-primary" id="nextStepBtn">Next ${ICONS.arrowRight}</button>`;
    } else if (state.step === 2) {
      const canContinue = Boolean(state.practice.done);
      forwardBtn = `<button type="button" class="btn btn-primary" id="nextStepBtn" ${canContinue ? "" : "disabled"}>Continue to recap ${ICONS.arrowRight}</button>`;
    } else if (state.step === 3) {
      if (!isCompleted) {
        forwardBtn = `<button type="button" class="btn btn-primary" id="completeLessonBtn">Complete Lesson ${ICONS.check}</button>`;
      } else if (nextLessonId) {
        forwardBtn = `<button type="button" class="btn btn-primary" id="nextLessonBtn">Next lesson ${ICONS.arrowRight}</button>`;
      } else {
        forwardBtn = `<button type="button" class="btn btn-primary" id="backHomeBtnFinish">Back to home</button>`;
      }
    }

    root.innerHTML = `
      <section class="view-enter">
        <div class="lesson-topbar">
          <button type="button" class="btn btn-ghost" id="topBackHomeBtn">
            ${ICONS.arrowLeft}
            All tracks
          </button>
          <span class="lesson-meta-label tabular">${escapeHtml(lesson.trackTitle)} · Lesson ${escapeHtml(lesson.id)}</span>
        </div>

        <article class="lesson-card">
          ${stepContent}
          <div class="lesson-nav">
            ${backBtn}
            ${forwardBtn}
          </div>
        </article>

        <nav class="stepper" aria-label="Lesson steps">
          ${stepLabels
            .map((label, idx) => {
              const cls = idx === state.step ? "active" : idx < state.step ? "done" : "";
              return `
                <button type="button" class="step-pill ${cls}" data-step-idx="${idx}" ${idx === state.step ? 'aria-current="step"' : ""}>
                  <span>${idx + 1}. ${label}</span>
                  <span class="step-bar"></span>
                </button>
              `;
            })
            .join("")}
        </nav>
      </section>
    `;

    bindLessonEvents(lesson, nextLessonId);
  }

  function bindLessonEvents(lesson, nextLessonId) {
    const topBack = document.getElementById("topBackHomeBtn");
    if (topBack) topBack.addEventListener("click", goHome);

    const backHome = document.getElementById("backHomeBtn");
    if (backHome) backHome.addEventListener("click", goHome);

    const backHomeFinish = document.getElementById("backHomeBtnFinish");
    if (backHomeFinish) backHomeFinish.addEventListener("click", goHome);

    const prevBtn = document.getElementById("prevStepBtn");
    if (prevBtn) prevBtn.addEventListener("click", () => goToStep(state.step - 1));

    const nextBtn = document.getElementById("nextStepBtn");
    if (nextBtn) nextBtn.addEventListener("click", () => goToStep(state.step + 1));

    const completeBtn = document.getElementById("completeLessonBtn");
    if (completeBtn) {
      completeBtn.addEventListener("click", () => {
        if (!state.progress.completedLessonIds.includes(lesson.id)) {
          state.progress.completedLessonIds.push(lesson.id);
          saveProgress();
          syncChrome();
        }
        renderLesson();
      });
    }

    const nextLessonBtn = document.getElementById("nextLessonBtn");
    if (nextLessonBtn && nextLessonId) {
      nextLessonBtn.addEventListener("click", () => openLesson(nextLessonId));
    }

    root.querySelectorAll("[data-step-idx]").forEach((btn) => {
      btn.addEventListener("click", () => goToStep(Number(btn.dataset.stepIdx)));
    });

    root.querySelectorAll("[data-speak-text]").forEach((btn) => {
      btn.addEventListener("click", () => speak(btn.dataset.speakText));
    });

    // Practice-specific bindings
    const p = state.practice;
    const cfg = lesson.practiceConfig;

    if (lesson.practiceType === "mock-upi-payment") {
      const startPauseBtn = document.getElementById("startPauseBtn");
      if (startPauseBtn) {
        startPauseBtn.addEventListener("click", () => {
          p.phase = "pausing";
          p.secondsLeft = cfg.requirePauseSeconds || 3;
          renderLesson();
          state.pauseTimer = setInterval(() => {
            p.secondsLeft -= 1;
            if (p.secondsLeft <= 0) {
              clearPauseTimer();
              p.phase = "pin";
            }
            renderLesson();
          }, 1000);
        });
      }

      root.querySelectorAll("[data-key]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.key;
          if (key === "clear") {
            p.pin = "";
          } else if (key === "pay" && p.pin.length === 4) {
            p.phase = "done";
            p.done = true;
          } else if (/^\d$/.test(key) && p.pin.length < 4) {
            p.pin += key;
          }
          renderLesson();
        });
      });
    }

    if (lesson.practiceType === "sorting") {
      root.querySelectorAll("[data-sort-choice]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const choice = btn.dataset.sortChoice;
          const item = cfg.items[p.index];
          if (choice === item.correct) {
            p.coach = "";
            if (p.index + 1 < cfg.items.length) {
              p.index += 1;
              p.feedbackOk = "Good choice. Here is the next scenario.";
            } else {
              p.feedbackOk = "";
              p.done = true;
            }
          } else {
            p.feedbackOk = "";
            p.coach = item.coachText;
          }
          renderLesson();
        });
      });
    }

    if (lesson.practiceType === "status-choice") {
      root.querySelectorAll("[data-status-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const step = cfg.steps[p.index];
          const opt = step.options.find((o) => o.id === btn.dataset.statusOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = "";
            if (p.index + 1 < cfg.steps.length) {
              p.index += 1;
              p.feedbackOk = "Calm choice. Now look at the next screen.";
            } else {
              p.feedbackOk = "";
              p.done = true;
            }
          } else {
            p.feedbackOk = "";
            p.coach = opt.coachText;
          }
          renderLesson();
        });
      });
    }

    if (lesson.practiceType === "history-verify") {
      root.querySelectorAll("[data-history-tab]").forEach((btn) => {
        btn.addEventListener("click", () => {
          p.tab = btn.dataset.historyTab;
          if (p.tab === "history") p.visitedHistory = true;
          renderLesson();
        });
      });
      root.querySelectorAll("[data-history-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const opt = cfg.options.find((o) => o.id === btn.dataset.historyOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = "";
            p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          renderLesson();
        });
      });
    }

    if (lesson.practiceType === "safe-or-stop") {
      root.querySelectorAll("[data-scam-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const opt = cfg.options.find((o) => o.id === btn.dataset.scamOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = "";
            p.mainDone = true;
            if (p.followUpDone) p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          renderLesson();
        });
      });
      root.querySelectorAll("[data-followup-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const opt = cfg.followUpQuestion.options.find((o) => o.id === btn.dataset.followupOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = "";
            p.followUpDone = true;
            p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          renderLesson();
        });
      });
    }

    if (lesson.practiceType === "escape-script") {
      const endCallBtn = document.getElementById("endCallBtn");
      if (endCallBtn) {
        endCallBtn.addEventListener("click", () => {
          p.endedCall = true;
          p.done = true;
          renderLesson();
        });
      }
      root.querySelectorAll("[data-copy-script]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const script = cfg.scripts.find((s) => s.id === btn.dataset.copyScript);
          if (!script) return;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(script.text).catch(() => {});
          }
          p.copiedId = script.id;
          renderLesson();
        });
      });
    }

    if (lesson.practiceType === "ordered-checklist") {
      root.querySelectorAll("[data-check-step]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const step = cfg.steps.find((s) => s.id === btn.dataset.checkStep);
          if (!step) return;
          const expectedOrder = p.selectedIds.length + 1;
          if (step.order === expectedOrder) {
            p.coach = "";
            p.selectedIds.push(step.id);
            if (p.selectedIds.length === cfg.steps.length) {
              p.done = true;
            }
          } else {
            const nextStep = cfg.steps.find((s) => s.order === expectedOrder);
            p.coach = `Pause—step ${expectedOrder} comes next: "${nextStep.label}" Try tapping that one.`;
          }
          renderLesson();
        });
      });
    }

    if (lesson.practiceType === "recovery-scam") {
      root.querySelectorAll("[data-recovery-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const opt = cfg.options.find((o) => o.id === btn.dataset.recoveryOpt);
          if (!opt) return;
          if (opt.isCorrect) {
            p.coach = "";
            p.done = true;
          } else {
            p.coach = opt.coachText;
          }
          renderLesson();
        });
      });
    }
  }

  function render() {
    syncChrome();
    if (state.view === "home") {
      renderHome();
    } else {
      renderLesson();
    }
  }

  // Global controls
  brandHomeBtn.addEventListener("click", goHome);

  readAloudToggle.addEventListener("click", () => {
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
    resetProgressBtn.addEventListener("click", () => {
      resetStatus.hidden = true;
      resetProgressBtn.hidden = true;
      resetConfirm.hidden = false;
      resetCancelBtn.focus();
    });

    resetCancelBtn.addEventListener("click", () => {
      resetConfirm.hidden = true;
      resetProgressBtn.hidden = false;
      resetProgressBtn.focus();
    });

    resetConfirmBtn.addEventListener("click", () => {
      clearPauseTimer();
      stopSpeaking();
      state.progress.completedLessonIds = [];
      saveProgress();
      resetConfirm.hidden = true;
      resetProgressBtn.hidden = false;
      resetStatus.textContent = `Progress reset to 0 of ${TOTAL_LESSONS} lessons.`;
      resetStatus.hidden = false;
      if (state.view === "lesson" && state.activeLessonId) {
        const lesson = getLessonById(state.activeLessonId);
        resetPracticeState(lesson);
        state.step = 0;
      }
      render();
      root.focus();
    });
  }

  // Boot
  render();
})();
