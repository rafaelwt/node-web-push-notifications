# Node Web Push Notifications

![Node.js](https://img.shields.io/badge/Node.js-%3E%3D22-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![pnpm](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)
![web-push](https://img.shields.io/badge/web--push-3.6-4285F4)
![SQLite](https://img.shields.io/badge/SQLite-node%3Asqlite-003B57?logo=sqlite&logoColor=white)
![License](https://img.shields.io/badge/License-ISC-blue)

Web Push notifications example: an Express 5 server (ESM) that broadcasts [Declarative Web Push](https://webkit.org/blog/16535/meet-declarative-web-push/) payloads to persisted subscribers, with a service worker for browsers that don't support the declarative format yet.

![Screenshot](./screenshot.png)

## Features

- **Declarative Web Push** payload (`{ web_push: 8030, notification: {...} }`) — Safari 18.4+ renders it natively without waking the service worker; Chrome/Firefox deliver it to the service worker.
- **Persistent subscriptions** in SQLite via Node's built-in `node:sqlite` — zero extra dependencies, survives restarts, supports multiple subscribers.
- **Expired-subscription cleanup** — a `404`/`410` response from the push service removes the subscription from the database automatically.
- **Full subscription lifecycle** — permission requested behind a user gesture, re-sync on page load, and one-click unsubscribe.
- **VAPID** authentication via [`web-push`](https://github.com/web-push-libs/web-push), with fail-fast validation of missing keys and configurable contact (`VAPID_SUBJECT`).
- **Zero legacy tooling** — native `node --env-file` and `node --watch` instead of dotenv/nodemon.

## Requirements

- Node.js >= 22
- pnpm

## Getting Started

```shell
# 1. Install dependencies
pnpm install

# 2. Generate VAPID keys
npx web-push generate-vapid-keys

# 3. Configure environment
cp .env.example .env   # paste the generated keys

# 4. Run
pnpm start             # or: pnpm dev (auto-reload)
```

Open <http://localhost:3000>, click **Enable notifications**, and send a message from the form — it broadcasts to every subscribed browser.

## API

| Method | Endpoint            | Description                                            |
| ------ | ------------------- | ------------------------------------------------------ |
| GET    | `/vapid-public-key` | Returns the VAPID public key for subscription          |
| POST   | `/subscription`     | Validates and persists a push subscription (upsert)    |
| DELETE | `/subscription`     | Removes a subscription by endpoint                     |
| POST   | `/new-message`      | Broadcasts a notification; returns `{ sent, failed }`  |

## How It Works

1. `src/public/main.js` registers the service worker, requests notification permission on button click, fetches the VAPID public key, subscribes via `PushManager`, and POSTs the subscription to the server.
2. `src/routes/index.js` validates and upserts the subscription into SQLite (`src/db.js`, keyed by endpoint).
3. `POST /new-message` sends a declarative payload to every stored subscription with `TTL: 60`; push-service responses `404`/`410` (expired or revoked) delete that subscription from the database.
4. Safari 18.4+ displays the notification natively; Chrome/Firefox hand it to `src/public/worker.js`, which calls `showNotification` and opens `notification.navigate` on click.

## Production Recommendations

This example covers the push protocol correctly, but a real deployment needs more:

- **Authentication on `/new-message`** — as-is, anyone can send notifications to your subscribers. Protect it (session, API key, or admin-only route).
- **Per-user subscription model** — store subscriptions linked to user accounts so you can target individuals, not just broadcast to everyone.
- **HTTPS** — service workers and push only work over HTTPS outside `localhost`. Terminate TLS at a reverse proxy (nginx, Caddy) or platform.
- **Rate limiting** — throttle `/subscription` and `/new-message` (e.g. `express-rate-limit`) to prevent abuse.
- **Queue large broadcasts** — for thousands of subscribers, send in batches with bounded concurrency (or a job queue like BullMQ) instead of one `Promise.allSettled` burst.
- **Delivery options per message type** — tune `TTL`, `urgency`, and `topic` (e.g. low urgency for marketing, high for alerts; `topic` collapses superseded messages).
- **Real `VAPID_SUBJECT`** — push services use it to contact you about delivery problems.
- **Observability** — log/metric the `sent`/`failed` ratio and cleanup rate; a spike in `410`s usually means a bad deploy or key rotation.
- **Key rotation plan** — changing VAPID keys invalidates every subscription; clients must re-subscribe.

## Resources

- [Meet Declarative Web Push (WebKit)](https://webkit.org/blog/16535/meet-declarative-web-push/)
- [Push API (W3C)](https://www.w3.org/TR/push-api/)
- [Web Push Notifications Codelab (Google)](https://developers.google.com/web/fundamentals/codelabs/push-notifications)
- [Notification Generator](https://tests.peter.sh/notification-generator/)

## License

ISC
