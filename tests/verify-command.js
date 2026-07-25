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
const answerPanel = (page) => page.locator('#ops-answer');

async function startMission(page) {
  await page.goto(URL);
  await page.click('#mission-start');
  await incoming(page).waitFor({ state: 'visible', timeout: 5000 });
}

async function completeCameraCrossing(page) {
  const crossing = page.locator('#ops-crossing');
  await crossing.waitFor({ state: 'visible', timeout: 5000 });

  for (let step = 1; step <= 3; step++) {
    /* Moving is only safe while the surveillance cone is blind. Wait for the
       real gameplay window, then activate the visible move verb atomically so
       an actionability round trip cannot turn a valid window into a flaky test. */
    await page.waitForFunction(() => {
      const deck = document.getElementById('command-deck');
      const buttons = [...document.querySelectorAll('#ops-actions button:not([disabled])')];
      return deck?.dataset.scan === 'blind'
        && buttons.some((button) => /move|advance|cross|next cover|go now|sprint|dash/i.test(button.textContent));
    }, null, { timeout: 10000 });
    const moved = await page.evaluate(() => {
      const deck = document.getElementById('command-deck');
      const button = [...document.querySelectorAll('#ops-actions button:not([disabled])')]
        .find((candidate) => /move|advance|cross|next cover|go now|sprint|dash/i.test(candidate.textContent));
      if (deck?.dataset.scan !== 'blind' || !button) return false;
      button.click();
      return true;
    });
    check(`camera crossing ${step} uses a visible blind-window action`, moved);
    await page.waitForFunction((minimum) => {
      const text = document.getElementById('ops-crossing-count')?.textContent || '';
      return Number.parseInt(text, 10) >= minimum;
    }, step, { timeout: 4000 });
  }
}

async function declineNestedSystemSave(page) {
  const menu = page.locator('#ops-system-menu');
  await menu.waitFor({ state: 'visible', timeout: 5000 });
  const originalCopy = await page.locator('#ops-system-copy').textContent();
  const decline = page.locator('#ops-system-choices button')
    .filter({ hasText: /do not save|don't save|decline|no save/i })
    .first();
  await decline.waitFor({ state: 'visible', timeout: 3000 });
  await decline.click();

  await page.waitForFunction((before) => {
    const menuNode = document.getElementById('ops-system-menu');
    const copy = document.getElementById('ops-system-copy')?.textContent || '';
    return !menuNode?.hidden && copy !== before;
  }, originalCopy, { timeout: 3000 });
  check('declining save opens a nested system confirmation', await visible(page, '#ops-system-menu'));

  const confirm = page.locator('#ops-system-choices button')
    .filter({ hasText: /confirm|continue|proceed|yes|still do not|remain unsaved/i })
    .first();
  await confirm.waitFor({ state: 'visible', timeout: 3000 });
  await confirm.click();
  await menu.waitFor({ state: 'hidden', timeout: 5000 });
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

  const receiverBeforeArrows = await page.evaluate(() => LP.rx.vfo);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  const receiverAfterArrows = await page.evaluate(() => LP.rx.vfo);
  check('command-mode arrow navigation cannot retune the hidden receiver',
    Math.abs(receiverAfterArrows - receiverBeforeArrows) < 0.0001,
    `${receiverBeforeArrows} -> ${receiverAfterArrows}`);

  await incoming(page).click();
  await page.getByRole('button', { name: 'ACKNOWLEDGE', exact: true }).click();
  check('briefing unlocks field actions', await visible(page, '#ops-actions button:not([disabled])'));

  await page.getByRole('button', { name: /COOLANT PIPE/ }).click();
  await incoming(page).click();
  await page.getByRole('button', { name: 'TRUST RAVEN', exact: true }).click();
  await completeCameraCrossing(page);

  await page.getByRole('button', { name: /PIGEON \/ ADMIN/ }).waitFor({ state: 'visible', timeout: 5000 });
  await page.getByRole('button', { name: /PIGEON \/ ADMIN/ }).click();
  await incoming(page).click();
  await page.getByRole('button', { name: 'COPY', exact: true }).click();

  const branch = await page.evaluate(() => ({
    objective: document.getElementById('ops-objective').textContent,
    evidence: document.getElementById('ops-evidence-count').textContent,
    file: document.getElementById('ops-file-state').textContent,
  }));
  check('route, handler, and identity decisions update the live dossier',
    branch.objective === 'BREAK VISUAL CONTACT' && branch.evidence === '04' && branch.file === 'COO-THORIZED',
    JSON.stringify(branch));

  await page.getByRole('button', { name: /DEPLOY CARDBOARD BOX/ }).click();
  const box = await page.evaluate(() => {
    const overlay = document.getElementById('box-camo');
    return {
      body: document.body.classList.contains('box-mode'),
      visible: getComputedStyle(overlay).display !== 'none' && getComputedStyle(overlay).visibility === 'visible',
      aria: overlay.getAttribute('aria-hidden'),
      integrity: document.getElementById('box-stealth').textContent,
      commandControl: document.getElementById('ops-box').getAttribute('aria-pressed'),
      receiverControl: document.getElementById('box-toggle').getAttribute('aria-pressed'),
    };
  });
  check('cardboard countermeasure visibly deploys above the command deck',
    box.body && box.visible && box.aria === 'false' && box.integrity.includes('100%')
      && box.commandControl === 'true' && box.receiverControl === 'true',
    JSON.stringify(box));

  await incoming(page).waitFor({ state: 'visible', timeout: 5000 });
  /* The gag is mechanical: the call rings under the cardboard until the
     player deliberately peeks out, then the codec panel becomes clickable. */
  await page.click('#box-release');
  const boxRetracted = await page.evaluate(() => ({
    command: document.getElementById('ops-box').getAttribute('aria-pressed'),
    receiver: document.getElementById('box-toggle').getAttribute('aria-pressed'),
    body: document.body.classList.contains('box-mode'),
  }));
  check('command and receiver box controls return to the same state',
    boxRetracted.command === 'false' && boxRetracted.receiver === 'false' && !boxRetracted.body,
    JSON.stringify(boxRetracted));

  await incoming(page).click();
  await page.getByRole('button', { name: 'WHISPER: COPY', exact: true }).click();
  await incoming(page).waitFor({ state: 'visible', timeout: 5000 });
  await incoming(page).click();
  await page.getByRole('button', { name: 'ASK WHO IS PLAYING', exact: true }).click();
  await declineNestedSystemSave(page);
  await page.getByRole('button', { name: /TRANSMIT DOSSIER/ }).click();
  await incoming(page).click();
  const finalCaller = await page.locator('#ops-caller-label').textContent();
  check('TRANSMIT reaches its branch-specific Vesper ending call', finalCaller === 'VESPER', String(finalCaller));
  await page.getByRole('button', { name: 'END TRANSMISSION', exact: true }).click();
  await page.locator('#debrief').waitFor({ state: 'visible', timeout: 4000 });

  const ending = await page.evaluate(() => ({
    rank: document.getElementById('debrief-rank').textContent,
    ending: document.getElementById('debrief-ending').textContent,
    evidence: document.getElementById('debrief-evidence').textContent,
  }));
  check('uncanny branch reaches a populated after-action report',
    ending.rank !== '—' && /transmit/i.test(ending.ending) && Number(ending.evidence) >= 6,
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

  const guardedBrief = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await guardedBrief.goto(URL);
  await guardedBrief.click('#mission-start');
  /* Exercise the race before the scheduled priority call. A help request may
     be ignored or queued, but it must never occupy the only pending-call slot
     and cause the real briefing to disappear. */
  await guardedBrief.evaluate(() => document.getElementById('ops-help').click());
  await answerPanel(guardedBrief).waitFor({ state: 'visible', timeout: 5000 });
  await answerPanel(guardedBrief).click();
  const acknowledge = guardedBrief.locator('#ops-responses').getByText('ACKNOWLEDGE', { exact: true });
  await acknowledge.waitFor({ state: 'visible', timeout: 5000 });
  const briefingSurvived = await acknowledge.isVisible();
  check('early mission help cannot consume the scheduled briefing', briefingSurvived);
  await guardedBrief.close();

  const intercept = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await intercept.goto(URL);
  await intercept.locator('#title-intercept').waitFor({ state: 'visible', timeout: 5000 });
  await intercept.locator('#title-intercept').focus();
  await intercept.keyboard.press('Enter');
  await intercept.waitForFunction(() => document.body.classList.contains('command-mode'), null, { timeout: 3000 });
  const interceptState = await intercept.evaluate(() => ({
    status: document.getElementById('ops-status').textContent,
    message: document.getElementById('ops-message').textContent,
    intercepted: LP.commandDeck?.state?.intercepted,
  }));
  check('pressing Enter on the title interception takes the negative-latency route',
    interceptState.intercepted === true
      && /negative latency|call received\s*-00:02/i.test(interceptState.status)
      && /before (?:the )?call (?:arrived|was transmitted)/i.test(interceptState.message),
    JSON.stringify(interceptState));
  await intercept.close();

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
