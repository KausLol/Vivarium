# Vivarium

An artificial life simulator built with React, TypeScript, Vite and Canvas 2D. Open the site to start a six-species colony with 3,600 particles. All computation runs on the device. The app uses no authentication, external APIs or remote fonts.

## Run locally

Use Node.js 22.12+ or 24 with npm. From the project root, run `npm ci` and `npm run dev`. For a production preview, run `npm run build` followed by `npm run preview`.

## Deploy on Vercel

Import the project root into Vercel. The included [vercel.json](./vercel.json) selects Vite, runs `npm run build` and publishes `dist`. No environment variables or database are needed.

## Explore

- Select a preset or randomize the interactions and starting positions. Restart reuses the current seed with the current settings.
- The interaction matrix sets the response of each row species to each column species. Negative values repel, positive values attract. Short-range repulsion and preset-specific rotation also shape motion.
- Use the magnet, repel, swirl, seed or erase tools by pressing and dragging. Choose a species color after selecting Seed. Zoom in to pan with the hand tool or right-drag.
- Press Space to pause or resume. Step advances one physics tick. One simulated second is 32 ticks. At high densities or large force radii, playback may run slower than the selected rate to keep the interface responsive.
- Save world stores the current positions, velocities, time and settings in local storage. Saves belong to the current browser profile and origin. Clearing site data removes them. The camera exports a PNG without the interface.

## Tests

After building, run `npm test`. Playwright starts an isolated preview on port 4199, uses Edge on Windows and Chromium elsewhere, and writes screenshots to `test-results/`. Install Chromium with `npx playwright install chromium` if needed. Set `PW_CHANNEL=chromium` to select it on Windows.

Tests cover deterministic snapshot restoration, presets, brushes, rule edits, playback, local persistence, PNG export, and responsive layouts.

