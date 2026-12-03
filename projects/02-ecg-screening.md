# Project: ECG Abnormality Screening

Goal: a model that flags abnormal heart readings from 12-lead ECGs, tracks them across several scans of the same person, and returns a likely category, a confidence score and a plain-language suggestion to see a doctor. It screens; it does not diagnose. Deadline: Dec 26.

Environment: Kaggle or Colab GPU. Libraries: `wfdb`, `numpy`, `pandas`, `scipy`, `torch`, `scikit-learn`, `matplotlib`.

## Agent instructions

### 1. Data
- Dataset: PTB-XL on PhysioNet (21,799 ten-second 12-lead ECGs from 18,869 patients). Use the 100 Hz version (`records100/`) to keep training fast.
- Labels: map `scp_codes` to the 5 diagnostic superclasses using `scp_statements.csv`: NORM, MI, STTC, CD, HYP. Multi-label (a record can have several).
- Use the dataset's own `strat_fold` column: folds 1–8 train, 9 validation, 10 test. Never split randomly, because the same patient must not appear in two splits.

### 2. Preprocessing
- Band-pass filter 0.5–40 Hz (Butterworth, order 3, zero-phase `filtfilt`).
- Standardise each lead with training-set mean and standard deviation (save them to `norm_stats.json`).
- Input shape: (12 leads, 1000 samples).

### 3. Models
- Baseline: 1D CNN (4 conv blocks, kernel 7, batch norm, ReLU, max pool; global average pool; 5 sigmoid outputs).
- Main: 1D ResNet (xresnet1d-style, ~8 residual blocks). Loss: BCEWithLogits with positive-class weights for imbalance. AdamW, lr 1e-3, one-cycle schedule, 30 epochs, early stopping on validation macro AUROC.
- Tune a per-class decision threshold on the validation set to maximise F1. Save thresholds in `thresholds.json`.

### 4. Multi-scan screening
- Group test records by `patient_id`. For patients with 2 or more recordings, sort by `recording_date`.
- Per patient, report: the per-scan probabilities, the mean and maximum per class, and a trend flag when a class probability rises by more than 0.2 between the first and last scan.
- Output object for one person:
```json
{"patient_id": 0, "scans": 3, "flags": [{"class": "STTC", "mean_prob": 0.71, "trend": "rising"}],
 "summary": "Signs consistent with ST/T changes across 3 scans. This is a screening result, not a diagnosis. Please see a doctor or cardiologist."}
```

### 5. Evaluation
- Per class: AUROC, F1, precision, recall at the tuned threshold. Macro AUROC as the headline.
- Confusion pattern: which classes get mistaken for each other.
- Explainability: Grad-CAM or integrated gradients over time on 6 test examples; save `ecg_saliency.png` with flagged segments highlighted.
- Save `results.json` with all metrics and `ecg_trace_sample.json` (one 10-second lead II trace at 100 Hz plus flagged segment indices) for the site's `ecg-trace` visual.

### 6. Demo and output
- Gradio app: upload a WFDB record pair (`.hea` + `.dat`) or pick a sample; shows the trace, flagged segments, class probabilities and the screening summary. Disclaimer always visible.
- `README.md` and `portfolio.mdx` (cluster `healthcare`, visual `ecg-trace`, headline metric macro AUROC).

## Error fallbacks
- PhysioNet download slow or blocked: use the PTB-XL mirror on Kaggle; if unavailable, MIT-BIH Arrhythmia via `wfdb` and switch to beat-level classes (N, S, V, F, Q) using the standard inter-patient split; record the change in the README.
- NaN loss: check for flat or empty leads; clip extreme values to ±5 standard deviations.
- Very low recall on HYP: increase its positive weight and lower its threshold on validation, never on test.
- No patients with multiple scans in a split: report multi-scan analysis on the train+validation patients and say so plainly.
