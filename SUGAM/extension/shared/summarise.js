/**
 * SUGAM - On-device easy-read summariser
 * Follows COGA and Easy-to-Read rules:
 * - At most 8 plain sentences
 * - Numbers and ₹ amounts kept exact and bold
 * - Never runs on sensitive pages
 * - Runs entirely on this device: no network call, no AI service
 */

const SugamSummariser = {
  /**
   * Makes an easy-read summary on the device.
   * @param {string} text - Raw article text.
   * @param {object} options - { isSensitive }
   */
  summarise(text, options = {}) {
    const { isSensitive = false } = options;

    if (isSensitive) {
      throw new Error('Summaries are switched off on sensitive pages to protect your privacy.');
    }

    if (!text || text.trim().length < 50) {
      throw new Error('The page content is too short to summarise.');
    }

    return {
      source: 'local',
      sentences: this._pickSentences(text).slice(0, 8),
      disclaimer:
        'This summary is made by an on-device helper. Check the original for money, health and legal information.'
    };
  },

  /**
   * Splits into sentences, scores them by key information (numbers, money,
   * key words, first sentence, short length) and keeps the best ones.
   */
  _pickSentences(rawText) {
    const rawSentences = rawText
      .replace(/\r?\n+/g, ' ')
      .split(/(?<=[.!?।])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 15 && s.length < 180);

    if (rawSentences.length === 0) {
      return ['This page does not have enough text to summarise.'];
    }

    const scored = rawSentences.map((sentence, index) => {
      let score = 0;
      if (index === 0) score += 3; // The first sentence is often the key one
      if (/\b(\d+|₹|rs|lakh|crore|percent|%)\b/i.test(sentence)) score += 2;
      if (/(important|notice|warning|date|step|apply|cost|fee|benefit)/i.test(sentence)) score += 1.5;
      // Prefer shorter sentences for cognitive accessibility
      if (sentence.length >= 30 && sentence.length <= 100) score += 1;
      return { sentence, score };
    });

    scored.sort((a, b) => b.score - a.score);

    // Bold numbers and amounts for clarity
    return scored.slice(0, 6).map((item) => item.sentence.replace(/(\b\d+[\d,.]*\b|₹\s*\d+[\d,.]*)/g, '**$1**'));
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamSummariser };
}
