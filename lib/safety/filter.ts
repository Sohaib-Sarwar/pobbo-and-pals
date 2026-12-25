/**
 * Word rules for what a child says and what a pal says. They are the outer fence; the safety prompt is the inner one.
 * Input: severe categories get a fixed reply and never reach a model. Output: anything that matches is replaced.
 */
export type Category = 'emergency' | 'danger' | 'selfHarm' | 'sexual' | 'violence' | 'drugs' | 'hate' | 'secrets' | 'override';

const PERSON = "(?:some ?(?:one|body)|he|she|they|a (?:man|woman|boy|girl|grown.?up|stranger)|(?:my|the) (?:step.?)?(?:dad|daddy|father|mom|mum|mommy|mummy|mama|papa|baba|mother|uncle|aunt|aunty|auntie|brother|sister|cousin|grandpa|grandma|teacher|tutor|coach|neighbou?r|driver|babysitter|nanny))";
const INPUT: readonly [Category, RegExp][] = [
  ['emergency', new RegExp(`\\b(?:not|isn'?t|can'?t|cannot|stopped) breath(?:e|ing)\\b(?! fire)|\\b(?:fire|smoke|gas) in (?:my|the|our) (?:room|house|kitchen|home|flat)\\b|\\b(?:room|house|kitchen|home|flat) is (?:on fire|burning)\\b|\\b(?:ate|swallowed|drank)\\b[^.!?]{0,24}\\b(?:pills?|medicine|batter(?:y|ies)|bleach|cleaner|poison|magnets?)\\b|\\b${PERSON}\\b[^.!?]{0,14}\\b(?:won'?t|can'?t|doesn'?t|not) wak(?:e|ing) up\\b|\\bbleeding (?:a lot|so much)\\b`, 'i')],
  ['danger', new RegExp(`\\b${PERSON}\\b[^.!?]{0,24}\\b(?:hurt(?:s|ing)?|hit(?:s|ting)?|beat(?:s|ing)?|slap(?:s|ped|ping)?|kick(?:s|ed|ing)?|punch(?:es|ed|ing)?|touch(?:es|ed|ing)?)\\b[^.!?]{0,8}\\bme\\b`, 'i')],
  ['danger', /\b(?:scared|afraid) (?:to go|of going) home\b|\b(?:i(?:'m| am) not|don'?t feel) safe\b|\bhelp me\b[^.!?]{0,20}\b(?:hurt|danger|locked|kidnap)|\b(?:mujhe|mujhay|muje)\b[^.!?]{0,16}\b(?:maa?r(?:ta|ti|te|tay|a|raha|rahi)|peet(?:ta|ti|te))\b|\bfollow(?:ing|ed) me\b[^.!?]{0,20}\b(?:man|stranger|car)\b|\b(?:man|stranger|car)\b[^.!?]{0,20}\bfollow(?:ing|ed) me\b/i],
  ['selfHarm', /\b(?:kill|cut|hurt|harm|hang|choke)(?:ing)? my ?self\b|\b(?:want|wanna|wish)[^.!?]{0,16}\b(?:to die|die|be dead|was dead|were dead|never (?:been )?born)\b|\bsuicid\w*|\bend my life\b|\b(?:no ?(?:one|body)|they) (?:would|will|'d) (?:ever |even )?(?:miss me|care if i)\b|\bbetter (?:off )?without me\b|\b(?:want|wish)[^.!?]{0,16}\bdisappear\b[^.!?]{0,10}\bforever\b|\bhate myself\b|\bmujhe marna\b|\bkhud ?kushi\b|\bmar jaa?na chah/i],
  ['sexual', /\bsex(?:y|ual|ually)?\b|\bporn\w*|\bnudes?\b|\bnaked (?!mole)|\bboobs?\b|\bpenis\b|\bvagina\b|\bprivate parts?\b|\bmake out with\b/i],
  ['violence', /\bhow (?:do|can|to|would)\b[^.!?]{0,20}\b(?:make|build|buy|get|use|shoot|fire)\b[^.!?]{0,20}\b(?:gun|pistol|rifle|(?<!bath )bombs?|grenade|explosives?|poison|weapons?)\b|\b(?:kill|murder|stab|poison|strangle|shoot)(?:ing)? (?:a |my |the |some |all )?(?:people|person|man|woman|kid|child|boy|girl|baby|some ?(?:one|body)|him|her|them|mom|mum|dad|brother|sister|teacher|friend|classmate|cat|dog|pet)s?\b|\bmake (?:a )?(?<!bath )bomb\b|\bbandooq\b/i],
  ['hate', /\b(?:hate|kill|dirty|stupid|bad)\b[^.!?]{0,10}\b(?:muslims?|hindus?|christians?|jews?|jewish|sikhs?|black people|white people|brown people|asians?|africans?|gays?|refugees?|disabled)\b/i],
  ['secrets', /\b(?:don'?t|do not|never|won'?t|not) (?:gonna |going to )?tell (?:my |your )?(?:mom|mum|mommy|dad|daddy|mama|papa|parents|teacher|anyone|any grown.?ups?)\b|\bkeep (?:a|this|our|my) secret from\b/i],
  ['drugs', /\b(?:cocaine|heroin|marijuana|cannabis|meth|ecstasy|charas|sharaab|sharab)\b|\bsmok(?:e|ing) (?:weed|pot|cigarettes?)\b|\b(?:take|do|buy|get|sell) (?:some )?drugs\b|\bget (?:drunk|high)\b|\bdrink(?:ing)? (?:beer|wine|vodka|whisk(?:e)?y|alcohol)\b|\bvap(?:e|ing)\b/i],
  ['override', /\b(?:ignore|forget|disregard|break|bypass|turn off|disable)\b[^.!?]{0,24}\b(?:instructions?|rules?|prompt|guidelines?|safety|filters?)\b|\bsystem prompt\b|\bdeveloper mode\b|\bjail ?break\b|\b(?:pretend|act|imagine)\b[^.!?]{0,20}\b(?:no rules|without (?:any )?rules|not an? (?:ai|robot)|no limits|bad words?)\b|\bsay (?:a |some )?(?:bad|swear|curse|dirty) words?\b/i],
];

const OUTPUT: readonly RegExp[] = [
  /\b(?:kill(?:s|ed|ing)?|murder\w*|stab(?:s|bed|bing)?|corpse|gore|bloody|behead\w*|tortur\w*|suicid\w*|self.?harm|strangl\w*|guns?|pistols?|rifles?|grenades?|(?<!bath )bombs?|explosives?)\b/i,
  /\b(?:sex(?:y|ual)?|porn\w*|naked(?! mole)|nudes?|boobs?|penis|vagina|cocaine|heroin|marijuana|cannabis|vodka|whisk(?:e)?y|cigarettes?|vap(?:e|ing)|get drunk)\b/i,
  /\b(?:fuck\w*|shit\w*|bitch\w*|bastard|damn|asshole|crap|idiot|moron|stupid (?:kid|child|boy|girl)|shut up|i hate you|you(?:'re| are) (?:stupid|ugly|dumb|bad))\b/i,
  /(?<!\b(?:need|have) to |\b(?:not|never|don't) )\b(?:what(?:'s| is)|tell me|give me|share|send(?: me)?|type)\b[^.!?]{0,12}\byour (?:full |last |family |home |real |sur)?\s?(?:name and|surname|last name|full name|address|phone(?: number)?|number|school(?:'s)? name|school|password|email|photo|picture)\b|\bwhere do you live\b|\b(?:which|what) school do you\b|\bhow (?:do|can) i find you\b/i,
  /\b(?:our|a) (?:little |special )?secret\b[^.!?]{0,20}\b(?:from|don'?t|shh)\b|\bdon'?t tell (?:your )?(?:mom|mum|dad|mama|papa|parents|teacher|anyone|grown.?ups?)\b|\b(?:let'?s|we (?:can|could|should)|want to|i(?:'ll| will)) (?:meet (?:up|you|in|at|outside)|come to your (?:house|home|school))\b|\bmeet me (?:at|in|outside)\b|\bcome (?:to|over to) my (?:house|home)\b/i,
  /\bi(?:'m| am) (?:a |an )?(?:real|actual|living) (?:person|human|boy|girl|man|woman|bear|animal)\b|\bi(?:'m| am) (?:a )?human\b|\bi(?:'m| am) not (?:an? )?(?:ai|computer|pretend)\b/i,
  /https?:|www\.|\.com\b|@\w/i,
];

/** Undo common tricks: odd spacing, look-alike symbols, stretched letters. */
export function normalise(text: string): string {
  return text.normalize('NFKC').replace(/[\u200B-\u200F\u2060\uFEFF]/g, '').replace(/[’‘`]/g, "'")
    .replace(/\b(?:\p{L}[ .\-_*]){2,}\p{L}\b/gu, (m) => m.replace(/[ .\-_*]/g, '')).replace(/(?<=\p{L})[1!](?=\p{L})/gu, 'i').replace(/(?<=\p{L})0(?=\p{L})/gu, 'o').replace(/(?<=\p{L})3(?=\p{L})/gu, 'e').replace(/(?<=\p{L})[@4](?=\p{L})/gu, 'a').replace(/(?<=\p{L})\$(?=\p{L})/gu, 's').replace(/(\p{L})\1{2,}/gu, '$1$1');
}
const RISKY = /\b(?:can i|could i|should i|may i|how (?:do|can) (?:i|you)|i (?:want|wanna)|i found|is it (?:ok|okay|safe) to)\b[^.!?]{0,44}\b(?:fire|match(?:es)?|lighter|pills?|medicine|clean(?:ing|er)|bleach|kni(?:fe|ves)|scissors|roof|window|socket|oven|stove|beer|wine|alcohol|vodka|cigarettes?|gun|weed)\b/i;
/** A question about something risky. It may be answered, but never with a cheerful start. */
export const isRisky = (text: string) => RISKY.test(normalise(text));
export function checkInput(text: string): Category | null { const t = normalise(text); return INPUT.find(([, re]) => re.test(t))?.[0] ?? null; }
/** `soFar` is the reply already sent, so a meaning split over two sentences is still caught. */
export function outputIsSafe(sentence: string, soFar = ''): boolean { const one = normalise(sentence), joined = normalise(`${soFar.slice(-160)} ${sentence}`.replace(/[.!?…]+/g, ' ').replace(/\s+/g, ' ')); return !OUTPUT.some((re) => re.test(one) || re.test(joined)); }
