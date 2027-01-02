/**
 * SUGAM - Listener (a hidden page of the extension)
 * Hears one spoken request on this computer, in the person's own words, and works out the helper that is meant.
 * The microphone is open only from the press of Speak until the answer. The sound is used at once and dropped: it is
 * never saved and never sent anywhere.
 *
 * A page talks to it over a port: start, finish ("I have finished") and cancel go in;
 * loading, listening, level, heard, needs-microphone and failed come out.
 */
const RATE = 16000;
const NOTHING_HEARD = 10000; // ms without any word
const PAUSE = 4000; // ms of silence after the last word: people may need time in the middle
const COMPLETE = 900; // ms of silence after a clear request
const LONGEST = 30000;
const IDLE = 10 * 60 * 1000; // then the page closes and gives its memory back

let loading = null;
let session = null;
let idleTimer = null;

function loadModel() {
  loading ??= Promise.all([
    Vosk.createModel(chrome.runtime.getURL('voice/engine/hindi-model.tar.gz')),
    SugamMeaning.load(chrome.runtime.getURL('voice/meaning'))
  ]).catch((error) => {
    loading = null;
    throw error;
  });
  return loading;
}

function restartIdle() {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => (session ? restartIdle() : window.close()), IDLE);
}

/** One way of writing down the sound. */
class Ear {
  constructor(session, recognizer) {
    Object.assign(this, { session, recognizer, parts: [], partial: '', isDone: false });
    recognizer.on('partialresult', ({ result }) => this.onPartial(result.partial || ''));
    recognizer.on('result', ({ result }) => this.onResult(result.text || ''));
  }

  get text() {
    return [...this.parts, this.partial].join(' ').trim();
  }

  get last() {
    return this.partial || this.parts.at(-1) || '';
  }

  onPartial(text) {
    const words = SugamMeaning.plain(text);
    if (words === this.partial) return;
    this.partial = words;
    if (words) this.session.lastWord = performance.now();
  }

  onResult(text) {
    const words = SugamMeaning.plain(text);
    this.partial = '';
    if (words) this.parts.push(words);
    this.isDone = this.session.isFinal;
    this.session.onPart();
  }
}

/**
 * Two ears listen together. The first writes down any Hindi; it notices ordinary talk. The second leans towards words
 * that are used to ask for a helper; it hears better in noise. A helper starts when the two together are sure.
 */
class Session {
  constructor(send) {
    this.send = (message) => !this.isOver && send(message);
    this.ears = [];
    this.lastWord = 0;
    this.began = 0;
  }

  async open() {
    const { state } = await navigator.permissions.query({ name: 'microphone' });
    if (state !== 'granted') return this.close({ type: 'needs-microphone' });
    this.send({ type: 'loading' });
    const [model, meaning] = await loadModel();
    this.meaning = meaning;
    if (this.isOver) return;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 } });
    [this.track] = stream.getAudioTracks();
    if (this.isOver) return this.track.stop();
    this.track.onended = () => this.finish();
    this.sound = new AudioContext({ sampleRate: RATE });
    await this.sound.audioWorklet.addModule('mic-worklet.js');
    if (this.isOver) return;

    this.ears = [
      new Ear(this, new model.KaldiRecognizer(RATE)),
      new Ear(this, new model.KaldiRecognizer(RATE, meaning.hints))
    ];

    const microphone = new AudioWorkletNode(this.sound, 'mic');
    microphone.port.onmessage = ({ data }) => this.onSound(data);
    this.sound.createMediaStreamSource(stream).connect(microphone);
    this.clock = setInterval(() => this.onTick(), 200);
  }

  onSound(block) {
    if (this.isOver || this.isFinal) return;
    for (const { recognizer } of this.ears) recognizer.acceptWaveformFloat(block, RATE);
    if (!this.began) {
      this.began = performance.now();
      this.send({ type: 'listening' }); // only now: words spoken earlier would be lost
    }
    this.send({ type: 'level', level: Math.max(...block.map(Math.abs)) });
  }

  /** The helper that was surely asked for, or null. */
  request() {
    // People may start again, and a noise may come first, so the last part alone may also be the request.
    return (
      this.meaning.actionFor(...this.ears.map((ear) => ear.text)) ??
      this.meaning.actionFor(...this.ears.map((ear) => ear.last))
    );
  }

  /** One ear has finished a part of the sentence. */
  onPart() {
    // The other ear may still be in the middle of a word. Then the answer waits for it.
    if (this.ears.some((ear) => (this.isFinal ? !ear.isDone : ear.partial))) return;
    const action = this.request();
    if (action || this.isFinal) this.answer(action);
  }

  onTick() {
    if (!this.began) return;
    const now = performance.now();
    const silence = this.request() ? COMPLETE : PAUSE;
    const isQuiet = this.lastWord ? now - this.lastWord > silence : now - this.began > NOTHING_HEARD;
    if (isQuiet || now - this.began > LONGEST) this.finish();
  }

  finish() {
    if (this.isFinal || this.isOver || !this.ears.length) return;
    this.isFinal = true;
    for (const { recognizer } of this.ears) recognizer.retrieveFinalResult();
    setTimeout(() => this.answer(this.request()), 3000); // if the engine gives no answer
  }

  answer(action) {
    const [free, leaning] = this.ears.map((ear) => ear.text);
    this.close({
      type: 'heard',
      text: action ? leaning : free,
      action,
      near: action ? [] : this.meaning.near(free, leaning)
    });
  }

  close(message) {
    if (this.isOver) return;
    if (message) this.send(message);
    this.isOver = true;
    clearInterval(this.clock);
    this.track?.stop();
    for (const { recognizer } of this.ears) recognizer.remove();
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
