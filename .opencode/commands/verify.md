---
name: verify
description: Run type-check → test → lint in order. Stop on first failure.
---

Run the project's verification pipeline step by step.

## Steps

1. Run `npm run type-check`
   - If errors → report count and file list; stop
   - If clean → proceed

2. Run `npm test -- --reporter=verbose 2>&1 | tail -40`
   - If failures → report count and failed files; stop
   - If all pass → proceed

3. Run `npm run lint 2>&1 | tail -20`
   - If errors → report and stop
   - If clean → done

4. Output:
   ```
   ✅ type-check — 0 errors
   ✅ tests — N passed (N files)
   ✅ lint — 0 errors
   ```
