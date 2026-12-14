/**
 * SpeakSmart - Lightweight Service Worker
 * Enables PWA installability and offline Wordbook/Flashcard access.
 * Never caches or fakes /api/gemini requests.
 */

const CACHE_NAME = 'speaksmart-v2-shell-10';
const SHELL_ASSETS = [
  './',
  './index.html',
  './demo.html',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './css/variables.css',
  './css/base.css',
  './css/layout.css',
  './css/components.css',
  './css/features.css',
  './css/rtl.css',
  './js/app.js',
  './js/auth.js',
  './js/config.js',
  './js/storage.js',
  './js/i18n.js',
  './js/icons.js',
  './js/speech.js',
  './js/audio-meter.js',
  './js/micro-ux.js',
  './js/ai.js',
  './js/demo-tour.js',
  './js/demo-player.js',
  './js/pronunciation.js',
  './js/views/splash.js',
  './js/views/auth.js',
  './js/views/welcome.js',
  './js/views/home.js',
  './js/views/speak-room.js',
  './js/views/interview.js',
  './js/views/sound-lab.js',
  './js/views/wordbook.js',
  './js/views/journey.js',
  './locales/en.json',
  './locales/hi.json',
  './locales/mr.json',
  './locales/pa.json',
  './locales/te.json',
  './locales/ta.json',
  './locales/bn.json',
  './locales/ur.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(SHELL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Never intercept or mock API requests
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/.netlify/')) {
    return;
  }

  if (event.request.method !== 'GET') return;

  // Network-first for shell so updates appear right away, falling back to cache offline
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && url.origin === self.location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request))
  );
});
