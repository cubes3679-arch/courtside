'use strict';
const cacheName = 'courtside-shell-v29';
const root = new URL('./', self.location.href);
const shell = ['./','manifest.webmanifest','icon-192.png','icon-512.png','team.webp','style.css?v=29','names.js','court.js?v=29','layout.js?v=29','playback.js?v=29','install.js?v=29','story.js?v=29','clutch.js?v=29','coach.js?v=29','legacy.js?v=29','season.js?v=29','season.css?v=29','national.js?v=29','faces1.webp','faces2.webp','guide.js?v=29','game.js?v=29','music/practice.mp3','music/game.mp3'];
const paths = new Set(shell.map(path=>new URL(path,root).href));
self.addEventListener('install', event=>{
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName);
    await Promise.all([...paths].map(async url=>{
      const response = await fetch(url,{cache:'reload'});
      if (!response.ok || response.redirected) throw new Error('Asset unavailable');
      await cache.put(url,response);
    }));
  })());
});
self.addEventListener('activate', event=>{
  event.waitUntil((async()=>{
    for(const key of await caches.keys()){
      if(key.startsWith('courtside-shell-') && key!==cacheName) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  const request = event.request;
  if (request.method!=='GET' || !paths.has(request.url)) return;
  event.respondWith((async()=>{
    try { return await fetch(request); }
    catch (error) {
      const cache = await caches.open(cacheName);
      const cached = await cache.match(request.url);
      if (!cached) throw error;
      return cached;
    }
  })());
});
