# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```shell
pnpm start                       # run server on port 3000 (node --env-file=.env)
pnpm dev                         # run with auto-reload (node --watch)
npx web-push generate-vapid-keys # generate VAPID key pair
```

Requires Node >= 22 and pnpm. There are no tests or linters configured.

## Setup

Requires a `.env` file (gitignored) with `PUBLIC_VAPID_KEY` and `PRIVATE_VAPID_KEY` (see `.env.example`); `src/webpush.js` fails fast if they're missing. `VAPID_SUBJECT` is optional. The client fetches the public key from `GET /vapid-public-key`.

## Architecture

Web Push notifications example: an Express 5 server (ESM) plus a browser client with a service worker. No dotenv (native `--env-file`) and no nodemon (native `--watch`).

Push flow (end to end):

1. `src/public/main.js` registers the service worker (`worker.js`); on button click it requests permission, fetches the VAPID public key, subscribes via `PushManager`, and POSTs the subscription to `/subscription`. Existing subscriptions are re-synced on every page load; `DELETE /subscription` + `pushManager.unsubscribe()` handles opt-out.
2. `src/routes/index.js` validates and persists subscriptions in SQLite via `src/db.js` — Node's built-in `node:sqlite` (emits an ExperimentalWarning on Node 22; harmless), file at `data/subscriptions.db` (gitignored), keyed by endpoint (upsert).
3. `POST /new-message` broadcasts a **Declarative Web Push** payload (`{web_push: 8030, notification: {title, body, navigate, icon}}`) to all stored subscriptions with `TTL: 60`. A `404`/`410` from the push service deletes that subscription (expired/revoked). Responds `{sent, failed}`.
4. Safari 18.4+ renders the declarative payload natively without waking the service worker; Chrome/Firefox deliver it to `src/public/worker.js`, whose `push` handler reads `data.notification.*` and calls `showNotification` (with a `notificationclick` handler opening `notification.navigate`).

`title` and `navigate` are mandatory in the declarative notification object per the W3C/WebKit spec.

`src/index.js` is the Express entry point: middleware (morgan, JSON/urlencoded parsers), routes, and static serving of `src/public/`.
