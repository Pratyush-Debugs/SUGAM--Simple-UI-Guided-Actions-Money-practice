/**
 * SUGAM - What can be asked for by voice
 * The pictures on the voice card: a sign for each helper and an example of what to say. People may use any other
 * words: voice/meaning.js works out what they mean.
 */

const SugamVoiceCommands = {
  // example: [in Hindi letters, the same in English letters]
  LIST: [
    { action: 'read', icon: '🔊', example: ['पढ़कर सुनाओ', 'padhkar sunao'] },
    { action: 'easy', icon: '📝', example: ['इसे आसान करो', 'ise aasaan karo'] },
    { action: 'form', icon: '📋', example: ['फॉर्म भरने में मदद करो', 'form bharne mein madad karo'] },
    { action: 'still', icon: '✋', example: ['हिलना बंद करो', 'hilna band karo'] },
    { action: 'bigger', icon: '🔍', example: ['अक्षर बड़े करो', 'akshar bade karo'] },
    { action: 'hindi', icon: '🌐', example: ['हिंदी में दिखाओ', 'Hindi mein dikhao'] },
    { action: 'numbers', icon: '🔢', example: ['रकम शब्दों में बताओ', 'rakam shabdon mein batao'] },
    { action: 'ruler', icon: '📏', example: ['लाइन दिखाओ', 'line dikhao'] },
    { action: 'letters', icon: '🔤', example: ['अक्षर साफ करो', 'akshar saaf karo'] },
    { action: 'break', icon: '🌿', example: ['आराम चाहिए', 'aaraam chahiye'] },
    { action: 'stopReading', icon: '🔇', example: ['पढ़ना बंद करो', 'padhna band karo'] },
    { action: 'undo', icon: '↩️', example: ['पहले जैसा करो', 'pehle jaisa karo'] },
    { action: 'off', icon: '⏹️', example: ['सब बंद करो', 'sab band karo'] }
  ],

  find(action) {
    return this.LIST.find((command) => command.action === action);
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamVoiceCommands };
}
