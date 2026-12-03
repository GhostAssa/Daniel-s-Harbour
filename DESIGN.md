# Daniel's Harbour — Design Rules

## Thesis

The visitor is drawn into a thinking machine that a human hand sketched. Machine intelligence (networks, clusters, trees, transformations) is rendered in crafted, tactile material: graphite, ink, paper grain, slow light. Every finished project is an island that has docked at the harbour. Every effect must show something a model does: learn, group, decide, transform.

## Tokens (`styles/tokens.css`)

```css
:root {
  /* ground: warm mid-neutral, neither dark nor light */
  --stone-100: #E4DFD5;
  --stone-200: #D9D3C7;   /* main background */
  --stone-300: #C9C2B4;
  --stone-400: #BDB6A8;   /* recessed surfaces, deep layers */

  /* ink */
  --ink:       #2B2A28;   /* text, line work */
  --ink-soft:  #5C5953;   /* secondary text */
  --ink-faint: #8C877E;   /* tertiary, distant nodes */

  /* tertiary accent: adire indigo leaning violet. Max ~5% of any screen. */
  --signal:      #3B3FD8;
  --signal-glow: rgba(59, 63, 216, 0.35);

  /* status whisper, only for research-log */
  --clay: #B0674A;

  --grain-opacity: 0.06;

  --dur-slow: 1200ms;
  --dur-mid: 600ms;
  --dur-fast: 220ms;
  --ease-weighted: cubic-bezier(0.22, 0.8, 0.2, 1);
}
```

Use `--signal` only for: signals travelling along network edges, the active cluster, cursor influence, focus rings, the current branch in navigation. Never for large fills or body text.

The background carries a subtle paper-grain texture (a tiled noise PNG or shader at `--grain-opacity`) so the neutral never reads as flat grey.

## Typography

- Fraunces for headings and body; adjust its optical size axis: large for the hero, text size for body.
- JetBrains Mono for metrics, model specs, dataset names, code.
- Scale (rem): 0.875 / 1 / 1.25 / 1.75 / 2.75 / 4.5. Body 1.0625rem, line-height 1.6, max 68ch.
- Numbers in tables: `font-variant-numeric: tabular-nums`.
- Headings: `text-wrap: balance`. Curly quotes, real ellipsis (…).
- Banned: all-caps labels, single-word headline accents, eyebrow labels above every section.

## Scenes

### 1. Arrival: data becomes a mind
- ~6,000 graphite particles (3,000 on mobile) drift in a curl-noise field on the stone ground.
- On first pointer movement (or after 2.5s if none), particles settle into a hand-drawn neural network: 4 layers, nodes as ink dots of slightly varying size, edges as lines with seeded wobble (`lib/noise.ts`), never perfectly straight.
- `--signal` pulses travel along edges toward the output layer, about one per second, faster near the cursor.
- "Daniel Rotimi" assembles from particles in Fraunces display, then the line beneath fades in: "Building intelligence for Nigeria, and for people everywhere." A smaller line: "Daniel's Harbour."
- The cursor bends nearby edges slightly, like a hand smudging ink.

### 2. Descent: layer by layer
- Scrolling moves the camera forward through the network's layers (GSAP ScrollTrigger scrubbing a CatmullRom camera path).
- Each layer is a section: Input = About, Hidden = Projects, Deeper = Research, Output = Contact.
- Depth haze uses `--stone-400`; distant nodes fade to `--ink-faint`. The feeling is being absorbed, not scrolled.

### 3. The project field: k-means made visible
- Every live project is a point placed from seeded random positions.
- Run real k-means (`lib/kmeans.ts`, k = number of distinct `cluster` values, initial centroids seeded) and animate 6–10 iterations: points move toward centroids, centroid markers (small ink crosses) shift and settle. Final assignment equals the project's `cluster` field (seed the initial centroids near each cluster's anchor so the result is deterministic).
- Each settled cluster becomes an island: an irregular ink outline (alpha-shape around its points) with the cluster name in small Fraunces italic.
- Hover a cluster: its outline thickens and its points take `--signal`. Click: the camera flies in and the projects open as floating islands with titles and one metric each.

### 4. Navigation: a decision tree
- A fixed small tree in the corner, drawn as a botanical sketch. Root → About / Projects / Research / Contact; Projects branches to each cluster.
- Choosing a branch draws a stroke along the path (SVG stroke-dashoffset) in `--signal`. Previously visited paths stay faintly in `--ink-faint`, as a record of the visit.
- Keyboard: arrow keys move between branches, Enter follows.

### 5. Transitions: morphism
- Between major sections, one point cloud morphs into the next shape: network → brain outline → map of Nigeria → a tokenised sentence (word boxes). Same particle count, positions interpolated in the vertex shader over `--dur-slow`.

### 6. Project pages (islands)
- Layout: title; one-sentence problem; a live visual specific to the project; approach; results table (`MetricTable`); demo (video or embed); links (code, paper, demo).
- `research-log` projects carry a small `--clay` mark reading "Research in progress" and a dated log of results so far.
- Project-specific visuals:
  - Compressed vision model: three bars morphing from float32 to int8 (size, latency, accuracy).
  - ECG screening: a hand-drawn ECG trace with flagged segments in `--signal`.
  - Premier League predictor: a running calibration line of predictions vs outcomes.
  - EEG words: EEG channels as ink waves converging into decoded words, then a sentence.
  - Token tax: the same sentence in English, Yoruba, Igbo and Hausa split into tokens, with counts.
  - Tablets: a looping 20-second screen capture in a hand-drawn frame.

## Motion rules

- Slow and weighted (`--ease-weighted`). No bounce, no overshoot.
- Motion is user-triggered except the arrival scene and network signals.
- Autoplay loops longer than 5 seconds have a pause control.
- Reduced motion: no camera flight, no morphs; show the static ink network SVG and settled clusters immediately.

## References to extract principles from (do not copy)

Editorial research journals, botanical field sketches, Yoruba adire indigo cloth, technical engraving. Hierarchy, pacing and material only.
