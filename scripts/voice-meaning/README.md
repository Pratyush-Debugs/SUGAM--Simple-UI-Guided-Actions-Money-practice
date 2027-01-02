# How SUGAM understands a spoken request

1. The speech engine writes down what was said (`voice/listener.js`).
2. `voice/meaning.js` turns the sentence into numbers that stand for its meaning. Words with a similar meaning have similar numbers.
3. A classifier says how likely each helper is. "none" stands for ordinary talk.

The sentence is never compared with a list. `examples.json` only teaches the classifier what each helper is for, so sentences that are not in it work too. The engine also leans towards the words in these examples, which helps in noise.

## Training again

Needed only after a change to `examples.json`. Download `model.safetensors` and `tokenizer.json` from
[potion-multilingual-128M](https://huggingface.co/minishlab/potion-multilingual-128M) (MIT License, 530 MB) into a folder outside the project.

```bash
pip install numpy safetensors scikit-learn "tokenizers==0.21.*"
python scripts/voice-meaning/build.py <folder>
npm run test:unit
```

`tests/unit/meaning.test.js` checks sentences that are **not** in `examples.json`. Do not copy them into it: then the test would prove nothing.

Some of the "none" sentences are from the FLEURS recordings (Google, CC BY 4.0), as the speech engine wrote them down.
