const { chromium } = require('playwright');
const path = require('path');

const URL = 'file://' + path.resolve(__dirname, '..', 'index.html');
let fails = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  if (!ok) fails++;
};
const visible = async (page, selector) => page.locator(selector).first().isVisible();
const incoming = (page) => page.getByRole('button', { name: /INCOMING CALL/ });

async function startMission(page) {
  await page.goto(URL);
  await page.click('#mission-start');
  await incoming(page).waitFor({ state: 'visible', timeout: 5000 });
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME_PATH
    ? { executablePath: process.env.CHROME_PATH }
    : {});
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const logs = [];
  page.on('console', (message) => {
    if (['warning', 'error'].includes(message.type())) logs.push(`[${message.type()}] ${message.text()}`);
  });
  page.on('pageerror', (error) => logs.push(`[PAGEERROR] ${error.message}`));

  await startMission(page);
  const opening = await page.evaluate(() => ({
    mode: document.body.classList.contains('command-mode'),
    deck: !document.getElementById('command-deck').hidden,
    rig: getComputedStyle(document.querySelector('.rig')).visibility,
    frequency: document.getElementById('ops-answer-frequency').textContent,
  }));
  check('mission starts in codec-first command mode',
    opening.mode && opening.deck && opening.rig === 'hidden' && opening.frequency === '140.85',
    JSON.stringify(opening));

  await incoming(page).click();
  await page.getByRole('button', { name: 'ACKNOWLEDGE', exact: true }).click();
  check('briefing unlocks field actions', await visible(page, '#ops-actions button:not([disabled])'));

  await page.getByRole('button', { name: /COOLANT PIPE/ }).click();
  await incoming(page).click();
  await page.getByRole('button', { name: 'TRUST RAVEN', exact: true }).click();
  await page.getByRole('button', { name: /PIGEON \/ ADMIN/ }).click();
  await incoming(page).click();
  await page.getByRole('button', { name: 'COPY', exact: true }).click();

  const branch = await page.evaluate(() => ({
    objective: document.getElementById('ops-objective').textContent,
    evidence: document.getElementById('ops-evidence-count').textContent,
    file: document.getElementById('ops-file-state').textContent,
  }));
  check('route, handler, and identity decisions update the live dossier',
    branch.objective === 'BREAK VISUAL CONTACT' && branch.evidence === '03' && branch.file === 'COO-THORIZED',
    JSON.stringify(branch));

  await page.getByRole('button', { name: /DEPLOY CARDBOARD BOX/ }).click();
  const box = await page.evaluate(() => {
    const overlay = document.getElementById('box-camo');
    return {
      body: document.body.classList.contains('box-mode'),
      visible: getComputedStyle(overlay).display !== 'none' && getComputedStyle(overlay).visibility === 'visible',
      aria: overlay.getAttribute('aria-hidden'),
      integrity: document.getElementById('box-stealth').textContent,
    };
  });
  check('cardboard countermeasure visibly deploys above the command deck',
    box.body && box.visible && box.aria === 'false' && box.integrity.includes('100%'),
    JSON.stringify(box));

  await incoming(page).waitFor({ state: 'visible', timeout: 5000 });
  await incoming(page).click();
  await page.getByRole('button', { name: 'ASK WHO IS PLAYING', exact: true }).click();
  await page.getByRole('button', { name: /ASK THE PIGEON/ }).click();
  await incoming(page).click();
  await page.getByRole('button', { name: 'END TRANSMISSION', exact: true }).click();
  await page.locator('#debrief').waitFor({ state: 'visible', timeout: 4000 });

  const ending = await page.evaluate(() => ({
    rank: document.getElementById('debrief-rank').textContent,
    ending: document.getElementById('debrief-ending').textContent,
    evidence: document.getElementById('debrief-evidence').textContent,
  }));
  check('uncanny branch reaches a populated after-action report',
    ending.rank !== '—' && ending.ending.includes('pigeon') && Number(ending.evidence) >= 6,
    JSON.stringify(ending));

  await page.click('#debrief-continue');
  const archive = await page.evaluate(() => ({
    debrief: document.getElementById('debrief').hidden,
    deck: document.getElementById('command-deck').hidden,
    command: document.body.classList.contains('command-mode'),
    rig: getComputedStyle(document.querySelector('.rig')).visibility,
  }));
  check('continue exits to the optional receiver cleanly',
    archive.debrief && archive.deck && !archive.command && archive.rig === 'visible',
    JSON.stringify(archive));
  check('codec mission produces zero console warnings/errors', logs.length === 0, logs.slice(0, 6).join(' | '));
  await page.close();

  const lab = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await startMission(lab);
  await lab.click('#ops-lab');
  const labOpen = await lab.evaluate(() => ({
    lab: document.body.classList.contains('signal-lab'),
    deck: document.getElementById('command-deck').hidden,
    back: !document.getElementById('ops-return').hidden,
    rig: getComputedStyle(document.querySelector('.rig')).visibility,
  }));
  check('SIGINT lab reveals the receiver without ending the mission',
    labOpen.lab && labOpen.deck && labOpen.back && labOpen.rig === 'visible',
    JSON.stringify(labOpen));
  await lab.click('#ops-return');
  const labClosed = await lab.evaluate(() => ({
    lab: document.body.classList.contains('signal-lab'),
    deck: document.getElementById('command-deck').hidden,
    back: document.getElementById('ops-return').hidden,
  }));
  check('RETURN restores the live command deck', !labClosed.lab && !labClosed.deck && labClosed.back, JSON.stringify(labClosed));
  await lab.close();

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await startMission(mobile);
  const reflow = await mobile.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: document.documentElement.clientWidth,
    overflow: getComputedStyle(document.getElementById('command-deck')).overflowY,
    scrollable: document.getElementById('command-deck').scrollHeight >= document.getElementById('command-deck').clientHeight,
    answerVisible: document.getElementById('ops-answer').getBoundingClientRect().height > 0,
  }));
  check('mobile command deck reflows without horizontal clipping',
    reflow.width <= reflow.viewport + 1 && reflow.answerVisible && reflow.overflow !== 'hidden' && reflow.scrollable,
    JSON.stringify(reflow));
  await mobile.close();

  await browser.close();
  console.log(fails === 0 ? '\nALL COMMAND-DECK CHECKS PASSED' : `\n${fails} COMMAND-DECK CHECK(S) FAILED`);
  process.exit(fails ? 1 : 0);
})().catch((error) => {
  console.error('HARNESS FAILURE:', error);
  process.exit(2);
});
