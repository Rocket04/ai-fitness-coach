# Service Worker / PWA

**Sources:**
- `public/sw.js` — full service worker (cache strategies, sync, notifications)
- `public/sw-register.js` — registration with update polling
- `src/shared/hooks/useServiceWorkerUpdate.ts` — React update hook

## Cache Strategies

| Strategy | Used For |
|----------|----------|
| Cache-first | Same-origin requests (app assets) |
| Stale-while-revalidate | CDN-hosted resources |
| Network-only (dev) | Skips Vite HMR websocket to avoid breakage |
| Offline fallback | HTML fallback when offline |

## Versioning
- Cache version: `v2` (defined as `CACHE_VERSION` constant)
- On `install` event: caches are pre-populated
- On `activate` event: old caches are cleaned up

## Periodic Sync
- Registered: `daily-checkin-reminder` tag
- Interval: configured per registration (default: 1 day)
- Triggers `showDailyReminder` via broadcast channel

## Update Detection UX (`useServiceWorkerUpdate`)
- Polls for `updatefound` event every 60s
- Exposes: `updateAvailable` (boolean), `activateUpdate()` (sends SKIP_WAITING), `dismissUpdate()`
- Auto-reloads on `controllerchange` event
- UI: `UpdateBanner.tsx` component — "New version available" prompt with Update/Dismiss

## Notification Support
- `registerNotificationPermission()` — requests Notification API permission
- `showDailyReminder(checkinDone, time)` — timed check-in reminders
- `showMondaySummary(body?)` — weekly summary notification
- `cancelDailyReminder()` — cancels the pending reminder
- `getStoredNotifyTime()` / `saveNotifyTime(time)` — persist reminder time
- `saveNotifyEnabled(enabled)` — persist notification toggle

## Related
- `src/domains/notifications/notifications.ts` — Notification API wrapper
- `src/ui/components/UpdateBanner.tsx` — SW update banner UI
- `src/ui/components/OnlineStatus.jsx` — connection status indicator
- `src/shared/hooks/useOnlineStatus.ts` — reactive navigator.onLine hook
