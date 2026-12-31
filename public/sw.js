// Avisos do Sítio Pé de Vento (colheita pronta). Só mostra a notificação e abre o jogo ao
// tocar; não guarda páginas nem mexe no carregamento do site.
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Sítio Pé de Vento", {
      body: data.body || "Tem colheita pronta no seu sítio!",
      icon: "/app/sitio-192.png",
      badge: "/app/sitio-192.png",
      tag: "sitio-colheita",
      data: { url: "/sitio" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/sitio";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((list) => {
      const open = list.find((c) => new URL(c.url).pathname.startsWith("/sitio"));
      if (open) return open.focus();
      return self.clients.openWindow(url);
    }),
  );
});
