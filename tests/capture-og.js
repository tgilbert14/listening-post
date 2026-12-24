/* Shoots og-card.jpg (1200x630) from the cover. */
const { chromium } = require('playwright'), path = require('path'), R = path.resolve(__dirname, '..');
(async () => {
  const b = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + path.join(R, 'index.html')); await p.addStyleTag({ content: '#cover p, #cover button { display: none !important; } #cover h1 { font-size: 92px !important; margin: 0; }' }); await p.waitForTimeout(700);
  await p.screenshot({ path: path.join(R, 'og-card.jpg'), type: 'jpeg', quality: 88 }); await b.close(); console.log('captured og-card.jpg');
})();
