# Check-in Domain

Daily check-in form state and validation.

## Files

| File | Description |
|------|-------------|
| `checkinSlice.ts` | Zustand slice — 12 form field setters (sleep, RHR, HRV, subjective metrics) |
| `validation.ts` | Range validation for all check-in fields |

## Key Functions

- `validateCheckinField()` — field-level validation with range limits
- `validateCheckin()` — full form validation

## Coverage

- Both files: 100% stmts
