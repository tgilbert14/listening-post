const { chromium } = require('playwright');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const URL = 'file://' + path.join(ROOT, 'index.html');

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : {});
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(URL);
  await page.click('#mission-start');
  /* The title click now answers the first call directly. Capture the new
     playable camera-spine set piece rather than another generic codec panel. */
  await page.getByRole('button', { name: 'ACKNOWLEDGE', exact: true }).waitFor({ state: 'visible', timeout: 5000 });
  await page.getByRole('button', { name: 'ACKNOWLEDGE', exact: true }).click();
  await page.getByRole('button', { name: /COOLANT PIPE/ }).click();
  await page.getByRole('button', { name: /INCOMING CALL/ }).waitFor({ state: 'visible', timeout: 5000 });
  await page.getByRole('button', { name: /INCOMING CALL/ }).click();
  await page.getByRole('button', { name: 'TRUST RAVEN', exact: true }).click();
  await page.waitForFunction(() => document.getElementById('command-deck')?.dataset.phase === 'crossing');
  await page.waitForTimeout(180);
  await page.screenshot({
    path: path.join(ROOT, 'og-card.jpg'),
    type: 'jpeg',
    quality: 91,
  });
  await browser.close();
  console.log('captured: og-card.jpg 1200x630');
})().catch((error) => {
  console.error('CAPTURE FAILURE:', error);
  process.exit(1);
});
