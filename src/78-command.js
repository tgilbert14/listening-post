'use strict';
/* NIGHT GLASS // codec-first command deck.
   Frequencies are people, the camera is watching the player's timing, and
   the local pigeon has somehow retained administrative clearance. */
LP.commandDeck = (() => {
  const $ = (id) => document.getElementById(id);
  const deck = $('command-deck');
  if (!deck) return null;

  const ui = {
    alert: $('ops-alert'), clock: $('ops-clock'), prompt: $('ops-action-prompt'),
    actions: $('ops-actions'), location: $('ops-location'), weather: $('ops-weather'),
    camera: $('ops-camera'), cameraId: $('ops-camera-id'), cameraState: $('ops-camera-state'),
    cameraCone: $('ops-camera-cone'), fieldUnit: $('ops-field-unit'),
    crossing: $('ops-crossing'), crossingCount: $('ops-crossing-count'),
    crossingProgress: $('ops-crossing-progress'),
    codec: deck.querySelector('.ops-codec'), caller: $('ops-caller-portrait'),
    callerLabel: $('ops-caller-label'), callState: $('ops-call-state'),
    frequency: $('ops-frequency'), speaker: $('ops-speaker'), status: $('ops-status'),
    message: $('ops-message'), announcer: $('ops-announcer'), responses: $('ops-responses'),
    answer: $('ops-answer'), answerFrequency: $('ops-answer-frequency'),
    player: $('ops-player-portrait'), objective: $('ops-objective'),
    objectiveDetail: $('ops-objective-detail'), trace: $('ops-trace-bars'),
    traceValue: $('ops-trace-value'), evidence: $('ops-evidence'),
    evidenceCount: $('ops-evidence-count'), box: $('ops-box'), dossier: $('ops-dossier'),
    fileState: $('ops-file-state'), lab: $('ops-lab'), back: $('ops-return'),
    sound: $('ops-sound'), help: $('ops-help'), systemMenu: $('ops-system-menu'),
    systemTitle: $('ops-system-title'), systemCopy: $('ops-system-copy'),
    systemChoices: $('ops-system-choices'), systemFoot: $('ops-system-foot'),
  };

  const contacts = {
    VESPER: { frequency: '140.85', face: 'face-vesper' },
    RAVEN: { frequency: '141.12', face: 'face-raven' },
    ZERO: { frequency: '140.96', face: 'face-zero' },
    PIGEON: { frequency: '141.80', face: 'face-pigeon' },
    '???': { frequency: '---.--', face: 'face-zero', corrupt: true },
  };
  const scenes = {
    exterior: {
      id: 'CAM 04 // RAIN',
      state: 'OFFSHORE RELAY',
      label: 'Surveillance feed: stormy offshore relay exterior',
    },
    pipe: {
      id: 'CAM 09 // COOLANT',
      state: 'MOTION SEARCH',
      label: 'Surveillance feed: coolant pipe corridor with a moving camera',
    },
    airlock: {
      id: 'CAM 12 // SECURITY',
      state: 'FACIAL TRACE',
      label: 'Surveillance feed: camera-lined security airlock',
    },
    core: {
      id: 'CAM -- // LOCAL',
      state: 'SOURCE IMPOSSIBLE',
      label: 'Surveillance feed: impossible core archive and one pigeon',
    },
  };

  const freshSweep = () => ({
    active: false, startedAt: 0, progress: 0, forcedBlindUntil: 0,
    failures: 0, jammed: false, boxUsed: false, lastZone: '',
  });
  const state = {
    active: false, phase: 'idle', startedAt: 0, lastClock: 0, trace: 0,
    traceBand: 'NORMAL', score: 0, evidence: [], route: '', allegiance: '',
    spoof: '', ending: '', pending: null, currentCall: null, callOpen: false,
    callQueue: [], callSerial: 0, callFocus: null, typingTimer: 0,
    typingResolve: null, manualCalls: {}, intercepted: false, answered: false,
    sweep: freshSweep(), saveOpen: false, saveOpener: null, saveChoice: '',
    boxSequence: false, playerMirror: false, dossierOpens: 0, leaveCount: 0,
    previousRecord: null,
  };

  const announce = (text) => {
    if (!ui.announcer) return;
    ui.announcer.textContent = '';
    requestAnimationFrame(() => { ui.announcer.textContent = text; });
  };
  const objective = (text, detail, no) => {
    ui.objective.textContent = text;
    ui.objectiveDetail.textContent = detail;
    LP.mission?.commandUpdate?.({ objective: text, no });
  };
  const setMode = (mode) => {
    deck.dataset.mode = mode;
    /* Emphasis transforms must never let focus-following create a hidden
       horizontal pan across this fixed command surface. */
    deck.scrollLeft = 0;
  };
  const modeForPhase = () => {
    if (state.phase === 'zero' || state.phase === 'save') return 'zero';
    if (state.pending) return 'ringing';
    if (state.callOpen) return 'call';
    return state.active ? 'action' : 'standby';
  };
  const setPhase = (phase) => {
    state.phase = phase;
    deck.dataset.phase = phase;
    setMode(modeForPhase());
    dispatchEvent(new CustomEvent('lp:command-stage', {
      detail: { phase, trace: state.trace, route: state.route },
    }));
    LP.audio?.setTension?.(state.trace, phase);
  };
  const setScene = (scene) => {
    const meta = scenes[scene] || scenes.exterior;
    deck.dataset.scene = scene;
    ui.cameraId.textContent = meta.id;
    ui.cameraState.textContent = meta.state;
    ui.camera.setAttribute('aria-label', meta.label);
    deck.classList.remove('scene-cut');
    void deck.offsetWidth;
    deck.classList.add('scene-cut');
    setTimeout(() => deck.classList.remove('scene-cut'), 260);
  };
  const setAlert = (label) => {
    ui.alert.textContent = label;
    ui.alert.classList.toggle('hot', label !== 'NORMAL');
    deck.dataset.alert = label;
  };
  const pulseDeck = () => {
    deck.classList.remove('alert-pulse');
    void deck.offsetWidth;
    deck.classList.add('alert-pulse');
    setTimeout(() => deck.classList.remove('alert-pulse'), 380);
  };
  const setTrace = (value) => {
    state.trace = Math.max(0, Math.min(100, Number(value) || 0));
    const n = Math.ceil(state.trace / 10);
    [...ui.trace.children].forEach((bar, i) => bar.classList.toggle('on', i < n));
    ui.trace.classList.toggle('caution', state.trace >= 35 && state.trace < 70);
    ui.trace.classList.toggle('hot', state.trace >= 70);
    ui.trace.setAttribute('aria-label', `Trace exposure ${Math.round(state.trace)} percent`);
    ui.traceValue.textContent = `${String(Math.round(state.trace)).padStart(2, '0')}%`;
    const nextBand = state.trace >= 70 ? 'ALERT' : state.trace >= 35 ? 'CAUTION' : 'NORMAL';
    if (nextBand !== state.traceBand) {
      state.traceBand = nextBand;
      if (nextBand !== 'NORMAL') {
        pulseDeck();
        LP.audio?.cue?.(nextBand === 'ALERT' ? 'alert' : 'caution');
        announce(`${nextBand}. Trace exposure ${Math.round(state.trace)} percent.`);
      }
    }
    setAlert(nextBand);
    LP.mission?.commandUpdate?.({ suspicion: state.trace });
    LP.audio?.setTension?.(state.trace, state.phase);
  };

  function renderEvidence() {
    ui.evidence.textContent = '';
    if (!state.evidence.length) {
      const empty = document.createElement('li');
      empty.textContent = 'NO MATERIAL RECOVERED';
      ui.evidence.appendChild(empty);
    } else {
      for (const item of state.evidence) {
        const li = document.createElement('li');
        li.textContent = `${item.label} // ${item.detail || ''}`;
        ui.evidence.appendChild(li);
      }
    }
    ui.evidenceCount.textContent = String(state.evidence.length).padStart(2, '0');
  }
  function syncEvidence(items = []) {
    state.evidence = items.map((item) => ({ label: item.label, detail: item.detail || '' }));
    state.score = Number(LP.mission?.state?.score) || state.score;
    renderEvidence();
  }
  function addEvidence(label, detail, score = 90) {
    if (state.evidence.some((item) => item.label === label)) return false;
    state.evidence.push({ label, detail: detail || '' });
    renderEvidence();
    LP.mission?.commandUpdate?.({ evidence: { label, detail }, score });
    LP.audio?.cue?.('objective');
    return true;
  }

  function reflectCaller(who, speaking = false, corrupt = false) {
    const key = contacts[who] ? who : '???';
    const contact = contacts[key];
    ui.caller.className = `ops-portrait ops-caller ${contact.face}${speaking ? ' speaking' : ''}${corrupt || contact.corrupt ? ' corrupt' : ''}`;
    ui.caller.setAttribute('aria-label', who);
    ui.callerLabel.textContent = who;
    deck.dataset.caller = key;
    deck.querySelectorAll('[data-ops-contact]').forEach((button) => {
      button.classList.toggle('active', button.dataset.opsContact === key);
    });
    return contact;
  }
  function setSpeaker(who, status, corrupt = false) {
    const contact = reflectCaller(who, true, corrupt);
    ui.speaker.textContent = who;
    ui.frequency.textContent = contact.frequency;
    ui.status.textContent = status;
    ui.callState.textContent = status;
    ui.codec.classList.add('call-live');
  }
  function setPlayerMirror(on) {
    state.playerMirror = !!on;
    ui.player.classList.toggle('player-zero', state.playerMirror);
    ui.player.setAttribute('aria-label', state.playerMirror ? 'FIELD UNIT, identity mirrored by Director Zero' : 'FIELD UNIT');
    const caption = ui.player.querySelector('figcaption');
    if (caption) caption.textContent = state.playerMirror ? 'FIELD // ???' : 'FIELD // YOU';
  }

  function stopTyping() {
    clearInterval(state.typingTimer);
    state.typingTimer = 0;
    if (state.typingResolve) {
      const resolve = state.typingResolve;
      state.typingResolve = null;
      resolve();
    }
  }
  function typeMessage(line, call) {
    stopTyping();
    const text = String(line || '');
    announce(`${call.who}: ${text}`);
    if (LP.rm.matches || text.length < 4) {
      ui.message.textContent = text;
      return Promise.resolve();
    }
    ui.message.textContent = '';
    LP.audio?.cue?.('text');
    const duration = Math.min(1050, Math.max(330, text.length * 5.3));
    const step = Math.max(1, Math.ceil(text.length / (duration / 22)));
    let at = 0;
    return new Promise((resolve) => {
      state.typingResolve = resolve;
      state.typingTimer = setInterval(() => {
        at += step;
        ui.message.textContent = text.slice(0, at);
        if (at >= text.length) stopTyping();
      }, 22);
    });
  }

  function reflectActionLock() {
    const busy = !!state.pending || state.callOpen || state.saveOpen;
    ui.actions.querySelectorAll('button').forEach((button) => {
      button.disabled = busy
        || button.dataset.spent === 'true'
        || button.dataset.stageDisabled === 'true';
    });
  }
  function focusVisible(element) {
    if (!element || typeof element.focus !== 'function') return false;
    if (element.hidden || element.closest('[hidden]') || element.offsetParent === null) return false;
    element.focus();
    return true;
  }
  function drainCallQueue() {
    if (!state.active || state.pending || state.callOpen || state.saveOpen || !state.callQueue.length) return;
    presentCall(state.callQueue.shift());
  }
  function endCall(after) {
    const previousFocus = state.callFocus;
    stopTyping();
    LP.audio?.stopRing?.();
    state.pending = null;
    state.currentCall = null;
    state.callOpen = false;
    state.callFocus = null;
    ui.codec.classList.remove('call-live');
    ui.caller.classList.remove('speaking', 'corrupt');
    ui.callState.textContent = 'STANDBY';
    ui.responses.textContent = '';
    ui.answer.hidden = true;
    const hasAfter = typeof after === 'function';
    if (hasAfter) after();
    setMode(modeForPhase());
    reflectActionLock();
    if (!state.pending && !state.callOpen && state.callQueue.length) {
      setTimeout(drainCallQueue, LP.rm.matches ? 0 : 90);
    } else if (!hasAfter) {
      requestAnimationFrame(() => {
        if (!focusVisible(previousFocus)) {
          focusVisible(ui.actions.querySelector('button:not(:disabled)') || ui.help);
        }
      });
    }
  }

  function buildResponses(call) {
    if (state.currentCall !== call || !state.callOpen) return;
    ui.responses.textContent = '';
    const choices = call.options.choices || [];
    if (!choices.length) {
      const end = document.createElement('button');
      end.type = 'button';
      end.textContent = 'END CALL';
      end.addEventListener('click', () => {
        LP.audio?.cue?.('close');
        const fallback = state.phase === 'brief-pigeon' ? stageIngress : null;
        endCall(call.options.afterChoice || fallback);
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
        if (state.currentCall !== call) return;
        const value = button.dataset.value;
        LP.audio?.cue?.('choice');
        call.options.onChoice?.(value, item);
        dispatchEvent(new CustomEvent('lp:codec-choice', {
          detail: { value, speaker: call.who, state: call.status },
        }));
        let after = call.options.afterChoice;
        if (!after && state.phase === 'brief') {
          if (value === 'PIGEON') setPhase('brief-pigeon');
          else after = stageIngress;
        }
        endCall(after);
      });
      ui.responses.appendChild(button);
    }
    ui.responses.firstElementChild?.focus();
  }
  async function renderCall(call) {
    setSpeaker(call.who, call.status, call.options.corrupt);
    setMode(call.options.takeover || (call.who === 'ZERO' && state.phase === 'zero') ? 'zero' : 'call');
    ui.responses.textContent = '';
    await typeMessage(call.line, call);
    buildResponses(call);
  }

  function presentCall(call) {
    if (!state.active) return false;
    const contact = reflectCaller(call.who, false, call.options.corrupt);
    state.pending = call;
    state.callFocus = document.activeElement;
    ui.answerFrequency.textContent = call.options.frequency || contact.frequency;
    ui.frequency.textContent = call.options.frequency || contact.frequency;
    ui.answer.querySelector('span').textContent = call.options.priority === false ? 'CODEC MEMORY' : 'INCOMING CALL';
    ui.answer.hidden = false;
    ui.responses.textContent = '';
    ui.callState.textContent = 'CALL';
    ui.status.textContent = call.status;
    ui.codec.classList.add('call-live');
    setMode('ringing');
    reflectActionLock();
    LP.audio?.startRing?.(call.who);
    if (!LP.audio?.startRing) LP.audio?.cue?.('incoming');
    const release = $('box-release');
    if (!(document.body.classList.contains('box-mode') && focusVisible(release))) ui.answer.focus();
    announce(`Incoming secure call from ${call.who}. Answer on ${ui.answerFrequency.textContent}.`);
    if (call.options.autoAnswer) {
      setTimeout(() => {
        if (state.pending === call && !document.hidden) answer();
      }, LP.rm.matches ? 0 : (call.options.answerDelay ?? 360));
    }
    return true;
  }
  function incoming(who, line, status = 'PRIORITY CALL', options = {}) {
    if (!state.active) return false;
    const call = { id: ++state.callSerial, who, line, status, options };
    /* During the opening handshake, ambient help belongs behind the real
       briefing even if the visitor is fast enough to request it first. */
    if (options.priority === false && state.phase === 'brief'
        && !state.pending && !state.callOpen) {
      state.callQueue.push(call);
      return true;
    }
    if (state.pending || state.callOpen || state.saveOpen) {
      if (options.priority === false) {
        state.callQueue.push(call);
      } else {
        let at = 0;
        while (at < state.callQueue.length && state.callQueue[at].options.priority !== false) at++;
        state.callQueue.splice(at, 0, call);
      }
      return true;
    }
    return presentCall(call);
  }
  function answer() {
    if (!state.pending || state.callOpen) return;
    const call = state.pending;
    state.pending = null;
    state.currentCall = call;
    state.callOpen = true;
    ui.answer.hidden = true;
    LP.audio?.stopRing?.();
    LP.audio?.cue?.('open');
    renderCall(call);
  }

  function setActions(prompt, items, { focus = true } = {}) {
    ui.prompt.textContent = prompt;
    ui.actions.textContent = '';
    for (const item of items) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.action = item.id || item.code || item.label;
      button.dataset.spent = 'false';
      button.dataset.stageDisabled = item.disabled ? 'true' : 'false';
      button.innerHTML = `<span>${item.code}</span>${item.label}<small>${item.detail}</small>`;
      button.addEventListener('click', () => {
        if (state.pending || state.callOpen || state.saveOpen || button.disabled) return;
        if (item.once) button.dataset.spent = 'true';
        if (!item.repeat) {
          ui.actions.querySelectorAll('button').forEach((candidate) => {
            candidate.dataset.stageDisabled = 'true';
          });
        }
        button.classList.add('chosen');
        reflectActionLock();
        LP.audio?.cue?.(item.danger ? 'alert' : 'choice');
        item.action(button);
      });
      ui.actions.appendChild(button);
    }
    reflectActionLock();
    if (focus) requestAnimationFrame(() => focusVisible(ui.actions.querySelector('button:not(:disabled)')));
  }

  function stageIngress() {
    setPhase('ingress');
    setScene('exterior');
    ui.crossing.hidden = true;
    deck.dataset.crossing = '0';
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
    setScene(route === 'FREIGHT LIFT' ? 'airlock' : 'pipe');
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
          if (value === 'RAVEN') {
            setTrace(state.trace + 7);
            addEvidence('CONFLICTING ORDER', 'RAVEN CHANNEL ACCEPTED', 120);
          } else if (value === 'VESPER') {
            addEvidence('CHAIN OF COMMAND', 'QUESTIONABLY MAINTAINED', 70);
          } else {
            setTrace(state.trace + 13);
            addEvidence('RADIO SILENCE', 'BOTH HANDLERS OFFENDED', 45);
          }
        },
        afterChoice: stageCrossing,
      },
    );
  }

  function setScanZone(zone) {
    if (state.sweep.lastZone === zone) return;
    state.sweep.lastZone = zone;
    deck.dataset.scan = zone;
    ui.cameraState.textContent = zone === 'watching'
      ? 'LENS ON YOU'
      : zone === 'jammed' ? 'LOOP ACCEPTED' : 'BLIND WINDOW';
    const moveDetail = ui.actions.querySelector('[data-action="MOVE"] small');
    if (moveDetail) {
      moveDetail.textContent = zone === 'watching'
        ? 'BAD WINDOW · CAMERA WATCHING'
        : 'SAFE WINDOW · ADVANCE ONE NODE';
    }
    if (zone !== 'watching') {
      LP.audio?.cue?.('scan');
      announce(zone === 'jammed' ? 'Camera loop accepted. Move now.' : 'Camera blind window open. Move now.');
    }
  }
  function updateCrossing() {
    deck.dataset.crossing = String(state.sweep.progress);
    ui.crossingCount.textContent = `${state.sweep.progress} / 3`;
    ui.crossingProgress.style.width = `${(state.sweep.progress / 3) * 100}%`;
  }
  function completeCrossing() {
    state.sweep.active = false;
    updateCrossing();
    ui.prompt.textContent = 'CAMERA SPINE CROSSED // NO FACE MATCH';
    ui.actions.querySelectorAll('button').forEach((button) => {
      button.dataset.stageDisabled = 'true';
      button.disabled = true;
    });
    addEvidence('CAMERA SPINE', `${state.sweep.failures} VISUAL HIT${state.sweep.failures === 1 ? '' : 'S'} // TIMING ACCEPTED`, 155);
    setTimeout(() => {
      ui.crossing.hidden = true;
      stageSpoof();
    }, LP.rm.matches ? 0 : 520);
  }
  function advanceCrossing(method) {
    if (!state.sweep.active) return;
    state.sweep.progress = Math.min(3, state.sweep.progress + 1);
    updateCrossing();
    setTrace(Math.max(0, state.trace - (method === 'BOX' ? 5 : 2)));
    ui.prompt.textContent = method === 'BOX'
      ? 'CORRUGATED OBJECT CROSSED CAMERA PLANE'
      : `NODE ${state.sweep.progress} CLEAR // HOLD FOR NEXT WINDOW`;
    LP.audio?.cue?.(method === 'BOX' ? 'box' : 'objective');
    if (state.sweep.progress >= 3) completeCrossing();
  }
  function attemptMove(force = false) {
    if (!state.sweep.active || state.pending || state.callOpen) return;
    const safe = force || ['blind', 'jammed'].includes(state.sweep.lastZone);
    if (safe) {
      advanceCrossing('MOVE');
      return;
    }
    state.sweep.failures++;
    setTrace(state.trace + (state.traceBand === 'ALERT' ? 25 : 18));
    pulseDeck();
    ui.prompt.textContent = 'VISUAL HIT // FREEZE // WAIT FOR THE GREEN WINDOW';
    ui.cameraState.textContent = 'CONTACT RECORDED';
    LP.audio?.cue?.('alert');
    announce('Visual hit. Hold position and wait for a blind window.');
  }
  function holdForOpening() {
    if (!state.sweep.active) return;
    state.sweep.forcedBlindUntil = performance.now() + 1850;
    setScanZone('blind');
    ui.prompt.textContent = 'PATTERN LEARNED // BLIND WINDOW HELD BRIEFLY';
    setTrace(Math.max(0, state.trace - 1));
  }
  function jamCamera() {
    if (!state.sweep.active) return;
    state.sweep.jammed = true;
    state.sweep.forcedBlindUntil = performance.now() + 2600;
    setTrace(state.trace + 12);
    addEvidence('CAMERA LOOP', 'TWO SECONDS REPEATED THREE TIMES', 70);
    setScanZone('jammed');
  }
  function boxCrawl() {
    if (!state.sweep.active || state.sweep.boxUsed) return;
    state.sweep.boxUsed = true;
    LP.easter?.setBox?.(true, false);
    LP.audio?.cue?.('box');
    const stealth = $('box-stealth');
    if (stealth) stealth.textContent = 'CAMOUFLAGE INTEGRITY 100% // BOX-SHAPED PERSON UNDETECTED';
    setTimeout(() => {
      advanceCrossing('BOX');
      LP.easter?.setBox?.(false, false);
      if (stealth) stealth.textContent = 'CAMOUFLAGE INTEGRITY 00%';
    }, LP.rm.matches ? 0 : 650);
  }
  function stageCrossing() {
    setPhase('crossing');
    setScene(state.route === 'FREIGHT LIFT' ? 'airlock' : 'pipe');
    state.sweep = freshSweep();
    state.sweep.active = true;
    state.sweep.startedAt = performance.now();
    ui.crossing.hidden = false;
    updateCrossing();
    objective('CROSS THE CAMERA SPINE', 'Move only during a blind window. The box is a valid mobility platform.', 3);
    ui.location.textContent = `CAMERA SPINE // ${state.route}`;
    setActions('READ THE CAMERA // CROSS THREE NODES', [
      {
        id: 'MOVE', code: '→', label: 'MOVE NOW', detail: 'CHECK THE LENS BEFORE COMMITTING',
        repeat: true, action() { attemptMove(); },
      },
      {
        id: 'HOLD', code: 'Ⅱ', label: 'HOLD FOR OPENING', detail: 'ACCESSIBLE TIMING ASSIST · LOWERS TRACE',
        repeat: true, action() { holdForOpening(); },
      },
      {
        id: 'JAM', code: '⌁', label: 'JAM CAMERA', detail: 'ONE USE · OPENS WINDOW · RAISES TRACE',
        repeat: true, once: true, danger: true, action() { jamCamera(); },
      },
      {
        id: 'BOX', code: '□', label: 'BOX CRAWL', detail: 'ONE USE · ADVANCE WHILE GEOMETRIC',
        repeat: true, once: true, action() { boxCrawl(); },
      },
    ]);
  }

  function stageSpoof() {
    setPhase('spoof');
    setScene('airlock');
    objective('SPOOF THE SECURITY ID', 'Three credentials were recovered. One belongs to a bird.', 4);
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
        'Pigeon Control. Your credentials are valid. I repeat: the bird has higher clearance than either human handler. Do not make this weird.',
        'ADMINISTRATIVE CHANNEL',
        {
          frequency: '141.80',
          choices: [
            { label: 'COPY', value: 'COPY' },
            { label: 'TOO LATE', value: 'WEIRD' },
          ],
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
    setPhase('countermeasure');
    setScene('core');
    setTrace(Math.max(38, state.trace + 12));
    objective('BREAK VISUAL CONTACT', 'The watcher predicts sensible behavior. This is your advantage.', 5);
    ui.location.textContent = 'CORE ANTECHAMBER // TRACE ACTIVE';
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
      state.boxSequence = true;
      setTrace(Math.max(6, state.trace - 32));
      addEvidence('COUNTERMEASURE', 'CORRUGATED SIGNATURE ACCEPTED', 140);
      objective('ANSWER THE CALL INSIDE THE BOX', 'The secure link is ringing. The cardboard has excellent acoustics.', 6);
      ui.prompt.textContent = 'REMAIN GEOMETRIC // PRIORITY CALL INCOMING';
      LP.easter?.setBox?.(true, false);
      const stealth = $('box-stealth');
      if (stealth) stealth.textContent = 'CAMOUFLAGE INTEGRITY 100% // AUDIO SLIGHTLY CARDBOARD';
      setTimeout(() => {
        incoming(
          'VESPER',
          'Field unit, your biometric signature vanished and was replaced by a shipping container. I am required to call this a successful countermeasure. Please remove the box before answering. Or do not. The microphone is inside your skull.',
          'MUFFLED PRIORITY // ITEM EQUIPPED',
          {
            frequency: '140.85',
            choices: [
              { label: 'WHISPER: COPY', value: 'WHISPER' },
              { label: 'PRETEND TO BE A BOX', value: 'BOX' },
            ],
            onChoice(value) {
              if (value === 'BOX') addEvidence('BOX TESTIMONY', 'SUBJECT IDENTIFIED AS CARDBOARD', 105);
            },
            afterChoice() {
              LP.easter?.setBox?.(false, false);
              state.boxSequence = false;
              if (stealth) stealth.textContent = 'CAMOUFLAGE INTEGRITY 00%';
              directorCall();
            },
          },
        );
      }, LP.rm.matches ? 0 : 520);
      return;
    }
    setTrace(state.trace + (choice === 'DESK' ? 27 : 19));
    addEvidence('COUNTERMEASURE', `${choice} FAILED WITH CONFIDENCE`, 35);
    setTimeout(directorCall, LP.rm.matches ? 0 : 420);
  }

  function directorCall() {
    setPhase('zero');
    setScene('core');
    objective('VERIFY THE LOCAL COMMAND ORIGIN', 'Director Zero knows the shape of the window around this mission.', 7);
    ui.prompt.textContent = 'LOCAL PRIORITY OVERRIDE // FIELD INPUT SUSPENDED';
    const oldRank = state.previousRecord?.rank ? ` Your previous rank was ${state.previousRecord.rank}, although this is your first attempt.` : '';
    const leave = state.leaveCount ? ` You left this page ${state.leaveCount} time${state.leaveCount === 1 ? '' : 's'}. The mission continued looking at the empty chair.` : '';
    incoming(
      'ZERO',
      `Field unit, your operation has been running for ${ui.clock.textContent} inside a ${innerWidth} by ${innerHeight} viewport. That is longer than the approved attention span.${oldRank}${leave} Close this page and report a successful mission. The completed report already exists.`,
      'PRIORITY OVERRIDE // ORIGIN LOCAL',
      {
        frequency: '140.96',
        corrupt: true,
        takeover: true,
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
            setPlayerMirror(true);
            addEvidence('OPERATOR ID', 'REDACTED BY THE PERSON READING THIS', 170);
          }
        },
        afterChoice: stageSystemSave,
      },
    );
  }

  function hideSystemSave() {
    state.saveOpen = false;
    ui.systemMenu.hidden = true;
    ui.systemMenu.classList.remove('blackout');
    ui.systemChoices.textContent = '';
    setMode(modeForPhase());
    reflectActionLock();
  }
  function finishSaveChoice(choice) {
    if (!state.saveOpen || state.saveChoice) return;
    state.saveChoice = choice;
    ui.systemChoices.querySelectorAll('button').forEach((button) => { button.disabled = true; });
    const record = {
      choice,
      route: state.route,
      ending: 'PENDING',
      at: new Date(LP.now() + 11000).toISOString(),
    };
    if (choice === 'SAVE') {
      LP.store.set('night-glass-autosave', record);
      addEvidence('FUTURE SAVE', 'REPORT OVERWROTE ITS OWN SOURCE', 135);
      ui.systemTitle.textContent = 'REPORT SAVED';
      ui.systemCopy.textContent = 'The file now predates the choice that created it.';
    } else if (choice === 'NO') {
      LP.store.set('night-glass-autosave', { ...record, choice: 'REFUSED / SAVED' });
      addEvidence('SAVE REFUSAL', 'THIS PREFERENCE HAS BEEN SAVED', 115);
      ui.systemTitle.textContent = 'DO NOT SAVE SELECTED';
      ui.systemCopy.textContent = 'This preference has been saved.';
    } else {
      addEvidence('POWER STATE', 'CONSOLE OFF // OBSERVER STILL PRESENT', 85);
      ui.systemTitle.textContent = 'CONSOLE OFF';
      ui.systemCopy.textContent = 'You can still see this sentence.';
      ui.systemMenu.classList.add('blackout');
    }
    ui.systemFoot.textContent = `FILE NG-01 // ${choice === 'POWER' ? 'DISPLAY SIGNAL LOST' : 'WRITE COMPLETE BEFORE REQUEST'}`;
    LP.audio?.cue?.(choice === 'POWER' ? 'close' : 'save');
    const delay = LP.rm.matches ? 0 : (choice === 'POWER' ? 1050 : 720);
    setTimeout(() => {
      hideSystemSave();
      setPlayerMirror(false);
      stageFinal();
    }, delay);
  }
  function requestSaveChoice(choice) {
    if (choice !== 'NO') {
      finishSaveChoice(choice);
      return;
    }
    ui.systemTitle.textContent = 'DO NOT SAVE?';
    ui.systemCopy.textContent = 'The system has already prepared a record of your refusal. Do you still refuse the report?';
    ui.systemFoot.textContent = 'FILE NG-01 // REFUSAL REQUIRES CONFIRMATION';
    ui.systemChoices.textContent = '';
    const confirm = document.createElement('button');
    confirm.type = 'button';
    confirm.textContent = 'STILL DO NOT SAVE';
    confirm.addEventListener('click', () => finishSaveChoice('NO'));
    const retreat = document.createElement('button');
    retreat.type = 'button';
    retreat.textContent = 'SAVE INSTEAD';
    retreat.addEventListener('click', () => finishSaveChoice('SAVE'));
    ui.systemChoices.append(confirm, retreat);
    LP.audio?.cue?.('caution');
    announce(`${ui.systemTitle.textContent} ${ui.systemCopy.textContent}`);
    confirm.focus();
  }
  function stageSystemSave() {
    setPhase('save');
    setScene('core');
    objective('DECIDE WHAT THE REPORT REMEMBERS', 'The save file has a future timestamp and an opinion.', 7);
    state.saveOpen = true;
    state.saveChoice = '';
    state.saveOpener = document.activeElement;
    const future = new Date(LP.now() + 11000).toISOString().slice(11, 19);
    const old = state.previousRecord?.ending
      ? ` The previous file says you chose ${state.previousRecord.ending}.`
      : '';
    ui.systemTitle.textContent = 'SAVE MISSION REPORT?';
    ui.systemCopy.textContent = `A completed report already exists. Its timestamp is ${future}Z—eleven seconds from now.${old}`;
    ui.systemFoot.textContent = 'FILE NG-01 // OVERWRITE MEMORY?';
    ui.systemChoices.textContent = '';
    const choices = [
      ['SAVE REPORT', 'SAVE'],
      ['DO NOT SAVE', 'NO'],
      ['TURN OFF CONSOLE', 'POWER'],
    ];
    for (const [label, value] of choices) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => requestSaveChoice(value));
      ui.systemChoices.appendChild(button);
    }
    ui.systemMenu.hidden = false;
    setMode('zero');
    reflectActionLock();
    LP.audio?.cue?.('save');
    announce(`${ui.systemTitle.textContent} ${ui.systemCopy.textContent}`);
    requestAnimationFrame(() => ui.systemChoices.firstElementChild?.focus());
  }

  function stageFinal() {
    setPhase('final');
    setScene('core');
    objective('DECIDE WHAT LEAVES THE SIMULATION', 'The dossier contains orders, contradictions, and one feather.', 8);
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
    deck.classList.toggle('pigeon-takeover', choice === 'PIGEON');
    if (choice === 'TRANSMIT') addEvidence('FINAL ACTION', 'DOSSIER TRANSMITTED TO AN ADDRESS USING YOUR NAME', 220);
    if (choice === 'BURN') {
      setTrace(100);
      addEvidence('FINAL ACTION', 'PAPER BURNED // DATA UNIMPRESSED', 130);
    }
    if (choice === 'PIGEON') addEvidence('FINAL ACTION', 'COMMAND AUTHORITY TRANSFERRED TO LOCAL FAUNA', 260);
    const endings = {
      TRANSMIT: {
        who: 'VESPER',
        line: 'Transmission received. The file is complete. It includes this conversation and the decision you have not made yet.',
        status: 'FINAL UPLINK // DUPLICATE RECEIVED',
      },
      BURN: {
        who: 'ZERO',
        line: 'The paper is gone. Good. The report was never stored on paper. Please remain still while the simulation disposes of your certainty.',
        status: 'FINAL CONTROL // ARCHIVE IMMUNE',
        corrupt: true,
        takeover: true,
      },
      PIGEON: {
        who: 'PIGEON',
        line: 'Correct choice. Human command has been relieved. Your next objective is to bring one unsalted peanut to the extraction point.',
        status: 'PIGEON COMMAND // CHAIN OF COO-MAND',
      },
    };
    const ending = endings[choice];
    incoming(ending.who, ending.line, ending.status, {
      frequency: contacts[ending.who].frequency,
      corrupt: ending.corrupt,
      takeover: ending.takeover,
      choices: [{ label: 'END TRANSMISSION', value: 'END' }],
      afterChoice: completeMission,
    });
  }

  function completeMission() {
    setPhase('complete');
    state.active = false;
    state.sweep.active = false;
    LP.audio?.stopRing?.();
    LP.audio?.stopMissionBed?.();
    objective(
      'OPERATION COMPLETE // REPORT FILED',
      state.ending === 'PIGEON'
        ? 'Command authority transferred to local fauna.'
        : 'Command disputes your version of the ending.',
      9,
    );
    setActions('MISSION STATE', [{
      code: '✓', label: 'AFTER-ACTION REPORT READY', detail: 'YOUR MEMORY MAY DIFFER',
      disabled: true, action() {},
    }], { focus: false });
    const ending = {
      TRANSMIT: 'You transmitted the dossier. A second copy arrived eleven seconds earlier.',
      BURN: 'You burned the evidence. The evidence marked you as read.',
      PIGEON: 'You promoted the pigeon. Morale improved immediately.',
    }[state.ending] || 'The operation ended. The simulation disputes the details.';
    LP.mission?.commandFinish?.(state.ending || 'COMPLETE', ending);
  }

  function manualContact(who) {
    if (!state.active || state.saveOpen) return;
    state.manualCalls[who] = (state.manualCalls[who] || 0) + 1;
    const n = state.manualCalls[who];
    const phase = state.phase;
    const lines = {
      VESPER: n > 2
        ? `You have called me ${n} times. Repetition is not reconnaissance, but I admire the commitment.`
        : phase === 'final' ? 'Make the choice you can defend after the file rewrites itself.' : 'Read the objective. Then read who issued it.',
      RAVEN: n > 2
        ? 'I am still inside the cabinet. It is now technically a long-term deployment.'
        : phase === 'crossing' ? 'The lens has a blind side. So does command.' : 'Command has a plan for every outcome. That means the outcome is not yours yet.',
      ZERO: n > 1
        ? `CONTACT ATTEMPT ${String(n).padStart(2, '0')} WAS NOT RECORDED. STOP CREATING IT.`
        : `Your ${innerWidth} by ${innerHeight} interface has been noted. This sentence is not part of the mission.`,
      PIGEON: n > 1 ? 'Coo. That was classified.' : 'Pigeon Control. Hold, please. I am on another seed.',
    };
    incoming(who, lines[who], `MEMORY ${String(['VESPER', 'RAVEN', 'ZERO', 'PIGEON'].indexOf(who) + 1).padStart(2, '0')}`, {
      frequency: contacts[who].frequency,
      corrupt: who === 'ZERO',
      priority: false,
    });
  }

  function start({ intercepted = false, answered = false } = {}) {
    stopTyping();
    LP.audio?.stopRing?.();
    LP.audio?.setMissionBed?.({ active: true, tension: 0 });
    Object.assign(state, {
      active: true, phase: 'brief', startedAt: performance.now(), lastClock: 0,
      trace: 0, traceBand: 'NORMAL', score: 0, evidence: [], route: '',
      allegiance: '', spoof: '', ending: '', pending: null, currentCall: null,
      callOpen: false, callQueue: [], callSerial: 0, callFocus: null,
      manualCalls: {}, intercepted, answered, sweep: freshSweep(), saveOpen: false,
      saveOpener: null, saveChoice: '', boxSequence: false, playerMirror: false,
      dossierOpens: 0, leaveCount: 0,
      previousRecord: LP.store.get('night-glass-record', null),
    });
    deck.hidden = false;
    deck.classList.remove('pigeon-takeover', 'alert-pulse', 'scene-cut');
    deck.dataset.phase = 'brief';
    deck.dataset.crossing = '0';
    deck.dataset.scan = 'blind';
    ui.back.hidden = true;
    ui.systemMenu.hidden = true;
    ui.crossing.hidden = true;
    document.body.classList.add('command-mode');
    document.body.classList.remove('signal-lab');
    ui.answer.hidden = true;
    ui.responses.textContent = '';
    ui.message.textContent = intercepted
      ? 'You answered before the call arrived. The secure buffer is pretending not to notice.'
      : 'Priority codec handshake accepted.';
    ui.speaker.textContent = 'SYSTEM';
    ui.status.textContent = intercepted ? 'NEGATIVE LATENCY DETECTED' : 'ENCRYPTED CHANNEL READY';
    ui.callState.textContent = 'STANDBY';
    ui.location.textContent = 'OFFSHORE RELAY // EXTERIOR';
    ui.weather.textContent = 'VIS 12M · HUMIDITY 91% · PIGEON 1';
    ui.fileState.textContent = 'CLASSIFIED';
    ui.box.setAttribute('aria-pressed', 'false');
    setPlayerMirror(false);
    renderEvidence();
    setScene('exterior');
    setTrace(0);
    setMode('standby');
    objective('ESTABLISH THE PRIORITY CODEC', 'The cover call is now the live command channel.', 1);
    setActions('SECURE HANDSHAKE IN PROGRESS', [{
      code: '--', label: 'CHANNEL OPENING', detail: 'STAND BY',
      disabled: true, action() {},
    }], { focus: false });
    reflectSound();
  }

  function showLab() {
    if ((!state.active && state.phase !== 'complete') || state.saveOpen) return;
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
    if (state.saveOpen) focusVisible(ui.systemChoices.querySelector('button:not(:disabled)'));
    else if (state.pending && !ui.answer.hidden) focusVisible(ui.answer);
    else if (state.callOpen) focusVisible(ui.responses.querySelector('button'));
    else focusVisible(ui.actions.querySelector('button:not(:disabled)') || ui.help);
  }
  function archive() {
    LP.audio?.stopRing?.();
    LP.audio?.stopMissionBed?.();
    hideSystemSave();
    state.sweep.active = false;
    deck.hidden = true;
    ui.back.hidden = true;
    document.body.classList.remove('command-mode', 'signal-lab');
  }
  function reflectSound() {
    ui.sound.textContent = `SOUND // ${LP.audio?.enabled ? 'ON' : 'OFF'}`;
  }
  function missionEnded() {
    LP.audio?.stopRing?.();
    stopTyping();
    state.pending = null;
    state.currentCall = null;
    state.callOpen = false;
    state.callQueue = [];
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
    state.phase === 'crossing'
      ? 'Watch the camera label. HOLD creates a generous opening, MOVE crosses one node, JAM buys time at the cost of trace, and BOX CRAWL is exactly what it sounds like.'
      : 'Answer calls, choose field actions, and watch trace exposure. Contacts occupy codec memories. The SIGINT lab is optional. The pigeon is not.',
    'MISSION HELP',
    { frequency: '140.85', priority: false },
  ));
  ui.box.addEventListener('click', () => {
    if (state.saveOpen) return;
    const on = ui.box.getAttribute('aria-pressed') !== 'true';
    LP.easter?.setBox?.(on);
  });
  ui.dossier.addEventListener('click', () => {
    if (!state.active || state.saveOpen) return;
    state.dossierOpens++;
    state.manualCalls.DOSSIER = state.dossierOpens;
    const n = state.dossierOpens;
    const opensYou = n >= 4;
    ui.fileState.textContent = opensYou ? 'SUBJECT OPEN' : n >= 3 ? 'FILE KNOWS' : 'FILE CHANGED';
    if (opensYou) {
      setPlayerMirror(true);
      setScene('core');
      pulseDeck();
    }
    incoming(
      opensYou ? 'ZERO' : 'VESPER',
      opensYou
        ? `The file is open. Subject viewport ${innerWidth} by ${innerHeight}. Dossier access count ${n}. Please stop reading while the document finishes reading you.`
        : n === 3
          ? 'The file has noticed the repetition. The next open operation is reciprocal.'
          : 'The mission file is live. If two instructions conflict, obey the one with the more expensive classification stamp.',
      opensYou ? 'DOCUMENT BEHAVIOR // SUBJECT OPEN' : 'DOSSIER NOTE',
      { corrupt: opensYou, priority: false },
    );
  });
  deck.querySelectorAll('[data-ops-contact]').forEach((button) => {
    button.addEventListener('click', () => manualContact(button.dataset.opsContact));
  });

  addEventListener('lp:box', (event) => {
    const on = !!event.detail?.on;
    ui.box.setAttribute('aria-pressed', String(on));
    const detail = ui.box.querySelector('small');
    if (detail) detail.textContent = on ? 'EQUIPPED · PROBABLY' : 'STEALTH?';
    if (!state.active) return;
    if (state.boxSequence) {
      requestAnimationFrame(() => {
        if (on) focusVisible($('box-release'));
        else if (state.pending) focusVisible(ui.answer);
        else if (state.callOpen) focusVisible(ui.responses.querySelector('button'));
      });
    }
  });
  addEventListener('visibilitychange', () => {
    if (state.active && document.hidden) state.leaveCount++;
  });

  function trapSystemKeys(event) {
    if (!state.saveOpen) return false;
    if (event.key === 'Escape') {
      event.preventDefault();
      finishSaveChoice('NO');
      return true;
    }
    if (event.key !== 'Tab') return false;
    const choices = [...ui.systemChoices.querySelectorAll('button:not(:disabled)')];
    if (!choices.length) {
      event.preventDefault();
      return true;
    }
    const at = choices.indexOf(document.activeElement);
    if (event.shiftKey && at <= 0) {
      event.preventDefault();
      choices[choices.length - 1].focus();
    } else if (!event.shiftKey && at === choices.length - 1) {
      event.preventDefault();
      choices[0].focus();
    }
    return true;
  }
  addEventListener('keydown', (event) => {
    if (!document.body.classList.contains('command-mode')) return;
    if (trapSystemKeys(event)) return;
    const key = event.key.toLowerCase();
    if (!ui.answer.hidden && event.key === 'Enter') {
      event.preventDefault();
      answer();
      return;
    }
    if (key === 'c') {
      event.preventDefault();
      if (document.body.classList.contains('signal-lab')) showDeck();
      else if (!state.callOpen && !state.pending) manualContact('VESPER');
      return;
    }
    if (key === 'b' && !deck.hidden && !state.callOpen && !state.pending) {
      event.preventDefault();
      ui.box.click();
      return;
    }
    if (event.key === 'Escape' && document.body.classList.contains('signal-lab')) {
      event.preventDefault();
      showDeck();
      return;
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
    if (state.sweep.active) {
      const cycle = state.traceBand === 'ALERT' ? 2850 : state.traceBand === 'CAUTION' ? 3500 : 4200;
      const p = ((now - state.sweep.startedAt) % cycle + cycle) % cycle / cycle;
      const watchingUntil = state.traceBand === 'ALERT' ? .73 : state.traceBand === 'CAUTION' ? .67 : .61;
      ui.cameraCone.style.left = `${8 + p * 84}%`;
      if (now < state.sweep.forcedBlindUntil) {
        setScanZone(state.sweep.jammed ? 'jammed' : 'blind');
      } else {
        state.sweep.jammed = false;
        setScanZone(p < watchingUntil ? 'watching' : 'blind');
      }
    }
    if (now - state.lastClock > 250) {
      state.lastClock = now;
      const elapsed = Math.max(0, Math.floor((now - state.startedAt) / 1000));
      ui.clock.textContent = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
    }
  });

  return {
    start, incoming, archive, missionEnded, syncEvidence,
    noteEvidence: addEvidence,
    get active() { return state.active; },
    get phase() { return state.phase; },
    get state() { return state; },
  };
})();
