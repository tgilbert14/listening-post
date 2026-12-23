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
LP.INTRO = [
  [0, 'You found the kettle, then. I’m Vesper, I do days. You have the set until five.'],
  [0, 'Somebody out there will be in trouble. Find them on the dial, turn the loop to see where they really are, and check them against the register. Then decide.'],
  [0, 'There is one lifeboat. If you send her out she is gone for two hours. So be sure.'],
  [0, 'The last man? Marlow. He left his notebook. He left his coat, too.']];
LP.SIGNALS = [
  { id: 'gannet', f: 6618, from: 3, to: 42, bear: 222, v: 'low', say: 'A trawler, checking in', lines: ['Skerry Nine, Skerry Nine, this is Gannet. Radio check.', 'We’re on Gull Bank with four aboard and not one fish.', 'You’re new. The other fellow never said good evening either.', 'Give us a shout if you can hear this.'],
    opts: [['Good evening, Gannet. Loud and clear.', ['Ha! It speaks. Good evening, Skerry Nine.', 'We’ll pack it in about two and run for harbour. I’ll call when we’re tied up.', 'Look after yourself up there.'], 'warm'], ['Gannet, keep this channel clear.', ['Right you are. Same as the last one, then.'], 'cold']] },
  { id: 'num1', f: 6681, from: 22, to: 62, bear: 15, v: 'num', say: 'A woman reading numbers', lines: ['Attention. Attention.', '60. 22. 31.', '38. 45.', '60. 22. 31.', '38. 45.', 'End of message.'] },
  { id: 'heron', f: 6643, from: 62, to: 124, bear: 305, v: 'mid', may: 1, say: 'A distress call', lines: ['Mayday, mayday, mayday. This is Heron, Heron, Heron.', 'We’re off Black Tooth. Engine room’s flooding. Pump’s gone.', 'Three of us aboard. We have maybe an hour.', 'Is anybody there? Please. Anybody.'],
    opts: [['Heron, I hear you. Hold on.', ['Oh, thank God. Thank God. Danny, there’s someone there.', 'We’re holding, Skerry Nine. Three aboard. Please hurry.'], 'warm'], ['Heron, how many aboard?', ['Three. Me, Danny and the boy. Three. Off Black Tooth.'], 'ask']] },
  { id: 'aurora', f: 6697, from: 84, to: 150, bear: 62, v: 'music', say: 'Somebody playing records', lines: ['♪', '♪', 'That was for anyone who is awake.', 'This next one is for the new voice on Skerry Nine.', 'Who takes it black, and has let it go cold.', '♪', '♪'] },
  { id: 'num2', f: 6681, from: 100, to: 142, bear: 15, v: 'num', say: 'The woman with the numbers', lines: ['Attention, Skerry Nine.', '60. 22. 64. 71.', '90. 83. 22. 52.', '60. 22. 64. 71.', 'End of message.'] },
  { id: 'ida', f: 6629, from: 128, to: 184, bear: 62, v: 'old', may: 1, say: 'A distress call, very faint', lines: ['Mayday, mayday. This is the coaster Ida Grey.', 'We are on the Sisters. She is going over. Five of us.', 'We can see your light. We have been able to see your light for so long.', 'Is the boat coming?'],
    opts: [['Yes. The boat is coming.', ['Do you hear that, lads? It’s coming.', 'Nobody ever said yes before.', 'Thank you, Skerry Nine. We’ll turn in now.'], 'kind'], ['Ida Grey, what year is it?', ['It’s sixty-one. It’s the eleventh. Why would you ask me that?', 'Why would you ask me that?'], 'year']] },
  { id: 'oyster', f: 6655, from: 188, to: 226, bear: 15, v: 'high', say: 'A crab boat, chatting', lines: ['Oystercatcher here, just talking to stay awake.', 'There’s a light on your slipway, Skerry Nine. Did you know?', 'And there’s a pigeon on my wheelhouse. It’s been looking at me since Tuesday.', 'Anyway. Goodnight, whoever you are.'],
    opts: [['Report the pigeon’s intentions.', ['It says you’ll know when it’s time.', '...It’s gone now. I don’t love that.'], 'pigeon'], ['What light on the slipway?', ['Just a lamp. Somebody holding it. Not moving.', 'I thought it was you.'], 'lamp']] },
  { id: 'home', f: 6618, from: 206, to: 246, bear: 178, v: 'low', say: 'The first trawler again', lines: ['Skerry Nine, Gannet. We’re in. Tied up at St Orrin.', 'All four of us off to bed.', 'That’s us off the air until tomorrow. Goodnight.'] },
  { id: 'false', f: 6668, from: 234, to: 292, bear: null, v: 'low', may: 1, wrong: 1, say: 'A distress call, very loud', lines: ['Mayday, mayday, mayday. This is Gannet, Gannet, Gannet.', 'Gull Bank. We are sinking. Four aboard.', 'You know my voice, Skerry Nine. You said good evening.', 'Send the boat. Say you are sending the boat. Say it.'], cold: { 2: 'You know my voice, Skerry Nine. You heard me earlier.' },
    opts: [['Gannet, the boat is on its way.', ['Say it again.', 'Gannet, the boat is on its way.', 'Gannet, the boat is on its way.'], 'fed'], ['You’re not Gannet.', ['No.', 'You’re not Gannet.', 'You’re not Gannet.'], 'fed']] },
  { id: 'petrel', f: 6635, from: 262, to: 326, bear: 128, v: 'child', may: 1, weak: 1, say: 'A distress call, weak', lines: ['Hello? Is this the right button? This is Petrel.', 'My dad’s hit his head and he won’t wake up.', 'It says Cold Deep on the map. There’s two of us.', 'There’s water on the floor. It’s quite a lot of water.'],
    opts: [['You did it right. Stay by the radio.', ['Okay. I’m staying. I’ve got Dad’s hand.', 'Will you stay as well?'], 'warm'], ['How many aboard?', ['Two. Me and my dad.'], 'ask']] },
  { id: 'self', f: 6650, from: 318, to: 361, bear: null, v: 'you', say: 'A station reading a log', lines: [],
    opts: [['Who is this?', ['This is Skerry Nine.', 'Who is this?'], 'who'], ['Say nothing. Hold the key down.', ['...', 'We can hear you breathing.'], 'breath']] }];
LP.ORDERS = ['Report any numbers station.', 'Report any vessel whose story does not match the register.', 'The lifeboat goes only to vessels you believe.', 'The Ida Grey is a closed matter. Do not report the Ida Grey.', 'Leave the set switched on.'];
