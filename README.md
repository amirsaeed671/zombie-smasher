# Zombie Smasher

[![CI](https://github.com/amirsaeed671/zombie-smasher/actions/workflows/ci.yml/badge.svg)](https://github.com/amirsaeed671/zombie-smasher/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)

A cartoon zombie-smashing game that runs in your browser and installs as a PWA. Tap the undead before they reach your fence, and spare the humans!

![Zombie Smasher gameplay](docs/promo.gif)

**[Play now](https://zombie-smasher.vercel.app)** · [Watch the video version](docs/promo.mp4)

## Features

- **Campaign:** 12 levels with up to 3 stars each
- **Endless:** survive for as long as you can
- **1v1 Versus:** share a room code and outlast a friend online
- **Drops:** speedy zombies can leave bombs and hearts, so tap them before they vanish
- **Installable:** add it to your home screen and play campaign or endless offline

## Getting started

```bash
npm install
npm run dev
```

Build for production with `npm run build`, then check the result with `npm run preview`.

| Command | What it does |
| --- | --- |
| `npm test` | Runs the unit tests once (`npm run test:watch` to keep them running) |
| `npm run typecheck` | Type-checks the project without emitting files |
| `npm run build` | Builds the single-file production bundle into `dist/` |

CI runs the type check, tests and build on every pull request and every push to `main`.

## Project layout

- `src/game/`: rules and plumbing with no UI: wave tuning (`config.ts`), spawn queues (`queue.ts`), saved progress (`storage.ts`), multiplayer (`net.ts`), sound and error reporting
- `src/components/`: React screens; `GameScreen.tsx` holds the game loop
- `src/game/__tests__/`: unit tests for the modules above
- `public/`: service worker, web manifest and icons

## Error reporting

Set `VITE_SENTRY_DSN` to send anonymous crash and multiplayer connection reports to Sentry. See `.env.example`. Reporting stays off when it's empty.

## Decisions

- **DOM and SVG instead of a canvas or game engine.** Zombies, humans and drops are plain elements drawn with inline SVG and moved by a `requestAnimationFrame` loop. Taps land on real elements, so the browser does the hit-testing, and the whole game stays in React and Tailwind without a second rendering stack.
- **Game state lives in a ref, not React state.** The loop mutates one state object each frame and forces a single re-render, so a busy wave doesn't trigger dozens of state updates per frame.
- **Difficulty is a formula, not hand-made levels.** Each wave comes from one difficulty number built from the level and wave, with speeds, spawn rate and burst chance clamped. Tuning the whole campaign means changing a few constants in `config.ts`, and the tests check that the curve only goes up and stays inside its limits.
- **No backend.** Versus mode connects two browsers directly over WebRTC through PeerJS's free public broker. Only scores, hearts and wave numbers cross the wire, a few times a second, so there's no server to host or pay for. The trade-off is that a strict NAT or firewall can block a match, which is why connection failures are reported.
- **Short room codes with no look-alikes.** Codes are 4 characters from an alphabet without 0/O or 1/I/L, and typed codes are normalised, so they're easy to read aloud and hard to mistype.
- **One HTML file.** `vite-plugin-singlefile` inlines all scripts, styles and images into `index.html`. The service worker only has to cache one page plus icons to work offline. It fetches the page from the network first, so players get new deploys, and falls back to the cached copy when offline.
- **Progress stays on the device.** Stars, best scores and settings are saved in `localStorage`. There are no accounts and nothing to sync, and a missing or corrupt save falls back to a fresh start.
- **Sound is synthesised.** Effects are generated with the Web Audio API, so there are no audio files to download or cache.
- **Error reporting is opt-in and anonymous.** Sentry only starts when a DSN is set. Reports drop user data, breadcrumbs and query strings, and room IDs are scrubbed from messages.

## Built with

React, TypeScript, Vite, Tailwind CSS and PeerJS.

## License

[MIT](LICENSE)

## Author

Made by [Amir Ali](https://amir-ali.me). Found a bug? Use **Report a bug** on the main menu.
