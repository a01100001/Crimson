// She may ask for something to be changed in his house, and he takes that to
// Ata. This only works out whether a message sounds like such a request. It
// never sends anything: he reads it back to her, and only her yes counts, so a
// joke that slips through here costs her one tap and goes nowhere.

/** as much as he can carry */
export const WISH_MAX = 300;

/** what there is to change: his things, his looks, his world */
const THINGS = 'window|lamp|light|lantern|rug|carpet|plant|flower|tree|garden|bed|pillow|cushion|blanket|wall|wallpaper|door|roof|floor|shelf|bookshelf|book|chair|armchair|sofa|table|desk|kettle|stove|fireplace|fire|candle|picture|painting|poster|frame|photo|curtain|mirror|clock|radio|piano|music|song|jar|toy|trophy|pet|cat|dog|bird|fish|scorpion|friend|neighbour|visitor|hat|scarf|jumper|sweater|coat|cape|crown|glasse|sock|boot|shoe|armou?r|sword|shield|outfit|clothe|costume|bow|collar|fur|ear|tail|whisker|arm|paw|eye|nose|colou?r|room|house|home|kitchen|bathroom|bedroom|balcony|tower|stair|furniture|decoration|food|snack|cake|soup|voice|name|story|stories|joke|game|button';
const THING = new RegExp(`\\b(${THINGS})(s|es)?\\b`);
/** his house, however she points at it */
const PLACE = /\b(in|to|on|for|from|around|inside|outside|by|near|next to|over|under|above|behind) (here|there|you|your|his|the (wall|walls|room|house|home|window|door|rug|floor|shelf|corner|roof|bed|table|fire|lamp))\b/;
const HIS = /\b(you|your|yours|here|in there|this (room|house|place|home)|the (room|house|walls?|rug|floor|window|lamp|roof)|fok[uü]s|foks|fox)\b/;
const VERB = /\b(add|change|put|get|have|build|paint|make|move|remove|swap|replace|hang|buy|give|bring|fix|plant|decorate|redecorate|wear|install|knit|sew|draw|rename|dress|colou?r|upgrade|see|was|were|had|to be)\b/;
/** the ways in which people ask for things */
const ASKS = /^(please |hey |hi |ok |okay |so |and |also |maybe |fok[uü]s |foks )*((can|could|would|will|may) (we|you|i|he|my husband|somebody|someone)\b|(i )?(want|would like|would love|wish)\b|(it )?(would|will) be (so |really |very )?(nice|cool|cute|great|lovely|good|fun|funny|better|amazing)\b|you (really )?(should|could|need|must|ought to)\b|why (do not|dont) (you|we)\b|how about\b|what about\b|what if\b|lets\b|let us\b|there should\b|we should\b|we need\b|your \w+ (needs?|should)\b|this (room|house|place) (needs?|should|could)\b|(add|change|put|build|paint|make your|move|remove|swap|replace|hang|buy|fix|plant|redecorate|install|rename)\b)/;
/** she means herself, a hug, or the way out */
const NOT = /\b(get|let|take|make) me\b|\bout of here\b|\b(with me|hug|kiss|cuddle|break|nap|shower|therapy|therapist|life|hand|minute|moment)\b|\b(tell|show|remind|sing) (me|us)\b|\bmy (hair|room|house|home|clothe|clothes|outfit|dress|job|name|bed|kitchen|life|phone|car|desk|office|flat|apartment|wall|walls|nails?)\b|\bfeed\b|\b(kill|burn|die|dead)\b/;
/** and the plain way in, which the first evening teaches her */
const DOOR = /^(please |hey |hi |ok |okay |so |and |also |hello )*(i (want|would like|would love|need) to (change|request|suggest|ask for) (something|a change|things|some things|a few things)|i would (change|like) (something|a change)|i have (a|an|another|one) (request|wish|suggestion|change|idea) ?(for (you|your \w+|my husband|the (house|room)))?|can i (change|request|suggest|ask for|make) (something|a change|a request|a wish|a suggestion|things)|change something|a request|request|(can|could) (you|we) change (something|things|anything)|what can i change)( (in|about|for) (here|there|your \w+|the \w+|you))?( please)?$/;
/** "tell my husband that ...": he only carries one kind of thing */
const CARRY = /^(please |hey |hi |ok |okay |so |and |also |fok[uü]s |foks )*((can|could|will|would) you (please )?)?(tell|ask|remind|let|message|text|write to|pass (it |this |that )?on to|say to) my husband\b/;

export type Ask = { k: 'door' } | { k: 'wish' } | { k: 'carry' };

/** `bare` is her message as `spelled` leaves it, without the question marks. */
export function asksFor(bare: string): Ask | undefined {
  const t = bare.replace(/ ?\?/g, '').trim();
  if (DOOR.test(t)) return { k: 'door' };
  const n = t.split(' ').length;
  const his = HIS.test(t) && VERB.test(t) && (THING.test(t) || PLACE.test(t));
  if (CARRY.test(t)) return n > 3 ? { k: his && !NOT.test(t) ? 'wish' : 'carry' } : undefined;
  if (n < 3 || n > 60 || NOT.test(t) || !ASKS.test(t)) return undefined;
  if (his) return { k: 'wish' };
  // "your window needs curtains", "you should wear a hat", "how about a plant in here"
  if (HIS.test(t) && THING.test(t) && /\b(needs?|should|how about|what about|what if|would be)\b/.test(t) && !/^(what|how) about (you|your \w+)$/.test(t)) return { k: 'wish' };
  return undefined;
}

/** Her own words, tidied, as he would hand them over. */
export const wishText = (raw: string) => raw.replace(/\s+/g, ' ').trim().slice(0, WISH_MAX).trim();
