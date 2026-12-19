// FINANCIFY — modo offline. Guarda os ARQUIVOS do app no aparelho: abre sem internet. Os DADOS não passam por aqui.
// Arquivo novo usado pelo app → entra na lista ARQ e a versão V muda.
const V = 'financas-v1-3-1';
const ARQ = ['./', 'index.html', 'manifest.json', 'css/app.css',
  'js/app.js', 'js/util.js', 'js/store.js', 'js/padrao.js', 'js/ui.js', 'js/backup.js', 'js/drive.js',
  'js/regras.js', 'js/regras/base.js', 'js/regras/busca.js', 'js/regras/metas.js', 'js/regras/consultor.js',
  'js/acoes.js', 'js/acoes/nucleo.js', 'js/acoes/lancamentos.js', 'js/acoes/ajustes.js', 'js/acoes/metas.js',
  'js/views/mes.js', 'js/views/ano.js', 'js/views/ajustes.js', 'js/views/busca.js', 'js/views/metas.js', 'js/views/extras.js',
  'assets/fonts/jersey10-latin.woff2', 'assets/fonts/jersey10-latin-ext.woff2',
  'assets/icon-192.png', 'assets/icon-512.png', 'assets/icon-maskable-512.png'];
/* cada arquivo é guardado sozinho: se um faltar, os outros ficam guardados mesmo assim */
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(V).then((c) => Promise.all(ARQ.map((u) => c.add(u).catch(() => {}))))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
/* rede primeiro (pega a versão nova); sem internet, usa a cópia guardada */
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(r).then((res) => { if (res.ok) { const copia = res.clone(); caches.open(V).then((c) => c.put(r, copia)); } return res; })
    .catch(() => caches.match(r).then((m) => m || caches.match('index.html'))));
});
