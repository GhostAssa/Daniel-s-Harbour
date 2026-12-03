# Project: EEG to Words to Sentences (Research Log)

Goal: decode a small vocabulary of words from EEG, fine-tune a pretrained EEG model on it, and assemble decoded words into sentences with a language model. Ships on Jan 1 as a research log, with honest results against chance and noise baselines. This is the research seed of the EEG communication headband.

Environment: Kaggle or Colab GPU. Libraries: `mne`, `braindecode`, `torch`, `scikit-learn`, `transformers`, `numpy`.

## Agent instructions

### Track A: imagined words (main)
1. **Data.** "Thinking out loud" inner-speech dataset on OpenNeuro (ds003626): 10 participants, 4 Spanish words (arriba, abajo, derecha, izquierda), 128-channel BioSemi, with inner, pronounced and visualised conditions. Use the inner-speech condition. Fallback dataset: Kara One.
2. **Preprocess with MNE.** Band-pass 1–40 Hz, notch at the mains frequency, ICA to remove eye and muscle components, re-reference to average, epoch the action interval, downsample to 128 Hz, standardise per channel.
3. **Splits.** Two settings, both reported: within-subject (per participant, stratified 5-fold) and cross-subject (leave-one-subject-out).
4. **Baseline.** EEGNet (`braindecode.models.EEGNetv4`). Also a classic baseline: filter-bank CSP + LDA.
5. **Fine-tune.** A pretrained EEG model (LaBraM, or BENDR if LaBraM weights cannot be loaded). Freeze the encoder for 5 epochs, then unfreeze with a lower learning rate. Compare against EEGNet trained from scratch.
6. **Honesty checks (required).** Chance level (0.25 for 4 classes) and a permutation test (shuffle labels 100 times) to get the significance threshold. Noise baseline: feed Gaussian noise with matched channel statistics and report the model's score on it.

### Track B: sentence construction
1. Take the decoder's per-word probabilities over a sequence of trials.
2. Define a small command vocabulary mapping (e.g., arriba → "up", derecha → "right") plus function words.
3. Use beam search (width 5) where each step combines the EEG word probability with a small language model score (`distilgpt2` or a tiny n-gram model): score = log P_eeg + λ · log P_lm, with λ tuned on validation.
4. Report: word accuracy with and without the language model, and sentence-level accuracy on held-out sequences built from test trials.

### Track C (stretch): reading EEG, larger vocabulary
- ZuCo dataset (EEG while reading English sentences). Train a word-level decoder on the most frequent 50 words only. Run the noise-input test: if noise scores close to real EEG, report that the model learned language patterns, not brain signals.

### Outputs
- `results.json`: per setting and model, accuracy, macro F1, chance, permutation threshold, noise baseline.
- `eeg_waves_sample.json`: 8 channels × 2 seconds of one preprocessed epoch plus its decoded word, for the site's `eeg-waves` visual.
- `log.md`: dated entries of each result, copied into the `log` field of `portfolio.mdx`.
- `README.md` and `portfolio.mdx` (cluster `neurotech`, status `research-log`, visual `eeg-waves`).

## Error fallbacks
- OpenNeuro download too large: download only the derivatives or 3 participants first; scale up later.
- ICA does not converge: increase `max_iter` to 1000, or fit ICA on 1 Hz high-passed data and apply to the original.
- Pretrained model weights unavailable or architecture mismatch on 128 channels: select the channels the model expects (map to the 10-20 system), or drop to EEGNet-only and log why.
- Accuracy at or below the permutation threshold: still publish. Log it as a negative result with what will be tried next (more participants, other conditions, longer epochs).
