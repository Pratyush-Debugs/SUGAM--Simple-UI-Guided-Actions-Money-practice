/**
 * SUGAM - Read Aloud (4.8)
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.readAloud = {
  /**
   * 4.8 Read Aloud (Web Speech API)
   */
  toggleReadAloud(mode = 'main') {
    if (this.isReadingAloud) {
      this.teardownReadAloud();
      return;
    }

    // "Read selection" (right-click menu) reads what is highlighted; otherwise the main text only.
    const selected = mode === 'selection' ? String(window.getSelection?.() || '').trim() : '';
    const text = selected || this.extractMainContent();
    if (!text) return;

    // Indian rupee amounts converted to words for speech
    const spokenText = text.replace(/₹\s*(\d+)/g, '$1 rupees');

    // Chrome silently stops a very long utterance after about 15 seconds, so read it in short parts.
    const parts = this.splitForSpeech(spokenText);
    const lang = document.documentElement.lang || '';
    this.isReadingAloud = true;
    parts.forEach((part, i) => {
      const utterance = new SpeechSynthesisUtterance(part);
      utterance.rate = this.settings.readAloud?.rate || 0.9;
      utterance.pitch = this.settings.readAloud?.pitch || 1.0;
      if (lang) utterance.lang = lang;
      const last = i === parts.length - 1;
      utterance.onend = () => {
        if (last) this.isReadingAloud = false;
      };
      utterance.onerror = () => {
        this.isReadingAloud = false;
      };
      window.speechSynthesis.speak(utterance);
    });
    this.announceToScreenReader('Reading aloud started');
  },

  /** Splits text into parts of about 200 characters at sentence ends. */
  splitForSpeech(text, max = 200) {
    const sentences = text.match(/[^.!?।\n]+[.!?।]*\s*|\n+/g) || [text];
    const parts = [];
    let current = '';
    for (const sentence of sentences) {
      if (current && (current + sentence).length > max) {
        parts.push(current.trim());
        current = '';
      }
      current += sentence;
    }
    if (current.trim()) parts.push(current.trim());
    return parts.length ? parts : [text];
  },

  teardownReadAloud() {
    if (window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
    }
    this.isReadingAloud = false;
  }
};
