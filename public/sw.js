// Service Worker do RecruitInd — permanece ativo para o Chrome
// não reaparecer com a faixa "Aplicativo offline".
self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});
