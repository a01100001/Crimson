// The cards. A card is only words and numbers: what it does lives in its
// skill (skills.ts), and the picture is public/cards/<id>.webp. To add one,
// add an entry here, draw it, and give it a skill that exists or none.
//
// {queen}, {lord} and {squire} are filled in from the family file, which can
// also give any card a private name (`cards` in the pack). Nothing private here.
import type { SkillId } from './skills';

export type Row = 'mud' | 'tower' | 'court';
export const ROWS: Row[] = ['mud', 'tower', 'court'];

export interface Card {
  id: string;
  name: string;
  row: Row | 'any';
  power: number;
  skill?: SkillId;
  /** favours aren't dealt: each stands for a kind of reward, and opens when one of those has really been done */
  favour?: string;
  /** the edition it came in with; none means that it was there from the start */
  since?: number;
  /** a footsoldier: no skill, never in the old shared deck, and everybody has one from the first day */
  foot?: true;
  /** printed at the bottom of the card */
  quote: string;
  /** what Foküs remembers about them, on a long press */
  story: string;
}

export const CARDS: Card[] = [
  // ---------------------------------------------------------------- the Mud
  { id: 'fokus', name: 'Foküs, Fully Armed', row: 'mud', power: 10, skill: 'stubborn',
    quote: 'One of the arms is mine.',
    story: 'That’s me. The armour was made for somebody else. He was bigger, and he isn’t using it any more. I can’t bend, I can’t sit, and I can’t scratch. I’ve been brave ever since, because I can’t turn round.' },
  { id: 'knight', name: 'The Knight of the One Trip', row: 'mud', power: 6, skill: 'bracelets',
    quote: 'He’ll carry it all in one go, or he’ll die on the stairs.',
    story: 'He once carried a whole siege up the stairs in one go. Four ladders, two buckets of tar and a horse. The enemy held the door open for him. He said “I’m fine”, and it was the only lie that he ever told.' },
  { id: 'dent', name: 'Sir Dent', row: 'mud', power: 9, skill: 'guest',
    quote: 'He’s brought his own fork.',
    story: 'Sir Dent has never won a battle, because he’s never been sure which side he was on. He looks for the side that’s got chairs. I’ve seen him sit down in the middle of an ambush and ask for the bread.' },
  { id: 'beetroot', name: 'The Beetroot Executioner, Retired', row: 'mud', power: 4, skill: 'habits',
    quote: 'He knits now. Everything’s got a neck hole.',
    story: 'He gave it up for his nerves, and he took up knitting. He made me a scarf. It’s a lovely scarf. He measured me for it very quickly, with one look, and I haven’t slept since.' },
  { id: 'unfinished', name: 'The Unfinished Knight', row: 'mud', power: 5, skill: 'tomorrow',
    quote: 'His left side’s heard great things about his right.',
    story: 'Whoever was drawing him went to make a cup of tea in 1406. He’s very patient about it. Every now and then somebody adds a finger. Last week he got a knee, and he cried out of the eye that he’s got.' },
  { id: 'radishes', name: 'The Radish Infantry', row: 'mud', power: 3, skill: 'allofus',
    quote: 'There are forty of them. They share a spear.',
    story: 'They do everything together. They march together, and they’re frightened together. When one of them gets a letter, all forty of them read it. When one of them falls in love, it’s a very crowded dinner.' },
  { id: 'goat', name: 'The Goat (Possibly Chosen)', row: 'any', power: 6, skill: 'eats',
    quote: 'The prophecy said “a hero, or a goat”. He ate the first half.',
    story: 'I trained with him for a month. He ate the timetable, the sword, and a small part of autumn. That’s why it’s got shorter. I don’t know if he’s the chosen one. But it stopped raining, and he burped.' },
  { id: 'bear', name: 'The Bear With Eleven Spoons', row: 'mud', power: 8,
    quote: 'He hasn’t got a skill. He’s got spoons.',
    story: 'We searched him once, and we found eleven spoons. He knows all of their names. I asked him what they were for. He looked at me for a long time, and said, “What are YOU for?” I still think about it.' },
  { id: 'cactus', name: 'A Cactus Who Wants a Hug', row: 'mud', power: 5, skill: 'hug',
    quote: 'He’s read that you should ask first. He’s read it since.',
    story: 'All he’s ever wanted is a hug. He’s had four. Everybody was very polite about it, at the hospital. One of them sends him a card every year. It’s written with the other hand.' },
  { id: 'sword', name: 'The Sword Who’d Rather Be a Spoon', row: 'mud', power: 3, skill: 'spoonful',
    quote: 'It’s seen enough. It’d like to see soup.',
    story: 'It’s the sharpest sword in the kingdom, and it hates its job. In the middle of a duel it once went soft at the end, on purpose, and scooped up a man’s helmet. “Mind,” it said. “It’s hot.”' },
  { id: 'weekend', name: 'The Knight of the Long Weekend', row: 'mud', power: 5, skill: 'dayoff',
    quote: 'It’s been Saturday since April.',
    story: 'He lay down on a Friday, and he told everybody that he’d be right back. That was three kings ago. He’s got a tan. People bring him battles, and he puts them on the pile.' },
  { id: 'cavalry', name: 'The Cavalry (All of It)', row: 'mud', power: 3, skill: 'charge',
    quote: 'Nobody’s told him that he’s small. Please don’t.',
    story: 'When people hear that the cavalry’s coming, they expect more than one horse. They also expect him to be taller than the grass. He isn’t, so nobody sees him coming. They just hear a very small, furious noise.' },
  { id: 'troll', name: 'The Troll Who Brings Things Back', row: 'mud', power: 4, skill: 'lostproperty',
    quote: 'You dropped this. In a war.',
    story: 'People think that he lives under the bridge to frighten them. He runs the lost property office. He’s got two hundred gloves, a trombone, and somebody’s father. Nobody’s come for the father. They play cards.' },
  { id: 'pfft', name: 'Sir Percival Pfft', row: 'mud', power: 5, skill: 'constantly',
    quote: 'That was the armour.',
    story: 'He’s got the bravest heart in the kingdom, and the least discreet everything else. He’s never taken a castle by force. He stands next to it, whistling, and after an hour they open all the windows, and then the gate.' },
  { id: 'vacuum', name: 'The Vacuum Cleaner, as He Sees Himself', row: 'mud', power: 8, skill: 'crumbs',
    quote: 'He always does the corners.',
    story: 'You see a small, round thing that bumps into chairs. He sees this. I’ve looked into his one light, late at night, and I can tell you that he’s right and you’re wrong. He beeped. I said “sorry, sir”.' },

  { id: 'cheeks', name: 'The Little Sister With the Cheeks', row: 'mud', power: 4, skill: 'cheeks',
    quote: 'Go on. Pinch one. See what happens.',
    story: 'Generals have looked at those cheeks and thought, “How sweet.” It’s the last thing that they thought in that war. She breathes in, and they get rounder, and it goes very quiet. We found one of them in a tree. He was still smiling.' },
  { id: 'brother', name: 'The Brother Who’s Got a Phone', row: 'mud', power: 1, skill: 'brother',
    quote: '“Where are you? No. Where are you REALLY?”',
    story: 'He irons his shirt before a battle, and he irons it after one. I’ve never seen him hurry. If things go badly, he makes one phone call, and he says, “Come.” He doesn’t say where. With brothers, you don’t have to.' },

  { id: 'starknight', name: 'The Lady of the Purple Star', row: 'mud', power: 7, skill: 'shield', since: 3,
    quote: 'Stand behind her. No. Closer.',
    story: 'She comes from a very small country, and it’s on a star. The armour’s forty kilos, and she does the stairs in it. I asked her what she was protecting. She moved the shield a bit to the left, and the wind stopped. I was behind it. I hadn’t even said that I was cold.' },
  { id: 'sock', name: 'The Sock Who Said Sorry', row: 'any', power: 3, skill: 'bolts', since: 5,
    quote: '“Hello. Sorry. Goodb”',
    story: 'She’s frightened of thunder, scissors, feet, and the word “pair”. I’ve been trying to have one look inside her since the autumn. I’ve got a net, I’ve got a torch, and I’ve got a very relaxed face. Last night she let me get as far as “hel”.' },

  // -------------------------------------------------------------- the Tower
  { id: 'mage', name: 'The Mage of the Last Word', row: 'tower', power: 6, skill: 'bracelets',
    quote: 'She’s not arguing. She’s explaining why she’s won.',
    story: 'She knows nine hundred spells, and she’s only ever needed one. It’s “fine”. I’ve seen her say it to a dragon. He went home and apologised to people that he hadn’t even burned yet.' },
  { id: 'cloud', name: 'A Small Cloud With a Grudge', row: 'tower', power: 6, skill: 'rain',
    quote: 'He’s got a list. You’re on it twice.',
    story: 'In 1988 somebody said “oh, it’s only a small one”. He’s been looking for them ever since. He doesn’t know what they look like, so he does everybody. He waits until you’ve hung up the washing.' },
  { id: 'moon', name: 'The Moon, Who’s Behind on the Rent', row: 'tower', power: 9, skill: 'rentday',
    quote: 'She’s been up there for four billion years, and she never read the contract.',
    story: 'She gets a bit thinner every night, and people write poems about it. It’s because she’s selling bits of herself. Then her sister lends her some money, and she’s full again. She’s asked me not to tell the poets.' },
  { id: 'dragon', name: 'The Dragon in a Jumper', row: 'tower', power: 3, skill: 'atchoo',
    quote: 'He’s been told to hold it in.',
    story: 'I knitted that jumper. It’s the two hundred and fifth. He’s got a cold, because of the holes, because of the fire, because of the cold. He always turns his head away when he sneezes. That’s how we lost the north.' },
  { id: 'warlock', name: 'What the Butler Is After Midnight', row: 'tower', power: 4, skill: 'oneword',
    quote: 'He only knows one word. It’s enough.',
    story: 'After midnight, the butler takes off his gloves, and then he takes off his size. He says one word, and somebody’s a chair. In the morning he dusts them. “We’ve got a lot of chairs,” people say. Yes. We have.' },
  { id: 'kettle', name: 'Professor Kettle', row: 'tower', power: 5, skill: 'cup',
    quote: 'He’s got a theory. It needs four minutes.',
    story: 'He’s the cleverest person that I know, and he’s a kettle. Halfway through every lecture he gets excited, and he screams, and everybody has a cup of tea. Nobody’s ever heard the end. I think that it was important.' },
  { id: 'owls', name: 'Two Owls Who Can’t Agree', row: 'tower', power: 4, skill: 'otherhand',
    quote: '“Attack!” “Or a sandwich.”',
    story: 'They share a branch, and they’ve never shared an opinion. One of them says that they’ve been married for sixty years. The other one says sixty-one. They haven’t slept since the wedding. If it was a wedding.' },
  { id: 'volcano', name: 'A Volcano Who’s Working on It', row: 'tower', power: 3, skill: 'countten',
    quote: 'He breathes in. You should leave when he breathes out.',
    story: 'He goes to a group on Tuesdays. They sit in a circle, and they say what made them angry, and they count to ten. He’s got to seven. It’s a new group every Tuesday. He’s been told that it’s not the same people.' },
  { id: 'echo', name: 'The Echo', row: 'tower', power: 1, skill: 'echo',
    quote: 'You started it. Started it.',
    story: 'I had an argument with him once, in a cave. I said that he was an idiot. He made exactly the same point. After nine hours I had to admit that he was very well informed.' },
  { id: 'egg', name: 'An Egg That Might Be Important', row: 'tower', power: 3, skill: 'anyminute',
    quote: 'It moved. Did you see that? No? It moved.',
    story: 'We’ve all been sitting on it in turns since the spring. Nobody knows what’s inside. The king says that it’s a phoenix. The cook says that it’s breakfast. I put my ear on it once. Something inside was listening to me.' },
  { id: 'lamppost', name: 'The Last Lamppost', row: 'tower', power: 5, skill: 'stillon',
    quote: 'He’ll wait up. You go on ahead.',
    story: 'The street’s gone, and the houses are gone. He’s still there. Somebody once said to him, “Leave the light on, I won’t be long.” So he did. I walk past him on my way home, even though it isn’t on my way.' },
  { id: 'hat', name: 'The Hat That Wore a Wizard', row: 'tower', power: 3, skill: 'newhead',
    quote: 'He was a lovely boy. A bit small around the ears.',
    story: 'Everybody thought that the wizard was clever. Then he took off his hat, and he asked us what a door was. The hat’s had eleven wizards. It says that you don’t really own a head. You look after it for a while.' },
  { id: 'sun', name: 'The Sun, Doing Overtime', row: 'tower', power: 4, skill: 'overtime',
    quote: 'He’s only staying for one more. He said that an hour ago.',
    story: 'He ought to be home by now. But everybody’s outside, and somebody’s got a guitar, and he hates to be the one who breaks it up. His wife rang. It was the moon. They only see each other at work.' },
  { id: 'ghost', name: 'The Ghost Who Was Here First', row: 'tower', power: 8, skill: 'dead',
    quote: 'You can’t throw him out. People have tried. He held the door for them.',
    story: 'He used to be my flatmate. I’ve seen him stabbed, burned, and hit with a church bell. He says that it’s the draught that gets him. When he was alive he was careful all the time. He says that it’s his one regret.' },

  { id: 'dj', name: 'The Boy Who Can’t Hear You', row: 'tower', power: 5, skill: 'drop',
    quote: 'He’s nodding. It isn’t at you.',
    story: 'We shouted that the castle was on fire. He lifted one side of his headphones, and he said, “What?” Then he put it back, and he nodded. The dragon started nodding as well. I don’t know what was playing. The fire was in time with it.' },
  { id: 'bird', name: 'The Bird Who’s Had Enough', row: 'tower', power: 5, skill: 'listen',
    quote: '“Listen here, you little shit.”',
    story: 'He was a calm bird for years. Then somebody asked him if he could “just quickly” do something. One of his eyes went that way, and the other one went this way, and they’ve never met since. He’s got a list of who’s next. It’s alphabetical.' },

  { id: 'mum', name: 'The Mother Who Says It’s Cold', row: 'tower', power: 5, skill: 'cardigan',
    quote: 'It’s August. Take it anyway.',
    story: 'A wizard called down a blizzard on us once. It was his life’s work. She looked at it, and she went inside, and she came back with nine cardigans. He stood there for a while. Then she gave him one as well, and he said thank you.' },

  { id: 'purplestar', name: 'The Star Who Only Works Nights', row: 'tower', power: 4, skill: 'oncemore', since: 3,
    quote: 'Somebody’s got it in writing that this one’s hers.',
    story: 'There are more stars than there’s sand, and most of them never get a birthday present to be. This one did. It sleeps all day, with its mouth open. At eight in the evening it gets up, it finds the best thing that happened, and it says, “Again.”' },

  // -------------------------------------------------------------- the Court
  { id: 'butler', name: 'Poopy Butt-ler', row: 'court', power: 1, skill: 'clears',
    quote: 'You’ve finished with that, sir. You just don’t know it yet.',
    story: 'His mother chose the name. She was a very serious moth, and she didn’t speak the language. People laugh at it once. He takes their plate, and their coat, and their chair. Then they’re outside, and it’s snowing, and it’s the next day.' },
  { id: 'boot', name: 'The King’s Left Boot', row: 'court', power: 6, skill: 'decree',
    quote: 'The king left. The boot stayed. Taxes have gone down.',
    story: 'One morning the king was gone, and there was only a boot on the throne. Everybody was too polite to say anything. It’s been nine years. There’s been no war, and the bread’s cheaper. The right boot’s planning something.' },
  { id: 'duchess', name: 'The Duchess of Damp', row: 'court', power: 6, skill: 'damp',
    quote: 'She doesn’t visit. She comes up through the floor.',
    story: 'You don’t invite her. One day there’s a small spot on the ceiling, and it’s wearing pearls. By the winter she’s got the whole tower, and all the books have gone soft. She calls it “redecorating”.' },
  { id: 'ambassador', name: 'The Ambassador of Nowhere', row: 'court', power: 5, skill: 'exchange',
    quote: 'There’s nobody in the suit. It’s his best quality.',
    story: 'His country isn’t on any map, and he’s very proud of the views. He’s signed two hundred treaties. I looked into his sleeve once, and there was a corridor, and a small office, and somebody inside it said, “We’re closed.”' },
  { id: 'duke', name: 'The Duke Who Blames the Dog', row: 'court', power: 6, skill: 'gas',
    quote: 'Good heavens. That dog.',
    story: 'It was at the peace talks. Eleven kings, one small room, and beans. Nobody said anything. The Duke looked at the dog. The dog looked at me. Everybody signed very quickly, and that’s how we got the longest peace in history.' },
  { id: 'dog', name: 'The Dog Who Gets the Blame', row: 'court', power: 6, skill: 'himagain',
    quote: 'It wasn’t him. It’s never been him.',
    story: 'He’s been blamed for the smell, the fire of 1512, and somebody’s divorce. He’s never said a word about it. I asked him why. He looked out of the window, the way that they do. “Somebody’s got to,” he said. Then he said “woof”, for the others.' },
  { id: 'queen', name: '{queen}', row: 'court', power: 3, skill: 'scissors',
    quote: 'She’ll take a little off the shadow. You won’t miss it until noon.',
    story: 'She collects shadows. She’s got them in drawers, by size. It doesn’t hurt. But the next day you’re standing in the sun, and the ground doesn’t know about you. She’s got mine. She says that it’s much better behaved.' },
  { id: 'lord', name: '{lord}', row: 'court', power: 5, skill: 'sulking',
    quote: 'He’s not sulking. He’s just standing in the dark with the door open.',
    story: 'He’s at his most dangerous when he says that it’s only a game. He once lost at cards, very politely, and shook everybody’s hand. The next morning there was a moat round his chair. He said that it had always been there.' },
  { id: 'squire', name: '{squire}', row: 'court', power: 5, skill: 'myturn',
    quote: 'He was told to wait here. That was in the summer.',
    story: 'He’s a potato, and he wants to be a knight. Nobody ever picks him first. So he waits until everybody else has gone, and it’s dark, and it’s hopeless. Then he puts up his hand. He asks if it’s all right to win now.' },
  { id: 'treaty', name: 'A Peace Treaty With Legs', row: 'court', power: 7, skill: 'signed',
    quote: 'Sign here. And here. Hold still. And here.',
    story: 'They got tired of carrying the peace treaty from one king to the other. So they gave it legs. It ran away. It’s been chasing people ever since. It cornered two brothers behind a barn, and they haven’t argued for years. They daren’t.' },
  { id: 'heron', name: 'The Tax Heron', row: 'court', power: 4, skill: 'taxes',
    quote: 'He stands very still. So does your money, and then it’s gone.',
    story: 'He stood in my garden for three days, on one leg, writing. I hadn’t earned anything, so he taxed the standing. I asked him what the other leg was for. He wrote that down as well.' },
  { id: 'snail', name: 'The Snail Critic', row: 'court', power: 4, skill: 'onestar',
    quote: '“The battle was loud, and the portions were small.”',
    story: 'He set off for the war in the spring. He got there four years later, and it was over. He gave it one star. He said that there was no atmosphere, that nobody took his coat, and that he’d been to better sieges in Belgium.' },
  { id: 'granny', name: 'Granny, Who’s Locked the Door', row: 'court', power: 5, skill: 'nobodyleaves',
    quote: 'She’s missing one needle. Everybody sit down.',
    story: 'Once, one of her needles went missing. She locked the door, and she put the key somewhere that she said nobody would dare to look. A wizard was with us. He’d prepared a spell all week. “Not in the house,” she said. He put it away.' },

  { id: 'tortoise', name: 'The Tortoise Who Owns Everything', row: 'court', power: 1, skill: 'offyougo', since: 2,
    quote: '“I love you all. But you’re not a serious army.”',
    story: 'He owns the street, and he owns the rain on it. I went to ask him for a cup of sugar. He looked at me for an hour. I could hear the neck. Then he said two words, and he shut the door, and the door was him. It’s the best meeting that I’ve ever had.' },

  { id: 'father', name: 'The Father-in-Law and His Döner', row: 'court', power: 6, skill: 'doner',
    quote: '“You’re thin. Eat.”',
    story: 'He looks at you over his glasses, for as long as it takes. Then he breaks his döner in half, and he gives you the bigger half, and he says that it’s the smaller one. I’ve seen men get medals from kings. They didn’t look that happy.' },
  { id: 'dad', name: 'The Father Who Knows a Man', row: 'court', power: 6, skill: 'knows',
    quote: '“Wait. Don’t buy it. I’ll ring somebody.”',
    story: 'We needed a dragon by Thursday. He put down his tea, and he said, “I know a man.” I don’t know who the man is. Nobody does. But on Wednesday there was a dragon, and it was half price, and it asked how his brother was.' },
  { id: 'mother', name: 'The Mother Who Cooked for an Army', row: 'court', power: 4, skill: 'osban',
    quote: 'She said “a little something”. It’s got its own chair.',
    story: 'The enemy had us surrounded for a month. She took the lid off the pot. By the evening they’d put their swords in a pile, and they’d washed their hands. One of her osbans stood up and thanked everybody for coming. It was a very good year.' },

  { id: 'uncle', name: 'The Uncle', row: 'court', power: 7, skill: 'bickers', since: 3,
    quote: '“Put your money away. I’ll be offended.”',
    story: 'He’s as big as a barn, and he’s never once let anybody else pay. I saw him and the one with the döner fight over a bill until the restaurant closed, and then until it opened. The waiter had to go home and get married. Neither of them had looked at the bill. It was for a glass of water.' },
  { id: 'lovers', name: 'The Two Who Were Looking for the Towels', row: 'court', power: 7, skill: 'occupied', since: 4,
    quote: '“We were discussing the shelves.”',
    story: 'They’re both single. I checked, because I wanted to be shocked. They could have a table, and a candle, and a violin. They want a cupboard. I’ve found them in a tuba, behind a bishop, and once in my own hat. I was wearing it. I said “good evening”. What else can you say?' },

  { id: 'neighbour', name: 'The Neighbour Behind the Curtain', row: 'court', power: 5, skill: 'peeks', since: 6,
    quote: '“I’m not one to talk. Sit down.”',
    story: 'I’ve never seen her. I’ve seen the curtain. It moved when I moved in, it moved when I bought a trombone, and it moved again when I took the trombone back. Once I was ill for a week, and I hadn’t told anybody. There was soup outside my door. The curtain was very still.' },

  // ------------------------------------------------------- the footsoldiers
  // Ordinary people with points and nothing else. They only come in your own
  // deck, never in the old shared one, and the others' skills look after them.
  { id: 'pikeman', name: 'The Pikeman Who Lent His Pike', row: 'mud', power: 4, foot: true,
    quote: 'He’s sure it was a friend. He’s holding a stick with great confidence.',
    story: 'He lent his pike to a man at a wedding, in 1419. The man said “two minutes”. He’s been holding a stick ever since, and he holds it beautifully. Nobody’s ever attacked him. They can see that he’s waiting for somebody.' },
  { id: 'turnip', name: 'A Turnip Who Volunteered', row: 'mud', power: 5, foot: true,
    quote: 'Nobody asked. He stepped forward anyway. The others stepped back.',
    story: 'The sergeant asked for one brave volunteer, and everybody else took a step back at once. He didn’t hear it. He’d been pulled up that morning, and he still had soil in his ears. He’s been a hero since Tuesday. He thinks that it’s a queue.' },
  { id: 'archer', name: 'The Archer Who Aims at Clouds', row: 'tower', power: 4, foot: true,
    quote: 'He’s never missed a cloud.',
    story: 'His teacher told him to aim high. He took it very seriously. He’s shot two thousand arrows, and every one of them hit a cloud. The clouds have complained. Somewhere above us there’s a cloud that looks like a hedgehog, and it’s his fault.' },
  { id: 'ringer', name: 'The Bell-Ringer, Slightly Deaf', row: 'tower', power: 5, foot: true,
    quote: '“WHAT?”',
    story: 'He rings the bell for every battle, and for every wedding, and for every time that somebody says his name. He can’t hear any of them any more. So he rings it when he feels like it. The town’s started having weddings then, to be on the safe side.' },
  { id: 'page', name: 'The Page Who Runs Everywhere', row: 'court', power: 3, foot: true,
    quote: 'He’s got a message. He’s forgotten who it’s for. He’s still running.',
    story: 'He was given one message, in the spring. He ran so fast that the words fell out on the way. He’s been running ever since, in case he catches up with them. He passes my window twice a day. Once he shouted “BUTTER”. I bought some. I don’t know if it was for me.' },
  { id: 'tache', name: 'The Guard Who Is Mostly Moustache', row: 'court', power: 6, foot: true,
    quote: 'Halt. Or don’t. He can’t see you.',
    story: 'It started as a small moustache, to look serious at the gate. It’s been growing for eleven years. He can’t see past it now, but nobody’s ever got past it either. Birds live in the left side. He feeds them, and they pay rent in songs.' },

  // ------------------------------------------------------------ the favours
  { id: 'chocolate', name: 'Sir Hot Chocolate', row: 'tower', power: 9, skill: 'warmhands', favour: 'snacks',
    quote: 'Knighted at midnight, in slippers.',
    story: 'He’s not strong, and he’s not fast. He’s warm. I’ve seen an army with frozen hands sit down round him, and nobody remembered what they’d come for. He goes cold if you talk for too long. We all do.' },
  { id: 'fort', name: 'The Blanket Fort', row: 'mud', power: 11, skill: 'nogrownups', favour: 'comfort',
    quote: 'It’s got two chairs and a broom, and it’s never been taken.',
    story: 'I’ve been inside the great castles, and they’ve all fallen down. This one’s made of a sheet. In four hundred years nobody’s ever got in without the password. The password’s “it’s me”. It only works for some people.' },
  { id: 'hands', name: 'The Hands', row: 'court', power: 9, skill: 'rightthere', favour: 'pamper',
    quote: 'Left a bit. No. Down. THERE.',
    story: 'Nobody knows where the rest of him is. They come in, they crack themselves, and they find the exact place that’s been hurting since Tuesday. A general once cried so much that he gave back three countries. He said that he’d only been tense.' },
  { id: 'letter', name: 'The Letter That She Kept', row: 'court', power: 2, skill: 'readagain', favour: 'words',
    quote: 'It’s been folded so often that it’s mostly fold.',
    story: 'It’s only eleven words long, and one of them’s spelled wrong. I’ve seen her read it when she was winning, and I’ve seen her read it when she wasn’t. It’s the same letter. It says something different every time.' },
  { id: 'tickets', name: 'Two Tickets to Somewhere', row: 'tower', power: 5, skill: 'twoseats', favour: 'dates',
    quote: 'The place has rubbed off. The seats are together.',
    story: 'It doesn’t say where they go. I asked the man at the station, and he turned them over, and he smiled, and he said, “Ah. The good one.” They had to change twice, and it rained. They still talk about the second change.' },
  { id: 'box', name: 'The Box That Nobody’s Shaken Yet', row: 'any', power: 0, skill: 'dontshake', favour: 'gifts',
    quote: 'It’s ticking, or it’s purring.',
    story: 'I’ve known people who opened it straight away, and it was socks. I’ve known a man who kept it shut for thirty years, and he was happy every single day. I asked him what was in it. “Thirty years,” he said.' },
  { id: 'kazoo', name: 'The Royal Kazoo', row: 'court', power: 6, skill: 'fanfare', favour: 'silly',
    quote: 'All stand. All… whatever that was.',
    story: 'The trumpet was being cleaned, so somebody played the king’s march on a kazoo. He came in very slowly, in a crown, to that noise. Then his hip moved. He’s never been able to frighten anybody since.' },
  { id: 'door', name: 'The Locked Bedroom Door', row: 'mud', power: 7, skill: 'donotdisturb', favour: 'spicy',
    quote: 'They’re “looking for a sock”.',
    story: 'I was on guard outside it once. I heard furniture, I heard laughing, and I heard somebody say “not the good lamp”. In the morning, two people came out. They said that they’d been folding. There was nothing folded in there.' },
];

export const CARD: Record<string, Card> = Object.fromEntries(CARDS.map((c) => [c.id, c]));
/** Goes up by one whenever new cards are added. A match is dealt again from its
 * seed on every phone, so it has to keep the deck that it began with. Which
 * editions are out of the box yet is in lib/cards.ts: some of them wait for
 * a day, and some of them for a story. */
export const EDITION = 6;
export const dealtIn = (edition: number) => CARDS.filter((c) => !c.favour && !c.foot && (c.since ?? 1) <= edition);
/** the footsoldiers, who are always there */
export const FOOT = CARDS.filter((c) => c.foot).map((c) => c.id);
export const DEALT = dealtIn(EDITION);
export const FAVOURS = CARDS.filter((c) => c.favour);
/** how many there are by now, the ones that a favour opens too */
export const countIn = (edition: number) => dealtIn(edition).length + FAVOURS.length + FOOT.length;

export interface CardNames { queen?: string; lord?: string; squire?: string }
/** What the family file may change about a card. */
export type CardWords = Record<string, { name?: string; quote?: string; story?: string }>;

const NAMES = { queen: 'Queen Vesper', lord: 'Lord Grumblewick', squire: 'Sir Spud' };
export function wordsOf(id: string, names: CardNames = {}, words: CardWords = {}): { name: string; quote: string; story: string } {
  const c = CARD[id];
  const fill = (t: string) => t.replace(/\{(queen|lord|squire)\}/g, (_, k: keyof typeof NAMES) => names[k] || NAMES[k]);
  const w = words[id] ?? {};
  return { name: fill(w.name || c.name), quote: fill(w.quote || c.quote), story: fill(w.story || c.story) };
}
