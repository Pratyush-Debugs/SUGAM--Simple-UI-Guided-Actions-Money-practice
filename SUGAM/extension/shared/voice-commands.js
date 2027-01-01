/**
 * SUGAM - Spoken commands
 * The fixed list of things a person can ask for, and the rules that turn heard words into one of them.
 * A helper starts only when a whole phrase is heard. Anything less shows pictures to choose from.
 */

const SugamVoiceCommands = {
  // phrases: [as spoken, in Hindi letters; the same in English letters]. The first one is shown as the example.
  LIST: [
    {
      action: 'read',
      icon: '🔊',
      phrases: [
        ['पढ़कर सुनाओ', 'padhkar sunao'],
        ['यह पेज पढ़ो', 'yeh page padho'],
        ['पेज रीड करो', 'page read karo']
      ]
    },
    {
      action: 'easy',
      icon: '📝',
      phrases: [
        ['इसे आसान करो', 'ise aasaan karo'],
        ['पेज सिंपल करो', 'page simple karo'],
        ['समझ नहीं आया', 'samajh nahin aaya']
      ]
    },
    {
      action: 'form',
      icon: '📋',
      phrases: [
        ['फॉर्म भरने में मदद करो', 'form bharne mein madad karo'],
        ['फॉर्म में हेल्प करो', 'form mein help karo']
      ]
    },
    {
      action: 'still',
      icon: '✋',
      phrases: [
        ['हिलना बंद करो', 'hilna band karo'],
        ['टाइमर हटाओ', 'timer hatao'],
        ['टाइमर बंद करो', 'timer band karo']
      ]
    },
    {
      action: 'bigger',
      icon: '🔍',
      phrases: [
        ['अक्षर बड़े करो', 'akshar bade karo'],
        ['टेक्स्ट बड़ा करो', 'text bada karo']
      ]
    },
    {
      action: 'hindi',
      icon: '🌐',
      phrases: [
        ['हिंदी में दिखाओ', 'Hindi mein dikhao'],
        ['ट्रांसलेट करो', 'translate karo'],
        ['हिंदी में करो', 'Hindi mein karo']
      ]
    },
    {
      action: 'numbers',
      icon: '🔢',
      phrases: [
        ['रकम शब्दों में बताओ', 'rakam shabdon mein batao'],
        ['अमाउंट बताओ', 'amount batao']
      ]
    },
    {
      action: 'ruler',
      icon: '📏',
      phrases: [
        ['लाइन दिखाओ', 'line dikhao'],
        ['रूलर चालू करो', 'ruler chalu karo']
      ]
    },
    {
      action: 'letters',
      icon: '🔤',
      phrases: [
        ['अक्षर साफ करो', 'akshar saaf karo'],
        ['फॉन्ट बदलो', 'font badlo']
      ]
    },
    {
      action: 'break',
      icon: '🌿',
      phrases: [
        ['आराम चाहिए', 'aaraam chahiye'],
        ['ब्रेक चाहिए', 'break chahiye'],
        ['मैं थक गया', 'main thak gaya'],
        ['मैं थक गई', 'main thak gayi']
      ]
    },
    {
      action: 'stopReading',
      icon: '🔇',
      phrases: [
        ['पढ़ना बंद करो', 'padhna band karo'],
        ['रीडिंग बंद करो', 'reading band karo']
      ]
    },
    {
      action: 'undo',
      icon: '↩️',
      phrases: [
        ['पहले जैसा करो', 'pehle jaisa karo'],
        ['वापस करो', 'vaapas karo']
      ]
    },
    { action: 'off', icon: '⏹️', phrases: [['सब बंद करो', 'sab band karo']] },
    {
      // Never done by voice. These are listed so that SUGAM understands them and can say so.
      action: 'refuse',
      icon: '🚫',
      phrases: [
        ['पैसे भेजो', 'paise bhejo'],
        ['पेमेंट करो', 'payment karo'],
        ['ओटीपी भरो', 'OTP bharo'],
        ['पासवर्ड भरो', 'password bharo'],
        ['फॉर्म जमा करो', 'form jama karo']
      ]
    }
  ],

  /** The pictures shown, in order. The first four are shown at once. */
  get choices() {
    return this.LIST.filter(({ action }) => action !== 'refuse');
  },

  find(action) {
    return this.LIST.find((command) => command.action === action);
  },

  /** Every phrase the listener may hear. */
  get grammar() {
    return this.LIST.flatMap(({ phrases }) => phrases.map(([hindi]) => hindi));
  },

  /** Different spellings of the same sound are made equal. */
  plain(text) {
    return String(text)
      .normalize('NFD')
      .replace(/\u093c/g, '')
      .replace(/ँ/g, 'ं')
      .replace(/\[unk\]|[।,.?!]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  },

  /** The command for a whole phrase, else null. "Contains" is unsafe: ordinary talk has words such as "बंद". */
  actionFor(text) {
    const heard = this.plain(text);
    const isIt = ({ phrases }) => phrases.some((forms) => forms.some((form) => this.plain(form) === heard));
    return (heard && this.LIST.find(isIt)?.action) || null;
  },

  /**
   * Up to three commands that share telling words with what was heard, best first. They are only offered
   * as pictures. A word found in many commands ("बंद", "करो") tells little, so it counts for little.
   */
  near(text) {
    const wordsOf = ({ phrases }) => new Set(phrases.flatMap(([hindi]) => this.plain(hindi).split(' ')));
    const lists = this.LIST.map((command) => ({ action: command.action, words: wordsOf(command) }));
    const heard = [...new Set(this.plain(text).split(' ').filter(Boolean))];
    const scores = lists
      .map(({ action, words }) => ({
        action,
        score: heard
          .filter((word) => words.has(word))
          .reduce((sum, word) => sum + 1 / lists.filter((list) => list.words.has(word)).length, 0)
      }))
      .filter(({ action, score }) => action !== 'refuse' && score > 0.3)
      .sort((a, b) => b.score - a.score);
    return scores
      .filter(({ score }) => score >= scores[0].score / 2)
      .slice(0, 3)
      .map(({ action }) => action);
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamVoiceCommands };
}
