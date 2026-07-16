import webpush from "web-push";

const { VAPID_SUBJECT, PUBLIC_VAPID_KEY, PRIVATE_VAPID_KEY } = process.env;

if (!PUBLIC_VAPID_KEY || !PRIVATE_VAPID_KEY) {
  throw new Error(
    "Missing PUBLIC_VAPID_KEY / PRIVATE_VAPID_KEY. Generate them with " +
      "`npx web-push generate-vapid-keys` and set them in .env (see .env.example)."
  );
}

// Push services use this contact to reach you about delivery problems —
// set a real address in production
webpush.setVapidDetails(
  VAPID_SUBJECT ?? "mailto:admin@example.com",
  PUBLIC_VAPID_KEY,
  PRIVATE_VAPID_KEY
);

export default webpush;
