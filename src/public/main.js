const subscribeBtn = document.querySelector("#subscribe");
const unsubscribeBtn = document.querySelector("#unsubscribe");
const panel = document.querySelector("#panel");
const form = document.querySelector("#myform");
const message = document.querySelector("#message");
const status = document.querySelector("#status");
const statusText = document.querySelector("#status-text");
const feedback = document.querySelector("#feedback");

let registration;

function setSubscribed(subscribed) {
  status.classList.toggle("subscribed", subscribed);
  statusText.textContent = subscribed
    ? "Subscribed — notifications enabled"
    : "Not subscribed";
  subscribeBtn.hidden = subscribed;
  panel.hidden = !subscribed;
  feedback.textContent = "";
  if (subscribed) message.focus();
}

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

async function sendSubscription(subscription) {
  await fetch("/subscription", {
    method: "POST",
    body: JSON.stringify(subscription),
    headers: { "Content-Type": "application/json" }
  });
}

async function subscribe() {
  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    statusText.textContent = "Notification permission denied";
    return;
  }

  const { publicKey } = await (await fetch("/vapid-public-key")).json();

  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(publicKey)
  });

  await sendSubscription(subscription);
  setSubscribed(true);
}

async function unsubscribe() {
  const subscription = await registration.pushManager.getSubscription();
  if (subscription) {
    await fetch("/subscription", {
      method: "DELETE",
      body: JSON.stringify({ endpoint: subscription.endpoint }),
      headers: { "Content-Type": "application/json" }
    });
    await subscription.unsubscribe();
  }
  setSubscribed(false);
}

async function init() {
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
    statusText.textContent = "Push notifications are not supported in this browser";
    subscribeBtn.disabled = true;
    return;
  }

  registration = await navigator.serviceWorker.register("/worker.js", {
    scope: "/"
  });

  // Re-sync an existing subscription with the server on every load
  const existing = await registration.pushManager.getSubscription();
  if (existing) {
    await sendSubscription(existing);
    setSubscribed(true);
  }

  subscribeBtn.addEventListener("click", () =>
    subscribe().catch((err) => {
      console.error(err);
      statusText.textContent = "Subscription failed — see console";
    })
  );

  unsubscribeBtn.addEventListener("click", () =>
    unsubscribe().catch((err) => console.error(err))
  );
}

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const res = await fetch("/new-message", {
    method: "POST",
    body: JSON.stringify({ message: message.value }),
    headers: { "Content-Type": "application/json" }
  });
  const { sent, failed } = await res.json();
  feedback.textContent = `Sent to ${sent} subscriber(s)${failed ? `, ${failed} failed` : ""}`;
  form.reset();
});

init().catch((err) => console.error(err));
