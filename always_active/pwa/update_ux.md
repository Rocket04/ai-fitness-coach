# Service Worker Update UX Pattern

## Hook: `useServiceWorkerUpdate`

**Source:** `src/shared/hooks/useServiceWorkerUpdate.ts`

```typescript
const { updateAvailable, activateUpdate, dismissUpdate } = useServiceWorkerUpdate();
```

- `updateAvailable`: boolean — true when new SW is waiting
- `activateUpdate()` → sends `SKIP_WAITING` message, triggers reload on controller change
- `dismissUpdate()` → hides the banner (ignores the update)

## Component: `UpdateBanner.tsx`

**Source:** `src/ui/components/UpdateBanner.tsx`

- Shows when `updateAvailable === true`
- "New version available" message with Update / Dismiss buttons
- Animated slide-down entrance

## Registration: `sw-register.js`

**Source:** `public/sw-register.js`

- Registers SW at `/sw.js`
- Polls every 60s for `updatefound`
- Registers periodic sync for `daily-checkin-reminder`
- Logs controller changes

## Related Config
- `index.html` — loads `sw-register.js` at bottom of body
- `public/manifest.json` — PWA manifest with shortcuts (3 app shortcuts)
