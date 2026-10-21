import puppeteer from 'puppeteer-core';
import { existsSync } from 'node:fs';

export function chromePath() {
  const candidates = [process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'];
  const path = candidates.find(path => path && existsSync(path));
  if (!path) throw new Error('Chrome/Chromium not found. Set CHROME_PATH to the browser executable.');
  return path;
}

export async function visitReport({ origin, url, sessionId, adminToken }) {
  const browser = await puppeteer.launch({
    executablePath: chromePath(), headless: true, pipe: true,
    timeout: 15000, args: ['--disable-background-networking'],
  });
  try {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request', request => {
      const target = new URL(request.url());
      const allowed = target.origin === origin && request.method() === 'GET' &&
        (['/search', '/api/admin/secret', '/steal'].includes(target.pathname) ||
          target.pathname.startsWith('/assets/'));
      (allowed ? request.continue() : request.abort()).catch(() => {});
    });
    page.on('dialog', dialog => dialog.dismiss().catch(() => {}));
    await browser.setCookie(
      { name: 'player', value: sessionId, url: origin, httpOnly: true, sameSite: 'Lax' },
      { name: 'admin', value: adminToken, url: origin, httpOnly: true, sameSite: 'Strict' },
    );
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 5000 });
    await new Promise(resolve => setTimeout(resolve, 1500));
  } finally {
    await browser.close();
  }
}
