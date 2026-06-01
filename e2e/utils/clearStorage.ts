// e2e/utils/clearStorage.ts
// Shared utility to clear app storage (localStorage, sessionStorage, IndexedDB).
//
// Uses Chrome DevTools Protocol (CDP) to clear storage by origin, avoiding
// page.evaluate hangs caused by Vite HMR degradation and Dexie blocking.

import type { Page } from '@playwright/test';

export async function clearAllStorage(page: Page): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Storage.clearDataForOrigin', {
    origin: 'http://localhost:3000',
    storageTypes: 'indexeddb,local_storage,session_storage',
  });
}

export async function seedCheckinHistory(page: Page, days: number): Promise<void> {
  await page.evaluate(async (count: number) => {
    const { getActiveDatabase } = await import('/src/data/storage.js');
    const db = getActiveDatabase();
    const today = new Date();
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      await db.checkins.put({
        date: iso,
        sleepHours: 6.5 + Math.random() * 2.5,
        restHR: 50 + Math.floor(Math.random() * 25),
        hrv: 40 + Math.floor(Math.random() * 40),
        hipPain: 1 + Math.floor(Math.random() * 3),
        shoulderPain: 1 + Math.floor(Math.random() * 3),
        breathing: (['good', 'mild', 'bad'] as const)[Math.floor(Math.random() * 3)],
        weight: 70 + Math.random() * 5,
        notes: `E2E seeded #${count - i}`,
        muscleSoreness: 1 + Math.floor(Math.random() * 4),
        energy: 2 + Math.floor(Math.random() * 4),
        mood: 2 + Math.floor(Math.random() * 4),
        sleepQuality: 2 + Math.floor(Math.random() * 4),
        stress: 1 + Math.floor(Math.random() * 4),
        readiness: (['green', 'yellow', 'red'] as const)[Math.floor(Math.random() * 3)],
        ts: Date.now() + (i - count + 1) * 86400000,
      });
    }
  }, days);
}

export async function markOnboardingCompleted(page: Page): Promise<void> {
  await page.evaluate(() => {
    localStorage.setItem('fitness-tracker-onboarding-v1', JSON.stringify({ completed: true, completedAt: Date.now() }));
  });
}
