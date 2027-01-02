const js = require('@eslint/js');
const globals = require('globals');

// Files in shared/ are plain scripts that define globals for the other scripts on the same page.
const sharedGlobals = {
  SugamDom: 'readonly',
  SugamBionic: 'readonly',
  SugamTimerParse: 'readonly',
  SugamFormModel: 'readonly',
  SugamNumberWords: 'readonly',
  SugamSpeech: 'readonly',
  SugamLocalTranslate: 'readonly',
  SugamMainContent: 'readonly',
  SugamPageMap: 'readonly',
  SugamStorage: 'readonly',
  SugamSummariser: 'readonly',
  SugamI18n: 'readonly',
  PictogramMatcher: 'readonly',
  SensitiveDetector: 'readonly',
  SugamWordGlossary: 'readonly',
  SugamOfflineDict: 'readonly',
  SUGAM_DEFAULT_SETTINGS: 'readonly',
  sugamDeepMerge: 'readonly',
  SugamFeatures: 'readonly',
  SugamInjector: 'readonly',
  SugamStill: 'readonly',
  SugamCovers: 'readonly',
  SugamStillWorker: 'readonly',
  SugamVoiceWorker: 'readonly',
  SugamVoiceCommands: 'readonly',
  SugamMeaning: 'readonly',
  Vosk: 'readonly',
  // content/page-safety.js
  isPageSensitive: 'readonly',
  isFieldSensitive: 'readonly',
  esc: 'readonly',
  t: 'readonly'
};

module.exports = [
  { ignores: ['node_modules/', 'coverage/', 'dist/', 'SUGAM/extension/voice/engine/'] },
  js.configs.recommended,
  {
    files: ['SUGAM/extension/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'script',
      globals: { ...globals.browser, ...globals.webextensions, ...globals.serviceworker, ...sharedGlobals }
    },
    rules: {
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      'no-implied-eval': 'error',
      'no-eval': 'error',
      'no-new-func': 'error',
      eqeqeq: ['error', 'always', { null: 'ignore' }]
    }
  },
  {
    // Shared scripts also export for Node-based tests, and define their globals themselves.
    files: ['SUGAM/extension/shared/**/*.js'],
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-redeclare': 'off', 'no-unused-vars': 'off' }
  },
  {
    // page-safety.js defines the helpers that the other content scripts use as globals.
    files: ['page-safety', 'covers'].map((name) => `SUGAM/extension/content/${name}.js`),
    rules: { 'no-redeclare': 'off', 'no-unused-vars': 'off' }
  },
  {
    files: ['background/still-page', 'background/voice', 'voice/meaning'].map((name) => `SUGAM/extension/${name}.js`),
    languageOptions: { globals: { ...globals.node } },
    rules: { 'no-redeclare': 'off', 'no-unused-vars': 'off' }
  },
  {
    files: ['SUGAM/extension/tests/**/*.js', 'eslint.config.js', 'playwright.config.js'],
    languageOptions: { sourceType: 'commonjs', globals: { ...globals.node, ...globals.browser, chrome: 'writable' } },
    rules: { 'no-eval': 'off', 'no-new-func': 'off' }
  }
];
