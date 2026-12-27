# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Development Commands

- **Install dependencies**: `pnpm install`
- **Start server**: `pnpm start` (`pnpm dev` restarts on changes)
- **Rebuild the video snapshot**: `pnpm update-videos` (needs `YOUTUBE_API_KEY`)

## Project Architecture

A small Express app, deployed on Vercel, that redirects visitors to a random NPR Tiny Desk concert on YouTube. Redirect speed is the main goal: the page should not wait on an API request before redirecting.

- `server.js`: Serves `/` (`index.html` with the video IDs inlined, cached on Vercel's CDN via `Vercel-CDN-Cache-Control`) and `/api/random-video` (uncached JSON; the page doesn't use it).
- `videos.js`: Holds the video list. Starts from the `videos.json` snapshot and checks the playlist (`PL1B627337ED6F55F0`, newest first) at most once a day, stopping at the first known ID. Falls back to the current list if YouTube fails.
- `.github/workflows/update-videos.yml`: Rebuilds `videos.json` weekly and commits it to `main` if it changed. It skips installing dependencies, so `scripts/update-videos.js` and `videos.js` must only use Node built-ins.
- `videos.json`: Committed snapshot, so cold starts don't page through the whole playlist (30 sequential requests).
- `index.html`: Splash page with social meta tags. An inline script picks an ID, holds the splash briefly on purpose (`SPLASH_MS`, counted from when the image is ready), then redirects.
- `public/`: Static files. On Vercel these are served by the CDN, not Express.

## Environment

- `YOUTUBE_API_KEY`: YouTube Data API v3 key. Without it the app still runs, from the snapshot only.
