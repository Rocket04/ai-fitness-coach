# Import Domain

CSV biometrics import, Zod validation schemas, and data merging.

## Files

| File | Description |
|------|-------------|
| `csvParser.ts` | CSV parser — supports 5 date formats, semicolon/comma/tab delimiters, column header mapping |
| `importSchemas.ts` | Zod validation schemas for imported sessions/checkins |
| `mergeImportedData.ts` | Merges biometric CSV data into existing checkins |

## Key Functions

- `parseHealthSyncCSV()` — flexible CSV parsing
- `validateImportData()` — Zod schema validation (auto-detects Dexie v2 or legacy format)
- `mergeImportedBiometrics()` — data merge with conflict resolution

## Coverage

- CSV parser: 90.14% stmts
- Import schemas: 100% stmts
- Merge: tested
