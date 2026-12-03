# Projects: AI Engineering (two builds)

Deadline: Dec 31. Both feed the 90-day challenge.

---

## A. Token Tax for Nigerian Languages

Goal: measure how many more tokens Yoruba, Igbo, Hausa and Nigerian Pidgin cost than English in today's tokenizers, then train a tokenizer that closes the gap.

Environment: Python 3.11+. Libraries: `tiktoken`, `transformers`, `tokenizers`, `sentencepiece`, `datasets`, `pandas`, `matplotlib`.

### Agent instructions
1. **Parallel text.** FLORES+ (`openlanguagedata/flores_plus` on Hugging Face; accept its terms): `eng_Latn`, `yor_Latn`, `ibo_Latn`, `hau_Latn`, `pcm_Latn` if present, devtest split. The same sentences in each language make the comparison fair.
2. **Tokenizers to test.** `tiktoken` o200k_base and cl100k_base; Hugging Face tokenizers for openly available models (e.g., Qwen, Mistral, Gemma if accessible, a multilingual model such as mT5 or AfroXLMR).
3. **Metrics per tokenizer and language.** Mean tokens per sentence; ratio to English (the "token tax"); characters per token; share of words split into 3+ pieces; handling of tone marks (compare Yoruba text with and without diacritics).
4. **Train a tokenizer.** SentencePiece BPE on Yoruba, Igbo, Hausa and Pidgin text (sources: MasakhaNEWS, Wikipedia dumps for yo/ig/ha, NaijaSenti; never the FLORES devtest). Vocab sizes 8k, 16k, 32k. Measure the same metrics on FLORES devtest.
5. **Outputs.** `results.csv`, `token_tax.png` (ratio to English per tokenizer and language), `token_split_sample.json` (one sentence in the 4 languages, tokenised, for the site's `token-split` visual), `README.md`, `portfolio.mdx` (cluster `languages`, headline metric = largest token tax found and the reduction achieved).
6. **CLI.** `tokentax "some text" --lang yor` prints token counts across all tokenizers.

### Error fallbacks
- FLORES+ gated and access not yet granted: use NTREX-128 or MAFAND-MT parallel sentences and note it.
- A model's tokenizer is gated: skip it, list it in the README as not tested.
- Unicode issues with tone marks: normalise to NFC before every measurement, and report NFC vs NFD as its own finding.

---

## B. Retrieval Assistant with a Real Evaluation

Goal: a question-answering assistant over a public Nigerian document set, with a measured evaluation, not just a demo.

### Agent instructions
1. **Corpus.** The 1999 Constitution of the Federal Republic of Nigeria (as amended) or the University of Ibadan student handbook if Daniel provides it. Store sources in `corpus/`.
2. **Pipeline.** Chunk by section heading (≈400 tokens, 50 overlap); embed with a multilingual sentence-embedding model; store in a local vector index (FAISS or Chroma); hybrid retrieval (BM25 + vectors, reciprocal rank fusion); answer with an LLM that must cite section numbers.
3. **Evaluation set.** Write 60 questions with gold answers and gold sections in `eval/questions.jsonl` (20 easy lookups, 20 multi-section, 10 trick questions with no answer in the corpus, 10 in Pidgin or Yoruba).
4. **Metrics.** Retrieval recall@5; answer correctness (graded with a fixed rubric); citation accuracy; refusal rate on unanswerable questions. Compare: vectors only vs hybrid, with vs without re-ranking.
5. **Outputs.** Streamlit or Gradio app, `results.json`, `README.md`, `portfolio.mdx` (cluster `engineering`, headline metric = recall@5 or answer accuracy).

### Error fallbacks
- No API key for a hosted LLM: use a small open model on Hugging Face Inference or a local quantised model; report which.
- PDF text extraction garbled: run OCR (Tesseract) on the affected pages.
- Low recall on Pidgin or Yoruba questions: add translated query expansion, and report the before and after.
