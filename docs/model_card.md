# Model card: Vuga next-picture predictor

This page answers two questions from the defence panel on 25 November 2026: **what was trained**, and **how the model reaches the child's device**. Every number comes from a file in this repository; the source is given for each one.

## 1. What the model does

When a child has chosen some pictures, Vuga shows three suggested next pictures in a separate row above the board (*Birashoboka*). The child can tap one or ignore them. The main board never moves. Suggestions can be switched off, and they are off at communication stage 2 (`app/src/development/stages.js`).

The model only suggests. It never speaks, completes or changes a message. Two other parts of Vuga are not machine-learning models:
- the Kinyarwanda **sentence** is built by rules (`app/src/grammar/sentence.js`);
- the **speech** clips were generated once, offline, with the pretrained Meta MMS-TTS Kinyarwanda model, and are bundled as audio files.

## 2. What was trained

| Model | What it is | Training data | Size | Validation top-3 | Deployed? |
|---|---|---|---|---|---|
| Unigram | Counts how often each picture occurs, with no context | 2,621 training messages (split v3) | small JSON | 21.96% | No (baseline) |
| **Kneser–Ney trigram** | Next-picture probabilities from the two previous pictures, interpolated with bigram and continuation-unigram estimates (absolute discount 0.75) | same 2,621 messages | **102,634 bytes** JSON | **45.78%** | **Yes, on the device** |
| GRU | 64-d embeddings, one 128-unit recurrent layer; 3 training seeds | same | about 446 KB each (PyTorch); 442 KB ONNX | 46.57% (mean of 3 seeds) | No |
| Transformer | AfriBERTa-small fine-tuned on the preceding pictures' words; 3 seeds | same | 338 MB each | 46.78% (mean of 3 seeds) | No |

All four use the same validation split: 319 messages and 1,398 prediction events. The sealed test split (327 messages) has not been evaluated.
- Sources: `ml/artifacts/baselines_validation.json`, `ml/artifacts/gru_validation.json`, `ml/notebooks/evidence/transformer_v3_validation.json`, `docs/results_log.md`.
- The transformer's lead over the trigram was +1.00 percentage points. Every per-seed paired 95% bootstrap interval includes zero.

**Why the trigram is the deployed model.** It is within about one point of the neural models. It is 3,300 times smaller than the transformer, needs no runtime library, and a suggestion takes under 2 ms at p95 in the browser (`docs/evidence/compatibility.json`). The GRU would also need the ONNX Runtime library on the device, for an accuracy difference that is within sampling uncertainty.

**Training data.** The text is the Digital Umuganda Kinyarwanda sentence collection, pinned at commit `2ff83be` (1,698,086 lines, MPL-2.0).
- A morphology-aware lexicon maps inflected word forms to 181 picture symbols (`vocab/lexicon_draft.csv`, SHA-256 `182778eb…`).
- A sentence is kept only when it has 2 to 8 tokens, at least 80% core words and an unambiguous mapping that preserves negation. 4,416 sentences were kept, forming 3,075 symbol-sequence groups.
- The split is group-aware 80/10/10 with seed 20260921: 2,621 train, 319 validation and 327 test messages. Identical picture sequences never cross partitions (`ml/data/processed/split_manifest.json`, recreated locally by `prepare_data.py`).

The trigram's vocabulary has 176 entries: the 175 symbols that occur in the training messages, plus end-of-message.

## 3. How it is deployed

```
 Developer's computer (offline, once per model version)                 Child's phone or tablet
 ─────────────────────────────────────────────────────                 ─────────────────────────────────────────────
 fetch_corpus.py ─► prepare_data.py ─► vuga_ml.evaluate / train_neural.py
   corpus pinned      text → pictures,     fit unigram + trigram, train GRU
   at 2ff83be         filter, split v3     and transformer, compare on validation
                                │
                                ▼
 export_artifacts.py ─► app/public/models/kn_trigram.json (102,634 B)
                                │  npm run build: Vite copies it to dist/models/ and
                                │  Workbox lists it in the service worker's precache
                                ▼
 Render static site ── HTTPS, first visit ──► service worker caches the app, pictures,
                                              audio and kn_trigram.json (sw.js, fill-precache.js)
                                                         │  every later start, online or not
                                                         ▼
                                              loadPredictor() reads the JSON from the cache
                                              KneserNeyTrigram.topK(prefix, 3, allowed)
                                              vocabulary mask: only this child's enabled pictures
                                              optional PersonalReranker: this child's own history
                                                         ▼
                                              three suggestions in the Birashoboka row
```

1. **Export.** `python ml/scripts/export_artifacts.py` fits the trigram on the training split. It writes `ml/artifacts/kn_trigram.json` and copies it to `app/public/models/kn_trigram.json`. It also writes a parity fixture so the JavaScript port can be tested against Python.
2. **Bundle.** `npm run build` copies `public/models/` into `dist/models/`. Workbox adds the file, with a content hash, to the service worker's precache list. So a new model version reaches devices as a normal app update.
3. **Install on the device.** On the first visit the service worker downloads about 1,870 files (the app code, pictures, sounds, data and the model) into the browser's cache. Since 1 December 2026 it does this twelve files at a time (`app/src/service-worker/fill-precache.js`); one file at a time took longer than browsers allow an install to run.
4. **Run on the device.** `loadPredictor()` (`app/src/prediction/index.js`) reads the JSON. `KneserNeyTrigram` (`app/src/prediction/KneserNeyTrigram.js`) scores the next picture from the last two. `Predictor.topK` applies the child's vocabulary mask and keeps the best three with a bounded heap. If the caregiver turns on personal suggestions, `PersonalReranker` reorders them by this child's frequency, recency and word pairs. That history stays on the device. No prediction needs the internet.
5. **Same model on the server.** The optional API serves the same artefact at `POST /predict` (`api/app/routers/predict.py`, `api/app/services/prediction.py`), for the dashboard and the planned talker device.

**Checks.**
- **Byte-identical refit.** Refitting the trigram on split v3 reproduces the deployed file byte for byte: SHA-256 `1d154f0a543a422f3a2158a4812197d31225dfd937071796bcc80fc46203e24e`, checked on 1 December 2026.
- **JavaScript parity.** The JavaScript model matches the Python model's top-3 on every fixture prefix (`app/tests/prediction/kneser-ney-trigram.test.js`).
- **Offline use.** The browser suites reload the app offline and check that suggestions and speech still work (`npm run test:browser`).

## 4. Limitations

- Accuracy is below the proposal's 60% top-3 target for every model. Errors concentrate on picture combinations absent from training (`ml/notebooks/evidence/error_audit_v3.json`).
- The text is general written Kinyarwanda, not children's everyday AAC messages. Consented AAC messages are needed before the model can be trusted for a particular child.
- Simulated tap saving on the app's own board is 14.4% at 20 pictures per page, against a 30% target. This comes from idealised navigation, not observed use (`docs/results_log.md`).
- The sealed test split has not been evaluated.

## 5. Reproduce

From the repository root, in a Python 3.11+ environment with `pip install -e "./ml[dev]"` (add `[neural]` for the GRU and transformer):

```sh
python ml/scripts/fetch_corpus.py                 # corpus pinned at 2ff83be, with hashes
python ml/scripts/run_pipeline.py --lexicon vocab/lexicon_draft.csv --skip-build
#   prepare_data → evaluate (unigram, trigram) → train_neural (GRU, 3 seeds) → export_artifacts → bench_latency
python ml/scripts/train_neural.py --family transformer --seeds 0 1 2   # optional, about 40 min per seed on CPU
```

Then rebuild the app (`cd app && npm run build`) to ship the exported model.
