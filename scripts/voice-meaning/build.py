"""Makes SUGAM/extension/voice/meaning/{model.json,vectors.bin}. See README.md in this folder."""
import json, re, sys, unicodedata
from pathlib import Path

import numpy as np
from safetensors.numpy import load_file
from sklearn.linear_model import LogisticRegression
from tokenizers import Tokenizer

HERE = Path(__file__).parent
OUT = HERE.parents[1] / 'SUGAM/extension/voice/meaning'


def plain(text):
    """The same as SugamMeaning.plain in voice/meaning.js."""
    text = unicodedata.normalize('NFD', text).replace('\u093c', '').replace('ँ', 'ं')
    text = re.sub('[ङञणनम]्(?=[क-भ])', 'ं', text)
    return re.sub(r'\s+', ' ', re.sub(r'\[unk\]|[।,.?!]', ' ', text)).strip()


def main(source):
    vocabulary = json.loads((source / 'tokenizer.json').read_text('utf8'))['model']['vocab']
    table = load_file(source / 'model.safetensors')['embeddings']
    # The speech engine writes only Devanagari, so only those pieces of words are kept.
    keep = [i for i, (piece, _) in enumerate(vocabulary) if re.fullmatch('▁?[\u0900-\u097f]*', piece) and piece]
    vectors = table[keep]
    vectors = np.round(vectors / np.abs(vectors).max() * 127).astype(np.int8)
    row = {old: new for new, old in enumerate(keep)}

    tokenizer = Tokenizer.from_file(str(source / 'tokenizer.json'))

    def place(text):
        ids = [row[i] for i in tokenizer.encode(plain(text), add_special_tokens=False).ids if i in row]
        total = vectors[ids].astype(float).sum(0)
        return total / (np.linalg.norm(total) or 1)

    examples = json.loads((HERE / 'examples.json').read_text('utf8'))
    pairs = [(place(text), action) for action, texts in examples.items() for text in texts]
    classifier = LogisticRegression(C=C, max_iter=5000, class_weight='balanced')
    classifier.fit([p for p, _ in pairs], [a for _, a in pairs])

    OUT.mkdir(exist_ok=True)
    (OUT / 'vectors.bin').write_bytes(vectors.tobytes())
    model = {
        'pieces': [vocabulary[i][0] for i in keep],
        'scores': [round(vocabulary[i][1], 3) for i in keep],
        'actions': list(classifier.classes_),
        'weights': np.round(classifier.coef_, 3).tolist(),
        'examples': [plain(text) for action, texts in examples.items() if action != 'none' for text in texts],
        'bias': np.round(classifier.intercept_, 3).tolist(),
    }
    (OUT / 'model.json').write_text(json.dumps(model, ensure_ascii=False, separators=(',', ':')), 'utf8')
    print(len(keep), 'pieces,', len(pairs), 'examples')


C = 20
if __name__ == '__main__':
    main(Path(sys.argv[1]))
