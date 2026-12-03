# Project: Tablets (case study packaging)

Goal: turn Tablets, the existing encrypted AI note-taking app, into a finished portfolio island. No new features unless something is broken. Deadline: Dec 5.

Environment: the Tablets repo (GitHub Pages site). Node 20+ for Playwright.

## Agent instructions

1. **Audit.** Run the app locally and on its GitHub Pages URL. List anything broken (console errors, failed saves, broken AI call, layout breaking below 400px). Fix only those.
2. **Explain the encryption.** Read the code and write a short, accurate section: which algorithm and mode (e.g., AES-GCM via Web Crypto), how the key is derived (e.g., PBKDF2 or Argon2, iterations, salt), where data is stored, and what the threat model is (what it protects against, what it does not). Never claim more security than the code provides.
3. **Explain the AI features.** Which model or API, what it does (summaries, search, rewriting), and how note content is handled when sent to it.
4. **Capture.** Playwright script `capture.ts` that opens the app with demo notes (never real notes), takes screenshots at 390px and 1440px, and records a 20-second walkthrough video (create a note, encrypt and lock, unlock, use an AI action). Export `screen-loop.mp4` (H.264, ≤ 8 MB, no audio).
5. **Measure.** Lighthouse scores (performance, accessibility), first load size, time to unlock a vault of 100 notes. Save to `results.json`.
6. **Output.** Refresh `README.md`; write `portfolio.mdx` (cluster `products`, visual `screen-loop`, headline metric = an honest one, e.g. "Works fully offline" or the Lighthouse score).

## Error fallbacks
- Encryption code is unclear or uses a weak scheme (e.g., hard-coded key, AES-ECB, no salt): stop and report it in the PR before writing the case study. The fix comes before the portfolio claim.
- Playwright cannot run on GitHub Pages URL: serve the build locally with `npx serve` and capture from localhost.
- AI feature needs a key that is not available: record the walkthrough without it and describe the feature with a still screenshot.
