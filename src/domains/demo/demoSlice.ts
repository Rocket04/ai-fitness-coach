// js/domains/demo/demoSlice.ts
// Demo + Guest mode state (initial values only)

import { AppMode } from '../../shared/types/appMode.js';

export interface DemoSlice {
  appMode: typeof AppMode[keyof typeof AppMode];
  demoMode: boolean;    // deprecated: use appMode === 'demo'
  guestMode: boolean;   // deprecated: use appMode === 'guest'
  showGuestModal: boolean;
}

export function createDemoSlice(): DemoSlice {
  return {
    appMode: AppMode.REAL,
    demoMode: false,
    guestMode: false,
    showGuestModal: false,
  };
}
