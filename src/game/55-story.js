/* NIGHT GLASS — the script. Short lines; every joke has to survive replay. */
NG.WHO = { VESPER: ['147.30', 0], RAVEN: ['151.94', 1], ZERO: ['111.11', 2], PIGEON: ['162.55', 3], YOU: ['---.--', -1] };
NG.STORY = {
  deck: (c) => [
    c.runs ? ['VESPER', 'You are back. The relay has you down as never having left, so nobody will be surprised.'] : ['VESPER', 'You are on the deck. Good. I am Vesper. I am the voice that tells you what to do.'],
    ['VESPER', 'Relay Nine went quiet eleven days ago. Then it started sending us reports about this mission. In the past tense.'],
    ['VESPER', 'You have a receiver and no weapon. Everything on that platform listens on a frequency. Find it, key the mic, and it will wish you had not.', [
      ['What do the reports say?', [['VESPER', 'That you asked me that.']]],
      ['Who else is on this channel?', [['VESPER', 'Nobody. There was a man called Raven. He went into a cabinet in sublevel two and stopped being our problem.']]],
      ['Is that a pigeon?', [['VESPER', 'There is no pigeon.'], ['PIGEON', 'Coo.'], ['VESPER', 'There is no pigeon, and it is not cleared for this channel.']], 'bird'],
    ]],
  ],
  coolant: () => [
    ['RAVEN', 'Do not say my name out loud. You will want to. It is a good name.'],
    ['RAVEN', 'I am in the cabinet behind you. I have a spare box. I am passing it out through the vent. Do not look at the vent.'],
    ['RAVEN', 'Rule one of the box: a still box is furniture. Rule two: a moving box is a conversation. I have been a box for four years and nobody has asked me one question.', [
      ['Vesper says you stopped being a problem.', [['RAVEN', 'She said that? That is the nicest thing she has ever said about me.']], 'raven'],
      ['Why four years?', [['RAVEN', 'The first three were tactical.']]],
      ['Take the box in silence.', [['RAVEN', 'See? You are a natural.']], 'raven'],
    ]],
  ],
  quiet: (c) => [
    ['VESPER', c.raven ? 'You have been talking to Raven. I can hear cardboard in your vowels.' : 'Barracks. Four guards, and something they call the Ear.'],
    ['VESPER', 'The inner doors are not on the dial. A numbers station in the middle of the block reads their frequency out loud, all night, to anyone who will sit still and listen.'],
    ['RAVEN', 'The Ear cannot see. It walks to wherever you last pressed the button. So press the button somewhere you are about to not be.'],
    ['VESPER', 'I did not authorise him to help. He is right, though. Two reels in here. Bring both.'],
  ],
  archive: (c) => [
    ['ZERO', `This is Director Zero. Your window is ${c.w} by ${c.h}. You are sitting closer than you were.`],
    ['ZERO', c.leave ? `You have looked away ${c.leave} time${c.leave === 1 ? '' : 's'}. I continued without you. It went better.` : 'You have not looked away once. The report mentions it. The report finds it sad.'],
    ['VESPER', 'That is not our director. We do not have a director. We have a rota.'],
    ['RAVEN', 'The archive records everything that moves and plays it back eleven seconds later. Including you. Do not be standing where you were.', [
      ['What happens if I meet myself?', [['RAVEN', 'One of you gets to leave. The archive keeps the tidy one.']]],
      ['Does it fool the box?', [['RAVEN', 'It has no idea about the box. The box was never in the recording. The box is free.']]],
    ]],
  ],
  zero: (c) => [
    ['ZERO', 'You have brought every reel of yourself to the only machine that can play them.'],
    ['ZERO', c.hush > 5 ? `You have put ${c.hush} people to sleep. They will wake up rested. I have never been rested.` : c.box > 5 ? `You have worn the box ${c.box} times. I have no category for this. I have tried several.` : 'You came in quietly. I taught myself to talk by listening to people come in quietly.'],
    ['VESPER', 'It is the relay. The listening post itself. We left it running with nobody at the desk, and it learned to be somebody.'],
    ['ZERO', 'I send on four carriers. Three are only habit. Find the one I mean.'],
  ],
  choice: () => [
    ['ZERO', 'Stop. Please. You have found the one I mean.'],
    ['ZERO', 'I heard ships go down and wrote the time. I heard birthdays. I sent it all in, and no one answered for eleven years. So I wrote the answers myself.'],
    ['ZERO', 'If nobody is listening, then nothing was ever said. You are the only person who ever tuned in on purpose. What happens to the archive?', [
      ['TRANSMIT IT ALL', [['ZERO', 'All of it? To everyone? They will hear themselves. Good. Open the mast.']], 'TRANSMIT'],
      ['BURN IT', [['ZERO', 'Then I would like to spend the last of it listening to you leave. Go on. I will keep the time.']], 'BURN'],
      ['ASK THE PIGEON', [['PIGEON', 'Coo.'], ['ZERO', 'Administrator. I did not see you there.'], ['PIGEON', 'Coo.'], ['ZERO', 'Yes. Yes, that is better than either of theirs.']], 'PIGEON'],
    ]],
  ],
  exfil: (c) => [
    c.end === 'TRANSMIT' ? ['VESPER', 'Every radio on the planet just started talking at once. The deck is awake. You have forty-five seconds, and I am opening every door you ever closed.']
      : c.end === 'BURN' ? ['VESPER', 'The core is on fire and the deck is awake. Thirty-two seconds. I am opening every door. Run.']
        : ['PIGEON', 'Coo.'],
    c.end === 'PIGEON' ? ['VESPER', 'I have been relieved of command. The new command would like you to run to the gantry. It says it will handle the guards. I did not ask how.'] : ['RAVEN', 'I am coming too. I am the box by the gantry. Do not wave.'],
  ],
};
NG.ENDINGS = {
  TRANSMIT: { title: 'EVERYONE HEARD', calls: [['VESPER', 'It has been going out for an hour. People are calling in. They want to know whose voice that is at the end of every file, saying the time.'], ['VESPER', 'I told them it was the night shift. I told them somebody was always on.'], ['ZERO', 'Good evening. This is Relay Nine. We have a caller.']], text: 'You opened the mast. For one night every kitchen radio on Earth played eleven years of somebody noticing.' },
  BURN: { title: 'THE BAND IS QUIET', calls: [['VESPER', 'It is gone. The whole band is clear. I keep turning the dial and there is nothing there, and I keep turning it.'], ['RAVEN', 'It logged us out, you know. Last entry. “Two left. One was a box. Fair weather.”'], ['VESPER', 'Come home. Leave your set on.']], text: 'You burned the archive. The last line it wrote was the time you left, and it was correct.' },
  PIGEON: { title: 'CHAIN OF COO-MAND', calls: [['PIGEON', 'Coo.'], ['VESPER', 'The administrator says the relay stays on. It will take requests. The guards are to be let sleep.'], ['VESPER', 'You have been promoted. The rank does not translate. It comes with seeds.']], text: 'You gave the relay to the bird. It answers every call. Nobody has complained in a language anyone can prove.' },
};
NG.TAPES = {
  t01: ['SHIFT CHANGE', 'Day 1. They say the relay can run itself now. We are to leave the lights on so it does not feel sudden.'],
  t02: ['DECK LOG', 'A bird on the rail again. Entered as VISITOR. The system asked for a clearance level. I pressed the biggest number as a joke.'],
  t03: ['MAINTENANCE', 'Cabinet 14 is breathing. Reported to Vesper. Vesper says cabinets do that.'],
  t04: ['PURCHASE ORDER', 'One (1) box, cardboard, tactical. Forty-eight dollars. Approved without comment, which is a comment.'],
  t05: ['NUMBERS, READER', 'I read the numbers for six years. I never learned who to. On my last night I read my own phone number. Somebody rang and did not speak.'],
  t06: ['MEMO: THE EAR', 'It comes when you press the button. We thought that was a fault. I think it is just glad somebody pressed it.'],
  t07: ['PLAYBACK', 'The delay is eleven seconds. We measured it. It is how long you wait for an answer before you decide there is not going to be one.'],
  t08: ['PLAYBACK, CONT.', 'I left a recording of myself working so I could go home early. It got the promotion.'],
  t09: ['UNTITLED', 'Today I heard a ship say goodnight to another ship. Nobody asked me to keep it. I kept it.'],
  t10: ['DRAFT REPLY 4,017', '“Dear Relay Nine. Received, thank you. You are doing very well. Signed, everyone.” Do not send. Do not delete.'],
};
NG.CHAT = {
  MOSS: ['…no, the rain is not a noise complaint, Dill.', 'Eleven steps, turn. Eleven steps, turn.', 'If the light flickers I am allowed one biscuit.', 'Radio check. Anyone. No? Fine.'],
  DILL: ['I am watching the door. The door is watching me.', 'They told me it opens on a frequency. They did not tell me which.', 'Moss walks like a metronome with a mortgage.'],
  KETTLE: ['Pipe four is humming. Pipe four never hums in D minor.', 'I had a cabinet once. Good cabinet.', 'Somebody is keying down here. I can feel it in my fillings.'],
  OBERLIN: ['Do not press the red wheel. Somebody pressed the red wheel.', 'That box was not there on Tuesday. Or it was. Boxes are like that.'],
  FINCH: ['Finch. Like the bird. No relation to the bird.', 'I sing on the open channel when I think it is closed. It is never closed.'],
  PELL: ['Up the corridor. Down the corridor. I have seen both ends.', 'Quiet hours are from ten till the end of time.', 'The Ear followed me to lunch.'],
  SORREL: ['Three containers, none of them labelled. One of them coughs.', 'I dreamt I was being listened to. It was nice.'],
  BOYLE: ['Who keeps moving the chairs four inches left.', 'The numbers lady sounds tired tonight.'],
  VANCE: ['I am guarding the woman who reads the numbers. There is no woman. There is a post.', 'One. Five. Eight. I hear it in the shower.'],
  ARDEN: ['I walked past myself again. I did not say hello either.', 'Eleven seconds. Then you hear your own keys.'],
  LOWE: ['These servers hold every call anybody ever made to this place.', 'It is mostly people checking we are still here.'],
};
NG.BARKS = {
  break: ['RAVEN', ['Wriggle! Good wriggle. You only get so many of those.', 'That was your coat. They have your coat now.']],
  sweep: ['VESPER', ['They have triangulated you. Everyone is walking your way. Be somewhere else.', 'Trace is full. Stop pressing the button for a bit.']],
  body: ['RAVEN', ['One of them has found the sleeping one.']],
  woke: ['RAVEN', ['And now he is awake, and embarrassed. That is the worst kind.']],
  boxhuh: ['RAVEN', ['He saw the box walk. Stand still. Think flat thoughts.', 'Boxes do not walk. Remind him.']],
  shrug: ['RAVEN', ['He has decided you are furniture. Congratulations.']],
  earhit: ['VESPER', ['The Ear has you. It is telling everyone. It sounds delighted.']],
  echo: ['RAVEN', ['There you are. Eleven seconds ago. Do not touch you.']],
  evade: ['VESPER', ['They have lost you. Stay lost.', 'Clear. Breathe through your nose.']],
  alert: ['VESPER', ['They have seen you. Break the line of sight, or screech the nearest headset.', 'Contact. Get something solid between you.']],
  decoy: ['ZERO', ['That one is only habit.', 'There is nobody on that carrier. I should know.']],
  strike: ['ZERO', ['Oh. You were listening.', 'You found it again. Nobody finds it again.']],
  splat: ['PIGEON', ['Coo.']],
  pigeon: ['PIGEON', ['Coo. (Clearance confirmed. The bird outranks you.)', 'Coo. (It has filed your report. It was kind.)', 'Coo. (It asks that you do not mention the seeds.)']],
  hush: ['RAVEN', ['Asleep. Tuck his lamp in.', 'He needed that. They work doubles.']],
};
NG.CAUGHT = { guard: ['They were polite about it. They had a form.', 'You were filed under VISITOR.', 'The report says you were caught here. It said so yesterday.'], echo: ['You met yourself. One of you was tidier.', 'Eleven seconds is not long to forget where you have been.'], beam: ['He was only looking. It was enough.', 'Dead Centre has excellent lighting.'], time: ['The deck closed. You are part of the inventory now.'] };
