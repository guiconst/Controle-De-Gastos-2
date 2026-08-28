/**
 * sw.js — Service Worker
 * Faz cache dos arquivos do app no primeiro acesso, para que
 * tudo continue funcionando sem internet depois (offline-first).
 * Os dados em si (transações) NÃO passam por aqui — eles ficam
 * no localStorage, cuidado do js/db.js.
 */

const CACHE_NAME = "cupom-gastos-v1";

const ARQUIVOS_PARA_CACHE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/tailwind.css",
  "./css/style.css",
  "./js/utils.js",
  "./js/db.js",
  "./js/app.js",
  "./icons/icon.svg",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ARQUIVOS_PARA_CACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    caches
      .keys()
      .then((chaves) => Promise.all(chaves.filter((c) => c !== CACHE_NAME).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

// Estratégia: cache-first, com atualização em segundo plano (stale-while-revalidate)
self.addEventListener("fetch", (evento) => {
  if (evento.request.method !== "GET") return;

  evento.respondWith(
    caches.match(evento.request).then((respostaCache) => {
      const buscaRede = fetch(evento.request)
        .then((respostaRede) => {
          if (respostaRede && respostaRede.status === 200) {
            const clone = respostaRede.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(evento.request, clone));
          }
          return respostaRede;
        })
        .catch(() => respostaCache);

      return respostaCache || buscaRede;
    })
  );
});
