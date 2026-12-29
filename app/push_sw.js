// すぐ届く通知を出す。Web 版を閉じていても、ブラウザーがここを動かす。
// 画面の読み込みには関わらない(範囲は push/ だけ)。
'use strict';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

const windows = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true });
const mine = (client) => client.url.startsWith(new URL('../', self.registration.scope).href);
// Safari は、届いたのに何も出さないと、通知そのものを止めてしまう
const mustShow = /^((?!chrome|chromium|android|firefox).)*(safari|applewebkit)/i.test(self.navigator.userAgent);

self.addEventListener('push', (event) => {
  event.waitUntil((async () => {
    let cards = [];
    try {
      cards = event.data.json().cards || [];
    } catch (_) {}
    if (!mustShow && (await windows()).some((c) => mine(c) && c.focused)) return; // 見ている間は、画面の中で知らせる
    if (cards.length === 0) cards = [{ title: '総合管理', body: '新しい知らせがあります', open: 'notices', tag: 'notice' }];
    await Promise.all(cards.map((c) => self.registration.showNotification(String(c.title), {
      body: String(c.body),
      tag: String(c.tag),
      icon: new URL('../icons/Icon-192.png', self.registration.scope).href,
      data: { open: String(c.open) },
    })));
  })());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const open = (event.notification.data && event.notification.data.open) || 'notices';
  event.waitUntil((async () => {
    const client = (await windows()).find(mine);
    if (client) {
      try {
        await client.focus();
        client.postMessage({ open });
        return;
      } catch (_) {}
    }
    const url = new URL('../', self.registration.scope);
    url.searchParams.set('open', open);
    await self.clients.openWindow(url.href);
  })());
});
