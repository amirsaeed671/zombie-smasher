# Zombie Smasher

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

## Error reporting

Set `VITE_SENTRY_DSN` to send anonymous crash and multiplayer connection reports to Sentry. See `.env.example`. Reporting stays off when it's empty.

## Built with

React, TypeScript, Vite, Tailwind CSS and PeerJS.

## Author

Made by [Amir Ali](https://amir-ali.me). Found a bug? Use **Report a bug** on the main menu.
