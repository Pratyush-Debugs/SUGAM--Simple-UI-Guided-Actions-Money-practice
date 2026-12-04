/**
 * SUGAM - Bundled Offline Dictionary Lookup
 * Queries the letter-sharded Simple English dictionary in shared/dict/*.json.
 * 100% on-device: never makes external network calls.
 */

const SUGAM_DICT_STOPWORDS = new Set([
  'a',
  'an',
  'the',
  'and',
  'or',
  'but',
  'in',
  'on',
  'at',
  'to',
  'for',
  'of',
  'with',
  'by',
  'from',
  'as',
  'is',
  'are',
  'was',
  'were',
  'be',
  'been',
  'this',
  'that',
  'it',
  'its',
  'your',
  'my',
  'our',
  'their',
  'you',
  'we',
  'they'
]);

function sugamDictClean(raw) {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^[\s"'“”‘’()[\]{}.,!?;:।—–-]+|[\s"'“”‘’()[\]{}.,!?;:।—–-]+$/g, '')
    .replace(/\s+/g, ' ');
}

function sugamDictBucketFor(word) {
  const ch = (word || '')[0] || '';
  return ch >= 'a' && ch <= 'z' ? ch : 'other';
}

function sugamDictCandidates(lower) {
  const out = new Set([lower]);
  const base = lower.replace(/['’]s$/, '');
  out.add(base);

  const variant = base
    .replace(/ise$/g, 'ize')
    .replace(/ised$/g, 'ized')
    .replace(/isation$/g, 'ization')
    .replace(/our$/g, 'or')
    .replace(/re$/g, 'er')
    .replace(/cheque/g, 'check')
    .replace(/instalment/g, 'installment');
  out.add(variant);

  for (const item of Array.from(out)) {
    out.add(item.replace(/-/g, ' '));
    out.add(item.replace(/\s+/g, '-'));
  }

  const undouble = (stem) => {
    if (stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
      return stem.slice(0, -1);
    }
    return '';
  };

  for (const w of Array.from(out)) {
    if (w.includes(' ')) continue;
    if (w.endsWith('ies') && w.length > 4) out.add(w.slice(0, -3) + 'y');
    if (w.endsWith('ied') && w.length > 4) out.add(w.slice(0, -3) + 'y');
    if (w.endsWith('ier') && w.length > 4) out.add(w.slice(0, -3) + 'y');
    if (w.endsWith('iest') && w.length > 5) out.add(w.slice(0, -4) + 'y');
    if (w.endsWith('es') && w.length > 3) {
      out.add(w.slice(0, -2));
      out.add(w.slice(0, -1));
    }
    if (w.endsWith('s') && w.length > 3) out.add(w.slice(0, -1));
    if (w.endsWith('ed') && w.length > 4) {
      const s2 = w.slice(0, -2);
      out.add(s2);
      out.add(w.slice(0, -1));
      const u = undouble(s2);
      if (u) out.add(u);
    }
    if (w.endsWith('ing') && w.length > 5) {
      const s3 = w.slice(0, -3);
      out.add(s3);
      out.add(s3 + 'e');
      const u = undouble(s3);
      if (u) out.add(u);
    }
    if (w.endsWith('er') && w.length > 4) {
      const s2 = w.slice(0, -2);
      out.add(s2);
      out.add(w.slice(0, -1));
      const u = undouble(s2);
      if (u) out.add(u);
    }
    if (w.endsWith('est') && w.length > 5) {
      const s3 = w.slice(0, -3);
      out.add(s3);
      out.add(w.slice(0, -2));
      const u = undouble(s3);
      if (u) out.add(u);
    }
    if (w.endsWith('ly') && w.length > 4) {
      const s2 = w.slice(0, -2);
      out.add(s2);
      if (s2.endsWith('i')) out.add(s2.slice(0, -1) + 'y');
    }
  }

  return Array.from(out).filter((c) => c.length >= 2);
}

const SugamOfflineDict = {
  /**
   * Resolves a raw entry from a dictionary bucket, following up to 2 `@target` aliases.
   */
  async _resolveEntry(key, bucketData, loadBucket, depth = 0) {
    if (!bucketData || !(key in bucketData) || depth > 2) return null;
    const raw = bucketData[key];
    if (typeof raw === 'string' && raw.startsWith('@')) {
      const target = raw.slice(1);
      const targetBucketName = sugamDictBucketFor(target);
      const targetBucket =
        targetBucketName === sugamDictBucketFor(key) ? bucketData : await loadBucket(targetBucketName);
      const resolved = await this._resolveEntry(target, targetBucket, loadBucket, depth + 1);
      if (resolved) return resolved;
      return { matchedTerm: target, meaning: `Similar to: ${target}.`, example: '' };
    }
    if (Array.isArray(raw)) {
      return { matchedTerm: key, meaning: String(raw[0] || ''), example: String(raw[1] || '') };
    }
    if (typeof raw === 'string' && raw.trim()) {
      return { matchedTerm: key, meaning: raw, example: '' };
    }
    return null;
  },

  /**
   * Looks up a word or short phrase in the bundled offline dictionary.
   * `loadBucket(bucketName)` must return a Promise<Record<string, string | [string, string]>>.
   */
  async lookup(rawText, loadBucket) {
    const cleaned = sugamDictClean(rawText);
    if (!cleaned || cleaned.length < 2 || cleaned.length > 60 || typeof loadBucket !== 'function') {
      return null;
    }

    const lower = cleaned.toLowerCase();
    const candidates = sugamDictCandidates(lower);

    // 1. Direct & stemmed lookup on full word/phrase
    for (const candidate of candidates) {
      const bucketName = sugamDictBucketFor(candidate);
      const bucketData = await loadBucket(bucketName);
      const resolved = await this._resolveEntry(candidate, bucketData, loadBucket);
      if (resolved && resolved.meaning) {
        return {
          word: cleaned,
          matchedTerm: resolved.matchedTerm,
          meaning: resolved.meaning,
          example: resolved.example,
          source: 'local'
        };
      }
    }

    // 2. Multi-word phrase fallback: look up the first meaningful word
    const words = lower.split(/\s+/);
    if (words.length > 1 && words.length <= 6) {
      for (const part of words) {
        const cleanPart = sugamDictClean(part);
        if (cleanPart.length < 2 || SUGAM_DICT_STOPWORDS.has(cleanPart)) continue;
        for (const candidate of sugamDictCandidates(cleanPart)) {
          const bucketData = await loadBucket(sugamDictBucketFor(candidate));
          const resolved = await this._resolveEntry(candidate, bucketData, loadBucket);
          if (resolved && resolved.meaning) {
            return {
              word: cleaned,
              matchedTerm: resolved.matchedTerm,
              meaning: resolved.meaning,
              example: resolved.example,
              source: 'local'
            };
          }
        }
      }
    }

    return null;
  }
};

if (typeof module !== 'undefined') {
  module.exports = { SugamOfflineDict, sugamDictBucketFor, sugamDictCandidates };
}
