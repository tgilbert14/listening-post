'use strict';
/* NIGHT GLASS // codec-first command deck.
   Frequencies are now people, not coordinates. The player answers calls,
   chooses actions, collects contradictory evidence, and occasionally obeys
   an officer who is very clearly a pigeon. */
LP.commandDeck = (() => {
  const $ = (id) => document.getElementById(id);
  const deck = $('command-deck');
  if (!deck) return null;

  const ui = {
    alert: $('ops-alert'), clock: $('ops-clock'), prompt: $('ops-action-prompt'),
    actions: $('ops-actions'), location: $('ops-location'), weather: $('ops-weather'),
    codec: deck.querySelector('.ops-codec'), caller: $('ops-caller-portrait'),
    callerLabel: $('ops-caller-label'), callState: $('ops-call-state'),
    frequency: $('ops-frequency'), speaker: $('ops-speaker'), status: $('ops-status'),
    message: $('ops-message'), responses: $('ops-responses'), answer: $('ops-answer'),
    answerFrequency: $('ops-answer-frequency'), objective: $('ops-objective'),
    objectiveDetail: $('ops-objective-detail'), trace: $('ops-trace-bars'),
    traceValue: $('ops-trace-value'), evidence: $('ops-evidence'),
    evidenceCount: $('ops-evidence-count'), box: $('ops-box'), dossier: $('ops-dossier'),
    fileState: $('ops-file-state'), lab: $('ops-lab'), back: $('ops-return'),
    sound: $('ops-sound'), help: $('ops-help'),
  };

  const contacts = {
    VESPER: { frequency: '140.85', face: 'face-vesper' },
    RAVEN: { frequency: '141.12', face: 'face-raven' },
    ZERO: { frequency: '140.96', face: 'face-zero' },
    PIGEON: { frequency: '141.80', face: 'face-pigeon' },
    '???': { frequency: '---.--', face: 'face-zero', corrupt: true },
  };
  const state = {
    active: false, phase: 'idle', startedAt: 0, lastClock: 0, trace: 0,
    score: 500, evidence: [], route: '', allegiance: '', spoof: '', ending: '',
    pending: null, typingTimer: 0, manualCalls: {}, intercepted: false,
  };

  const objective = (text, detail, no) => {
    ui.objective.textContent = text;
    ui.objectiveDetail.textContent = detail;
    LP.mission?.commandUpdate?.({ objective: text, no });
  };
  const setAlert = (label) => {
    ui.alert.textContent = label;
    ui.alert.classList.toggle('hot', label !== 'NORMAL');
  };
  const setTrace = (value) => {
    state.trace = Math.max(0, Math.min(100, value));
    const n = Math.ceil(state.trace / 10);
    [...ui.trace.children].forEach((bar, i) => bar.classList.toggle('on', i < n));
    ui.trace.classList.toggle('caution', state.trace >= 35 && state.trace < 70);
    ui.trace.classList.toggle('hot', state.trace >= 70);
    ui.trace.setAttribute('aria-label', `Trace exposure ${Math.round(state.trace)} percent`);
    ui.traceValue.textContent = `${String(Math.round(state.trace)).padStart(2, '0')}%`;
    setAlert(state.trace >= 70 ? 'ALERT' : state.trace >= 35 ? 'CAUTION' : 'NORMAL');
    LP.mission?.commandUpdate?.({ suspicion: state.trace });
  };
  const addEvidence = (label, detail, score = 90) => {
    if (state.evidence.some((item) => item.label === label)) return;
    state.evidence.push({ label, detail });
    state.score += score;
    ui.evidence.textContent = '';
    for (const item of state.evidence) {
      const li = document.createElement('li');
      li.textContent = `${item.label} // ${item.detail}`;
      ui.evidence.appendChild(li);
    }
    ui.evidenceCount.textContent = String(state.evidence.length).padStart(2, '0');
    LP.mission?.commandUpdate?.({ evidence: { label, detail }, score });
    LP.audio?.cue?.('objective');
  };
  const setSpeaker = (who, status, corrupt = false) => {
    const key = contacts[who] ? who : '???';
    const contact = contacts[key];
    ui.caller.className = `ops-portrait ops-caller ${contact.face} speaking${corrupt || contact.corrupt ? ' corrupt' : ''}`;
    ui.caller.setAttribute('aria-label', who);
    ui.callerLabel.textContent = who;
    ui.speaker.textContent = who;
    ui.frequency.textContent = contact.frequency;
    ui.status.textContent = status;
    ui.callState.textContent = status;
    ui.codec.classList.add('call-live');
    deck.querySelectorAll('[data-ops-contact]').forEach((button) => {
      button.classList.toggle('active', button.dataset.opsContact === key);
    });
  };
  const typeMessage = (line) => {
    clearInterval(state.typingTimer);
    const text = String(line || '');
    if (LP.rm.matches) { ui.message.textContent = text; return; }
    ui.message.textContent = '';
    let at = 0;
    LP.audio?.cue?.('text');
    state.typingTimer = setInterval(() => {
      at += 2;
      ui.message.textContent = text.slice(0, at);
      if (at >= text.length) clearInterval(state.typingTimer);
    }, 16);
  };

  function endCall(after) {
    state.pending = null;
    ui.codec.classList.remove('call-live');
    ui.callState.textContent = 'STANDBY';
    ui.responses.textContent = '';
    if (typeof after === 'function') after();
  }

  function renderCall(call) {
    setSpeaker(call.who, call.status, call.options.corrupt);
    typeMessage(call.line);
    ui.responses.textContent = '';
    const choices = call.options.choices || [];
    if (!choices.length) {
      const end = document.createElement('button');
      end.type = 'button';
      end.textContent = 'END CALL';
      end.addEventListener('click', () => {
        LP.audio?.cue?.('close');
        const after = call.options.afterChoice || (state.phase === 'brief-pigeon' ? stageIngress : null);
        endCall(after);
      });
      ui.responses.appendChild(end);
      end.focus();
      return;
    }
    for (const choice of choices) {
      const item = typeof choice === 'string' ? { label: choice, value: choice } : choice;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = item.label;
      button.dataset.value = item.value || item.label;
      button.addEventListener('click', () => {
        const value = button.dataset.value;
        LP.audio?.cue?.('choice');
        call.options.onChoice?.(value, item);
        dispatchEvent(new CustomEvent('lp:codec-choice', { detail: { value, speaker: call.who, state: call.status } }));
        let after = call.options.afterChoice;
        if (!after && state.phase === 'brief') {
          if (value === 'PIGEON') state.phase = 'brief-pigeon';
          else after = stageIngress;
        }
        endCall(after);
      });
      ui.responses.appendChild(button);
    }
    ui.responses.firstElementChild?.focus();
  }

  function incoming(who, line, status = 'PRIORITY CALL', options = {}) {
    if (!state.active) return false;
    /* Never let an ambient gag overwrite a mission call that is ringing or
       already open. The old receiver still produces occasional interruptions,
       but the command deck owns the story clock while an operation is active. */
    if (state.pending) return false;
    const contact = contacts[who] || contacts['???'];
    state.pending = { who, line, status, options };
    ui.answerFrequency.textContent = options.frequency || contact.frequency;
    ui.answer.querySelector('span').textContent = options.priority === false ? 'CODEC MEMORY' : 'INCOMING CALL';
    ui.answer.hidden = false;
    ui.callState.textContent = 'CALL';
    ui.codec.classList.add('call-live');
    LP.audio?.cue?.('incoming');
    ui.answer.focus();
    LP.say(`Incoming secure call from ${who}. Press Enter to answer.`);
    return true;
  }

  function answer() {
    if (!state.pending) return;
    const call = state.pending;
    ui.answer.hidden = true;
    LP.audio?.cue?.('open');
    renderCall(call);
  }

  const setActions = (prompt, items) => {
    ui.prompt.textContent = prompt;
    ui.actions.textContent = '';
    for (const item of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.innerHTML = `<span>${item.code}</span>${item.label}<small>${item.detail}</small>`;
      button.addEventListener('click', () => {
        ui.actions.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        button.classList.add('chosen');
        LP.audio?.cue?.(item.danger ? 'alert' : 'choice');
        item.action();
      });
      ui.actions.appendChild(button);
    }
    ui.actions.firstElementChild?.focus();
  };

  function stageIngress() {
    state.phase = 'ingress';
    objective('SELECT AN INFILTRATION VECTOR', 'There is no correct route. Some routes are merely less documented.', 2);
    ui.location.textContent = 'OFFSHORE RELAY // EXTERIOR';
    setActions('CHOOSE YOUR APPROACH', [
      {
        code: 'A', label: 'COOLANT PIPE', detail: 'QUIET · WET · PROBABLY A PIPE',
        action() { chooseIngress('COOLANT PIPE', 4, 130); },
      },
      {
        code: 'B', label: 'FREIGHT LIFT', detail: 'FAST · GUARDED · ELEVATOR MUSIC',
        danger: true, action() { chooseIngress('FREIGHT LIFT', 18, 80); },
      },
      {
        code: 'C', label: 'VENTILATION DUCT', detail: 'LOUD KNEES · EXCELLENT DRAMA',
        action() { chooseIngress('VENTILATION DUCT', 9, 110); },
      },
    ]);
  }

  function chooseIngress(route, trace, score) {
    state.route = route;
    setTrace(state.trace + trace);
    addEvidence('ENTRY ROUTE', `${route} SELECTED`, score);
    ui.location.textContent = `SUBLEVEL 2 // ${route}`;
    incoming(
      'RAVEN',
      `Stop. ${route} is in Vesper's file because command wants you there. The cameras are not tracking your face. They are tracking which instructions you obey.`,
      'UNAUTHORIZED OVERRIDE',
      {
        frequency: '141.12',
        choices: [
          { label: 'TRUST RAVEN', value: 'RAVEN' },
          { label: 'FOLLOW VESPER', value: 'VESPER' },
          { label: 'MUTE BOTH', value: 'MUTE' },
        ],
        onChoice(value) {
          state.allegiance = value;
          if (value === 'RAVEN') { setTrace(state.trace + 7); addEvidence('CONFLICTING ORDER', 'RAVEN CHANNEL ACCEPTED', 120); }
          else if (value === 'VESPER') addEvidence('CHAIN OF COMMAND', 'QUESTIONABLY MAINTAINED', 70);
          else { setTrace(state.trace + 13); addEvidence('RADIO SILENCE', 'BOTH HANDLERS OFFENDED', 45); }
        },
        afterChoice: stageSpoof,
      },
    );
  }

  function stageSpoof() {
    state.phase = 'spoof';
    objective('SPOOF THE SECURITY ID', 'Three credentials were recovered. One belongs to a bird.', 3);
    ui.location.textContent = 'SECURITY AIRLOCK // ID CHALLENGE';
    setActions('SELECT AN IDENTITY PACKET', [
      {
        code: '01', label: 'ISSUED CREDENTIALS', detail: 'SIGNED BY DIRECTOR ZERO',
        danger: true, action() { chooseSpoof('ISSUED', 24, 60); },
      },
      {
        code: '02', label: 'JANITOR BADGE', detail: 'ACCESS: EVERYWHERE SOMEHOW',
        action() { chooseSpoof('JANITOR', 7, 115); },
      },
      {
        code: '03', label: 'PIGEON / ADMIN', detail: 'CLEARANCE: ROOFTOP + SERVER ROOM',
        action() { chooseSpoof('PIGEON', -5, 180); },
      },
    ]);
  }

  function chooseSpoof(spoof, trace, score) {
    state.spoof = spoof;
    setTrace(state.trace + trace);
    addEvidence('IDENTITY PACKET', `${spoof} ACCEPTED BY SECURITY`, score);
    ui.fileState.textContent = spoof === 'PIGEON' ? 'COO-THORIZED' : 'OPEN / ALTERED';
    if (spoof === 'PIGEON') {
      incoming(
        'PIGEON',
        'Pigeon Control. Your credentials are valid. I repeat: the bird has higher clearance than either of your human handlers. Do not make this weird.',
        'ADMINISTRATIVE CHANNEL',
        {
          frequency: '141.80',
          choices: [{ label: 'COPY', value: 'COPY' }, { label: 'TOO LATE', value: 'WEIRD' }],
          onChoice(value) {
            if (value === 'WEIRD') addEvidence('FAUNA CLEARANCE', 'THE SYSTEM COOED BACK', 100);
          },
          afterChoice: stageCountermeasure,
        },
      );
    } else {
      stageCountermeasure();
    }
  }

  function stageCountermeasure() {
    state.phase = 'countermeasure';
    setTrace(Math.max(38, state.trace + 12));
    objective('BREAK VISUAL CONTACT', 'The watcher predicts sensible behavior. This is your advantage.', 4);
    ui.location.textContent = 'CAMERA SPINE // TRACE ACTIVE';
    setActions('SELECT A COUNTERMEASURE', [
      {
        code: '□', label: 'DEPLOY CARDBOARD BOX', detail: 'TACTICALLY INDEFENSIBLE · EFFECTIVE',
        action() { chooseCountermeasure('BOX'); },
      },
      {
        code: '↧', label: 'HIDE UNDER DESK', detail: 'OCCUPIED BY CABLES AND ONE SHOE',
        danger: true, action() { chooseCountermeasure('DESK'); },
      },
      {
        code: '→', label: 'WALK CASUALLY', detail: 'YOU HAVE NEVER WALKED CASUALLY',
        danger: true, action() { chooseCountermeasure('WALK'); },
      },
    ]);
  }

  function chooseCountermeasure(choice) {
    if (choice === 'BOX') {
      state.score += 190;
      setTrace(Math.max(6, state.trace - 32));
      addEvidence('COUNTERMEASURE', 'CORRUGATED SIGNATURE ACCEPTED', 140);
      LP.easter?.setBox?.(true, false);
      ui.box.setAttribute('aria-pressed', 'true');
      const stealth = $('box-stealth');
      if (stealth) stealth.textContent = 'CAMOUFLAGE INTEGRITY 100% // SOMEHOW';
      setTimeout(() => {
        LP.easter?.setBox?.(false, false);
        ui.box.setAttribute('aria-pressed', 'false');
        if (stealth) stealth.textContent = 'CAMOUFLAGE INTEGRITY 00%';
        directorCall();
      }, 2300);
    } else {
      setTrace(state.trace + (choice === 'DESK' ? 27 : 19));
      addEvidence('COUNTERMEASURE', `${choice} FAILED WITH CONFIDENCE`, 35);
      setTimeout(directorCall, 380);
    }
  }

  function directorCall() {
    state.phase = 'zero';
    incoming(
      'ZERO',
      `Field unit, your operation has been running for ${ui.clock.textContent}. That is longer than the approved attention span. Close this page and report a successful mission. The report already exists.`,
      'PRIORITY OVERRIDE // ORIGIN LOCAL',
      {
        frequency: '140.96',
        corrupt: true,
        choices: [
          { label: 'CONTINUE ANYWAY', value: 'CONTINUE' },
          { label: 'FILE A BUG REPORT', value: 'BUG' },
          { label: 'ASK WHO IS PLAYING', value: 'PLAYER' },
        ],
        onChoice(value) {
          if (value === 'CONTINUE') addEvidence('ILLEGAL CONTINUATION', 'PLAYER REFUSED A PERFECTLY NORMAL ORDER', 150);
          if (value === 'BUG') addEvidence('BUG REPORT', 'ISSUE CLOSED BEFORE CREATION', 90);
          if (value === 'PLAYER') {
            setTrace(state.trace + 9);
            addEvidence('OPERATOR ID', 'REDACTED BY THE PERSON READING THIS', 170);
          }
        },
        afterChoice: stageFinal,
      },
    );
  }

  function stageFinal() {
    state.phase = 'final';
    objective('DECIDE WHAT LEAVES THE SIMULATION', 'The dossier contains orders, contradictions, and one feather.', 5);
    ui.location.textContent = 'CORE ARCHIVE // EXIT UNAVAILABLE';
    setActions('SELECT THE FINAL TRANSMISSION', [
      {
        code: 'TX', label: 'TRANSMIT DOSSIER', detail: 'SEND EVERYTHING · INCLUDING THE LIES',
        action() { chooseFinal('TRANSMIT'); },
      },
      {
        code: 'BRN', label: 'BURN DOSSIER', detail: 'THE BACKUP IS ALREADY WATCHING',
        danger: true, action() { chooseFinal('BURN'); },
      },
      {
        code: '???', label: 'ASK THE PIGEON', detail: 'NO DOCTRINE COVERS THIS',
        action() { chooseFinal('PIGEON'); },
      },
    ]);
  }

  function chooseFinal(choice) {
    state.ending = choice;
    if (choice === 'TRANSMIT') addEvidence('FINAL ACTION', 'DOSSIER TRANSMITTED TO AN ADDRESS USING YOUR NAME', 220);
    if (choice === 'BURN') { setTrace(100); addEvidence('FINAL ACTION', 'PAPER BURNED // DATA UNIMPRESSED', 130); }
    if (choice === 'PIGEON') addEvidence('FINAL ACTION', 'COMMAND AUTHORITY TRANSFERRED TO LOCAL FAUNA', 260);
    const lines = {
      TRANSMIT: 'Transmission received. The file is complete. It includes this conversation and the decision you have not made yet.',
      BURN: 'The paper is gone. I backed it up under SEEDS, SNACKS, and NATIONAL SECURITY. Nobody audits the bird folder.',
      PIGEON: 'Correct choice. Human command has been relieved. Your next objective is to bring one unsalted peanut to the extraction point.',
    };
    incoming('PIGEON', lines[choice], 'FINAL CONTROL CHANNEL', {
      frequency: '141.80',
      choices: [{ label: 'END TRANSMISSION', value: 'END' }],
      afterChoice: completeMission,
    });
  }

  function completeMission() {
    state.phase = 'complete';
    state.active = false;
    objective('OPERATION COMPLETE // REPORT FILED', 'Command denies that the pigeon was ever employed.', 6);
    setActions('MISSION STATE', [{
      code: '✓', label: 'AFTER-ACTION REPORT READY', detail: 'YOUR MEMORY MAY DIFFER',
      action() { /* the debrief is already opening */ },
    }]);
    const ending = {
      TRANSMIT: 'You transmitted the dossier. A second copy arrived eleven seconds earlier.',
      BURN: 'You burned the evidence. The evidence marked you as read.',
      PIGEON: 'You promoted the pigeon. Morale improved immediately.',
    }[state.ending] || 'The operation ended. The simulation disputes the details.';
    LP.mission?.commandFinish?.(state.ending || 'COMPLETE', ending);
  }

  function manualContact(who) {
    if (!state.active || state.pending) return;
    state.manualCalls[who] = (state.manualCalls[who] || 0) + 1;
    const n = state.manualCalls[who];
    const phase = state.phase;
    const lines = {
      VESPER: n > 2
        ? `You have called me ${n} times. Repetition is not reconnaissance, but I admire the commitment.`
        : phase === 'final' ? 'Make the choice you can defend after the file rewrites itself.' : 'Read the objective. Then read who issued it.',
      RAVEN: n > 2
        ? 'I am still inside the cabinet. It is now technically a long-term deployment.'
        : 'Command has a plan for every outcome. That means the outcome is not yours yet.',
      ZERO: n > 1
        ? `CONTACT ATTEMPT ${String(n).padStart(2, '0')} WAS NOT RECORDED. STOP CREATING IT.`
        : 'Your interface dimensions have been noted. This sentence is not part of the mission.',
      PIGEON: n > 1 ? 'Coo. That was classified.' : 'Pigeon Control. Hold, please. I am on another seed.',
    };
    incoming(who, lines[who], `MEMORY ${String(['VESPER', 'RAVEN', 'ZERO', 'PIGEON'].indexOf(who) + 1).padStart(2, '0')}`, {
      frequency: contacts[who].frequency,
      corrupt: who === 'ZERO',
      priority: false,
    });
  }

  function start({ intercepted = false } = {}) {
    Object.assign(state, {
      active: true, phase: 'brief', startedAt: performance.now(), lastClock: 0,
      trace: 0, score: 500, evidence: [], route: '', allegiance: '', spoof: '',
      ending: '', pending: null, typingTimer: 0, manualCalls: {}, intercepted,
    });
    deck.hidden = false;
    ui.back.hidden = true;
    document.body.classList.add('command-mode');
    document.body.classList.remove('signal-lab');
    ui.answer.hidden = true;
    ui.responses.textContent = '';
    ui.message.textContent = intercepted
      ? 'You answered before the call arrived. The secure buffer is pretending not to notice.'
      : 'A priority call is entering the secure buffer.';
    ui.speaker.textContent = 'SYSTEM';
    ui.status.textContent = intercepted ? 'NEGATIVE LATENCY DETECTED' : 'ENCRYPTED CHANNEL READY';
    ui.callState.textContent = 'STANDBY';
    ui.location.textContent = 'OFFSHORE RELAY // SUBLEVEL 2';
    ui.weather.textContent = 'VIS 12M · HUMIDITY 91% · PIGEON 1';
    ui.fileState.textContent = 'CLASSIFIED';
    ui.evidence.textContent = '';
    const empty = document.createElement('li'); empty.textContent = 'NO MATERIAL RECOVERED'; ui.evidence.appendChild(empty);
    ui.evidenceCount.textContent = '00';
    ui.box.setAttribute('aria-pressed', 'false');
    setTrace(0);
    objective('ANSWER THE PRIORITY CALL', 'Command insists this is routine.', 1);
    setActions('AWAITING COMMAND CHANNEL', [{
      code: '--', label: 'NO ACTIONS AVAILABLE', detail: 'ANSWER THE CALL',
      action() { },
    }]);
    ui.actions.firstElementChild.disabled = true;
    reflectSound();
  }

  function showLab() {
    if (!state.active && state.phase !== 'complete') return;
    deck.hidden = true;
    ui.back.hidden = false;
    document.body.classList.add('signal-lab');
    LP.audio?.cue?.('close');
    $('dial')?.focus();
  }
  function showDeck() {
    deck.hidden = false;
    ui.back.hidden = true;
    document.body.classList.remove('signal-lab');
    LP.audio?.cue?.('open');
    (state.pending ? ui.answer : ui.actions.querySelector('button:not(:disabled)') || ui.help).focus();
  }
  function archive() {
    deck.hidden = true;
    ui.back.hidden = true;
    document.body.classList.remove('command-mode', 'signal-lab');
  }
  function reflectSound() {
    ui.sound.textContent = `SOUND // ${LP.audio?.enabled ? 'ON' : 'OFF'}`;
  }
  function missionEnded() {
    ui.codec.classList.remove('call-live');
    ui.answer.hidden = true;
  }

  ui.answer.addEventListener('click', answer);
  ui.lab.addEventListener('click', showLab);
  ui.back.addEventListener('click', showDeck);
  ui.sound.addEventListener('click', () => {
    LP.audio?.toggle?.();
    setTimeout(reflectSound, 80);
  });
  ui.help.addEventListener('click', () => incoming(
    'VESPER',
    'Answer calls, choose one field action at a time, and watch the trace meter. Frequencies are contacts now. The radio lab is optional. The pigeon is not.',
    'MISSION HELP',
    { frequency: '140.85', priority: false },
  ));
  ui.box.addEventListener('click', () => {
    const on = ui.box.getAttribute('aria-pressed') !== 'true';
    ui.box.setAttribute('aria-pressed', String(on));
    LP.easter?.setBox?.(on);
  });
  ui.dossier.addEventListener('click', () => {
    const n = (state.manualCalls.DOSSIER || 0) + 1;
    state.manualCalls.DOSSIER = n;
    ui.fileState.textContent = n < 3 ? 'FILE CHANGED' : 'FILE KNOWS';
    incoming(
      n < 3 ? 'VESPER' : 'ZERO',
      n < 3
        ? 'The mission file is live. If two instructions conflict, obey the one with the more expensive classification stamp.'
        : 'You opened the file three times. On the fourth attempt, the file opens you.',
      n < 3 ? 'DOSSIER NOTE' : 'DOCUMENT BEHAVIOR',
      { corrupt: n >= 3, priority: false },
    );
  });
  deck.querySelectorAll('[data-ops-contact]').forEach((button) => {
    button.addEventListener('click', () => manualContact(button.dataset.opsContact));
  });

  addEventListener('keydown', (event) => {
    if (!document.body.classList.contains('command-mode')) return;
    const key = event.key.toLowerCase();
    if (!ui.answer.hidden && event.key === 'Enter') {
      event.preventDefault(); answer(); return;
    }
    if (key === 'c') {
      event.preventDefault();
      if (document.body.classList.contains('signal-lab')) showDeck();
      else manualContact('VESPER');
      return;
    }
    if (key === 'b' && !deck.hidden) {
      event.preventDefault(); ui.box.click(); return;
    }
    if (event.key === 'Escape' && document.body.classList.contains('signal-lab')) {
      event.preventDefault(); showDeck(); return;
    }
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !deck.hidden) {
      const candidates = [...deck.querySelectorAll('button:not([disabled]):not([hidden])')]
        .filter((button) => button.offsetParent !== null);
      const at = candidates.indexOf(document.activeElement);
      if (candidates.length && at >= 0) {
        event.preventDefault();
        const step = event.key === 'ArrowDown' ? 1 : -1;
        candidates[(at + step + candidates.length) % candidates.length].focus();
      }
    }
  });

  LP.ticker.add((dt, now) => {
    if (!state.active) return;
    if (now - state.lastClock > 250) {
      state.lastClock = now;
      const elapsed = Math.floor((now - state.startedAt) / 1000);
      ui.clock.textContent = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
    }
  });

  return {
    start, incoming, archive, missionEnded,
    get active() { return state.active; },
    get phase() { return state.phase; },
    get state() { return state; },
  };
})();
