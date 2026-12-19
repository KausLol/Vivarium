# [Vivarium](https://vivarium-mu.vercel.app)

[![React](https://ziadoua.github.io/m3-Markdown-Badges/badges/React/react2.svg)](https://react.dev/)
[![TypeScript](https://ziadoua.github.io/m3-Markdown-Badges/badges/TypeScript/typescript2.svg)](https://www.typescriptlang.org/)
[![Vite](https://ziadoua.github.io/m3-Markdown-Badges/badges/ViteJS/vitejs2.svg)](https://vite.dev/)
[![MIT License](https://ziadoua.github.io/m3-Markdown-Badges/badges/LicenceMIT/licencemit2.svg)](LICENSE)

<p align="center">
  <a href="https://vivarium-mu.vercel.app">
    <img src="demo.gif" alt="Vivarium simulation preview. Click to launch the live demo." width="900">
  </a>
</p>

An artificial life simulator built with React, TypeScript, Vite and Canvas 2D. Start a six-species colony with 3,600 particles. All computation runs on the device. The app uses no authentication, external APIs or remote fonts.

<a href="https://vivarium-mu.vercel.app"><strong>Launch Vivarium</strong></a></p>

## Run locally

Install Node.js 22.12+ or 24 (npm is included), then from the project root install dependencies and start the development server:

```sh
npm ci
npm run dev
```

To build and preview the production version:

```sh
npm run build
npm run preview
```

## Explore

- Select a preset or randomize the interactions and starting positions. Restart reuses the current seed with the current settings.
- The interaction matrix sets the response of each row species to each column species. Negative values repel, positive values attract. Short-range repulsion and preset-specific rotation also shape motion.
- Use the magnet, repel, swirl, seed or erase tools by pressing and dragging. Choose a species color after selecting Seed. Zoom in to pan with the hand tool or right-drag.
- Press Space to pause or resume. Step advances one physics tick. One simulated second is 32 ticks. At high densities or large force radii, playback may run slower than the selected rate to keep the interface responsive.
- Save world stores the current positions, velocities, time and settings in local storage. Saves belong to the current browser profile and origin. Clearing site data removes them. The camera exports a PNG without the interface.

## Tests

After building, run `npm test`. Playwright starts an isolated preview on port 4199, uses Edge on Windows and Chromium elsewhere, and writes screenshots to `test-results/`. Install Chromium with `npx playwright install chromium` if needed. Set `PW_CHANNEL=chromium` to select it on Windows.

Tests cover deterministic snapshot restoration, presets, brushes, rule edits, playback, local persistence, PNG export, and responsive layouts.

## License

Released under the MIT License. See [LICENSE](LICENSE).

