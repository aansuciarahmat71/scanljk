/* Service worker Pemindai LJK: cache-first untuk berkas aplikasi (offline penuh), diperbarui di latar belakang saat online.
   Naikkan VERSION setiap kali berkas aplikasi diganti agar perangkat guru mengambil versi baru. */
const VERSION = 'ljk-v18-10';
const SHELL = ['./', './index.html', './xlsx.full.min.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;                               // kirim ke Google Sheets dll. tidak disentuh
  const url = new URL(req.url);
  if(url.hostname === 'script.google.com' || url.hostname.endsWith('googleusercontent.com')) return;
  if(req.mode === 'navigate'){                                   // buka aplikasi: dari cache dulu, perbarui diam-diam
    e.respondWith(caches.match('./index.html').then(hit => {
      const net = fetch(req).then(r => { if(r && r.ok){ const cp = r.clone(); caches.open(VERSION).then(c => c.put('./index.html', cp)); } return r; }).catch(() => null);
      return hit || net.then(r => r || new Response('Offline dan aplikasi belum tersimpan. Buka sekali saat ada internet.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
    }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: false }).then(hit => {
    if(hit) return hit;
    return fetch(req).then(r => {                                // berkas lain (mis. OCR dari CDN): simpan setelah pertama dipakai
      if(r && (r.ok || r.type === 'opaque')){ const cp = r.clone(); caches.open(VERSION).then(c => c.put(req, cp)); }
      return r;
    });
  }));
});
