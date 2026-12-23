'use strict';
/* NIGHT GLASS — the cover is part of the fiction, not a brochure before it. */
(() => {
  const screen = document.getElementById('title-screen');
  const start = document.getElementById('mission-start');
  const intercept = document.getElementById('title-intercept');
  const recordLine = document.getElementById('title-record');
  if (!screen || !start) return;

  const record = LP.store.get('night-glass-record', null);
  if (record && recordLine) {
    recordLine.textContent = `LAST OPERATION // ${record.rank || 'UNRANKED'} // ${String(record.score || 0).padStart(4, '0')} PTS // THE FILE CLAIMS THIS WAS YOUR FIRST ATTEMPT`;
    start.firstChild.textContent = 'REPLAY MISSION ';
  }
  setTimeout(() => { if (!screen.hidden) screen.classList.add('incoming'); }, 2400);

  function startMission({ intercepted = false, answered = false } = {}) {
    if (screen.classList.contains('departing')) return;
    document.body.classList.add('mission-started');
    screen.classList.add('departing');
    LP.audio?.cue?.(intercepted ? 'open' : 'codec');
    setTimeout(() => {
      screen.hidden = true;
      document.getElementById('dial')?.focus();
    }, LP.rm.matches ? 0 : 520);
    LP.say(intercepted
      ? 'Secure call intercepted and connected. Choose a response, then follow the objective.'
      : 'Operation Night Glass active. Answer secure calls, tune the band, and watch the trace level.');
    if (LP.mission) LP.mission.start({ intercepted, answered });
  }
  /* The cover button already says ANSWER THE CALL. Treat that gesture as the
     answer and connect the first codec scene directly after the handoff. */
  start.addEventListener('click', () => startMission({ answered: true }));
  if (intercept) intercept.addEventListener('click', () => startMission({ intercepted: true, answered: true }));
  addEventListener('keydown', e => {
    if (screen.hidden || screen.classList.contains('departing')) return;
    if (e.key !== 'Enter') return;
    /* Let a focused real button keep its own route. In particular, Enter on
       the incoming-call panel must not be replaced by the default start. */
    if (e.target === start) return;
    e.preventDefault();
    if (e.target === intercept) startMission({ intercepted: true, answered: true });
    else startMission({ answered: true });
  });
})();
