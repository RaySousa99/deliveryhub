"use client";
import { useEffect } from "react";

export function PwaRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
    } else {
      // Um worker instalado anteriormente continua ativo mesmo após trocar para dev.
      // Os chunks de desenvolvimento reutilizam URLs e não podem ficar em cache.
      navigator.serviceWorker.getRegistrations().then(async registrations => {
        for (const registration of registrations) {
          const worker=registration.active || registration.waiting || registration.installing;
          if (worker && new URL(worker.scriptURL).origin===location.origin && new URL(worker.scriptURL).pathname==='/sw.js') {
            await registration.unregister();
          }
        }
        if ('caches' in window) {
          const keys=await caches.keys();
          await Promise.all(keys.filter(key=>key.startsWith('deliveryhub-') || key.startsWith('workbox-')).map(key=>caches.delete(key)));
        }
      }).catch(() => {});
    }
  }, []);
  return null;
}
