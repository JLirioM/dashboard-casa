/* Dashboard Casa: guarda la web para que abra sin cobertura.
   Los datos no pasan por aquí: app.js ya guarda los últimos en el aparato. */
var CAJA = 'dashboard-casa';

// Guarda la página con los archivos exactos que pide (app.js?v=N…), y tira los de versiones anteriores.
function guardarPagina(resp) {
  var copia = resp.clone();
  return resp.text().then(function (html) {
    var lista = [], re = /(?:href|src)="([^":]+)"/g, m;
    while ((m = re.exec(html))) lista.push(new URL(m[1], self.registration.scope).href);
    return caches.open(CAJA).then(function (c) {
      return Promise.all(lista.map(function (u) {
        return c.match(u).then(function (ya) { return ya || c.add(u); });
      })).then(function () { return c.put(self.registration.scope, copia); })
        .then(function () { return c.keys(); })
        .then(function (ks) {
          return Promise.all(ks.map(function (k) {
            return k.url === self.registration.scope || lista.indexOf(k.url) >= 0 ? null : c['delete'](k);
          }));
        });
    });
  });
}

self.addEventListener('install', function (ev) {
  ev.waitUntil(fetch(self.registration.scope).then(guardarPagina).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) { ev.waitUntil(self.clients.claim()); });

self.addEventListener('fetch', function (ev) {
  var r = ev.request;
  if (r.method !== 'GET' || r.url.indexOf(self.registration.scope) !== 0 || r.url.indexOf('version.txt') >= 0) return;
  if (r.mode === 'navigate') {
    // Con red, siempre la última; sin red o si tarda más de 4 s, la guardada.
    var red = fetch(r).then(function (resp) {
      if (resp.ok) ev.waitUntil(guardarPagina(resp.clone())['catch'](function () { }));
      return resp;
    });
    var guardada = function () { return caches.match(self.registration.scope); };
    var espera = new Promise(function (ok) { setTimeout(ok, 4000); }).then(guardada);
    ev.respondWith(Promise.race([red, espera.then(function (g) { return g || red; })])['catch'](function (e) {
      return guardada().then(function (g) { if (g) return g; throw e; });
    }));
    return;
  }
  ev.respondWith(caches.match(r).then(function (g) { return g || fetch(r); }));
});
