# Daniel's Harbour — Agent Instructions

You are building **Daniel's Harbour**, the portfolio of Daniel Rotimi (CS & AI, University of Ibadan; GitHub: GhostAssa). Read these files before writing any code, in this order:

1. `DESIGN.md`: visual thesis, palette, type, scenes, motion rules. It overrides your own taste.
2. `CONTENT.md`: the project file format. The site is driven entirely by these files.
3. `TASKS.md`: build order. Work one task at a time, top to bottom.

## Stack (do not swap without asking)

- Next.js (App Router) + TypeScript, strict mode
- React Three Fiber + @react-three/drei for 3D; custom GLSL for ink and particles
- GSAP + ScrollTrigger for scroll-driven camera paths
- MDX content: `gray-matter` + `next-mdx-remote/rsc`, files in `content/projects/*.mdx`
- Plain CSS modules + CSS custom properties for tokens. No Tailwind, no UI kits, no component libraries.
- Fonts via `next/font/google`: Fraunces (display + body), JetBrains Mono (data)
- Deploy: Vercel (push to `main` = production; any other branch = preview)

## Repo layout

```
app/                  routes: / , /projects/[slug] , /research , /about
components/scene/     3D: ParticleField, NeuralNet, ClusterField, CameraRig, Morph
components/ui/        DecisionTreeNav, ProjectIsland, MetricTable, StatusMark
lib/content.ts        reads + validates content/projects/*.mdx
lib/kmeans.ts         real k-means (from scratch) used by ClusterField
lib/noise.ts          seeded noise for hand-drawn line wobble
content/projects/     one .mdx per project
public/projects/<slug>/  images and videos per project
styles/tokens.css     every colour, size and duration lives here
```

## Non-negotiables

- **Only `status: live` and `status: research-log` projects render.** `hidden` never appears anywhere, including the sitemap and 3D field.
- Every colour comes from `styles/tokens.css`. No hex values in components.
- Honour `prefers-reduced-motion`: render the static ink illustration and plain lists instead of 3D motion.
- Mobile (< 768px) or low-power devices (check `navigator.hardwareConcurrency <= 4`): halve particle count, drop post-processing, keep the clusters.
- Animate only `transform`, `opacity` and shader uniforms. Never `transition: all`.
- Hit 60 fps on a mid-range laptop. Lighthouse performance ≥ 85 on mobile, accessibility ≥ 95.
- Every interactive element is keyboard-reachable with a visible focus ring in the accent colour.
- Every 3D scene has a DOM equivalent (headings, links, project list) for screen readers and SEO.

## Anti-slop gate (run on every component you add)

Cut or rework anything that:
- could be pasted into an unrelated site unchanged,
- is decoration with no meaning (it must show learning, grouping, deciding or transforming),
- uses: purple-blue gradients, glassmorphism cards, glowing neon, emoji icons, bouncy springs, numbered 01/02/03 eyebrows on non-sequences, all-caps labels, one highlighted word in a headline, generic stock "AI brain" imagery.

## Working rules

- One task from `TASKS.md` per branch: `task/<number>-<short-name>`. Open a PR, and let the Vercel preview be checked before merge.
- After each task, run `npm run build && npm run lint`. Fix all errors before reporting done.
- When something in `DESIGN.md` is technically impossible or too slow, implement the closest version and write the trade-off in the PR description. Do not silently drop it.

## Error fallbacks

- **WebGL unavailable or context lost:** catch in a top-level `<Canvas>` error boundary and render the static ink SVG hero plus the DOM project list.
- **Shader compile error:** log it once, fall back to `MeshBasicMaterial` lines in `--ink`.
- **Malformed project file:** `lib/content.ts` validates with zod. In development, throw with the file name and field. In production, skip that project and log a warning, never crash the build.
- **Missing image:** render the project's cluster glyph instead of a broken image.
- **Font load failure:** fall back stack `Georgia, serif` / `ui-monospace, monospace`.
