# Demo Domain

Synthetic data generation for demo mode and guest mode state.

## Files

| File | Description |
|------|-------------|
| `demoData.ts` | Deterministic synthetic data generator — seeded RNG, 30 days of data for real sport plans |
| `demoSlice.ts` | Zustand slice — demoMode/guestMode/showGuestModal flags |

## Key Functions

- `generateDemoData()` — full demo dataset (30 days checkins + sessions)
- `generateDemoDataForProfile()` — profile-specific demo generation

## Coverage

- Demo data: 50% stmts (profile generation untested)
