#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Golden Path Audit — tests the app against docs/vision/golden-path.md."""

import re, sys, json, os
from playwright.sync_api import sync_playwright

BASE = "http://localhost:3000"

class Audit:
    def __init__(self):
        self.r = {"passed": [], "warnings": [], "failures": [], "screenshots": [], "scenes": {}}

    def ok(self, scene, check, detail=""):
        self.r["passed"].append("[%s] %s %s" % (scene, check, ("- " + detail) if detail else ""))
        self._inc(scene, "passed")

    def warn(self, scene, check, detail=""):
        self.r["warnings"].append("[%s] %s %s" % (scene, check, ("- " + detail) if detail else ""))

    def fail(self, scene, check, detail=""):
        self.r["failures"].append("[%s] %s %s" % (scene, check, ("- " + detail) if detail else ""))

    def _inc(self, scene, status):
        self.r["scenes"].setdefault(scene, {"passed": 0, "warnings": 0, "failures": 0})
        self.r["scenes"][scene][status] += 1

    def js(self, code):
        return self.page.evaluate(code)

    def ss(self, name):
        path = os.path.join("/tmp", name)
        self.page.screenshot(path=path, full_page=True)
        self.r["screenshots"].append(name)

    def visible(self, sel):
        el = self.page.query_selector(sel)
        return bool(el and el.is_visible())

    def run(self):
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True, args=["--no-sandbox"])
            ctx = browser.new_context(viewport={"width": 375, "height": 812}, locale="ru-RU")
            self.page = ctx.new_page()
            self.cerrs = []

            self.page.on("console", lambda m: self.cerrs.append(str(m)[:200]) if m.type == "error" else None)
            self.page.on("pageerror", lambda e: self.cerrs.append(str(e)[:200]))

            try:
                self._infra()
                self._s1_onboarding()
                self._s2_checkin()
                self._s3_workout()
                self._s4_adaptation()
                self._s5_low_recovery()
            except Exception as e:
                import traceback
                self.fail("Fatal", str(e)[:200])
                self.fail("Fatal", traceback.format_exc()[:300])

            for e in self.cerrs[:5]:
                self.warn("Console", e[:150])

            browser.close()
        return self.r

    # ──────────────────────────────────────────────
    # Helpers
    # ──────────────────────────────────────────────

    def _nav(self):
        self.page.goto(BASE, wait_until="domcontentloaded", timeout=15000)
        self.page.wait_for_timeout(2000)

    def _reload(self):
        self.page.reload(wait_until="domcontentloaded")
        self.page.wait_for_timeout(1500)

    def _clear(self):
        self.js("""() => {
            ['FitnessAppDB','SmartFitnessCoachDemo'].forEach(n => { try { indexedDB.deleteDatabase(n) } catch(e) {} });
            localStorage.clear(); sessionStorage.clear();
        }""")

    def _onb(self):
        self.js("""() => localStorage.setItem('fitness-tracker-onboarding-v1',
            JSON.stringify({completed:true,completedAt:Date.now()}))""")

    def _seed1(self):
        self.js("""(async () => {
            let s; try { const m = await import('/js/data/storage.js'); s = m.saveCheckin; }
            catch { const m = await import('/js/core/storage.js'); s = m.saveCheckin; }
            const t = new Date().toISOString().slice(0,10);
            await s({date:t, sleepHours:7.5, restHR:62, hrv:55, hipPain:1, shoulderPain:1,
                breathing:'good', weight:75, notes:'', muscleSoreness:2, energy:4, mood:4,
                sleepQuality:4, stress:2, readiness:'green', ts:Date.now()});
        })()""")

    def _seed_low(self):
        self.js("""(async () => {
            let s; try { const m = await import('/js/data/storage.js'); s = m.saveCheckin; }
            catch { const m = await import('/js/core/storage.js'); s = m.saveCheckin; }
            for (let i = 2; i >= 0; i--) {
                const d = new Date(); d.setDate(d.getDate() - i);
                const is = d.toISOString().slice(0,10);
                await s({date:is, sleepHours:4, restHR:78, hrv:25, hipPain:4, shoulderPain:4,
                    breathing:'bad', weight:75, notes:'Low recovery', muscleSoreness:5, energy:1,
                    mood:2, sleepQuality:1, stress:5, readiness:'red', ts:d.getTime()});
            }
        })()""")

    def _score_text(self):
        return self.js("""() => {
            const el = document.querySelector('.readiness-ring__score');
            return el ? el.textContent.trim() : null;
        }""")

    # ──────────────────────────────────────────────
    # Infrastructure
    # ──────────────────────────────────────────────

    def _infra(self):
        s = "Infrastructure"
        self._nav()
        self.ok(s, "PWA manifest link") if self.visible('link[rel="manifest"]') else self.warn(s, "PWA manifest")
        self.ok(s, "Theme color meta") if self.visible('meta[name="theme-color"]') else self.warn(s, "Theme color meta")
        csp = self.page.query_selector('meta[http-equiv="Content-Security-Policy"]')
        if csp:
            c = csp.get_attribute("content") or ""
            self.ok(s, "CSP script-src policy") if "script-src" in c else self.warn(s, "CSP missing script-src")
        else:
            self.warn(s, "No CSP meta tag")
        stores = self.js("""() => new Promise(r => {
            const req = indexedDB.open('FitnessAppDB');
            req.onsuccess = () => { r(Array.from(req.result.objectStoreNames)); req.result.close(); };
            req.onerror = () => r([]);
        })""")
        self.ok(s, "IndexedDB stores: %s" % stores) if stores else self.fail(s, "IndexedDB not found")

    # ──────────────────────────────────────────────
    # Act I Scene 1: Onboarding
    # ──────────────────────────────────────────────

    def _s1_onboarding(self):
        s = "Act I: Onboarding"
        self._nav()
        self.ss("s1-initial.png")

        # Complete onboarding via localStorage flag
        self._onb()
        self._reload()

        ok = self.visible('[data-testid="nav-today"], .bottom-nav__item')
        self.ok(s, "Bottom nav renders") if ok else self.fail(s, "Bottom nav missing")

        ok = self.visible('[data-testid="recovery-ring"], [data-testid="checkin-trigger"], .readiness-ring')
        self.ok(s, "Recovery ring visible") if ok else self.fail(s, "Recovery ring missing")

        tc = self.visible('[data-testid="training-card"], .training-header')
        rc = self.visible('[data-testid="rest-day-card"], .rest-day-card')
        self.ok(s, "Training/rest card present") if (tc or rc) else self.warn(s, "No training/rest card")

        tabs = self.page.query_selector_all('[data-testid^="nav-"], .bottom-nav__item')
        self.ok(s, "4 navigation tabs found") if len(tabs) >= 4 else self.warn(s, "Found %d tabs" % len(tabs))
        self.ss("s1-after-onboarding.png")

    # ──────────────────────────────────────────────
    # Act I Scene 2: Daily Check-in
    # ──────────────────────────────────────────────

    def _s2_checkin(self):
        s = "Act I: Check-in"
        self._nav()
        self._clear()
        self._onb()
        self._reload()
        self._seed1()
        self._reload()

        score = self._score_text()
        has = score and score not in ("--", "")
        self.ok(s, "Recovery score = %s" % score) if has else self.fail(s, "No recovery score")

        pill = self.visible('.status-pill')
        self.ok(s, "Status pill visible") if pill else self.warn(s, "No status pill")

        color = self.js("""() => {
            const c = document.querySelector('.readiness-ring svg circle');
            return c ? (c.getAttribute('stroke') || '') : null;
        }""")
        if color:
            self.ok(s, "Ring stroke: %s" % color[:30])
        self.ss("s2-checkin.png")

    # ──────────────────────────────────────────────
    # Act II Scene 3: Workout Tracking
    # ──────────────────────────────────────────────

    def _s3_workout(self):
        s = "Act II: Workout"
        self._nav()
        self._clear()
        self._onb()
        self.js("""(async () => {
            const t = new Date().toISOString().slice(0,10);
            const d = new Date().getDay() || 7;
            localStorage.setItem('fitness-tracker-settings', JSON.stringify({startDate:t, trainDays:[d]}));
            let sc; try { const m = await import('/js/data/storage.js'); sc = m.saveCheckin; }
            catch { const m = await import('/js/core/storage.js'); sc = m.saveCheckin; }
            await sc({date:t, sleepHours:7.5, restHR:62, hrv:55, hipPain:1, shoulderPain:1,
                breathing:'good', weight:75, notes:'', muscleSoreness:2, energy:4, mood:4,
                sleepQuality:4, stress:2, readiness:'green', ts:Date.now()});
        })()""")
        self._reload()

        # Check for any training-related UI
        start = self.visible('button:has-text("Начать"), [data-testid="start-workout"]')
        ex = self.visible('[data-testid="exercise-list"], [class*="exercise"]')
        self.ok(s, "Workout UI available") if (start or ex) else self.warn(s, "No workout UI")

        # Log tab
        log = self.page.query_selector('[data-testid="nav-log"]')
        if log:
            log.click()
            self.page.wait_for_timeout(800)
            self.ss("s3-log.png")
            form = self.visible('[data-testid="checkin-form"], input, textarea')
            self.ok(s, "Log tab has form") if form else self.warn(s, "Log tab no form")
        else:
            self.warn(s, "Log tab not found")

    # ──────────────────────────────────────────────
    # Act III Scene 4: Adaptation
    # ──────────────────────────────────────────────

    def _s4_adaptation(self):
        s = "Act III: Adaptation"
        self._nav()
        self._clear()
        self._onb()
        self.js("""(async () => {
            let sc, ss;
            try { const m = await import('/js/data/storage.js'); sc = m.saveCheckin; ss = m.saveSession; }
            catch { const m = await import('/js/core/storage.js'); sc = m.saveCheckin; ss = m.saveSession; }
            const t = new Date();
            for (let i = 6; i >= 0; i--) {
                const d = new Date(t); d.setDate(d.getDate() - i);
                const is = d.toISOString().slice(0,10);
                await sc({date:is, sleepHours:8, restHR:58, hrv:65, hipPain:1, shoulderPain:1,
                    breathing:'good', weight:75, notes:'', muscleSoreness:2, energy:5, mood:5,
                    sleepQuality:5, stress:1, readiness:'green', ts:d.getTime()});
            }
            for (let i = 5; i >= 0; i--) {
                const d = new Date(t); d.setDate(d.getDate() - i);
                const is = d.toISOString().slice(0,10);
                await ss({key:is+'_A', date:is, type:'A', completed:true, readiness:'green', rpe:7,
                    durationMinutes:45, sessionLoad:250, mode:'full', updatedAt:d.getTime(), notes:'',
                    exerciseResults:[{exerciseName:'Подтягивания', plannedSets:3, completedSets:3,
                        completed:true, sets:[{setNumber:1,completed:true,repsDone:8,rpe:7},
                        {setNumber:2,completed:true,repsDone:7,rpe:8},{setNumber:3,completed:true,repsDone:6,rpe:9}]},
                        {exerciseName:'Жим лёжа', plannedSets:3, completedSets:3, completed:true,
                        sets:[{setNumber:1,completed:true,repsDone:10,rpe:6},{setNumber:2,completed:true,repsDone:9,rpe:7},
                        {setNumber:3,completed:true,repsDone:8,rpe:8}]}], plannedTotalSets:6});
            }
        })()""")
        self._reload()

        txt = self.page.inner_text("body").lower()
        adapted = any(w in txt for w in ["adherence", "выполнен", "прогресс", "нагрузк", "объём", "увеличен"])
        self.ok(s, "Adaptation indicators present") if adapted else self.warn(s, "No adaptation indicators")
        self.ss("s4-adaptation.png")

    # ──────────────────────────────────────────────
    # Act III Scene 5: Low Recovery
    # ──────────────────────────────────────────────

    def _s5_low_recovery(self):
        s = "Act III: Low Recovery"
        self._nav()
        self._clear()
        self._onb()
        self._seed_low()
        self._reload()

        score = self._score_text()
        has = score and score not in ("--", "")
        if has:
            try:
                v = int(re.sub(r'[^0-9]', '', score))
                self.ok(s, "Low score = %d" % v) if v < 60 else self.warn(s, "Score not low: %d" % v)
            except ValueError:
                self.warn(s, "Non-numeric score: %s" % score[:10])
        else:
            self.fail(s, "No recovery score")

        pill = self.visible('.status-pill')
        self.ok(s, "Status pill visible") if pill else self.warn(s, "No status pill")

        txt = self.page.inner_text("body").lower()
        warned = any(w in txt for w in ["осторожн", "снижен", "адаптирован", "ниже среднего",
            "восстановлен", "warning", "reduced", "caution", "лёгк", "technique"])
        self.ok(s, "Warning text present") if warned else self.warn(s, "No warning text")

        why = any(w in txt for w in ["почему", "why", "причина", "recommendation", "рекомендац"])
        self.ok(s, "Why/explanation present") if why else self.warn(s, "No why/explanation text")
        self.ss("s5-low-recovery.png")


def report(r):
    print("\n" + "=" * 64)
    print("  GOLDEN PATH AUDIT RESULTS")
    print("=" * 64)
    for name, c in r.get("scenes", {}).items():
        p, w, f = c.get("passed", 0), c.get("warnings", 0), c.get("failures", 0)
        icon = "[PASS]" if f == 0 and w == 0 else ("[WARN]" if f == 0 else "[FAIL]")
        print("  %s %s  (%d pass, %d warn, %d fail)" % (icon, name[:55], p, w, f))
    print()
    for status, label in [("failures", "[FAIL]"), ("warnings", "[WARN]"), ("passed", "[PASS]")]:
        items = r.get(status, [])
        if items:
            print("  %s (%d):" % (label, len(items)))
            for item in items:
                print("    " + item[:130])
    total = len(r.get("passed", []))
    warns = len(r.get("warnings", []))
    fails = len(r.get("failures", []))
    print("\n" + "=" * 64)
    print("  SUMMARY: %d pass | %d warn | %d fail" % (total, warns, fails))
    print("=" * 64)
    ss = r.get("screenshots", [])
    if ss:
        print("\n  Screenshots:")
        for s in ss:
            print("    /tmp/" + s)
    return fails == 0


if __name__ == "__main__":
    R = Audit().run()
    ok = report(R)
    sys.exit(0 if ok else 1)
