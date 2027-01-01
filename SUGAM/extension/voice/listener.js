/**
 * SUGAM - Listener (a hidden page of the extension)
 * Hears one spoken command on this computer. The microphone is open only from the press of Speak until
 * the answer. The sound is used at once and dropped: it is never saved and never sent anywhere.
 *
 * A page talks to it over a port: start, finish ("I have finished") and cancel go in;
 * loading, listening, level, heard, needs-microphone and failed come out.
 */
const RATE = 16000;
const NOTHING_HEARD = 10000; // ms without any word
const PAUSE = 4000; // ms of silence after the last word: people may need time in the middle
const COMPLETE = 900; // ms of silence after a whole command
const LONGEST = 30000;
const SURE = 0.7; // how sure the engine must be of every word before a helper starts by itself
const IDLE = 10 * 60 * 1000; // then the page closes and gives its memory back

let loading = null;
let session = null;
let idleTimer = null;

function loadModel() {
  loading ??= Vosk.createModel(chrome.runtime.getURL('voice/engine/hindi-model.tar.gz')).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

function restartIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => (session ? restartIdle() : window.close()), IDLE);
}

class Session {
  constructor(send) {
    this.send = (message) => !this.isOver && send(message);
    this.parts = [];
    this.isSure = true;
    this.partial = '';
    this.lastWord = 0;
    this.began = 0;
  }

  async open() {
    const { state } = await navigator.permissions.query({ name: 'microphone' });
    if (state !== 'granted') return this.close({ type: 'needs-microphone' });
    this.send({ type: 'loading' });
    const model = await loadModel();
    if (this.isOver) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
    [this.track] = stream.getAudioTracks();
    if (this.isOver) return this.track.stop();
    this.track.onended = () => this.finish();
    this.sound = new AudioContext({ sampleRate: RATE });
    await this.sound.audioWorklet.addModule('mic-worklet.js');
    if (this.isOver) return;

    this.recognizer = new model.KaldiRecognizer(RATE, JSON.stringify([...SugamVoiceCommands.grammar, '[unk]']));
    this.recognizer.setWords(true); // gives a score for each word
    this.recognizer.on('partialresult', ({ result }) => this.onPartial(result.partial || ''));
    this.recognizer.on('result', ({ result }) => this.onResult(result));

    const microphone = new AudioWorkletNode(this.sound, 'mic');
    microphone.port.onmessage = ({ data }) => this.onSound(data);
    this.sound.createMediaStreamSource(stream).connect(microphone);
    this.clock = setInterval(() => this.onTick(), 200);
  }

  onSound(block) {
    if (this.isOver || this.isFinal) return;
    this.recognizer.acceptWaveformFloat(block, RATE);
    if (!this.began) {
      this.began = performance.now();
      this.send({ type: 'listening' }); // only now: words spoken earlier would be lost
    }
    this.send({ type: 'level', level: Math.max(...block.map(Math.abs)) });
  }

  onPartial(text) {
    const words = SugamVoiceCommands.plain(text);
    if (words === this.partial) return;
    this.partial = words;
    if (words) this.lastWord = performance.now();
  }

  onResult({ text = '', result: scores = [] }) {
    const words = text.replaceAll('[unk]', ' ').replace(/\s+/g, ' ').trim();
    this.partial = '';
    if (words) this.parts.push(words);
    if (scores.some(({ conf }) => conf < SURE)) this.isSure = false;
    // People may start again, and a noise may come first, so the last part alone may also be a whole command.
    const action = this.wholeCommand(words);
    if (action || this.isFinal) this.answer(action);
  }

  wholeCommand(last = '') {
    return SugamVoiceCommands.actionFor([...this.parts, this.partial].join(' ')) ?? SugamVoiceCommands.actionFor(last);
  }

  onTick() {
    if (!this.began) return;
    const now = performance.now();
    const silence = this.wholeCommand(this.partial) ? COMPLETE : PAUSE;
    const isQuiet = this.lastWord ? now - this.lastWord > silence : now - this.began > NOTHING_HEARD;
    if (isQuiet || now - this.began > LONGEST) this.finish();
  }

  finish() {
    if (this.isFinal || this.isOver || !this.recognizer) return;
    this.isFinal = true;
    this.recognizer.retrieveFinalResult();
    setTimeout(() => this.answer(this.wholeCommand()), 3000); // if the engine gives no answer
  }

  answer(action) {
    const text = this.parts.join(' ');
    // When the engine is not sure, the person is asked with pictures.
    if (action && this.isSure) this.close({ type: 'heard', text, action, near: [] });
    else this.close({ type: 'heard', text, action: null, near: SugamVoiceCommands.near(text) });
  }

  close(message) {
    if (this.isOver) return;
    if (message) this.send(message);
    this.isOver = true;
    clearInterval(this.clock);
    this.track?.stop();
    this.recognizer?.remove();
    this.sound?.close();
    if (session === this) session = null;
  }
}

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== 'sugam-voice') return;
  let own = null;
  const send = (message) => {
    try {
      port.postMessage(message);
    } catch {
      /* the page was closed */
    }
  };
  port.onMessage.addListener(async ({ type }) => {
    restartIdle();
    if (type === 'finish') own?.finish();
    if (type === 'cancel') own?.close();
    if (type !== 'start') return;
    session?.close({ type: 'replaced' }); // one microphone, one listener: the newest press wins
    own = session = new Session(send);
    const started = own;
    try {
      await started.open();
    } catch (error) {
      console.warn('SUGAM could not listen', error);
      const isDenied = error?.name === 'NotAllowedError';
      started.close({ type: isDenied ? 'needs-microphone' : 'failed', noMicrophone: error?.name === 'NotFoundError' });
    }
  });
  port.onDisconnect.addListener(() => own?.close());
});

restartIdle();
