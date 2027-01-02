/**
 * SUGAM - What a spoken sentence means
 * People ask in their own words, so nothing here compares the sentence with a list of sentences or keywords.
 * A small language model gives every word a place in "meaning space" (words with a similar meaning lie close
 * together). A classifier, trained on example sentences, then says how likely each helper is.
 * Everything runs on this computer. How the files are made: scripts/voice-meaning/README.md.
 */

class SugamMeaning {
  /** How likely (0 to 1) a helper must be before it starts by itself, and before its picture is offered. */
  static START = 0.45;
  static OFFER = 0.2;

  static async load(folder) {
    const get = async (name) => {
      const response = await fetch(`${folder}/${name}`);
      if (!response.ok) throw new Error(`Could not read ${name}`);
      return response;
    };
    const [model, vectors] = await Promise.all([
      get('model.json').then((response) => response.json()),
      get('vectors.bin').then((response) => response.arrayBuffer())
    ]);
    return new SugamMeaning(model, new Int8Array(vectors));
  }

  /**
   * @param {{ pieces: string[], scores: number[], actions: string[], weights: number[][], bias: number[],
   *   examples: string[] }} model
   * @param {Int8Array} vectors one row of numbers for each piece
   */
  constructor(model, vectors) {
    Object.assign(this, model, { vectors, size: vectors.length / model.pieces.length });
    this.index = new Map(model.pieces.map((piece, i) => [piece, i]));
    this.hints = JSON.stringify([...model.examples, '[unk]']); // words the speech engine may lean towards
    this.longest = Math.max(...model.pieces.map((piece) => piece.length));
  }

  /** Different spellings of the same sound are made equal (हिन्दी and हिंदी, फ़ॉर्म and फॉर्म). */
  static plain(text) {
    return String(text)
      .normalize('NFD')
      .replace(/\u093c/g, '')
      .replace(/ँ/g, 'ं')
      .replace(/[ङञणनम]्(?=[क-भ])/g, 'ं')
      .replace(/\[unk\]|[।,.?!]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /** Cuts a sentence into the pieces of words that the model knows, in the most likely way. */
  pieceIds(text) {
    const line = `▁${text.replaceAll(' ', '▁')}`;
    const best = [{ score: 0 }]; // best way to reach each place in the line
    for (let end = 1; end <= line.length; end++) {
      best[end] = { score: best[end - 1].score - 30, from: end - 1 }; // a letter the model does not know
      for (let from = Math.max(0, end - this.longest); from < end; from++) {
        const id = this.index.get(line.slice(from, end));
        const score = id === undefined ? -Infinity : best[from].score + this.scores[id];
        if (score > best[end].score) best[end] = { score, from, id };
      }
    }
    const ids = [];
    for (let end = line.length; end > 0; end = best[end].from)
      if (best[end].id !== undefined) ids.unshift(best[end].id);
    return ids;
  }

  /** The likelihood (0 to 1) of each of `this.actions`. All are 0 when nothing was understood. */
  shares(text) {
    const ids = this.pieceIds(SugamMeaning.plain(text));
    if (!ids.length) return this.actions.map(() => 0);
    const sum = new Float64Array(this.size);
    for (const id of ids) for (let i = 0; i < this.size; i++) sum[i] += this.vectors[id * this.size + i];
    const length = Math.hypot(...sum) || 1;
    const points = this.weights.map((row, k) =>
      row.reduce((all, weight, i) => all + (weight * sum[i]) / length, this.bias[k])
    );
    const highest = Math.max(...points);
    const shares = points.map((point) => Math.exp(point - highest));
    const total = shares.reduce((a, b) => a + b);
    return shares.map((share) => share / total);
  }

  /** `texts` are different ways of hearing the same sentence. Gives [action, likelihood][], highest first. */
  rank(...texts) {
    const all = texts.map((text) => this.shares(text));
    const mean = (k) => all.reduce((sum, shares) => sum + shares[k], 0) / all.length;
    return this.actions.map((action, k) => [action, mean(k)]).sort((a, b) => b[1] - a[1]);
  }

  /** The helper that was surely asked for, else null. "none" is ordinary talk. */
  actionFor(...texts) {
    const [[action, likely]] = this.rank(...texts);
    return action !== 'none' && likely >= SugamMeaning.START ? action : null;
  }

  /** Up to three helpers that may have been meant. They are only offered as pictures. */
  near(...texts) {
    return this.rank(...texts)
      .filter(([action, likely]) => likely >= SugamMeaning.OFFER && action !== 'none' && action !== 'refuse')
      .slice(0, 3)
      .map(([action]) => action);
  }
}

if (typeof module !== 'undefined') {
  module.exports = { SugamMeaning };
}
