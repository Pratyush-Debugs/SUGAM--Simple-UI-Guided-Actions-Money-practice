/**
 * SUGAM - Numbers Helper (5.6)
 * Methods are mixed into SugamEngine by content/content.js, so `this` is the engine.
 *
 * Capabilities:
 * 1. Spells out Indian currency amounts in plain words (e.g. ₹1,50,000 -> 1 lakh 50 thousand rupees).
 *    Amounts written with a unit word (₹5 million) are converted to Indian units; amounts already in
 *    Indian units (₹1,457 crore) are left alone. The wording rules live in shared/number-words.js.
 * 2. Works both when currency symbol (₹, Rs.) is in the same text node or a preceding element (common in e-commerce).
 * 3. Chunks long digit sequences (10-digit phone, 12-digit Aadhaar/account, 16-digit cards) with readable spaces.
 * 4. Supports English, Hindi, and Odia vocabulary for Indian numbering units (crore, lakh, thousand, rupees).
 * 5. Strict Non-Negotiable: Never touches sensitive fields (PINs, passwords, OTPs, CVV).
 * 6. 100% Lossless Teardown with ZERO DOM residue.
 */

globalThis.SugamFeatures = globalThis.SugamFeatures || {};

SugamFeatures.numbersHelper = {
  setupNumbersHelper(options = {}) {
    this.teardownNumbersHelper();
    this.numbersRecords = [];

    const showWords = options.showWords !== false;
    const chunkDigits = options.chunkDigits !== false;

    if (!showWords && !chunkDigits) return;

    // Elements that must NEVER have numbers modified
    const skipSelector =
      'nav, header, footer, script, style, textarea, input, select, option, code, pre, svg, [role="button"], button, [contenteditable="true"], #sugam-root, .sugam-number-helper-wrapper';

    const lang = this.settings?.language || 'en';

    const candidates = document.querySelectorAll(
      'p, li, td, th, h1, h2, h3, h4, h5, h6, span, div, b, strong, em, dt, dd'
    );

    const doc = document;

    candidates.forEach((el) => {
      if (el.closest(skipSelector)) return;

      for (const node of Array.from(el.childNodes)) {
        if (node.nodeType !== 3 /* Node.TEXT_NODE */) continue;
        const text = node.nodeValue;
        if (!text || !/\d/.test(text)) continue;

        // A currency sign in the previous element (<span>₹</span><span>1,50,000</span>), and any
        // unit word in the next one (<span>5</span><span>million</span>).
        let prev = node.previousSibling;
        while (prev && prev.nodeType === 3 && !prev.nodeValue.trim()) {
          prev = prev.previousSibling;
        }
        const currencyBefore = !!prev && SugamNumberWords.CURRENCY_BEFORE.test((prev.textContent || '').trim());
        const next = node.nextSibling || node.parentElement?.nextSibling;
        const tail = next ? (next.textContent || '').slice(0, 24) : '';

        const result = SugamNumberWords.annotate(text, { lang, showWords, chunkDigits, currencyBefore, tail });
        const transformedText = result.text;

        if (result.changed) {
          const wrapper = doc.createElement('span');
          wrapper.className = 'sugam-number-helper-wrapper';
          wrapper.textContent = transformedText;
          node.replaceWith(wrapper);
          this.numbersRecords.push({ wrapper, original: node });
        }
      }
    });
  },

  teardownNumbersHelper() {
    if (this.numbersRecords && this.numbersRecords.length > 0) {
      for (const record of this.numbersRecords) {
        if (record.wrapper && record.wrapper.parentNode) {
          record.wrapper.replaceWith(record.original);
        }
      }
    }
    this.numbersRecords = [];
  }
};
