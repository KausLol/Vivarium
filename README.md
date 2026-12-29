# Vivarium

[![React](https://ziadoua.github.io/m3-Markdown-Badges/badges/React/react2.svg)](https://react.dev/)
[![TypeScript](https://ziadoua.github.io/m3-Markdown-Badges/badges/TypeScript/typescript2.svg)](https://www.typescriptlang.org/)
[![Vite](https://ziadoua.github.io/m3-Markdown-Badges/badges/ViteJS/vitejs2.svg)](https://vite.dev/)
[![MIT License](https://ziadoua.github.io/m3-Markdown-Badges/badges/LicenceMIT/licencemit2.svg)](LICENSE)

**[Launch Vivarium](https://vivarium.kauslol.workers.dev)** · [Try an experiment](#try-an-experiment) · [Run locally](#run-locally)

Vivarium is a browser-based artificial life simulator. Give each species a few rules for attraction and repulsion, then watch thousands of particles form colonies, swirls, and moving chains. The patterns emerge from local interactions.

<p align="center">
  <a href="https://vivarium.kauslol.workers.dev">
    <img src="demo.gif" alt="Colored particles gathering into moving colonies in Vivarium" width="900">
  </a>
</p>

The demo opens with **3,600 particles across six species**. Everything runs on your device. No account or installation is required.

## Try an experiment

In the default **Colonies** ecosystem, species A is drawn to B, while B moves away from A. Change one rule to see what happens when both species attract each other.

1. Open **Interaction matrix**. Each row represents the species that reacts, and each column represents the neighbor it reacts to.
2. Select **B → A** and move the slider from **−18** to **+34**. Leave **A → B** at **+34**.
3. Close the matrix and watch where the two colors gather. Use **Reset rules** in the matrix to bring back the chase.

The two directions are independent. Positive values pull particles together, and negative values push them apart. At very short distances, all particles repel each other.

## Explore the simulation

| Control | What you can do |
| --- | --- |
| **Ecosystem** | Switch between Colonies, Rosettes, Swarm, Cyclones, Ribbons, and Helix—each tuned with its own morphology and life-cycle balance. Use **Randomize** for new rules, forms, and starting positions. |
| **Parameters** | Simulate up to 6,000 particles across eight species. Adjust force radius, friction, and motion trails as the world runs. |
| **Species forms** | Choose a shape and size for each species. Enable size-based collisions to give larger particles more space. |
| **Ecology & life** | Toggle energy-driven life cycles where cells feed, share vitality, divide into slightly mutated daughters, and fade when starved. Inspect live population waves in the sparkline strip, tune metabolism, feeding, and mutation, or trigger a **Bloom wave**. |
| **Fluid field** | Toggle the diffusing nutrient and pheromone fluid backdrop. Organisms leave soft colored trails and steer toward food blooms that fuel growth. |
| **Canvas tools** | Drag to attract, repel, swirl, feed nutrient blooms, or erase particles. Select **Seed**, choose a species color, and paint new particles into the world. |
| **Playback** | Press <kbd>Space</kbd> to pause or resume. Step forward one tick, change speed from 0.5× to 4×, or restart with the same seed and current settings. |
| **Display settings** | Switch palettes, resize particles, toggle cell nuclei or the reference grid, and let particles wrap across the edges. |

**Save world** captures positions, velocities, energy, mutated sizes, population history, nutrient/pheromone fields, rules, and simulation time. Reopen a snapshot from **My worlds** to continue the simulation. Saves stay in the current browser profile on the same site, so clearing site data removes them. Use the camera to download a PNG of the current view.

## Run locally

Use Node.js 22.12+ or 24 with npm.

```sh
git clone https://github.com/KausLol/Vivarium.git
cd Vivarium
npm ci
npm run dev
```

Open the local URL printed by Vite.

### Build and deploy

Run `npm run build` to type-check the project and build the static site in `dist/`. Run `npm run preview` to serve that build locally.

To deploy on Vercel, import the repository with the project root as the root directory. [vercel.json](vercel.json) sets the build command and output directory. No database, API keys, or environment variables are required.

### Run tests

```sh
npm run build
npm test
```

Playwright starts a preview on port `4199` and checks snapshot restoration, controls, PNG export, and desktop and mobile layouts. Screenshots go to `test-results/`.

Tests use Edge on Windows and Chromium elsewhere. If Chromium is missing, run `npx playwright install chromium`. To use Chromium on Windows, set `PW_CHANNEL=chromium` before running the tests.

## How it works

- [Simulation engine](src/simulation.ts) - TypeScript updates the world at 32 ticks per simulated second. A spatial grid limits each particle's search to nearby cells. Each pair is evaluated once, with a separate force for each direction.
- [Renderer](src/viewport.ts) - Canvas 2D draws the species, motion trails, and zoomed view.
- [Interface](src/main.tsx) - React connects playback, pointer input, and saved worlds to the engine. The [control panels](src/controls.tsx) handle rule and species edits.

## License

[MIT](LICENSE) © 2026 KausLol

