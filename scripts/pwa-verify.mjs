import { chromium, devices } from '@playwright/test';

const URL = 'https://rocket04.github.io/ai-fitness-coach/';

const browser = await chromium.launch({ headless: true });
const ctx = await browser.newContext({ ...devices['iPhone 13'], serviceWorkers: 'allow' });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

try {
  await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });

  // 1. Wait for the React app to actually render
  let rendered = true;
  try {
    await page.waitForFunction(
      () => {
        const root = document.getElementById('root');
        return root && root.innerText && root.innerText.trim().length > 0;
      },
      null,
      { timeout: 45000 }
    );
  } catch {
    rendered = false;
  }
  const rootText = await page.evaluate(() => document.getElementById('root')?.innerText || 'NO ROOT');
  console.log('RENDERED:', rendered ? 'yes' : 'NO');
  console.log('ROOT:', JSON.stringify(rootText.slice(0, 200).replace(/\n/g, ' | ')));
  await page.screenshot({ path: 'scripts/shots-online.png' });

  // 2. Manifest via CDP (installability)
  const cdp = await ctx.newCDPSession(page);
  const { url: mUrl, errors: mErrors } = await cdp.send('Page.getAppManifest');
  const inst = await cdp.send('Page.getInstallabilityErrors');
  console.log('CDP MANIFEST url:', mUrl);
  console.log('CDP MANIFEST errors:', mErrors.length ? JSON.stringify(mErrors) : 'none');
  console.log('INSTALLABILITY ERRORS:', inst.installabilityErrors.length ? JSON.stringify(inst.installabilityErrors) : 'NONE — app is installable');

  // 3. Service worker registered + active
  const sw = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'NO SW SUPPORT';
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return 'NO REGISTRATION';
    return `state=${reg.active ? reg.active.state : 'none'} scope=${reg.scope}`;
  });
  console.log('SW REG:', sw);

  await page
    .waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 })
    .then(() => console.log('SW CONTROLLER: yes'))
    .catch(() => console.log('SW CONTROLLER: not yet on first load (normal)'));

  // 4. New page (fresh cold start) — then go offline and reload
  const page2 = await ctx.newPage();
  await page2.goto(URL, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page2
    .waitForFunction(() => {
      const root = document.getElementById('root');
      return root && root.innerText && root.innerText.trim().length > 0;
    }, null, { timeout: 45000 })
    .catch(() => {});
  await ctx.setOffline(true);
  await page2.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
  await page2
    .waitForFunction(() => {
      const root = document.getElementById('root');
      return root && root.innerText && root.innerText.trim().length > 0;
    }, null, { timeout: 30000 })
    .catch(() => {});
  const offlineText = await page2.evaluate(() => document.getElementById('root')?.innerText || 'NO ROOT OFFLINE');
  console.log('OFFLINE ROOT:', JSON.stringify(offlineText.slice(0, 200).replace(/\n/g, ' | ')));
  const offlineOk = offlineText !== 'NO ROOT OFFLINE' && offlineText.trim().length > 20;
  console.log('OFFLINE VERDICT:', offlineOk ? 'PASS — app works offline' : 'FAIL');
  await page2.screenshot({ path: 'scripts/shots-offline.png' });
  await ctx.setOffline(false);

  const realErrors = errors.filter((e) => !e.includes('Content Security Policy'));
  console.log('CONSOLE ERRORS (excl. CSP inline-script):', realErrors.length ? JSON.stringify(realErrors.slice(0, 5)) : 'none');
  console.log('CSP inline-script blocks (known, theme script):', errors.length - realErrors.length);
} finally {
  await browser.close();
}