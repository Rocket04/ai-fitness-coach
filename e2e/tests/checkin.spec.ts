import { test, expect, Page } from '@playwright/test';
import { CheckinPage } from '../pages/CheckinPage';
import { TodayPage } from '../pages/TodayPage';

async function setCheckinTier(page: Page, tier: 'full' | 'medium' | 'light') {
  await page.waitForSelector('.bottom-nav', { timeout: 10000 });
  await page.evaluate(async (tierValue) => {
    await new Promise<void>((resolve, reject) => {
      const req = window.indexedDB.open('FitnessAppDB');
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('settings', 'readwrite');
        const store = tx.objectStore('settings');
        store.put({ key: 'checkinTier', value: JSON.stringify(tierValue) });
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); reject(tx.error); };
      };
      req.onerror = () => reject(req.error);
    });
  }, tier);
}

// ─── Tests ───

test.describe('Checkin', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('fitness-tracker-onboarding-v1', JSON.stringify({ completed: true, completedAt: Date.now() }));
    });
    await page.goto('/');
    await page.waitForSelector('.bottom-nav', { timeout: 15000 });
  });

  test('Checkin — full tier submission → recovery score updates', async ({ page }) => {
    const checkin = new CheckinPage(page);

    await test.step('Set full tier', async () => {
      await setCheckinTier(page, 'full');
      await page.reload();
      await page.waitForSelector('.bottom-nav', { timeout: 10000 });
    });

    await test.step('Navigate to Log page', async () => {
      await page.locator('[data-testid="nav-log"]').click();
      await page.waitForLoadState('domcontentloaded');
    });

    await test.step('Submit full tier check-in', async () => {
      await checkin.submitFullTier(75, 58, 65, 7.5, 2);
    });

    await test.step('Verify recovery score on Today page', async () => {
      await page.locator('[data-testid="nav-today"]').click();
      await page.waitForLoadState('domcontentloaded');
      const score = await page.locator('[data-testid="checkin-trigger"] .readiness-ring__score').textContent();
      const parsed = parseInt(score?.trim() || '', 10);
      expect(parsed).toBeGreaterThan(0);
    });
  });

  test('Checkin — medium tier submission → recovery score updates', async ({ page }) => {
    const checkin = new CheckinPage(page);

    await test.step('Set medium tier', async () => {
      await setCheckinTier(page, 'medium');
      await page.reload();
      await page.waitForSelector('.bottom-nav', { timeout: 10000 });
    });

    await test.step('Navigate to Log page', async () => {
      await page.locator('[data-testid="nav-log"]').click();
      await page.waitForLoadState('domcontentloaded');
    });

    await test.step('Submit medium tier check-in', async () => {
      await checkin.submitMediumTier(76, 62, 3);
    });

    await test.step('Verify recovery score updates', async () => {
      await page.locator('[data-testid="nav-today"]').click();
      await page.waitForLoadState('domcontentloaded');
      const score = await page.locator('[data-testid="checkin-trigger"] .readiness-ring__score').textContent();
      const parsed = parseInt(score?.trim() || '', 10);
      expect(parsed).toBeGreaterThan(0);
    });
  });

  test('Checkin — light tier submission → recovery score updates', async ({ page }) => {
    const checkin = new CheckinPage(page);

    await test.step('Set light tier', async () => {
      await setCheckinTier(page, 'light');
      await page.reload();
      await page.waitForSelector('.bottom-nav', { timeout: 10000 });
    });

    await test.step('Navigate to Log page', async () => {
      await page.locator('[data-testid="nav-log"]').click();
      await page.waitForLoadState('domcontentloaded');
    });

    await test.step('Submit light tier check-in', async () => {
      await checkin.submitLightTier(74, 2);
    });

    await test.step('Verify recovery score updates', async () => {
      await page.locator('[data-testid="nav-today"]').click();
      await page.waitForLoadState('domcontentloaded');
      const score = await page.locator('[data-testid="checkin-trigger"] .readiness-ring__score').textContent();
      const parsed = parseInt(score?.trim() || '', 10);
      expect(parsed).toBeGreaterThan(0);
    });
  });

  test('Checkin — empty submission → validation error', async ({ page }) => {
    const checkin = new CheckinPage(page);

    await test.step('Navigate to Log page', async () => {
      await checkin.goto();
      await checkin.form.waitFor({ state: 'visible', timeout: 5000 });
    });

    await test.step('Submit without filling any fields', async () => {
      await checkin.submitButton.click();
    });

    await test.step('Verify validation error message', async () => {
      const error = await checkin.getValidationErrors();
      expect(error).toContain('хотя бы одно поле');
    });
  });

  test('Checkin — trend indicators → display when historical data exists', async ({ page }) => {
    const checkin = new CheckinPage(page);

    await test.step('Seed 3 days of check-in history and set tier', async () => {
      await page.waitForSelector('.bottom-nav', { timeout: 10000 });
      await page.evaluate(async () => {
        const today = new Date();
        const db = await new Promise<IDBDatabase>((resolve, reject) => {
          const req = window.indexedDB.open('FitnessAppDB');
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });

        const tierTx = db.transaction('settings', 'readwrite');
        tierTx.objectStore('settings').put({ key: 'checkinTier', value: JSON.stringify('full') });
        await new Promise<void>(r => { tierTx.oncomplete = () => r(); });

        const checkinTx = db.transaction('checkins', 'readwrite');
        const store = checkinTx.objectStore('checkins');
        for (let i = 2; i >= 0; i--) {
          const d = new Date(today);
          d.setDate(d.getDate() - i);
          store.put({
            date: d.toISOString().slice(0, 10),
            weight: 75 + i * 0.5,
            restHR: 60 + i,
            hrv: 55 + i * 2,
            sleepHours: 7 + i * 0.2,
            muscleSoreness: 2,
            energy: 4,
            mood: 4,
            sleepQuality: 4,
            stress: 2,
            hipPain: 1,
            shoulderPain: 1,
            breathing: 'good' as const,
            notes: `Seed day ${i}`,
            readiness: 'green' as const,
            ts: Date.now() - i * 86400000,
          });
        }
        await new Promise<void>(r => { checkinTx.oncomplete = () => r(); });
        db.close();
      });
      await page.reload();
      await page.waitForSelector('.bottom-nav', { timeout: 10000 });
    });

    await test.step('Navigate to Log page and open form', async () => {
      await checkin.goto();
      await checkin.form.waitFor({ state: 'visible', timeout: 5000 });
    });

    await test.step('Fill and submit new check-in', async () => {
      await checkin.submitFullTier(75, 60, 60, 8, 2);
    });

    await test.step('Verify trend indicators are visible', async () => {
      const hasTrend = await page.locator('.trend-indicator, .checkin-sparkline-row').first().isVisible().catch(() => false);
      expect(hasTrend).toBe(true);
    });
  });
});
