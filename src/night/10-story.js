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
const TAPE = { v: 'mar', ph: 2, f: 6699, bear: null }, FAKE = { v: 'wil', f: 6612, bear: null, say: 'William, day shift' }, REAL = { v: 'wil', bear: 178, say: 'William, day shift' };
LP.OPEN = [
  { ...TAPE, x: 'Testing. Marlow. Skerry Nine. November eleventh.' },
  { ...TAPE, x: 'If you’re hearing this, they gave you my chair. They won’t tell you why it was empty.' },
  { ...TAPE, x: 'William will tell you the job is simple. Ask him about the tenth.' },
  { ...TAPE, x: 'Some of the voices out there aren’t anybody.' },
  { ...TAPE, x: 'You’ll know which. They’re the same whichever way you turn.' },
  { ...TAPE, x: 'Don’t answer those. I answered one.' },
  { ...TAPE, x: 'So if I call you tonight' },
  { ...TAPE, v: 'deep', x: 'He’s fine.' },
  { ...TAPE, v: 'deep', x: 'Sit down. We kept it warm.' },
  { drift: 1, v: 'chip', f: 6690, x: '...and I said to her, that’s not a seal, Margaret.' },
  { drift: 1, v: 'num', f: 6681, x: 'Seven. Seven. Seven. Sorry. Seven.' },
  { drift: 1, v: 'high', f: 6660, x: '...and if you have lost a leg, please see Brian at the interval.', bed: 'hall' },
  { drift: 1, v: 'dj', f: 6697, x: 'That was eleven minutes of a gate.', bed: 'crackle' },
  { drift: 1, v: 'ann', f: 6606, x: 'This is not a test. This was the test.', bed: 'nothing' },
  { drift: 1, v: 'wife', f: 6672, x: 'Don’t you tell me to keep my voice down.', bed: 'line' },
  { drift: 1, v: 'chess', f: 6649, x: 'Bishop to... no. No, he’d like that.', bed: 'clock' },
  { drift: 1, v: 'cast', f: 6676, x: 'Fog. Fog. Good. Fog. Four. Fog.' },
  { drift: 1, v: 'low', f: 6618, x: 'Is there a new one yet? Up on the Nine?', bed: 'engine' },
  { drift: 1, v: 'mid', f: 6618, x: 'There’s always a new one. Shh. The light’s come on.', bed: 'engine' },
  { ...FAKE, drift: 1, x: 'Skerry Nine? There you are. This is William. Day shift.' },
  { ...FAKE, x: 'You found the set. It was already on, wasn’t it?', opts: [
    ['It turned itself on.', ['It does that.'], 'on'],
    ['Who were all those people?', ['That’s the job. You listen. You don’t take it home.'], 'who']] },
  { ...FAKE, x: 'Quick lesson. I’ll move down the dial. Come find me.' },
  { ...FAKE, f: 6634, wait: 'tune', x: 'Over here. Come find me.' },
  { ...FAKE, f: 6634, x: 'There you are. Every bright line on that glass is somebody talking.' },
  { ...FAKE, f: 6634, x: 'Now turn the loop, on the chart, until I’m loudest. That’s how you tell where a person is.' },
  { ...FAKE, f: 6634, wait: 'turn', x: 'Keep going. All the way around.' },
  { ...FAKE, f: 6634, x: 'Anything? No? Same all the way around?', opts: [
    ['You’re just as loud everywhere.', ['Am I. Huh.'], 'loud'],
    ['Where are you calling from?', ['Close. I can see your light.'], 'where']] },
  { ...FAKE, f: 6634, x: 'Forget the loop. You won’t need it. Somebody says mayday, you send the boat. Don’t think about it.' },
  { ...FAKE, f: 6634, x: 'You have a good voice. Say something else.', opts: [
    ['Such as?', ['“Such as?” ... “Such as?” That’s good.'], 'such'],
    ['I’d rather not.', ['“I’d rather not.” ... “I’d rather not.” Perfect. Thank you.'], 'rather']] },
  { ...FAKE, f: 6634, wait: 'answer', x: 'Is that your phone? Don’t get that. Stay with me.' },
  { ...REAL, f: 6634, ph: 1, x: 'Yeah, hi. William, day shift. Sorry, I’m late calling. You found the set? I’ll walk you through it.', opts: [
    ['You already did.', ['No. I didn’t. I just got in.', 'Okay. Don’t write that down.', 'What were you told about the boat?'], 'told', [
      ['Send it, and don’t think.', ['Yeah. Don’t do that.'], 'think'],
      ['You said I had a good voice.', ['Did you say anything back? ... Okay. That’s fine. That’s probably fine.'], 'lovely']]],
    ['Yes, I’m getting the hang of it.', ['Good. Marlow took a week. Forget I said Marlow.'], 'fine']] },
  { ...REAL, ph: 1, f: 6622, x: 'Hang up and find me on the set. Six, six, two, two.' },
  { ...REAL, f: 6622, wait: 'tune', x: 'Testing. One, two. You got me.' },
  { ...REAL, f: 6622, x: 'Good. Now turn the loop to St Orrin, at the bottom of the chart. Hear me come up?' },
  { ...REAL, f: 6622, wait: 'fix', x: 'Little more. Toward the harbor.' },
  { ...REAL, f: 6622, x: 'That’s what a person sounds like. A person comes from somewhere.' },
  { ...REAL, f: 6622, x: 'If a voice is the same all the way around, you don’t answer it. That’s policy. Don’t ask me why it’s policy.' },
  { ...REAL, f: 6622, x: 'One lifeboat. It’s gone two hours at a time. Find them, place them, check the register. Then it’s your call. Yours. Not mine.', opts: [
    ['What happened to Marlow?', ['He’s on leave.', 'It’s in the binder.'], 'marlow'],
    ['What aren’t you telling me?', ['It’s in the binder.'], 'pay']] },
  { ...REAL, f: 6622, x: 'And if I call later, ask me what I had for dinner. Eggs. Just ask. Goodnight.' }];
LP.AGAIN = [{ ...FAKE, drift: 1, x: 'Skerry Nine. William, day shift. Have we done this before?', opts: [
  ['Yes. What did you have for dinner?', ['...You’re getting quite good at this.'], 'tea'], ['No. First night.', ['“No. First night.” ... You say it exactly the same way every time.'], 'first']] }];
/* she rings again at ten past three, or somebody does */
LP.RING = { text: 'It’s William. Gannet’s in trouble. Send the boat. Right now.', opts: [
  ['What did you have for dinner?', ['Dinner. Yes. I had dinner. I had it in my mouth.', '...It was going so well.'], 'egg'], ['I’ll think about it.', ['Oh, don’t do that.'], 'think']] };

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
  { id: 'aurora', f: 6697, from: 84, to: 150, bear: 62, v: 'dj', bed: 'crackle', say: 'Somebody playing records', lines: ['♪', 'That was for anyone who is awake.', 'And this is for the new voice on Skerry Nine, who is sitting up very straight.', 'Is there anything you’d like to hear?', '@deep Play the one where the operator opens the door.', '♪'],
    opts: [['Something cheerful.', ['There’s only one. It frightens people.', 'Here it is.', '♪', '♪'], 'cheer'], ['Something about the sea.', ['They’re all about the sea, darling.', 'Even the one about the horse.', '♪', '♪'], 'sea']] },
  { id: 'num2', f: 6681, from: 100, to: 142, bear: 15, v: 'num', say: 'The woman with the numbers', lines: ['Attention, Skerry Nine.', '60. 22. 64. 71.', '90. 83. 22. 52.', '60. 22. 64. 71.', 'End of message.'] },
  { id: 'ida', f: 6629, from: 128, to: 184, bear: 62, v: 'old', bed: 'bell', echo: 1, may: 1, say: 'A distress call, very faint', lines: ['Mayday, mayday. This is the coaster Ida Grey.', 'We are on the Sisters. She is going over. Five of us.', 'We can see your light. We have been able to see your light for so long.', 'Is the boat coming?'],
    opts: [['Ida Grey, what year is it?', ['It’s sixty-one. It’s the eleventh. Why would you ask me that?', 'Why does everybody ask me that?'], 'year', [
      ['The boat is coming.', ['Do you hear that, lads? It’s coming.', 'Nobody ever said yes before.', 'Thank you, Skerry Nine. We’ll turn in now.'], 'kind'], ['It’s later than that.', ['Is it? ... Is it much later?', 'Don’t tell the lads.'], 'late']]],
    ['Yes. The boat is coming.', ['Do you hear that, lads? It’s coming.', 'Nobody ever said yes before.', 'Thank you, Skerry Nine. We’ll turn in now.'], 'kind']] },
  { id: 'whale', f: 6608, from: 150, to: 212, bear: 128, v: 'whale', bed: 'water', say: 'Something very large', lines: ['Ooooooooooooo.', '(It goes on like this for some time.)', 'ooOOOOoo?', '(That one was definitely a question.)'],
    opts: [['Sing back.', ['...!', 'OOOOOooooOOOOO!', '(You have said something very rude or very beautiful.)'], 'sing'], ['Could you keep the noise down?', ['...oh.', '(You have hurt the feelings of something the size of a church.)'], 'hush']] },
  { id: 'chips', f: 6690, from: 168, to: 210, bear: 178, v: 'chip', bed: 'water', say: 'A wrong number', lines: ['Hello? Is that the Sea View Fish Bar?', 'Two cod, one haddock and a mushy peas, please.', 'And whatever he’s having. He says he’s under the pier.', '@deep We are all under the pier. Bring the chips down.'],
    opts: [['Twenty minutes, love.', ['Lovely. We’re out on the Sisters. You can’t miss us, we’ve got all the lamps on.', 'There’s five of us tonight. Plenty of vinegar.'], 'order', [
      ['Any salt with that?', ['No. We’ve got salt.', 'We’ve got ever such a lot of salt.'], 'salt'], ['How will you be paying?', ['Shillings. They’re a bit wet.'], 'pay']]],
    ['Madam, this is a distress frequency.', ['Well, I’m quite distressed. I’ve had no tea.'], 'no']] },
  { id: 'oyster', f: 6655, from: 188, to: 232, bear: 15, v: 'crab', bed: 'engine', say: 'A crab boat, chatting', lines: ['Oystercatcher here, just talking to stay awake.', 'There’s a light on your slipway, Skerry Nine. Did you know?', 'And there’s a pigeon on my wheelhouse. It’s been looking at me since Tuesday.', 'Anyway. Goodnight, whoever you are.', '@deep It knows who you are.'],
    opts: [['Report the pigeon’s intentions.', ['It says you’ll know when it’s time.', '...It’s gone now. I don’t love that.'], 'pigeon', [
      ['It said something?', ['Not out loud. That’d be mad.', 'It’s got a little radio.'], 'said'], ['Which way did it go?', ['Your way.'], 'way']]],
    ['What light on the slipway?', ['Just a lamp. Somebody holding it. Not moving.', 'I thought it was you.'], 'lamp']] },
  { id: 'home', f: 6618, from: 206, to: 246, bear: 178, v: 'low', bed: 'water', say: 'The first trawler again', lines: ['Skerry Nine, Gannet. We’re in. Tied up at St Orrin.', 'All four of us off to bed.', 'That’s us off the air until tomorrow. Goodnight.', '@deep Four in their beds. One in your chair. We can wait.'] },
  { id: 'forecast', f: 6676, from: 214, to: 258, bear: 178, v: 'cast', say: 'The forecast for shipping', lines: [], when(S, s) { const F = S.flags; s.lines = ['And now the forecast for shipping, and for you.', 'Black Tooth. Rough. Three, occasionally four.', F.ida_kind ? 'The Sisters. Quiet. Quiet at last.' : 'The Sisters. Weeping, later good.', F.chips_order ? 'St Orrin. Vinegar. Chips, imminent.' : 'Gull Bank. Asleep by three. Remember that.', F.letIn ? 'Skerry Nine. One extra. Rising slowly.' : 'Skerry Nine. Door, backing northerly. Operator, variable.', 'That completes the forecast. Don’t look behind you. Goodnight.']; } },
  { id: 'false', f: 6668, from: 234, to: 292, bear: null, v: 'low', bed: 'nothing', dbl: 1, may: 1, wrong: 1, bait: 1, say: 'A distress call, very loud', lines: ['Mayday, mayday, mayday. This is Gannet, Gannet, Gannet.', 'Gull Bank. We are sinking. Four aboard.', 'You know my voice, Skerry Nine. You said good evening.', 'Send the boat. Say you are sending the boat. Say it.'], when(S, s) { if (!S.flags.gannet_warm) s.lines[2] = 'You know my voice, Skerry Nine. You heard me earlier.'; if (LP.TASTE[S.manner()]) s.lines.splice(3, 0, '@deep ' + LP.TASTE[S.manner()]); if (S.spoken) s.lines.splice(3, 0, `You said, “${S.spoken}” I liked that. I have been practising it.`); },
    opts: [['Gannet, the boat is on its way.', ['Say it again.', '“Gannet, the boat is on its way.”', '“Gannet, the boat is on its way.” “Gannet, the boat is on its way.”'], 'fed'], ['You’re not Gannet.', ['No.', '“You’re not Gannet.”', '“You’re not Gannet.” “You’re not Gannet.”'], 'fed']] },
  { id: 'petrel', f: 6635, from: 262, to: 326, bear: 128, v: 'child', bed: 'flood', may: 1, weak: 1, say: 'A distress call, weak', lines: ['Hello? Is this the right button? This is Petrel.', 'My dad’s hit his head and he won’t wake up.', 'It says Cold Deep on the map. There’s two of us.', 'There’s water on the floor. It’s quite a lot of water.'],
    opts: [['You did it right. Stay by the radio.', ['Okay. I’m staying. I’ve got Dad’s hand.', 'Will you stay as well?'], 'warm', [
      ['I’m not going anywhere.', ['Good. Do you know any jokes?', 'I know one. What’s brown and sticky? ... A stick.', 'Dad does it better.'], 'stay'], ['Can you see anything outside?', ['Just the sea. And something big. I think it’s nice.'], 'see']]],
    ['How many aboard?', ['Two. Me and my dad.'], 'ask']] },
  { id: 'chess2', f: 6649, from: 278, to: 316, bear: 15, v: 'chess', bed: 'clock', say: 'The chess player again', lines: [], when(S, s) { if (S.flags.chess_play) { s.lines = ['Far Light to Skerry Nine. I have been over it three times. You’ve won.', 'I’ve put my king in the sea. It’s traditional.']; s.opts = [['Good game.', ['It was. Same time tomorrow?', 'And tell your friend not to stand so close. It’s put me off all night.'], 'good'], ['Best of three?', ['At my age? ... Pawn to the kettle.'], 'three']]; } else { s.lines = ['Far Light to Marlow. Oh, well played. Well played, sir.', 'I didn’t think you’d answer. You’re very good tonight.', 'What do you mean, look behind him?']; s.opts = null; } } },
  { id: 'self', f: 6650, from: 322, to: 361, bear: null, v: 'you', bed: 'nothing', echo: 1, say: 'A station reading a log', lines: [],
    opts: [['Who is this?', ['This is Skerry Nine.', '“Who is this?”'], 'who'], ['Say nothing. Hold the key down.', ['...', 'We can hear you breathing.'], 'breath']] }];
/* Private calls. Nobody on them knows you are there. "@voice words" is a line by somebody other than the signal's own voice. */
LP.SIGNALS.push(
  { id: 'row', f: 6672, from: 52, to: 98, bear: 178, v: 'wife', bed: 'cry', priv: 1, say: 'A private call. Two people, arguing', lines: ['Don’t you tell me to keep my voice down. There’s nobody for nine miles.', '@hus You’ll wake the baby.', 'There isn’t a baby, Colin.', '@hus I can hear her from here.', 'I know you can. I can hear her as well. That’s what frightens me.', '@hus ...There’s somebody on this line.'],
    opts: [['Is everything all right there?', ['Who is that? How long have you been listening?', '@hus It’s the radio hut. Ask them. Ask them if they can hear her.'], 'ask', [
      ['Yes. I can hear her.', ['@hus There. There! You see?', 'Don’t. Please don’t tell him that.', '@hus She likes your voice. She’s stopped.'], 'yes'], ['I can’t hear a baby.', ['Thank you. Oh, thank you.', '@hus Then you’re not listening properly.'], 'no']]],
    ['Say nothing. Hold the key down.', ['They’re just breathing. Colin, they’re just breathing at us.', '@hus That’s not them.'], 'breath']] },
  { id: 'machine', f: 6672, from: 106, to: 148, bear: 178, v: 'wid', bed: 'line', priv: 1, say: 'A private call. A man, leaving a message', lines: ['Hello, love. Only me. I know you can’t pick up.', 'I did the bins. You’d have been proud of me.', 'I only ring to hear you on the machine. I think I’ve nearly worn you out.', 'It’s two years on Sunday. I’ve bought a cake. I don’t know why I’ve bought a cake.', '@joan You’ve reached Peter and Joan. We can’t come to the telephone.', '@joan ...Peter, you’ve left the gas on.'] },
  { id: 'confess', f: 6640, from: 188, to: 228, bear: 178, v: 'harb', bed: 'line', priv: 1, say: 'A private call. A man, and a priest', lines: ['I was on the harbour desk, Father. The night Marlow rang.', 'He rang eleven times. I let it ring. I thought he’d been drinking.', '@priest And what did he want?', 'He wanted somebody to say his name. That’s all. He said he’d started to forget whose it was.', '@priest Has he rung since?', 'Every night, Father. He’s very cheerful now.'] },
  { id: 'mum', f: 6684, from: 228, to: 264, bear: 178, v: 'wife', bed: 'cry', priv: 1, say: 'A private call. The woman from the argument', lines: ['Mum, it’s me. He’s asleep. I can’t talk loud.', 'I went up to look. I know. I know there’s no room up there.', 'I’ve lived here six years, Mum, I know how many stairs there are.', 'There was a cot. I put my hand in it.', 'It was warm.'] },
  { id: 'watch', f: 6690, from: 292, to: 330, bear: null, v: 'wha', bed: 'nothing', priv: 1, say: 'Two people, whispering', lines: ['They’re at the set again. Same chair.', '@whb Don’t wave.', 'They can’t see out. Not with the light on.', '@whb They’ve stopped turning the dial. They’ve gone ever so still.', 'I think it’s us. I think they’ve found us.', '@whb ...Hello.'],
    opts: [['Where are you?', ['@whb Don’t tell them.', 'Count the windows, love.', '@whb Now count them from outside.'], 'where'], ['Say nothing. Hold the key down.', ['They’re holding their breath.', '@whb I love it when they do that.'], 'breath']] });
/* people on the air are people. Leave one and come back, and they noticed. Keep them waiting, and they do not say the same thing twice */
LP.PEOPLE = {
  gannet: { back: ['There you are. Thought you’d dozed off.', 'Back again? We’re still not catching anything.'], wait: ['Skerry Nine? You there?', 'Nothing. Typical.', 'New one doesn’t talk much. Fine by me.', 'Danny says somebody’s standing on your roof. I told him it’s the aerial.'] },
  heron: { back: ['Hello? Hello? Don’t do that. Don’t go quiet on us.', 'You’re back. Okay. Okay. Stay this time.', 'Every time you go, the water comes up faster. I know that’s not how it works.'], wait: ['Skerry Nine, are you there? Please.', 'Say something. Anything. Just so we know.', 'It’s at the second step now.', 'Danny’s stopped bailing. He’s just looking at the radio.', 'If you can hear this and you’re just sitting there, God forgive you.'], sent: ['We see a light. Is that her? Tell me that’s her.'] },
  chess: { back: ['Ah. You wandered off. Marlow used to do that when he was losing.', 'No rush. The board isn’t going anywhere. I checked.'], wait: ['Take all night. I have.', 'I moved one of your pieces while you were gone. I won’t say which.', 'It’s still your move. It has been your move since nineteen seventy-one.'] },
  aurora: { back: ['Welcome back. You missed a good one. It was about you.'], wait: ['Still awake out there?', 'No requests? Then I’ll pick. You won’t like it.'] },
  ida: { back: ['You came back. They don’t usually come back.', 'We heard you go. We hear everything go.'], wait: ['Is anybody there? It’s gone so quiet.', 'The boys are asking what year it is again.', 'We can wait. We’re good at waiting.'] },
  chips: { back: ['Hello? Have you put me on hold? There’s no music.', 'Oh, you’re back. He ate the menu while we waited.'], wait: ['Hello? ... Hello?', 'I can hear you breathing, dear. It’s very rude.', 'He says never mind the food. He says just come down.'] },
  oyster: { back: ['Oh good, you’re back. I was telling the pigeon about you.', 'You keep going away. Everybody keeps going away.'], wait: ['Still there? No? I’ll keep talking. It’s fine.', 'The pigeon’s facing your way now. Just so you know.', 'It’s nodding. I don’t know what it’s agreeing with.'] },
  false: { back: ['You left. We followed you down the dial. Did you hear us following?', 'There you are. There you are. There you are.'], wait: ['Are you there? Say you’re there.', 'We can hear the chair creak. You’re there.', 'Say anything. We only need a little more.'] },
  petrel: { back: ['Hello? You went away. Please don’t go away.', 'Are you the same one? You sound the same. Say you’re the same one.', 'I thought you were gone. I talked to the other voice instead. It’s nice. It knows my name.'], wait: ['Hello? Is anybody there?', 'Dad’s hand is cold now.', 'The water’s up to the seat.', 'Somebody’s knocking on the outside of the boat. Is that you?'], sent: ['I can see a light. It’s not coming from the sea side.'] },
  marlow: { back: ['Don’t go. I only just found you.', 'You came back. I knew you would. I did.'], wait: ['I can hear you. You’re in my chair.', 'It’s so cold. You wouldn’t leave a man.', 'Is the lamp still on the left? I can’t remember my left.'] },
  orbit: { back: ['Oh, thank God. For a minute your light went out too.', 'Stay. Please. I come round again in ninety minutes and I can’t do it alone.'], wait: ['Skerry Nine? Still there?', 'Just keep the light on. You don’t have to talk.', 'I can see your window from here. There are two of you.'] },
  row: { back: ['...It’s back. The clicking’s back. Somebody’s on this line.'], wait: ['Who’s there? I can hear you.', 'If you’re listening, you say so. Or you hang up.'] },
  watch: { back: ['It looked away. Now it’s looking again.'], wait: ['It isn’t answering.', 'Count the windows again.'] } };
/* you have no voice, but you have a manner. Replies are kind, curt or cruel, and the night keeps count */
{ const MEAN = { gannet: ['Nobody asked about your fish, Gannet.', ['...Right. Charming.', 'We’ll keep it to ourselves, then. Gannet out.'], 'mean'], chips: ['Go to bed, you silly old woman.', ['Well! There’s no call for that.', 'He says he’ll remember you. He has a very good memory.'], 'mean'], oyster: ['Stop wasting my air.', ['Suit yourself. I was going to tell you what’s standing on your slipway.', 'Find out on your own.'], 'mean'], heron: ['Wait your turn, Heron.', ['...Understood. Sorry.', 'Black Tooth. Three aboard. We’ll keep quiet.'], 'mean'], petrel: ['Stop crying and answer me.', ['...Sorry. I’m sorry.', 'There’s two of us. I won’t press the button again.'], 'mean'] };
  for (const [id, o] of Object.entries(MEAN)) LP.SIGNALS.find(s => s.id === id).opts.push(o); }
LP.HEART = { gannet_warm: 1, heron_warm: 1, petrel_warm: 1, petrel_stay: 1, ida_kind: 1, chips_order: 1, chess_play: 1, chess_time: 1, aurora_cheer: 1, row_ask: 1, orbit_here: 1, whale_sing: 1, gannet_cold: -1, chips_no: -1, whale_hush: -1, chess_gone: -1, ida_late: -1, row_no: -1, gannet_mean: -2, chips_mean: -2, oyster_mean: -2, heron_mean: -2, petrel_mean: -2 };
/* what the other thing makes of you, when it calls for the boat */
LP.TASTE = { kind: 'You said good evening to everyone tonight. Say it to us.', cruel: 'You told them all to be quiet. We are very quiet. Come and hear.' };
LP.MANNER = { kind: ['Kind', 'The new operator was heard saying good evening to everyone, including a whale. “It won’t last,” said Command.', 'You were kind tonight. We will be kind too. We will be quick.'], cruel: ['Cruel', 'Several vessels report being told to get off the air. “A natural,” said Command. “The last one was like that, near the end.”', 'You were cruel tonight. We did not have to teach you anything.'], plain: ['Careful', 'The new operator said little. “That is the job,” said Command.', ''] };
LP.SIGNALS.push({ id: 'chorus', f: 6612, from: 306, to: 344, bear: null, v: 'deep', bed: 'nothing', priv: 1, say: 'Everybody at once', lines: ['We have been listening to you all night.', '@wil Day shift. Day shift. Day shift.', '@low Not one fish. Not one. Not one.', '@chip There’s room down here. It’s lovely. Come and see.', 'You have a lovely voice. We are going to wear it.'] });
LP.SIGNALS.push({ id: 'marlow', f: 6626, from: 296, to: 336, bear: null, v: 'mar', bed: 'nothing', may: 1, wrong: 1, bait: 1, say: 'A distress call. You know the voice', lines: ['Skerry Nine. Skerry Nine. This is Marlow.', 'I’m in the water off the Sisters. I can see your light.', 'You’ve heard my tape. You know me. I sat where you’re sitting.', 'Send the boat. Please. It is so cold. Say you are sending the boat.'], opts: [
  ['What’s the date, Marlow?', ['The eleventh. It is always the eleventh.', 'Ask me something else. I like it when you talk.'], 'date'], ['Say nothing. Hold the key down.', ['...', 'I can hear you breathing.'], 'hush']] });
LP.SIGNALS.push({ id: 'orbit', f: 6694, from: 332, to: 361, bear: 15, v: 'orb', bed: 'line', echo: 1, priv: 1, end: 1, say: 'A man, a long way up', lines: ['Is anybody still broadcasting? Anybody at all?', 'I’ve been round nine times now and all the lights are out.', 'There’s one left. A little one, on the coast.', 'Please don’t switch it off.'],
  opts: [['I’m here. This is Skerry Nine.', ['Oh, thank God. Thank God. I thought I’d dreamed you.', 'Keep it on. Whatever it says to you, keep it on.', 'I’ll wave when I come over.'], 'here'], ['Who is this?', ['I’m not sure any more. I was told to count the lights.', 'It didn’t take long.'], 'who']] });
/* Broadcasts that are not for you, or not for now. Two a night, from this pool */
LP.OMENS = [{ id: 'end1', f: 6606, from: 40, to: 72 }, { id: 'end2', f: 6604, from: 238, to: 272 }];
LP.ENDS = [
  { say: 'An emergency broadcast', v: 'ann', bed: 'nothing', lines: ['This is not a test. This was the test.', 'Remain indoors. Do not open the door to anyone you love.', 'The sea has been recalled. Please return any sea you have at home.', 'This message will repeat until it is true.'] },
  { say: 'The news, from tomorrow', v: 'ann', lines: ['The news at six, tomorrow evening.', 'The search off Skerry Nine has been called off. Nobody had asked for one.', 'The Prime Minister says the tide will be back by the weekend.', 'And finally, a dog in Leeds can now say sausages. It will not say anything else.'] },
  { say: 'A roll call of lighthouses', v: 'cast', bear: 15, bed: 'nothing', lines: ['Roll call of lights. Answer when called.', 'Far Light, are you there?', '@chess Here. Still here.', 'Black Tooth, are you there? ... Black Tooth?', 'Black Tooth is struck off. Eleven remain.', 'Skerry Nine, are you there?'], opts: [['Skerry Nine. Still here.', ['Noted. You answered very quickly.', 'The last one took four days.'], 'here']] },
  { say: 'A sermon', v: 'priest', bear: 62, bed: 'hall', lines: ['And on the last night the sea shall give up its telephones.', 'And every one of them shall be ringing.', 'Brethren, do not pick up.', 'The collection this week is for the roof.'] },
  { say: 'A child, counting', v: 'child', bear: null, bed: 'nothing', lines: ['Ninety-eight. Ninety-nine. A hundred. Coming, ready or not.', 'I know you’re in the hut.', 'That’s not hiding. That’s just sitting.'], opts: [['You found me.', ['No. Somebody else found you first.', 'I’m only the one who counts.'], 'found']] },
  { say: 'The speaking clock', v: 'num', lines: ['At the third stroke, it will be later than you think.', 'At the third stroke, it will be four o’clock, for the last time.', 'At the third stroke, there will be no more strokes.', 'Thank you for holding.'] },
  { say: 'A weather station, far north', v: 'harb', bear: 15, bed: 'nothing', lines: ['Station North, routine report.', 'Wind, none. Sea, none. Sky, pending.', 'Birds, walking.', 'Request permission to stop looking at it.', '@cmd Permission denied. Keep looking at it.'] }];
/* Ordinary calls. Three gaps in the night, and every shift fills them differently */
LP.SLOTS = [{ id: 'chat1', f: 6633, from: 8, to: 38 }, { id: 'chat2', f: 6616, from: 90, to: 126 }, { id: 'chat3', f: 6618, from: 164, to: 200 }];
LP.CHATS = [
  { say: 'Two people and some shopping', v: 'jean', lines: ['Did you get the big tin or the little tin?', '@blok The big tin.', 'The big tin of what?', '@blok I didn’t like to ask.'] },
  { say: 'Somebody being taught to bake', v: 'jean', lines: ['Then you fold it. You don’t stir it, you fold it.', '@dot What’s the difference?', 'Respect, Dorothy. That’s the difference.'] },
  { say: 'Two neighbours', v: 'dot', lines: ['He’s had my good scissors again.', '@jean He can’t have, he’s here with me.', 'Then who’s that cutting, Jean?'] },
  { say: 'Two people and a cat', v: 'dot', lines: ['The cat’s come back.', '@blok You buried the cat.', 'I know I did. He’s had his tea and he’s gone up.'] },
  { say: 'A taxi office', v: 'jean', lines: ['Car four, there’s a fare waiting at the pier.', '@blok I’m at the pier. There’s nobody here.', 'He says he’s in the back, love.'] },
  { say: 'A woman with a knitting pattern', v: 'jean', lines: ['Knit two, purl two, slip one. How long do you want the arm?', '@dot Which arm?', 'The long one.'] },
  { say: 'A telephone quiz', v: 'blok', lines: ['For the fridge freezer, Dorothy. What is the capital of France?', '@dot Is it Paris?', 'It was, Dorothy. It was.'] },
  { say: 'A young man, being brave', v: 'blok', lines: ['I just wondered if you’d like to go to the pictures on Friday.', '@wid I thought you’d never ask.', '...Is that Susan?', '@wid This is her father. I’ll wear my blue jacket.'] },
  { say: 'Two people not hanging up', v: 'dot', lines: ['Are you still there?', '@hus I’m here.', 'You don’t have to talk. Just don’t hang up.', '@hus I haven’t hung up since March.'] }];
LP.GUIDE = [['Tune', 'Drag the orange glass. Every bright line is a voice.'], ['Place', 'Turn the loop on the chart until the voice is loudest. That is where it is.'], ['Check', 'Look the boat up in Boats. Not sure? Ask Command. They ring back.'], ['Decide', 'One lifeboat, gone two hours. Send it, or don’t.'], ['Beware', 'Same all the way round? Policy says do not answer. Policy does not say why.']];
LP.ORDERS = ['Report any numbers station.', 'Report any vessel whose story does not match the register.', 'The lifeboat goes only to vessels you believe.', 'The Ida Grey is a closed matter. Do not report the Ida Grey.', 'Leave the set switched on.'];

LP.CARD = [[7, 22, 58], [13, 88, 21], [90, 3, 64]];
/* where the lifeboat can be sent, as the log puts it, and what a real crew says when she is coming */
LP.BOATS = { heron: 'Heron', ida: 'Ida Grey', false: 'Gannet', marlow: 'Marlow', petrel: 'Petrel', gannet: 'Gannet', home: 'Gannet', oyster: 'Oystercatcher', chess: 'Far Light', chess2: 'Far Light', bingo: 'the bingo', chips: 'a hungry woman', forecast: 'the weather man', whale: 'a whale' };
LP.COMING = { heron: ['Boat’s coming? She’s coming! We’ll keep the lamp lit.', 'Heron, off Black Tooth. Three aboard. Still here.'], petrel: ['There’s a boat coming? Okay. Okay.', 'I’m counting. I got to four hundred.'], ida: ['She’s coming, lads. I can see her light.', 'It’s been so long since anybody came.'] };
/* what Command says when you report a station */
LP.REPORTS = { marlow: 'Marlow was found on the eleventh. That is not Marlow. Do not send. Do not speak to it.', num1: 'Numbers. Good. Do not try to read them.', num2: 'She used your station’s name. Interesting. Do not read them.', ida: 'I gave you an order about the Ida Grey. It was a short order.', false: 'Then you noticed. The last one did not. Do not send. Do not speak to it.', self: 'There is nothing on that frequency. There is nobody else on Skerry Nine. Leave the set on.', heron: 'Command does not run the lifeboat. You do.', petrel: 'Command does not run the lifeboat. You do.', aurora: 'We have been looking for that transmitter for thirty years. Did you like the song?', bingo: 'We know about the bingo. We have a card.', chess: 'Marlow still owes us a bishop. Carry on.', chess2: 'He has won eleven games against you. You started tonight.', whale: 'That is a whale. Whales are not a matter for Command. Yet.', chips: 'Did you take the order? One should always take the order.', forecast: 'There has been no forecast since March. What did it say about me?', end1: 'That broadcast is not due yet. Forget it until it is.', end2: 'You were not meant to receive that for some years.', orbit: 'He was told to stop counting. Leave yours on.', row: 'That is a private call. Stay on it.', machine: 'That number was disconnected two years ago. Did she say anything else?', confess: 'You did not hear that. It was not eleven times.', mum: 'There is no upstairs at that address.', watch: 'Do not count the windows.', chat1: 'That is a private call. You should be ashamed. What are they having for dinner?', chat2: 'Somebody has to listen to them. It may as well be you.', chat3: 'We have eleven hundred hours of those two. It does not get anywhere.', constance: 'Four, you say. The register says three. Keep your door shut.', other: 'A fishing boat. How thorough of you.' };
LP.HOURS = { 23: 'Eleven o’clock.', 0: 'Midnight.', 1: 'One o’clock.', 2: 'Two o’clock.', 3: 'Three o’clock.', 4: 'Four o’clock.', 5: 'Five o’clock.' };
LP.DOOR = { four: ['We’re off the Heron. The boat put us ashore. It’s bitter out here. Can we come in?'], one: ['We’re off the Heron. We walked.'], askfour: ['Three of us.', 'Four of us.'], askone: ['Just one.', 'How many are in there?'], ham: ['Lovely.'] };
LP.GONE = { false: 'It’s William. St Orrin just called. Constance has stopped answering. All five of them. And they say Gannet is tied up in the harbor. Has been for an hour.', marlow: 'It’s William. Constance has stopped answering. All five. They reached the Sisters and there was nobody in the water. There was a chair.' };
LP.OFF = ['You switched it off.', 'Good. Now we can talk.'];
LP.FINDS = {
  heron: ['Three for breakfast', 'Bring Heron’s crew home.'], petrel: ['The right button', 'Get the boat to a small voice.'], whale: ['A very polite whale', 'Make a large friend. Then need one.'], ida: ['Somebody said yes', 'Give an old ship the answer it wanted.'],
  shillings: ['Paid in shillings', 'See that five hungry men are fed.'], house: ['House!', 'Win the ham honestly.'], falsehouse: ['False house', 'Shout too soon.'], ham: ['The fourth likes ham', 'Be generous at the door.'], guest: ['One extra', 'Open up.'],
  vesper: ['Two of her', 'Tell William what William told you.'], egg: ['It was egg', 'Ask the right question on the telephone.'], count: ['I counted them in myself', 'Make the lifeboat say it twice.'], mate: ['Queen to the window', 'Finish Marlow’s game.'], pigeon: ['It’s got a little radio', 'Question a pigeon.'], request: ['The cheerful one', 'Ask for a record.'],
  row: ['Party line', 'Be heard on somebody’s private call.'], gas: ['Mind the gas', 'Stay for the whole message.'], watch: ['Now count them from outside', 'Speak to the whisperers.'],
  orbit: ['The last light', 'Answer the man going round.'],
  numbers: ['Do not read them', 'Hand both numbers messages to Command.'], marlow: ['He sat where you sit', 'Hear the last operator call for help.'], echo: ['You said it back', 'Talk to the wrong Gannet.'], off: ['It was warm again', 'Disobey the last order.'], all: ['Everyone came home', 'Lose nobody at all.'] };

/* ---- the recordings. A clip is named voice|words ---- */
LP.CLIPS = LP.CLIPS || {}; LP.YOU = 'deep'; /* you have no voice. When your words come back, something else is saying them */
{ const all = new Set(), walk = (o) => { for (const q of o || []) { all.add(q[0]); walk(q[3]); } }; for (const b of [...LP.OPEN, ...LP.AGAIN, ...LP.SIGNALS, ...LP.ENDS, LP.RING]) walk(b.opts); all.add('Constance, say again. How many?'); LP.SPOKEN = all; }
LP.mute = (x) => !/[a-z0-9]/i.test(x) || /^\(/.test(x) || /^o+(h\.|[?.!])?$/i.test(x.replace(/\./g, '')) || x === 'Sing back.' || x === 'Say nothing. Hold the key down.';
/* a line in pieces: the speaker's own words, and any of yours it has kept */
LP.words = (x) => x.replace(/^@\w+ /, '');
LP.parts = (v, text) => {
  const other = text.match(/^@(\w+) /); if (other) { v = other[1]; text = LP.words(text); }
  const out = [], put = (w, x) => { x = x.trim(); if (x && x !== '...' && !LP.mute(x)) out.push(`${w === 'you' ? LP.YOU : w}|${x}`); }; if (v === 'whale') return out;
  if (v === 'you') { const h = Object.values(LP.HOURS).find(q => text.startsWith(q)); if (h) { put('you', h); text = text.slice(h.length); } }
  let at = 0; for (const m of text.matchAll(/“([^”]+)”/g)) if (LP.SPOKEN.has(m[1])) { put(v, text.slice(at, m.index)); put('you', m[1]); at = m.index + m[0].length; } put(v, text.slice(at)); return out;
};
LP.dur = (k) => LP.CLIPS[k]?.[2] ?? .5 + k.length * .05;
LP.GAP = .16; LP.long = (v, text) => LP.parts(v, text).reduce((a, k) => a + LP.dur(k) + LP.GAP, 0);
