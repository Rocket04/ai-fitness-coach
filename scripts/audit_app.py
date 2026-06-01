#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Comprehensive Smart Fitness Coach web app audit.

Checks: console errors, tab navigation, guest mode, UI rendering,
recovery score display, training cards, coach tips, analytics, profile.
"""

import re, sys, json
from playwright.sync_api import sync_playwright

BASE_URL = "http://localhost:3000"
RESULTS = {"passed": [], "warnings": [], "failures": [], "console_errors": [], "screenshots": []}

def report(status, check, detail=""):
    RESULTS.setdefault(status, []).append(f"{check}: {detail}" if detail else check)

def run():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, args=["--no-sandbox"])
        context = browser.new_context(
            viewport={"width": 375, "height": 812},
            locale="ru-RU",
        )
        page = context.new_page()

        console_errors = []
        page.on("console", lambda msg: console_errors.append(msg) if msg.type in ("error", "warning") else None)
        page.on("pageerror", lambda err: console_errors.append(err))

        # === Step 1: Load main page ===
        try:
            page.goto(BASE_URL, wait_until="networkidle", timeout=15000)
            report("passed", "Page loads without timeout")
        except Exception as e:
            report("failures", "Page failed to load: %s" % str(e))
            browser.close()
            return RESULTS

        page.wait_for_timeout(2000)
        page.screenshot(path="/tmp/audit-01-initial.png", full_page=True)
        RESULTS["screenshots"].append("audit-01-initial.png")

        for err in console_errors:
            text = str(err)
            if "ReactDOM.render" in text or "createRoot" in text:
                continue
            RESULTS["console_errors"].append(text[:200])

        if RESULTS["console_errors"]:
            report("warnings", "Found %d console errors/warnings" % len(RESULTS["console_errors"]))
        else:
            report("passed", "No console errors")

        body_text = page.inner_text("body")
        if not body_text.strip():
            report("failures", "Body is empty - app may not have rendered")
        else:
            report("passed", "Body rendered with content (%d chars)" % len(body_text))

        # === Step 2: Guest mode check ===
        guest_badge = page.query_selector('[data-testid="guest-badge"]')
        guest_modal = page.query_selector('[data-testid="guest-modal"]')
        start_btn = page.query_selector('[data-testid="start-tracking-btn"]')
        if guest_badge or guest_modal or start_btn:
            report("passed", "Guest mode UI detected")
        else:
            report("warnings", "Guest mode UI not detected - may be in demo/onboarding")

        # === Step 3: Bottom navigation ===
        nav_items = page.query_selector_all("nav button, .bottom-nav__item, [role='tab']")
        report("passed", "Bottom nav items found: %d" % len(nav_items))

        tab_testids = ["nav-today", "nav-log", "nav-analytics", "nav-profile"]
        found_tabs = []
        for tid in tab_testids:
            btn = page.query_selector('[data-testid="%s"]' % tid)
            if btn:
                found_tabs.append(tid)
        if found_tabs:
            report("passed", "Tabs found by testid: %s" % ", ".join(found_tabs))
        else:
            for text in ["Ceгодня", "Журнал", "Аналитика", "Профиль"]:
                try:
                    btn = page.get_by_text(text, exact=False).first
                    if btn and btn.is_visible():
                        found_tabs.append(text)
                except:
                    pass
            if found_tabs:
                report("passed", "Tabs found by text: %s" % ", ".join(found_tabs))
            else:
                report("warnings", "No standard tabs found")

        # === Step 4: Navigate tabs ===
        tab_labels = [
            ("Сегодня", "nav-today"),
            ("Журнал", "nav-log"),
            ("Аналитика", "nav-analytics"),
            ("Профиль", "nav-profile"),
        ]

        for label, testid in tab_labels:
            btn = page.query_selector('[data-testid="%s"]' % testid)
            if not btn:
                try:
                    btn = page.get_by_role("button", name=re.compile(label, re.IGNORECASE)).first
                except:
                    btn = None
            if btn and btn.is_visible():
                try:
                    btn.click()
                    page.wait_for_timeout(1000)
                    fname = "audit-tab-%s.png" % label
                    page.screenshot(path="/tmp/" + fname, full_page=True)
                    RESULTS["screenshots"].append(fname)
                    report("passed", "Navigated to %s tab" % label)
                except Exception as e:
                    report("warnings", "Could not click %s tab: %s" % (label, str(e)))
            else:
                report("warnings", "Tab '%s' not found" % label)

        # === Step 5: Today page - key components ===
        page.goto(BASE_URL, wait_until="networkidle")
        page.wait_for_timeout(1500)

        ring = page.query_selector('[data-testid="recovery-ring"], .readiness-ring, svg circle')
        report("passed" if ring else "warnings", "Recovery ring: %s" % ("rendered" if ring else "not found"))

        training_card = page.query_selector('[data-testid="training-card"]')
        rest_card = page.query_selector('[data-testid="rest-day-card"]')
        report("passed" if (training_card or rest_card) else "warnings",
               "Training/rest card: %s" % ("rendered" if (training_card or rest_card) else "not found"))

        tips = page.query_selector('[data-testid="coach-tips-panel"], [class*="tip"]')
        report("passed" if tips else "warnings", "Coach tips: %s" % ("visible" if tips else "not found"))

        strip = page.query_selector('[data-testid="weekly-strip"], [class*="week-strip"]')
        report("passed" if strip else "warnings", "Weekly strip: %s" % ("visible" if strip else "not found"))

        # === Step 6: Error keywords in page ===
        page_text = page.inner_text("body").lower()
        error_keywords = ["ошибка", "error", "undefined", "cannot read", "typeerror"]
        found_errors = [kw for kw in error_keywords if kw in page_text]
        report("passed" if not found_errors else "warnings",
               "Page text errors: %s" % (", ".join(found_errors) if found_errors else "none"))

        # === Step 7: Online status ===
        status_el = page.query_selector('[class*="online"], [class*="status"], [data-testid*="status"]')
        if status_el:
            report("passed", "Status indicator: %s" % status_el.inner_text().strip()[:50])
        else:
            report("warnings", "No status indicator visible")

        # === Step 8: IndexedDB check ===
        try:
            db_check = page.evaluate("""() => {
                return new Promise((resolve) => {
                    const req = indexedDB.open('FitnessAppDB');
                    req.onsuccess = () => {
                        const db = req.result;
                        const storeNames = Array.from(db.objectStoreNames);
                        db.close();
                        resolve({ exists: true, stores: storeNames });
                    };
                    req.onerror = () => resolve({ exists: false, error: 'open failed' });
                    setTimeout(() => resolve({ exists: false, error: 'timeout' }), 2000);
                });
            }""")
            if db_check.get("exists"):
                report("passed", "IndexedDB with stores: %s" % db_check.get("stores", []))
            else:
                report("warnings", "IndexedDB: %s" % str(db_check))
        except Exception as e:
            report("warnings", "IndexedDB check failed: %s" % str(e))

        # === Step 9: PWA manifest ===
        manifest_link = page.query_selector('link[rel="manifest"]')
        report("passed" if manifest_link else "warnings", "PWA manifest: %s" % ("present" if manifest_link else "not found"))

        theme = page.query_selector('meta[name="theme-color"]')
        if theme:
            report("passed", "Theme color meta present")

        # === Step 10: CSP ===
        csp_meta = page.query_selector('meta[http-equiv="Content-Security-Policy"]')
        if csp_meta:
            csp = csp_meta.get_attribute("content") or ""
            if "script-src" in csp:
                report("passed", "CSP script-src found")
            else:
                report("warnings", "CSP meta found but missing script-src")
        else:
            report("warnings", "No CSP meta tag (may be HTTP header)")

        browser.close()
        return RESULTS


if __name__ == "__main__":
    results = run()

    print()
    print("=" * 60)
    print("  SMART FITNESS COACH - AUDIT REPORT")
    print("=" * 60)

    for category, label in [("failures", "[FAIL]"), ("warnings", "[WARN]"), ("passed", "[PASS]")]:
        items = results.get(category, [])
        if items:
            print("\n%s %s (%d):" % (label, category.upper(), len(items)))
            for item in items:
                print("   %s" % item)

    console_errs = results.get("console_errors", [])
    if console_errs:
        print("\n[CONSOLE] Console errors (%d):" % len(console_errs))
        for err in console_errs[:10]:
            print("   %s" % err[:150])
        if len(console_errs) > 10:
            print("   ... and %d more" % (len(console_errs) - 10))

    screenshots = results.get("screenshots", [])
    print("\n[SCREENSHOTS] Screenshots taken: %d" % len(screenshots))
    for s in screenshots:
        print("   /tmp/%s" % s)

    total = len(results.get("passed", []))
    warnings = len(results.get("warnings", []))
    failures = len(results.get("failures", []))
    print()
    print("=" * 60)
    print("  SUMMARY: %d passed | %d warnings | %d failures" % (total, warnings, failures))
    print("=" * 60)

    if failures > 0:
        sys.exit(1)
