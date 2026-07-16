self.addEventListener("push", (e) => {
  // Declarative Web Push payload: { web_push: 8030, notification: {...} }
  const { notification } = e.data.json();

  e.waitUntil(
    self.registration.showNotification(notification.title, {
      body: notification.body,
      icon: notification.icon,
      data: { navigate: notification.navigate }
    })
  );
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data.navigate));
});
