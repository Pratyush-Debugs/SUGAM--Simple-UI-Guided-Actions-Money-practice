/**
 * SUGAM - Microphone set-up
 * Chrome shows its microphone question only on a full page, not in the popup or on the hidden listener page.
 * Once it is allowed here, the Speak button works on every page.
 */
(async () => {
  const $ = (id) => document.getElementById(id);
  const settings = await SugamStorage.getSettings();
  const microphone = await navigator.permissions.query({ name: 'microphone' });
  // The person may have changed or removed the keys in the browser.
  const { shortcut: keys } = (await chrome.commands.getAll()).find(({ name }) => name === 'speak') ?? {};
  let problem = '';
  let wasGranted = false;

  async function render() {
    SugamI18n.translatePage();
    document.querySelectorAll('[data-lang]').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === SugamI18n.currentLang));
    });
    const isAllowed = microphone.state === 'granted';
    const isEverywhere = await SugamInjector.hasAllSites();
    if (isAllowed) problem = '';
    else if (microphone.state === 'denied') problem = 'vsBlocked';
    $('ask').hidden = isAllowed;
    $('microphone-done').hidden = !isAllowed;
    $('problem').textContent = problem && SugamI18n.get(problem);
    $('btn-sites').hidden = isEverywhere;
    $('sites-done').hidden = !isEverywhere;
    // Without the microphone there is no button yet.
    $('sites-done').textContent = SugamI18n.get(isAllowed ? 'vsSitesDone' : 'vsSitesNoMicrophone');
    $('ready').textContent = isAllowed ? SugamI18n.get(isEverywhere ? 'vsReady' : 'vsReadyHere') : '';
    $('shortcut').hidden = !isAllowed || !keys;
    $('shortcut').textContent = SugamI18n.get('vsShortcut', { keys });
  }

  async function onMicrophone() {
    if (microphone.state === 'granted' && !wasGranted) {
      wasGranted = true;
      await SugamStorage.updateSettings({ voice: { enabled: true } });
      chrome.runtime.sendMessage({ action: 'VOICE_LISTENER' }).catch(() => {});
    }
    render();
  }

  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.addEventListener('click', async () => {
      SugamI18n.setLanguage(button.dataset.lang);
      await SugamStorage.updateSettings({ language: button.dataset.lang });
      render();
    });
  });

  $('btn-allow').addEventListener('click', async () => {
    problem = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch (error) {
      problem = error.name === 'NotFoundError' ? 'vsNone' : 'vsNotAllowed';
    }
    onMicrophone();
  });

  $('btn-sites').addEventListener('click', async () => {
    await SugamInjector.requestAllSites().catch(() => false);
    render();
  });

  microphone.addEventListener('change', onMicrophone);
  SugamI18n.setLanguage(settings.language);
  onMicrophone();
})();
