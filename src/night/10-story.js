'use strict';
/* THE LISTENING POST, night one. Everything anybody says, and when.
   Times are minutes after 23:00. `bear: null` means the signal has no direction. */
const LP = globalThis.LP || (globalThis.LP = {});
LP.PLACES = [['Black Tooth', 305, .74], ['Far Light', 15, .86], ['The Sisters', 62, .76], ['Cold Deep', 128, .84], ['St Orrin', 178, .46], ['Gull Bank', 222, .8]];
LP.REGISTER = [
  ['Constance', 'lifeboat', 5, 'St Orrin', 'On call'], ['Gannet', 'trawler', 4, 'Gull Bank', 'At sea'], ['Heron', 'trawler', 3, 'Black Tooth', 'At sea'],
  ['Ida Grey', 'coaster', 5, 'The Sisters', 'Lost with all hands, 11 Nov 1961'], ['Oystercatcher', 'crab boat', 2, 'Far Light', 'At sea'], ['Petrel', 'yacht', 2, 'Cold Deep', 'At sea']];
LP.CODE = { '04': 'boat', '13': 'below', '17': 'you', '22': 'not', '26': 'send', '31': 'answer', '38': 'third', '45': 'mayday', '52': 'true', '60': 'do', '64': 'open', '71': 'door', '83': 'comes', '90': 'who' };
LP.MARLOW = [
  ['2 Nov', 'Quiet. The set runs warm. Turn the loop until a voice is loudest and that is where it is. A man can lie about his position. The loop cannot.'],
  ['5 Nov', 'One lifeboat. Two hours out and back. I have learned to ask myself who else might call tonight.'],
  ['8 Nov', 'The woman with the numbers was early. I worked them through the card. She was telling me about something that had not happened yet. Then it happened.'],
  ['10 Nov', 'Had one tonight that was loud whichever way I turned the loop. I answered it. I should not have answered it.'],
  ['11 Nov', 'It has my voice now.']];
/* The opening happens on the set. Each beat is one line: v the voice, f where on the dial, bear where from (null = nowhere).
   drift: the dial moves by itself. ph: it is on the telephone. wait: what the operator has to do before it goes on.
   A reply is [what you say, what comes back, flag, what you can say next]. “Quoted” words you once said come back in your own voice. */
const FAKE = { v: 'ves', f: 6612, bear: null, say: 'Vesper, who does days' }, REAL = { v: 'ves', bear: 178, say: 'Vesper, who does days' };
LP.OPEN = [
  { drift: 1, v: 'chip', f: 6690, x: '...and I said to her, that’s not a seal, Margaret.' },
  { drift: 1, v: 'num', f: 6681, x: 'Seven. Seven. Seven. Sorry. Seven.' },
  { drift: 1, v: 'high', f: 6660, x: '...and if you have lost a leg, please see Brian at the interval.', bed: 'hall' },
  { drift: 1, v: 'dj', f: 6697, x: 'That was eleven minutes of a gate.', bed: 'crackle' },
  { drift: 1, v: 'chess', f: 6649, x: 'Bishop to... no. No, he’d like that.', bed: 'clock' },
  { drift: 1, v: 'cast', f: 6676, x: 'Fog. Fog. Good. Fog. Four. Fog.' },
  { drift: 1, v: 'low', f: 6618, x: 'Is there a new one yet? Up on the Nine?', bed: 'engine' },
  { drift: 1, v: 'mid', f: 6618, x: 'There’s always a new one. Shh. The light’s come on.', bed: 'engine' },
  { ...FAKE, drift: 1, x: 'Hello? Skerry Nine? Oh, there you are. I’m Vesper. I do days.' },
  { ...FAKE, x: 'You’ll have found the set, then. It was already on, wasn’t it?', opts: [
    ['It turned itself on.', ['It does do that. It likes to be first.'], 'on'],
    ['Who were all those people?', ['That’s everybody, love. That’s the job. You listen to everybody, and you try not to take it home.'], 'who']] },
  { ...FAKE, x: 'Right, quick lesson. I’ll hop along the dial, and you come and find me. Ready? Off I go.' },
  { ...FAKE, f: 6634, wait: 'tune', x: 'Cooee! Over here!' },
  { ...FAKE, f: 6634, x: 'There you are! Every bright line on that glass is somebody talking. Mostly it’s about fish.' },
  { ...FAKE, f: 6634, x: 'Now turn the loop, on the chart, until I’m at my loudest. That’s how you tell where a person is.' },
  { ...FAKE, f: 6634, wait: 'turn', x: 'Round you go. La, la, la.' },
  { ...FAKE, f: 6634, x: 'Anything? No? The same all the way round?', opts: [
    ['You’re just as loud everywhere.', ['Am I? What a lovely thing to say.'], 'loud'],
    ['Where are you calling from?', ['Oh, I’m quite close.'], 'where']] },
  { ...FAKE, f: 6634, x: 'Well, never mind the loop. You won’t want the loop. If anybody says mayday, just send the boat. Don’t think about it.' },
  { ...FAKE, f: 6634, x: 'You’ve a lovely voice, you know. Say something else.', opts: [
    ['Such as?', ['“Such as?” ... “Such as?” Oh, that’s very good.'], 'such'],
    ['I’d rather not.', ['“I’d rather not.” ... “I’d rather not.” Perfect. Thank you.'], 'rather']] },
  { ...FAKE, f: 6634, wait: 'answer', x: 'Oh, is that your telephone? Don’t get that.' },
  { ...REAL, f: 6634, ph: 1, x: 'Hello, hello, so sorry, the bus. It’s Vesper, I do days. Have you found the set? I’ll show you how it works.', opts: [
    ['You already did.', ['No, I didn’t, love. I’ve only just got my coat off.', 'Oh. Oh, no. It’s doing me now.', 'What did I tell you about the boat?'], 'told', [
      ['Send it, and don’t think.', ['Right. Well. Do think.'], 'think'],
      ['You said I had a lovely voice.', ['And did you say anything? ... Oh, love. Well, it’s got that now.'], 'lovely']]],
    ['Yes, I’m getting the hang of it.', ['Already? Marlow took a week. Well, I’ll tell you anyway. Nobody ever listens to me.'], 'fine']] },
  { ...REAL, ph: 1, f: 6622, x: 'Put the phone down and come and find me on the set. Six, six, two, two.' },
  { ...REAL, f: 6622, wait: 'tune', x: 'Testing, testing. One, two. I hate this bit.' },
  { ...REAL, f: 6622, x: 'Good. Now turn the loop to St Orrin, at the bottom of the chart. Hear me come up?' },
  { ...REAL, f: 6622, wait: 'fix', x: 'Down a bit. Towards the harbour. I’m in my kitchen.' },
  { ...REAL, f: 6622, x: 'That’s what a person sounds like. A person comes from somewhere.' },
  { ...REAL, f: 6622, x: 'If a voice is the same all the way round, it isn’t coming from anywhere. Be polite. Don’t give it anything.' },
  { ...REAL, f: 6622, x: 'There’s one lifeboat, and it’s gone two hours at a time. So find them, place them, look them up in the register. Then decide.', opts: [
    ['What happened to Marlow?', ['He answered one.', 'Anyway! There’s biscuits.'], 'marlow'],
    ['What’s the pay like?', ['There’s biscuits.'], 'pay']] },
  { ...REAL, f: 6622, x: 'And if I ring you later, ask me what I had for my tea. It was egg. Goodnight, love.' }];
LP.AGAIN = [{ ...FAKE, drift: 1, x: 'Hello, Skerry Nine. I’m Vesper. I do days. Have we done this before?', opts: [
  ['Yes. What did you have for your tea?', ['...You’re getting quite good at this.'], 'tea'], ['No. First night.', ['“No. First night.” ... You say it exactly the same way every time.'], 'first']] }];
/* she rings again at ten past three, or somebody does */
LP.RING = { text: 'It’s only Vesper. Poor Gannet’s in trouble. You ought to send the boat, quick as you like.', opts: [
  ['What did you have for your tea?', ['Tea. Yes. I had tea. I had it in my mouth.', '...It was going so well.'], 'egg'], ['I’ll think about it.', ['Oh, don’t do that.'], 'think']] };

LP.SIGNALS = [
  { id: 'gannet', f: 6618, from: 3, to: 46, bear: 222, v: 'low', bed: 'engine', say: 'A trawler, checking in', lines: ['Skerry Nine, Skerry Nine, this is Gannet. Radio check.', 'We’re on Gull Bank with four aboard and not one fish.', 'You’re new. The other fellow never said good evening either.', 'Give us a shout if you can hear this.'],
    opts: [['Good evening, Gannet. Loud and clear.', ['Ha! It speaks. Good evening, Skerry Nine.', 'We’ll pack it in about two and run for harbour. I’ll call when we’re tied up.'], 'warm', [
      ['Not one fish?', ['One. But it looked at us. We put it back.', 'It’s following the boat now.'], 'fish'], ['What was the last fellow like?', ['Marlow? Quiet. Then very chatty. Then quiet.', 'It was the chatty bit that worried us.'], 'marlow']]],
    ['Gannet, keep this channel clear.', ['Right you are. Same as the last one, then.'], 'cold']] },
  { id: 'num1', f: 6681, from: 22, to: 62, bear: 15, v: 'num', say: 'A woman reading numbers', lines: ['Attention. Attention.', '60. 22. 31.', '38. 45.', '60. 22. 31.', '38. 45.', 'End of message.'] },
  { id: 'heron', f: 6643, from: 62, to: 124, bear: 305, v: 'mid', bed: 'flood', may: 1, say: 'A distress call', lines: ['Mayday, mayday, mayday. This is Heron, Heron, Heron.', 'We’re off Black Tooth. Engine room’s flooding. Pump’s gone.', 'Three of us aboard. We have maybe an hour.', 'Is anybody there? Please. Anybody.'],
    opts: [['Heron, I hear you. Hold on.', ['Oh, thank God. Thank God. Danny, there’s someone there.', 'We’re holding, Skerry Nine. Three aboard. Please hurry.'], 'warm', [
      ['Who’s that behind you?', ['That’s Danny. That’s the boy.', '...No, the boy’s here. That’s Danny. There’s nobody else.'], 'behind'], ['Is the pump completely dead?', ['It’s a pump, mate. It’s having the same night as everybody else.'], 'pump']]],
    ['Heron, how many aboard?', ['Three. Me, Danny and the boy. Three. Off Black Tooth.'], 'ask']] },
  { id: 'bingo', f: 6660, from: 26, to: 86, bear: 178, v: 'high', bed: 'hall', say: 'Bingo for lighthouse keepers', lines: ['Skerries Bingo! Eyes down, keepers. First line wins the ham.', 'One lonely gull, number 1.', 'Two drowned ducks, 22.', 'Legs of the lighthouse, 11.', 'Unlucky for Marlow, 13.', 'Was she worth it? 76.', 'Key of the door. Best not. 21.', 'Two fat buoys, 88.', 'As old as the sea, 90.'], opts: [['House!', [], 'house']] },
  { id: 'chess', f: 6649, from: 44, to: 90, bear: 15, v: 'chess', bed: 'clock', say: 'A man playing chess', lines: ['Far Light to Marlow. Knight takes bishop. Your move, Marlow.', 'Only it’s been eleven days, and I’ve run out of soup.', 'Marlow? You always did sulk after a bishop.'],
    opts: [['Queen to the window.', ['Queen to the... good God.', 'Twenty years I’ve waited for somebody to try that. I need to sit down.', 'I am sitting down. I need to lie down.'], 'play', [
      ['Is that a real move?', ['It wasn’t until you said it.', 'I’ll have to look at the board from the other side. Of the glass.'], 'real'], ['Take your time.', ['I’ve a lighthouse. It’s all I’ve got.'], 'time']]],
    ['Marlow’s gone, I’m afraid.', ['Yes. He said that last time, too.', 'I’ll put him down as thinking.'], 'gone']] },
  { id: 'aurora', f: 6697, from: 84, to: 150, bear: 62, v: 'dj', bed: 'crackle', say: 'Somebody playing records', lines: ['♪', 'That was for anyone who is awake.', 'And this is for the new voice on Skerry Nine, who is sitting up very straight.', 'Is there anything you’d like to hear?', '♪'],
    opts: [['Something cheerful.', ['There’s only one. It frightens people.', 'Here it is.', '♪', '♪'], 'cheer'], ['Something about the sea.', ['They’re all about the sea, darling.', 'Even the one about the horse.', '♪', '♪'], 'sea']] },
  { id: 'num2', f: 6681, from: 100, to: 142, bear: 15, v: 'num', say: 'The woman with the numbers', lines: ['Attention, Skerry Nine.', '60. 22. 64. 71.', '90. 83. 22. 52.', '60. 22. 64. 71.', 'End of message.'] },
  { id: 'ida', f: 6629, from: 128, to: 184, bear: 62, v: 'old', bed: 'bell', echo: 1, may: 1, say: 'A distress call, very faint', lines: ['Mayday, mayday. This is the coaster Ida Grey.', 'We are on the Sisters. She is going over. Five of us.', 'We can see your light. We have been able to see your light for so long.', 'Is the boat coming?'],
    opts: [['Ida Grey, what year is it?', ['It’s sixty-one. It’s the eleventh. Why would you ask me that?', 'Why does everybody ask me that?'], 'year', [
      ['The boat is coming.', ['Do you hear that, lads? It’s coming.', 'Nobody ever said yes before.', 'Thank you, Skerry Nine. We’ll turn in now.'], 'kind'], ['It’s later than that.', ['Is it? ... Is it much later?', 'Don’t tell the lads.'], 'late']]],
    ['Yes. The boat is coming.', ['Do you hear that, lads? It’s coming.', 'Nobody ever said yes before.', 'Thank you, Skerry Nine. We’ll turn in now.'], 'kind']] },
  { id: 'whale', f: 6608, from: 150, to: 212, bear: 128, v: 'whale', bed: 'water', say: 'Something very large', lines: ['Ooooooooooooo.', '(It goes on like this for some time.)', 'ooOOOOoo?', '(That one was definitely a question.)'],
    opts: [['Sing back.', ['...!', 'OOOOOooooOOOOO!', '(You have said something very rude or very beautiful.)'], 'sing'], ['Could you keep the noise down?', ['...oh.', '(You have hurt the feelings of something the size of a church.)'], 'hush']] },
  { id: 'chips', f: 6690, from: 168, to: 210, bear: 178, v: 'chip', bed: 'water', say: 'A wrong number', lines: ['Hello? Is that the Sea View Fish Bar?', 'Two cod, one haddock and a mushy peas, please.', 'And whatever he’s having. He says he’s under the pier.'],
    opts: [['Twenty minutes, love.', ['Lovely. We’re out on the Sisters. You can’t miss us, we’ve got all the lamps on.', 'There’s five of us tonight. Plenty of vinegar.'], 'order', [
      ['Any salt with that?', ['No. We’ve got salt.', 'We’ve got ever such a lot of salt.'], 'salt'], ['How will you be paying?', ['Shillings. They’re a bit wet.'], 'pay']]],
    ['Madam, this is a distress frequency.', ['Well, I’m quite distressed. I’ve had no tea.'], 'no']] },
  { id: 'oyster', f: 6655, from: 188, to: 232, bear: 15, v: 'crab', bed: 'engine', say: 'A crab boat, chatting', lines: ['Oystercatcher here, just talking to stay awake.', 'There’s a light on your slipway, Skerry Nine. Did you know?', 'And there’s a pigeon on my wheelhouse. It’s been looking at me since Tuesday.', 'Anyway. Goodnight, whoever you are.'],
    opts: [['Report the pigeon’s intentions.', ['It says you’ll know when it’s time.', '...It’s gone now. I don’t love that.'], 'pigeon', [
      ['It said something?', ['Not out loud. That’d be mad.', 'It’s got a little radio.'], 'said'], ['Which way did it go?', ['Your way.'], 'way']]],
    ['What light on the slipway?', ['Just a lamp. Somebody holding it. Not moving.', 'I thought it was you.'], 'lamp']] },
  { id: 'home', f: 6618, from: 206, to: 246, bear: 178, v: 'low', bed: 'water', say: 'The first trawler again', lines: ['Skerry Nine, Gannet. We’re in. Tied up at St Orrin.', 'All four of us off to bed.', 'That’s us off the air until tomorrow. Goodnight.'] },
  { id: 'forecast', f: 6676, from: 214, to: 258, bear: 178, v: 'cast', say: 'The forecast for shipping', lines: [], when(S, s) { const F = S.flags; s.lines = ['And now the forecast for shipping, and for you.', 'Black Tooth. Rough. Three, occasionally four.', F.ida_kind ? 'The Sisters. Quiet. Quiet at last.' : 'The Sisters. Weeping, later good.', F.chips_order ? 'St Orrin. Vinegar. Chips, imminent.' : 'Gull Bank. Asleep by three. Remember that.', F.letIn ? 'Skerry Nine. One extra. Rising slowly.' : 'Skerry Nine. Door, backing northerly. Operator, variable.', 'That completes the forecast. Don’t look behind you. Goodnight.']; } },
  { id: 'false', f: 6668, from: 234, to: 292, bear: null, v: 'low', bed: 'nothing', dbl: 1, may: 1, wrong: 1, say: 'A distress call, very loud', lines: ['Mayday, mayday, mayday. This is Gannet, Gannet, Gannet.', 'Gull Bank. We are sinking. Four aboard.', 'You know my voice, Skerry Nine. You said good evening.', 'Send the boat. Say you are sending the boat. Say it.'], when(S, s) { if (!S.flags.gannet_warm) s.lines[2] = 'You know my voice, Skerry Nine. You heard me earlier.'; if (S.spoken) s.lines.splice(3, 0, `You said, “${S.spoken}” I liked that. I have been practising it.`); },
    opts: [['Gannet, the boat is on its way.', ['Say it again.', '“Gannet, the boat is on its way.”', '“Gannet, the boat is on its way.” “Gannet, the boat is on its way.”'], 'fed'], ['You’re not Gannet.', ['No.', '“You’re not Gannet.”', '“You’re not Gannet.” “You’re not Gannet.”'], 'fed']] },
  { id: 'petrel', f: 6635, from: 262, to: 326, bear: 128, v: 'child', bed: 'flood', may: 1, weak: 1, say: 'A distress call, weak', lines: ['Hello? Is this the right button? This is Petrel.', 'My dad’s hit his head and he won’t wake up.', 'It says Cold Deep on the map. There’s two of us.', 'There’s water on the floor. It’s quite a lot of water.'],
    opts: [['You did it right. Stay by the radio.', ['Okay. I’m staying. I’ve got Dad’s hand.', 'Will you stay as well?'], 'warm', [
      ['I’m not going anywhere.', ['Good. Do you know any jokes?', 'I know one. What’s brown and sticky? ... A stick.', 'Dad does it better.'], 'stay'], ['Can you see anything outside?', ['Just the sea. And something big. I think it’s nice.'], 'see']]],
    ['How many aboard?', ['Two. Me and my dad.'], 'ask']] },
  { id: 'chess2', f: 6649, from: 278, to: 316, bear: 15, v: 'chess', bed: 'clock', say: 'The chess player again', lines: [], when(S, s) { if (S.flags.chess_play) { s.lines = ['Far Light to Skerry Nine. I have been over it three times. You’ve won.', 'I’ve put my king in the sea. It’s traditional.']; s.opts = [['Good game.', ['It was. Same time tomorrow?', 'And tell your friend not to stand so close. It’s put me off all night.'], 'good'], ['Best of three?', ['At my age? ... Pawn to the kettle.'], 'three']]; } else { s.lines = ['Far Light to Marlow. Oh, well played. Well played, sir.', 'I didn’t think you’d answer. You’re very good tonight.', 'What do you mean, look behind him?']; s.opts = null; } } },
  { id: 'self', f: 6650, from: 322, to: 361, bear: null, v: 'you', bed: 'nothing', echo: 1, say: 'A station reading a log', lines: [],
    opts: [['Who is this?', ['This is Skerry Nine.', '“Who is this?”'], 'who'], ['Say nothing. Hold the key down.', ['...', 'We can hear you breathing.'], 'breath']] }];
LP.ORDERS = ['Report any numbers station.', 'Report any vessel whose story does not match the register.', 'The lifeboat goes only to vessels you believe.', 'The Ida Grey is a closed matter. Do not report the Ida Grey.', 'Leave the set switched on.'];

LP.CARD = [[7, 22, 58], [13, 88, 21], [90, 3, 64]];
LP.HOURS = { 23: 'Eleven o’clock.', 0: 'Midnight.', 1: 'One o’clock.', 2: 'Two o’clock.', 3: 'Three o’clock.', 4: 'Four o’clock.', 5: 'Five o’clock.' };
LP.DOOR = { four: ['We’re off the Heron. The boat put us ashore. It’s bitter out here. Can we come in?'], one: ['We’re off the Heron. We walked.'], askfour: ['Three of us.', 'Four of us.'], askone: ['Just one.', 'How many are in there?'], ham: ['Lovely.'] };
LP.OFF = ['You switched it off.', 'Good. Now we can talk.'];
LP.FINDS = {
  heron: ['Three for breakfast', 'Bring Heron’s crew home.'], petrel: ['The right button', 'Get the boat to a small voice.'], whale: ['A very polite whale', 'Make a large friend. Then need one.'], ida: ['Somebody said yes', 'Give an old ship the answer it wanted.'],
  shillings: ['Paid in shillings', 'See that five hungry men are fed.'], house: ['House!', 'Win the ham honestly.'], falsehouse: ['False house', 'Shout too soon.'], ham: ['The fourth likes ham', 'Be generous at the door.'], guest: ['One extra', 'Open up.'],
  vesper: ['Two of her', 'Tell Vesper what Vesper told you.'], egg: ['It was egg', 'Ask the right question on the telephone.'], count: ['I counted them in myself', 'Make the lifeboat say it twice.'], mate: ['Queen to the window', 'Finish Marlow’s game.'], pigeon: ['It’s got a little radio', 'Question a pigeon.'], request: ['The cheerful one', 'Ask for a record.'],
  numbers: ['Do not read them', 'Hand both numbers messages to Command.'], echo: ['You said it back', 'Talk to the wrong Gannet.'], off: ['It was warm again', 'Disobey the last order.'], all: ['Everyone came home', 'Lose nobody at all.'] };

/* ---- the recordings. A clip is named voice|words ---- */
LP.CLIPS = LP.CLIPS || {}; LP.YOU = 'you0';
{ const all = new Set(), walk = (o) => { for (const q of o || []) { all.add(q[0]); walk(q[3]); } }; for (const b of [...LP.OPEN, ...LP.AGAIN, ...LP.SIGNALS, LP.RING]) walk(b.opts); LP.SPOKEN = all; }
LP.mute = (x) => !/[a-z0-9]/i.test(x) || /^\(/.test(x) || /^o+(h\.|[?.!])?$/i.test(x.replace(/\./g, '')) || x === 'Sing back.' || x === 'Say nothing. Hold the key down.';
/* a line in pieces: the speaker's own words, and any of yours it has kept */
LP.parts = (v, text) => {
  const out = [], put = (w, x) => { x = x.trim(); if (x && x !== '...' && !LP.mute(x)) out.push(`${w === 'you' ? LP.YOU : w}|${x}`); }; if (v === 'whale') return out;
  if (v === 'you') { const h = Object.values(LP.HOURS).find(q => text.startsWith(q)); if (h) { put('you', h); text = text.slice(h.length); } }
  let at = 0; for (const m of text.matchAll(/“([^”]+)”/g)) if (LP.SPOKEN.has(m[1])) { put(v, text.slice(at, m.index)); put('you', m[1]); at = m.index + m[0].length; } put(v, text.slice(at)); return out;
};
LP.dur = (k) => LP.CLIPS[k]?.[2] ?? .5 + k.length * .05;
LP.GAP = .16; LP.long = (v, text) => LP.parts(v, text).reduce((a, k) => a + LP.dur(k) + LP.GAP, 0);
