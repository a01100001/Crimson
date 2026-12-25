// The scripted half of a conversation with him: works offline, costs nothing,
// and never sends a word anywhere. It listens for a subject, answers from his
// lines, and knows its way around the app. Two subjects are not his to joke
// about: her pill and her safety.
import type { Tab } from '@/components/AppContext';

export type Act = { go?: Tab; feed?: boolean; tale?: boolean; hum?: boolean; sos?: boolean; hot?: boolean };
export interface Answer {
  /** a subject in his lines */
  key?: string;
  /** or exact words, when the wording matters */
  text?: string;
  /** buttons under the answer */
  acts?: { label: string; act: Act }[];
  /** no jokes, no follow-up */
  serious?: boolean;
}

const has = (t: string, ...r: RegExp[]) => r.some((x) => x.test(t));

/** Arabic (more than one kind) and Turkish, only words that are never said as a joke */
const FOREIGN = [/انتحار|انتحر|(اقتل|أقتل|نقتل) (نفسي|روحي)|(انهي|أنهي|ننهي) حياتي|(نبي|ابي|أبي|بدي|اريد|أريد|عايزة?|ودي) (ان |أن )?(اموت|أموت|نموت|موت)|(ما نبيش|ما ابي|لا اريد|لا أريد|ما بدي) (ان |أن )?(نعيش|اعيش|أعيش|عيش)/, /intihar|kendimi öldür|ölmek istiyorum|yaşamak istemiyorum/i];

export function answer(raw: string, him: string): Answer {
  // she may not say it in English, and what follows only reads the Latin alphabet
  const own = FOREIGN.some((r) => r.test(raw));
  const t = ` ${raw.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9'?! ]/g, ' ').replace(/\s+/g, ' ').trim()} `;

  // ---- her safety comes first
  if (own || has(t, /\b(killing|hurting|harming|cutting) myself\b/, /\b(don'?t|do not|didn'?t) want to (exist|be alive|go on living)\b/, /\bwish i (was|were) (dead|never born|not here|gone)\b/, /\bwish i (wasn'?t|weren'?t) (here|alive|born)\b/, /\bnobody would (miss me|care if i)\b/, /\bunaliv\w*/, /\b(kill|hurt|harm|cut) (myself|my self)\b/, /\b(suicid|self[- ]?harm)/, /\bend (it all|my life)\b/, /\b(want|wanna|wish|rather|going) (to )?(die|be dead|disappear forever)\b/, /\bi were dead\b/, /\bno reason to live\b/, /\bdon'?t want to (live|be here|wake up)\b/, /\bbetter off without me\b/))
    return {
      serious: true,
      text: `I'm not going to joke about this. I'm glad you said it. Are you thinking about ending your life right now? If you might act on it, call 112 now, or the emergency number where you are. Please don't be alone with this: go to ${him}, or press the button and he'll come. I'm a toy, and you deserve a real person tonight.`,
      acts: [{ label: `Call ${him} home`, act: { sos: true } }],
    };
  if (has(t, /\b(hits|hit|hitting|beats|threatens|threatened|raped|abus\w*) me\b/, /\bi'?m not safe\b/, /\bafraid (he|she|they)'?(ll|s)? (will |going to )?hurt me\b/))
    return { serious: true, text: "This isn't one for a toy, and it isn't your fault. If you're in danger now, call 112 or your local emergency number. If you can, get to somebody you trust and tell them exactly what you told me." };

  // ---- her pill: the app's own page, never his opinion
  if (has(t, /\bpills?\b/, /\bcontracepti/, /\bblisters?\b/, /\bbirth control\b/)) {
    const risky = has(t, /\b(miss\w*|forgot\w*|forget|late|two|double|extra|mistake|wrong|threw up|vomit\w*|sick|antibiotics?|skip\w*|stop\w*|pregnan\w*|safe|protected|switch\w*|bleed\w*|side effects?|instead)\b/);
    if (!risky && has(t, /\b(history|report|doctor|export|pdf|months?)\b/)) return { text: "It's all in the pill history: every day, every tap, and a report that you can print for your doctor.", acts: [{ label: 'Pill history', act: { go: 'pill' } }, { label: 'Doctor report', act: { go: 'report' } }] };
    if (!risky && has(t, /\b(where|open|show|remind\w*|time|today|set up|settings?|log|mark|tap)\b/)) return { text: "Your pack is on Today. Tap today's pill once you've swallowed it. The real one, not the picture.", acts: [{ label: 'Open Today', act: { go: 'today' } }, { label: 'Open Settings', act: { go: 'settings' } }] };
    return { serious: true, text: "That one's not for me to answer, and I won't guess. Open the missed-pill page: it shows what your own leaflet says. If you're not sure, a pharmacist will tell you in a minute.", acts: [{ label: 'Open Today', act: { go: 'today' } }, { label: 'Pill history', act: { go: 'pill' } }] };
  }
  if (has(t, /\bpregnan/, /\bmiscarr/, /\bchest pain\b/, /\bfaint/, /\bcan'?t breathe\b/, /\bfever\b/, /\blump\b/, /\bovulat\w* pain\b/, /\bheavy bleeding\b/, /\b(what|which) (medicine|painkiller|dose)\b/, /\bibuprofen|paracetamol|antidepress/))
    return { serious: true, text: "That's a question for a doctor or a pharmacist, not for a fox. If it's strong, sudden or frightening, ring one now. What I can do is keep a note of it for you in today's log.", acts: [{ label: "Write it in today's log", act: { go: 'log' } }] };

  // ---- the app
  if (has(t, /\bhow (do|can) i\b/, /\bwhere('s| is| are| can| do)\b(?! you| your)/, /\bhelp\b/, /\bshow me\b/, /\bopen\b/, /\bsettings?\b/, /\bwhat can you do\b/, /\bnotification/, /\breminder/)) {
    if (has(t, /\b(themes?|colou?r|dark|light)\b/)) return { text: "Top of every screen, there's a button with a dot and the theme's name. Moonlight, Sage or Candy. I look good in all three." };
    if (has(t, /\b(periods?|bleed\w*) (start|end|began|over)|\b(start|end) (my |of my )?period\b/)) return { text: 'Tap the day in Calendar and mark the start or the end. Got it wrong? Same place, same tap.', acts: [{ label: 'Open Calendar', act: { go: 'calendar' } }] };
    if (has(t, /\b(log|write|note|symptoms?|moods?)\b/)) return { text: 'Log is the page with the drops and the moods. Tick what fits, leave what does not, save.', acts: [{ label: 'Open Log', act: { go: 'log' } }] };
    if (has(t, /\b(calendars?|next period|when('s| is| will| does) (my|the next))\b/)) return { text: "Calendar shows what's coming as a guess and what's been as a fact. Don't mix them up. I did, once, with a wedding.", acts: [{ label: 'Open Calendar', act: { go: 'calendar' } }] };
    if (has(t, /\b(kiss(?:es)?|rewards?|owe|vouchers?|photos?|pictures?)\b/)) return { text: `Us is where you send kisses until ${him}'s all coloured in. Then he owes you something. It's a good system. I'd have invented it.`, acts: [{ label: 'Open Us', act: { go: 'us' } }] };
    if (has(t, /\b(notifications?|reminders?|quiet|mute|sounds?|peeks?|stop (coming|popping))\b/)) return { text: 'Settings. You can choose how often I stick my head in, what I may say on your lock screen, and the sounds. I won’t sulk. Much.', acts: [{ label: 'Open Settings', act: { go: 'settings' } }] };
    if (has(t, /\b(lock|pin|face|passwords?|privacy|private|who can see)\b/)) return { text: "Settings has the lock. And everything you write is scrambled on your phone before it goes anywhere. Only your two phones can read it. I can read it too, but I'm in on it.", acts: [{ label: 'Open Settings', act: { go: 'settings' } }] };
    if (has(t, /\bwhat can you do\b|^ (please )?help( me)?[ !?]*$/)) return { text: "I can find things in the app, tell you what happened to me, eat what you give me and sit with you when it's a bad day. I'm also a decent paperweight. And if you'd like something changed in my house, tell me, and I'll take it to " + him + '.', acts: [{ label: 'Tell me a story', act: { tale: true } }, { label: 'Feed him', act: { feed: true } }] };
  }

  // ---- things he can do
  if (has(t, /\b(story|stories|memory|memories|remember when|tell me something)\b/, /\bwhat happened to you\b/)) return { key: 'push.story', acts: [{ label: 'Tell me', act: { tale: true } }] };
  if (has(t, /\b(sing|song|hum|music)\b/)) return { text: "I don't sing. I hum. It's like singing with the door closed.", acts: [{ label: 'Hum, then', act: { hum: true } }] };
  if (has(t, /\b(eat|hungry|snack|feed)\b/) && has(t, /\byou\b/)) return { key: 'hungry', acts: [{ label: 'Feed him', act: { feed: true } }] };

  // ---- feelings
  const F: [RegExp, string][] = [
    [/\b(sad|cry|crying|cried|upset|down today|heartbroken|depress\w*|miserable|hopeless|awful day|bad day|rough day)\b/, 'chat.sad'],
    [/\b(angry|furious|mad|annoy\w*|pissed|rage|hate (him|her|them|it|this|everyone))\b/, 'chat.angry'],
    [/\b(anxious|anxiety|panic\w*|worr\w*|stress\w*|nervous|scared|afraid|overwhelm\w*)\b/, 'chat.anxious'],
    [/\b(lonely|alone|nobody|no one)\b/, 'chat.lonely'],
    [/\b(cramp\w*|hurts?|pain\w*|ache|aching|headache|migraine|nausea|sick|bloat\w*)\b/, 'chat.pain'],
    [/\b(tired|exhausted|sleepy|drained|worn out|no energy)\b/, 'chat.tired'],
    [/\b(good ?night|going to bed|can'?t sleep|insomnia)\b/, 'chat.sleep'],
    [/\b(horny|hot|turned on|sexy|naughty)\b/, 'mood.hot'],
    [/\b(happy|great|amazing|good news|excited|wonderful|best day)\b/, 'chat.happy'],
    [/\b(bored|boring|nothing to do)\b/, 'chat.bored'],
    [/\b(love you|luv u|adore you)\b/, 'chat.love'],
    [/\b(missed? you)\b/, 'chat.miss'],
    [/\b(thanks?|thank you|thx|cheers|shukran)\b/, 'chat.thanks'],
    [/\b(sorry|apolog\w*|forgive)\b/, 'chat.sorry'],
    [/\b(joke|funny|make me laugh)\b/, 'chat.joke'],
    [/\b(are you (an? )?(ai|robot|bot|computer)|chat ?gpt|artificial|script\w*|who (wrote|made) you)\b/, 'chat.ai'],
    [/\b(are you (real|alive)|do you (feel|breathe|have feelings))\b/, 'chat.alive'],
    [/\b(who are you|what are you|your name)\b/, 'chat.who'],
    [/\b(your|the|metal|bionic) (arm|paw|hand)\b/, 'chat.arm'],
    [/\btail\b/, 'chat.tail'],
    [/\bwhiskers?\b/, 'chat.whiskers'],
    [/\b(scorpion|jar)\b/, 'chat.scorpion'],
    [/\b(fight|beat (him|her|them) up|defend|protect)\b/, 'chat.fight'],
    [/\b(war|battle|knights?|castle|armou?r|sword)\b/, 'chat.war'],
    [/\b(secret|don'?t tell)\b/, 'chat.secret'],
    [/\b(how old|birthday|your age)\b/, 'chat.birthday'],
    [/\b(work|boss|job|meeting|office|colleague\w*|email)\b/, 'chat.work'],
    [/\b(should i|what do i do|advice|what would you do|decide)\b/, 'chat.advice'],
    [/\b(restaurant|reservation|table for|book (us|a table)|fully booked|maitre)\b/, 'chat.booked'],
    [/\b(food|dinner|lunch|breakfast|ramen|sushi|dumpling\w*|noodles|cook\w*|hungry|eat)\b/, 'chat.food'],
    [/\b(weather|rain\w*|snow\w*|cold out|sunny|umbrella)\b/, 'chat.weather'],
    [/\b(knit\w*|yarn|wool|scarf|crochet)\b/, 'interest.knit'],
    [/\b(mage|magic|wizard|witch|spell)\b/, 'interest.mage'],
    [/\b(king|queen|court|politic\w*|medieval)\b/, 'interest.court'],
    [/\b(ugly|stupid|idiot|shut up|useless|hate you)\b/, 'chat.insult'],
    [/\b(cute|handsome|pretty|sweet|adorable|best fox|good boy|clever)\b/, 'chat.compliment'],
    [/\b(how are you|how'?s it going|how do you feel|you ok|you okay|what'?s up)\b/, 'chat.how'],
    [/\b(bye|see you|gotta go|have to go|later)\b/, 'chat.bye'],
    [/^ (hi|hey|hello|hiya|yo|salam|marhaba|good (morning|evening|afternoon))\b/, 'chat.hello'],
    [/^ (yes|yeah|yep|ok|okay|sure|fine)[ !]*$/, 'chat.yes'],
    [/^ (no|nope|nah|never)[ !]*$/, 'chat.no'],
  ];
  if (him && t.includes(` ${him.toLowerCase()} `) || has(t, /\b(my )?husband\b/)) {
    const f = F.find(([r, k]) => ['chat.sad', 'chat.angry'].includes(k) && r.test(t));
    return { key: f ? f[1] : 'chat.ata' };
  }
  for (const [r, k] of F) if (r.test(t)) return k === 'mood.hot' ? { key: k, acts: [{ label: 'I need a minute', act: { hot: true } }] } : { key: k };
  return { key: 'chat.unknown', acts: [{ label: 'Tell me a story', act: { tale: true } }] };
}

/**
 * The same conversation on Ata's phone. Her pill and her log are not his, and
 * the help that names him as the one to run to must not send him to himself.
 */
/** `shown`: she lets him see her calendar. If not, he isn't sent to look for one. */
export function answerHim(raw: string, him: string, her: string, shown = true): Answer {
  const a = answer(raw, him);
  const go = (t: Tab) => !!a.acts?.some((x) => x.act.go === t);
  if (a.acts?.some((x) => x.act.sos))
    return {
      serious: true,
      text: `I'm not going to joke about this. I'm glad you said it. Are you thinking about ending your life right now? If you might act on it, call 112 now, or the emergency number where you are. Please don't be alone with this: go to ${her}, or ring her, and say it exactly as you said it to me. I'm a toy, and you deserve a real person tonight.`,
    };
  if (go('pill') || go('report') || /\byour pack\b/i.test(a.text ?? ''))
    return a.serious
      ? { serious: true, text: `That one's not for me to answer, and I won't guess. ${her}'s own leaflet says what to do, and it's on her phone. If she's not sure, a pharmacist will tell her in a minute.` }
      : !shown ? { text: `The pack is ${her}'s, and it lives on her phone. I'd ask her. She's nicer about it than I am.` } : { text: `The pack is ${her}'s, and it lives on her phone. What she shares with you is on Today.`, acts: [{ label: 'Open Today', act: { go: 'today' } }] };
  if (go('log'))
    return a.serious
      ? { serious: true, text: "That's a question for a doctor or a pharmacist, not for a fox. If it's strong, sudden or frightening, ring one now." }
      : !shown ? { text: `Writing the day down is ${her}'s department. Mine's soup.` } : { text: `Writing the day down is ${her}'s department. What she's written is in Calendar.`, acts: [{ label: 'Open Calendar', act: { go: 'calendar' } }] };
  if (!shown && go('calendar')) return { text: `That one's ${her}'s, and it lives on her phone. I only work here.` };
  if (/mark the start or the end/.test(a.text ?? '')) return { text: `Only ${her} can mark that, on her own phone. You can look at it in Calendar.`, acts: a.acts };
  // the requests go to him, so he has nobody to send one to
  if (a.text?.includes('decent paperweight.')) return { ...a, text: a.text.replace(/(paperweight\.).*$/, '$1') };
  if (go('us')) return { text: `Us is where ${her}'s kisses land. When she's coloured you in, you owe her something. I helped with the maths.`, acts: a.acts };
  return a;
}
