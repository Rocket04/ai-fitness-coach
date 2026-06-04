// js/shared/types/appMode.ts
// Application mode enumeration

export enum AppMode {
  REAL = 'real',      // Normal persistent mode (IndexedDB)
  GUEST = 'guest',    // Temporary demo (in-memory, cleared on refresh)
  DEMO = 'demo',      // Pre-populated demo data (IndexedDB with demo data)
}
