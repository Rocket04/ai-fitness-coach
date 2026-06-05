// js/domains/demo/demoSlice.ts
// Demo + Guest mode state (initial values only)

import { AppMode } from '../../shared/types/appMode.js';

export interface DemoSlice {
  appMode: typeof AppMode[keyof typeof AppMode];
  showGuestModal: boolean;
}

export function createDemoSlice(): DemoSlice {
  return {
    appMode: AppMode.REAL,
    showGuestModal: false,
  };
}
