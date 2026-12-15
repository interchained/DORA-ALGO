// A deliberately small English input adapter. DORA itself only sees structured events.
// Never infer a verified appointment, contact permission or inventory from guest text.
export const adapterVersion = '1.0.0';
export const signals = [
  'unknown',
  'ready',
  'timing',
  'price',
  'booked',
  'notready',
  'elsewhere',
  'busy',
  'complaint',
  'recovery_requested',
  'occasion',
  'skeptic',
  'warm',
  'new',
  'continue',
  'voicemail',
  'done',
];

const services = [
  ['Cut', /\b(hair\s*cuts?|cuts?|trims?|haircutting|chop|bangs|layers)\b/],
  [
    'Color',
    /\b(colou?r(?:ing)?|dye|root touch[- ]?up|roots|gre[ay] coverage)\b/,
  ],
  ['Highlights', /\bhighlights?\b/],
  ['Balayage', /\bbalayage\b/],
  ['Blowout', /\bblow[ -]?(out|dry)\b/],
  ['Extensions', /\bextensions?\b/],
  ['Keratin', /\bkeratin\b/],
  ['Consultation', /\bconsultation\b/],
];
const day =
  /\b(?:(?:this|next|on) )?(?:mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:rs(?:day)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?|weekday|weekend|today|tomorrow|tonight|next week)s?\b/gi;
const hours =
  /\b(?:morning|afternoon|evening|night|noon|lunch|after work|any ?time|(?:at |after |before |around )?\d{1,2}(?::\d{2})?\s*(?:am|pm)|(?:after|before|at|around) \d{1,2}(?::\d{2})?)s?\b/gi;
const negative =
  /\b(?:not|no|except|never|can't|cannot|cant|won't|wont|don't|dont|instead of|doesn't|doesnt)(?:\s+(?:do|work|make|on|want|need|a|the|an|any|come|in|for|please|like|just|have)){0,5}\s*$/;
function preference(text, last) {
  if (
    /\b(anyone|anybody|whoever|no preference|no particular|no pref|doesn'?t matter|don'?t care who|any stylist|no one in particular|someone new|someone else)\b/i.test(
      text,
    ) ||
    (last === 'style' && /\bflexible\b/i.test(text))
  )
    return 'No preference';
  if (
    /\b(the |an |was |with |salon |she.s |her |your )?owner\b/i.test(text) &&
    !/\b(manager|speak|talk|who are|are you|complaint)\b/i.test(text)
  ) {
    return 'Owner (guest description, name unknown)';
  }
  if (/\b(same (person|stylist|one)|last stylist|who I saw last)\b/i.test(text))
    return 'Previous stylist (name unknown)';
  if (
    /\b(?:don'?t|can'?t|cannot|not|no|forget|forgot|remember|anymore|unsure|who|never)\b/i.test(
      text,
    )
  )
    return;
  const named = text.match(
    /\b(?:prefer |see |stick with |with |ask for |name (?:is|was) |stylist (?:is|was) )([\p{L}'-]{2,28})\b/iu,
  );
  const name =
    named?.[1] ??
    (last === 'style'
      ? text.match(/^([\p{L}'-]{2,28})[.!]?$/u)?.[1]
      : undefined);
  if (
    !name ||
    day.test(name) ||
    hours.test(name) ||
    services.some(([, re]) => re.test(name)) ||
    /^(?:the|you|a|an|your|my|someone|her|him|them|that|it|no|yes|yep|hey|please|ok|okay|sure|fine|good|flexible|thanks|thank|idk|maybe|later|none|what|why|hi|hello|today|help|stop|bye|there|price|prices|nothing|nobody|unknown|either|me|myself|now|this|great|perfect|all|whatever|color|hair|any|some|happy|sorry|wow)$/i.test(
      name,
    )
  )
    return;
  return name[0].toUpperCase() + name.slice(1);
}
export function interpret(input, previous, context) {
  const raw = input.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  const t = raw.toLowerCase();
  const patch = {},
    found = [];
  if (
    /\b(stop|unsubscribe|opt out|wrong (number|person)|leave me alone|remove me|do not contact|never contact|no more (calls|texts|messages)|don'?t (call|text|message|contact)|end (this |the )?(simulation|call|chat|conversation)|goodbye|bye|hang up|end of (the )?simulation)\b/.test(
      t,
    ) &&
    !/^(please )?don'?t stop[.!]?$/i.test(t)
  )
    return { signal: 'done', patch };
  if (
    /\b(not ready|not (?:right )?now|not interested|no thanks|no thank you|pass for now|not today|maybe later|another time|changed my mind|no longer interested|rather not|can'?t commit|don'?t (?:want|need|wish) (?:to )?(?:book|schedule|come|go|return|make|an appointment|anything)|decline)\b/.test(
      t,
    ) ||
    /^(no|nah|nope)[.! ]*$/.test(t)
  )
    return { signal: 'notready', patch };
  if (
    /\b(elsewhere|another salon|different salon|somewhere else|another hairdresser|found (someone|a stylist))\b/.test(
      t,
    )
  )
    return { signal: 'elsewhere', patch };
  if (
    /\b(i'?m busy|busy (right )?now|bad time|can'?t (?:talk|speak)|in a meeting|call (?:me )?(?:back|later)|driving)\b/.test(
      t,
    )
  )
    return { signal: 'busy', patch };
  if (
    /\b(manager|(?:speak|talk|connect|transfer).{0,15}(?:human|person|owner|somebody|someone|agent)|human please|real person|escalate|supervisor)\b/.test(
      t,
    )
  )
    found.push('recovery_requested');
  else if (
    /\b(unhappy|disappointed|hated|upset|hurt me|bad (visit|experience|haircut|service)|angry|complaint|ruined|messed up|terrible|awful|burned|damaged|not happy|didn'?t like)\b/.test(
      t,
    )
  )
    found.push('complaint');
  if (
    /\b(who (is|are|s)|who'?s this|is this (?:real|legit|mint)|scam|verify (?:you|your)|how did you get|why are you|is this safe|is this a bot)\b/.test(
      t,
    )
  )
    found.push('skeptic');
  const retraction =
    /\b(no (?:appointment|booking)|not (?:actually )?booked|don'?t have an appointment|never booked|cancelled|canceled|was mistaken|didn'?t book)\b/.test(
      t,
    );
  if (
    !retraction &&
    !/\b(?:if|whether|check if|maybe|not sure)\b/.test(t) &&
    /\b(already (?:have|made|booked|scheduled|got|set)|i(?:'m| am) (?:already )?(?:booked|scheduled)|i (?:have|made|booked|scheduled|got) (?:a |an |my )?(?:appointment|booking)|i booked|booked already|appointment (?:is|was) confirmed)\b/.test(
      t,
    ) &&
    /\b(appointment|booked|scheduled|booking)\b/.test(t)
  )
    found.push('booked');
  if (
    /\b(costs?|how much|price(?:s|d)?|pricing|budget|afford|expensive|rates?|quote|discount|dollars?)\b|\$\d/.test(
      t,
    )
  )
    found.push('price');
  if (
    /\b(wedding|prom|graduation|bridal|special occasion|birthday|vacation)\b/.test(
      t,
    )
  )
    found.push('occasion');
  if (
    found.includes('complaint') ||
    found.includes('recovery_requested') ||
    found.includes('skeptic')
  ) {
    return { signal: found.length === 1 ? found[0] : found, patch };
  }
  if (retraction)
    return {
      signal: 'unknown',
      patch,
      flag: 'Check the earlier report with an operator. Text alone cannot verify or cancel an appointment.',
    };
  if (
    /\b(?:not sure|unsure|maybe|i guess|possibly|might|uncertain|do i have|am i booked|i think i (?:booked|have))\b/.test(
      t,
    ) &&
    !found.includes('price')
  )
    return { signal: 'unknown', patch };
  const serviceNames = [];
  for (const [label, re] of services) {
    const match = t.match(re);
    if (!match) continue;
    if (negative.test(t.slice(0, match.index))) {
      if (context.service.toLowerCase().includes(label.toLowerCase()))
        patch.service = '';
    } else serviceNames.push(label);
  }
  if (serviceNames.length) patch.service = serviceNames.join(' + ');
  const dates = [...t.matchAll(day), ...t.matchAll(hours)].sort(
    (a, b) => a.index - b.index,
  );
  const times = [];
  for (const m of dates) {
    if (
      negative.test(t.slice(0, m.index)) ||
      /^ (?:doesn'?t|won'?t|isn'?t|can'?t|is out)/.test(
        t.slice(m.index + m[0].length),
      )
    ) {
      if (context.availability.toLowerCase().includes(m[0].replace(/^on /, '')))
        patch.availability = '';
    } else times.push(m[0].trim().replace(/^on /, ''));
  }
  if (times.length)
    patch.availability = times
      .map((x) => x[0].toUpperCase() + x.slice(1))
      .join(' ');
  day.lastIndex = hours.lastIndex = 0;
  const stylist = preference(raw, previous);
  day.lastIndex = hours.lastIndex = 0;
  if (stylist) patch.stylist = stylist;
  const intent =
    /\b(ready to (?:book|schedule)|book|booking|schedule|appointment|openings?|availability|come (?:in|back)|fit me in|make a reservation)\b/.test(
      t,
    );
  if (
    !found.includes('booked') &&
    !found.includes('price') &&
    /(?:don'?t|do not|no|not|can'?t|cannot|never)\s+(?:want|need|make|have|book|schedule|come)\b/.test(
      t,
    ) &&
    !times.length &&
    !serviceNames.length
  )
    return { signal: 'unknown', patch: {} };
  if (found.includes('booked'))
    return { signal: found.length === 1 ? found[0] : found, patch: {} };
  if (times.length) found.push('timing');
  else if (
    serviceNames.length ||
    intent ||
    (stylist && !['style', 'time', 'booking'].includes(previous))
  )
    found.push('ready');
  else if (
    !found.length &&
    ('stylist' in patch || 'availability' in patch || 'service' in patch)
  )
    found.push('continue');
  if (
    !found.length &&
    /\b(first time|never been|new here|don'?t know (?:you|the salon))\b/.test(t)
  )
    found.push('new');
  if (
    !found.length &&
    /^(?:hey|hello|hi|good|fine|well|great|howdy|i'?m (?:good|fine|well|great)|i(?:'ve| have) been (?:good|well|fine|great))\b/.test(
      t,
    )
  )
    found.push(previous === 'open' ? 'warm' : 'continue');
  if (
    !found.length &&
    /^(?:yes|ok|okay|yep|sure|thanks|thank you|go ahead|please do|sounds good|that works|great|perfect|continue|please)\b/.test(
      t,
    )
  )
    found.push(previous === 'open' ? 'warm' : 'continue');
  return { signal: found.length > 1 ? found : (found[0] ?? 'unknown'), patch };
}
