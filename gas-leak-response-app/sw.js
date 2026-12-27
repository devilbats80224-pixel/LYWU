// Retire only this obsolete service-worker registration. No cache, localStorage or IndexedDB modification.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.registration.unregister()));
