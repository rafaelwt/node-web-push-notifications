import { Router } from "express";

import webpush from "../webpush.js";
import {
  listSubscriptions,
  removeSubscription,
  saveSubscription
} from "../db.js";

const router = Router();

const isValidSubscription = (s) =>
  typeof s?.endpoint === "string" &&
  s.endpoint.startsWith("https://") &&
  typeof s?.keys?.p256dh === "string" &&
  typeof s?.keys?.auth === "string";

router.get("/vapid-public-key", (req, res) => {
  res.json({ publicKey: process.env.PUBLIC_VAPID_KEY });
});

router.post("/subscription", (req, res) => {
  if (!isValidSubscription(req.body)) {
    return res.status(400).json({ error: "Invalid push subscription" });
  }
  saveSubscription(req.body);
  res.status(201).json({});
});

router.delete("/subscription", (req, res) => {
  const { endpoint } = req.body ?? {};
  if (typeof endpoint !== "string") {
    return res.status(400).json({ error: "endpoint is required" });
  }
  removeSubscription(endpoint);
  res.status(204).end();
});

router.post("/new-message", async (req, res) => {
  const { message } = req.body ?? {};
  if (typeof message !== "string" || message.trim() === "") {
    return res.status(400).json({ error: "message is required" });
  }

  // Declarative Web Push payload: Safari renders it natively,
  // Chrome/Firefox deliver it to the service worker
  const payload = JSON.stringify({
    web_push: 8030,
    notification: {
      title: "Web Push Demo",
      body: message.trim(),
      navigate: "/",
      icon: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Archlinux-icon-crystal-64.svg/1024px-Archlinux-icon-crystal-64.svg.png"
    }
  });

  const subscriptions = listSubscriptions();
  const results = await Promise.allSettled(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(subscription, payload, { TTL: 60 });
      } catch (error) {
        // 404/410 mean the subscription expired or was revoked — drop it
        if (error.statusCode === 404 || error.statusCode === 410) {
          removeSubscription(subscription.endpoint);
        }
        throw error;
      }
    })
  );

  const sent = results.filter((r) => r.status === "fulfilled").length;
  res.json({ sent, failed: results.length - sent });
});

export default router;
