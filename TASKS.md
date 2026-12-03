# Daniel's Harbour — Build Order

Work top to bottom. One task per branch and PR. Each task is done only when `npm run build && npm run lint` passes and the preview looks right at 390px, 768px and 1440px.

## Phase 1: Foundation (Dec 3–6)

1. **Scaffold.** Next.js + TypeScript strict, folder layout from `CLAUDE.md`, `styles/tokens.css` from `DESIGN.md`, fonts, paper-grain background, base typography. Pages render plain DOM content only.
2. **Content pipeline.** `lib/content.ts` with zod schema from `CONTENT.md`. Add two placeholder projects with `status: hidden` and one sample `live` project. Project list page and `/projects/[slug]` render from MDX.
3. **Static fallbacks first.** Ink-network SVG hero, plain project list grouped by cluster, reduced-motion path. The site must be complete and accessible without any 3D before Phase 2 starts.

## Phase 2: The arrival (Dec 6–10)

4. **ParticleField.** Instanced points, curl-noise drift, seeded. WebGL error boundary.
5. **NeuralNet.** Layered nodes, wobbling edges from `lib/noise.ts`, particle settle transition, `--signal` pulses, cursor influence.
6. **Name assembly.** Particles sample the text shape (render text to an offscreen canvas, sample points) and settle into "Daniel Rotimi".

## Phase 3: Descent and field (Dec 10–16)

7. **CameraRig.** ScrollTrigger-driven camera path through layers; sections mapped per `DESIGN.md`.
8. **lib/kmeans.ts.** From-scratch k-means with seeded init; unit tests for convergence and determinism.
9. **ClusterField.** Animated k-means iterations, island outlines, hover and click fly-in.
10. **DecisionTreeNav.** SVG tree, stroke drawing, visited paths, full keyboard support.

## Phase 4: Islands and morphs (Dec 16–24)

11. **Project page template** with `MetricTable`, `Figure`, `StatusMark` (research-log in `--clay`), log timeline.
12. **Project visuals**: quant-bars, ecg-trace, calibration-line, eeg-waves, token-split, screen-loop. Each a self-contained component taking data from frontmatter.
13. **Morph transitions** between sections (network → brain → Nigeria map → token sentence).

## Phase 5: Launch (Dec 24–31)

14. **Performance pass.** Lazy-load the 3D bundle after first paint, compress assets, measure fps on a throttled CPU, mobile degradation.
15. **Accessibility and SEO pass.** Run the checks in `web-design-guidelines`; metadata, Open Graph image (a still of the ink network with the name), sitemap of live projects only.
16. **Content in.** Add each finished project from its `portfolio.mdx`. Switch statuses to `live` or `research-log`.
17. **Anti-slop review.** Screenshot every section at three widths; remove the highest-impact generic choice in each. Fix, re-screenshot.
18. **Production deploy** on the custom domain.
