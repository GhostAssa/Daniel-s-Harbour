# Daniel's Harbour — Project File Format

Every project is one file at `content/projects/<slug>.mdx`. Media goes in `public/projects/<slug>/`. The site reads these files at build time; adding a file adds the project everywhere (3D field, cluster island, navigation tree, project page, sitemap).

## Frontmatter schema (validated with zod in `lib/content.ts`)

```yaml
---
title: "Compressed Vision for Cassava Disease"     # required
slug: "cassava-quantised-cnn"                      # required, matches filename
summary: "A fine-tuned CNN shrunk 4× with int8 quantisation, almost no accuracy lost."  # required, max 140 chars
cluster: "vision"        # required, one of: languages | healthcare | vision | prediction | neurotech | engineering | products
status: "live"           # required, one of: live | research-log | hidden
date: "2026-12-09"       # required, ISO date finished (or last log entry)
order: 2                 # optional, lower = shown first within its cluster
headline_metric:         # required for live, shown on the island
  label: "Model size"
  value: "4.1 MB (from 16.2 MB)"
metrics:                 # optional, rendered in MetricTable
  - { label: "Accuracy (float32)", value: "0.884" }
  - { label: "Accuracy (int8)", value: "0.879" }
stack: ["PyTorch", "MobileNetV3", "ONNX Runtime"]  # optional
links:                   # optional, any subset
  code: "https://github.com/GhostAssa/cassava-quantised-cnn"
  demo: "https://huggingface.co/spaces/GhostAssa/cassava-int8"
  paper: ""
  video: "/projects/cassava-quantised-cnn/demo.mp4"
cover: "/projects/cassava-quantised-cnn/cover.png" # optional; cluster glyph used if missing
visual: "quant-bars"     # optional, key of a project-specific visual component
log:                     # required for research-log
  - { date: "2026-12-28", note: "EEGNet baseline: 0.41 accuracy vs 0.25 chance." }
---
```

## Body

Write in MDX with these sections, in this order:

```mdx
## The problem
## The approach
## Results
## What I'd do next
```

Body may use `<MetricTable />`, `<Figure src alt caption />` and `<Callout>`.

## Adding a project (agent steps)

1. Read the project's `portfolio.mdx` (each project repo produces one; see the project MD files) or its README.
2. Copy it to `content/projects/<slug>.mdx`, fix any field that fails the schema.
3. Copy media into `public/projects/<slug>/`, compress images to WebP ≤ 300 KB, videos to H.264 ≤ 8 MB.
4. If `cluster` is new, add it to the zod enum, give it an anchor position in `lib/clusters.ts` and a branch in `DecisionTreeNav`.
5. `npm run build`, then open a PR.

## Fallbacks

- `headline_metric` missing on a live project → validation error in dev, project skipped in prod.
- `visual` key with no matching component → render the cover image.
- Unknown `cluster` → validation error naming the allowed values.
