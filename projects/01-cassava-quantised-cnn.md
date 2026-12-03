# Project: Compressed Vision for Cassava Disease

Goal: fine-tune a pretrained CNN on cassava leaf disease images, quantise it to int8, and measure size, speed and accuracy before and after. Deadline: Dec 9.

Environment: Kaggle Notebook (GPU T4 or P100) or Google Colab. Python 3.11+.

## Agent instructions

### 1. Data
- Dataset: Kaggle competition `cassava-leaf-disease-classification` (5 classes, ~21k images, `train.csv` + `train_images/`).
- Stratified split 80/10/10 with `seed=42`. Save the split as `splits.csv` so results are reproducible.
- Transforms: train = RandomResizedCrop(224), horizontal flip, colour jitter (0.2); eval = Resize(256) + CenterCrop(224). ImageNet normalisation.

### 2. Fine-tune (float32)
- Model: `torchvision.models.quantization.mobilenet_v3_large(weights="DEFAULT", quantize=False)`. Use the quantisable variant from the start so it can be fused and converted later.
- Replace the final classifier layer with 5 outputs.
- Train 2 epochs with the backbone frozen (lr 1e-3), then unfreeze and train 8 epochs (AdamW, lr 3e-4, cosine schedule, label smoothing 0.1, mixed precision).
- Keep the best checkpoint by validation accuracy. Save `model_fp32.pt`.

### 3. Quantise
- **Static post-training quantisation (main result):** move to CPU, `model.eval()`, `model.fuse_model(is_qat=False)`, set `model.qconfig = torch.ao.quantization.get_default_qconfig("x86")`, `prepare`, calibrate on 500 training images, `convert`. Save `model_int8.pt` (TorchScript).
- **Second route (comparison):** export the float model to ONNX (opset 17) and run `onnxruntime.quantization.quantize_static` with the same 500 calibration images. Save `model_int8.onnx`.
- Optional if time allows: 2 epochs of quantisation-aware training and report it as a third row.

### 4. Measure (same test set, same CPU)
- Size: file size in MB on disk.
- Latency: batch size 1, CPU, `torch.set_num_threads(4)`, 20 warm-up runs, then median and p95 over 200 runs.
- Accuracy and macro F1 on the test split.
- Write everything to `results.json`:
```json
{"rows": [{"variant": "fp32", "size_mb": 0, "latency_ms_median": 0, "latency_ms_p95": 0, "accuracy": 0, "macro_f1": 0}]}
```
- Plot `quant_bars.png`: three grouped bars (size, latency, accuracy) for each variant.

### 5. Demo
- Gradio app (`app.py`) that loads the int8 model, accepts a leaf photo and returns the top-3 classes with probabilities and inference time. Deploy to Hugging Face Spaces (CPU basic).

### 6. Portfolio output
- `README.md` with problem, approach, results table, how to run.
- `portfolio.mdx` following `CONTENT.md`: cluster `vision`, visual `quant-bars`, headline metric = size reduction, metrics from `results.json`.

## Error fallbacks
- Kaggle dataset not accessible in Colab: use the Kaggle API (`kaggle competitions download -c cassava-leaf-disease-classification`); if the competition rules block download, use the TensorFlow Datasets `cassava` dataset (5 classes, smaller) and note it in the README.
- `fuse_model` fails: confirm the quantisable model class is used and the model is in eval mode for PTQ; otherwise skip PyTorch static and report the ONNX Runtime route as main.
- int8 accuracy drops more than 3 points: calibrate on 1,000 images with per-channel weight quantisation, then try QAT.
- Out of GPU memory: batch 32 → 16, keep mixed precision.
- Kaggle session limit: checkpoint each epoch to `/kaggle/working` and resume.
