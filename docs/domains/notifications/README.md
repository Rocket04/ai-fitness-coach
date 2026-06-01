# Notifications Domain

Browser notification management for daily reminders and weekly summaries.

## Files

| File | Description |
|------|-------------|
| `notifications.ts` | Browser Notification API — daily reminder, Monday summary, permission management |

## Key Functions

- `requestNotificationPermission()` — permission prompt
- `scheduleDailyReminder()` — daily check-in reminder
- `scheduleMondaySummary()` — weekly notification

## Coverage

- Tests: `js/domains/notifications/tests/notifications.test.ts`
