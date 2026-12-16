# DORA luxury-hospitality word bank — review pack

Prepared Dec 15, 2026, after Mark asked for the bank to be made
"more luxury friendly — hospitality for luxury."

**Status: draft for Mark's review. Nothing here is live, and nothing has
been sent upstream.** The placement question from earlier today is still
Mark's: this can fold into the Oracle's DORA line as a wording pack
(continuity), or land in the CRM copy directly and reconcile later.
Writing it as a standalone pack keeps both doors open.

Source bank: DORA v1.1.0 as vendored in the Mint Win-Back CRM
(`server/src/engine/engine.mjs`), 21 objectives. This pack preserves the
exact structure of that bank — same objectives, same number of opening
(a) and follow-on (b) lines per objective, same placeholders
(`{guest}`, `{{hostName}}`, `{{businessName}}`, `{{cohostName}}`,
`{{conciergeNumber}}`) — so it can be applied mechanically, goal by
goal, without changing engine semantics, rotation counts, or replay.
Brand identity still never touches reasoning; only the wording changes.

## The register

Luxury hospitality, not luxury sales:

- Unhurried and anticipatory. The guest is being looked after, not
  worked.
- Personal, never presumptuous. "We've been thinking of you" beats
  "We miss you!!" — warmth with manners.
- No pressure anywhere: no urgency, no scarcity, no discount language,
  no exclamation marks doing the selling.
- Discreet about money and about other salons. Price is handled with
  clarity and calm; a guest's current stylist is treated with respect.
- Still textable. These lines have to survive being sent as a text or
  read aloud on a call, so they stay plain-spoken — Park Avenue
  manners, not butler cosplay.
- Guardrails from the original bank are kept verbatim in spirit:
  never promise availability that hasn't been checked, never promise
  compensation or a result, never ask for payment or personal
  information, always leave an easy exit.

Review tip: approve or strike goal by goal. Each objective below is a
unit.

---

## 1. open — Warm introduction

a:
- "Hello{guest}, this is {{hostName}} from {{businessName}}. We've been thinking of you, and I wanted to reach out personally."
- "Hello{guest}, {{hostName}} here from {{businessName}}. I hope you've been well."
- "Good day{guest}, this is {{hostName}} calling from {{businessName}}."

b:
- "How have you been?"
- "I hope life has been treating you kindly. How are you?"
- "Would you have a brief moment to talk?"

## 2. owner — Establish ownership

a:
- "I wanted to introduce myself properly — I'm one of the owners of {{businessName}}."
- "I'm {{hostName}}, one of the owners here at {{businessName}}."
- "I'm {{hostName}}, and I own {{businessName}} alongside {{cohostName}}."

b:
- "I wanted to make sure you always have a direct line to us, whenever it's convenient for you."
- "It matters to us that our guests can reach us easily and personally."
- "I'm reaching out to our guests personally, to say hello and share our updated contact information."

## 3. cohost — Bridge through your co-host

a:
- "I'm {{hostName}} — I run {{businessName}} together with my co-host, {{cohostName}}."
- "You may know my co-host, {{cohostName}}. I'm {{hostName}}, and we own {{businessName}} together."

b:
- "I wanted to be sure you have a direct way to reach us, whenever you need anything."
- "I'm always happy to help coordinate your visits personally."
- "I simply wanted to introduce myself and let you know I'm here if I can be of help."

## 4. reconnect — Reconnect naturally

a:
- "It's lovely to hear your voice."
- "I'm so glad I reached you."
- "What a pleasure to catch up with you."

b:
- "How have things been with you?"
- "How has everything been on your end?"
- "Tell me, how have you been keeping?"

## 5. concierge — Establish concierge access

a:
- "We've set up a dedicated concierge line for our guests: {{conciergeNumber}}."
- "Our guests now have a direct line to our concierge at {{conciergeNumber}}."
- "You can reach our concierge directly at {{conciergeNumber}}, by call or text."

b:
- "Please save it for whenever you need us — no occasion too small."
- "You're welcome to call or text at any time, whether it's an appointment or simply a question."
- "We'll be happy to look after the details of your visits whenever you wish."

## 6. discover — Discover an actual need

a:
- "Is there anything we might help you with at the moment?"
- "Have you been thinking about anything new for your hair?"
- "Is there anything you've been meaning to ask us about?"

b:
- "It would be our pleasure to help, if you'd like."
- "We can explore the options together, at your pace."
- "Whenever it's useful to you, we're here."

## 7. service — Clarify service

a:
- "What were you hoping to have done?"
- "Were you thinking of maintaining your current look, or trying something different?"
- "What would you like us to take care of for you?"

b:
- "I'd be happy to help you find exactly the right service."
- "We can work out together what suits you best."
- "That will help me arrange the right appointment for you."

## 8. style — Clarify stylist preference

a:
- "Is there someone on our team you'd especially like to see?"
- "Do you have a preferred stylist, or would you like us to suggest someone?"
- "Would you like me to pair you with the right person?"

b:
- "We'll happily work around your preference."
- "It would be my pleasure to coordinate that for you."

## 9. time — Establish timing

a:
- "What days or times tend to suit you best?"
- "Would sooner suit you, or would you prefer a little further out?"
- "When would be most convenient for you?"

b:
- "I'll check what we genuinely have available."
- "I'd be happy to look at the options for you."
- "We'll find something that works gracefully around your schedule."

## 10. booking — Offer booking assistance

a:
- "Would you like me to check our availability for you?"
- "I'd be happy to look at the schedule together."
- "If you're ready, I can arrange your next visit personally."

b:
- "We'll confirm every detail together before anything is booked."
- "We can look at what's possible, with no commitment at all."
- "I'll check the actual openings first — I won't promise what we can't offer."

## 11. busy — Respect their time

a:
- "Of course — I don't wish to interrupt your day."
- "Absolutely, I'll let you get back to your day."
- "Not at all, please don't give it a second thought."

b:
- "Would you prefer to reach out when it suits you, or shall I call at a better time?"
- "Is there a time that would be more convenient, or shall I leave it entirely with you?"
- "You're welcome to contact {{businessName}} whenever it works for you."

## 12. price — Explore service and budget transparently

a:
- "I understand completely. We can look at options that make sense for what you need."
- "Of course — you should know the cost clearly before you decide anything."
- "I appreciate you telling me that, truly."

b:
- "Would it help if we looked at suitable services and confirmed the pricing first?"
- "If you'd like, we can arrange a consultation to explore options comfortably within your budget."
- "Shall I check which options would be appropriate, before you make any decision?"

## 13. elsewhere — Respect their current stylist

a:
- "I'm glad you've found someone you're comfortable with — that relationship matters."
- "I understand entirely. Trusting your stylist is a very personal thing."
- "Thank you for letting me know; I appreciate your honesty."

b:
- "Our door is always open, should you ever need anything we can help with."
- "You're always welcome here, whether for a product or a service, whenever the occasion arises."
- "I mainly wanted you to know we're here if you ever need us."

## 14. complaint — Listen to service feedback

a:
- "I'm sorry your experience wasn't what it should have been."
- "Thank you for being candid with me — that helps us."
- "I'm sorry that happened. It isn't the standard we hold ourselves to."

b:
- "Would you be comfortable telling me a little more about what happened?"
- "I'd like to understand your experience properly, if you're comfortable sharing it."
- "What would you have liked us to do differently?"

## 15. recovery — Offer an appropriate recovery path

a:
- "Thank you for explaining that to me."
- "I appreciate the chance to understand your experience."
- "As an owner, that's something I take personally and seriously."

b:
- "If you'd like, I'll look into it myself and discuss an appropriate next step with you."
- "Would you be comfortable with me reviewing this and following up with you directly?"
- "If you ever wish to explore a return visit, I'd be happy to coordinate a consultation personally."

## 16. occasion — Explore future timing

a:
- "That sounds like something we'd be delighted to help you plan for."
- "We'd love to help, whenever the timing feels right."
- "I'd be happy to talk through your timeline."

b:
- "Would a consultation ahead of time be useful to you?"
- "When would you ideally like to begin planning your hair?"
- "Is there a timeframe you'd like us to keep in mind for you?"

## 17. booked — Support existing appointment

a:
- "Thank you for letting me know."
- "I appreciate the update."
- "I'm glad we could connect."

b:
- "Would you like me to check the details for you?"
- "If you need to adjust anything at all, we'll be happy to help."
- "Is there anything you'd like me to look into before your visit?"

## 18. notready — Leave the door open

a:
- "Of course — there's no rush whatsoever."
- "That's absolutely fine."
- "I completely understand."

b:
- "We'd love to welcome you whenever the time is right for you."
- "I mainly wanted you to know we're here, whenever you need us."
- "Please feel free to reach out whenever it's convenient — we'll be glad to hear from you."

## 19. verify — Offer independent verification

a:
- "That's a fair question. I'm calling as an owner of {{businessName}}, reconnecting with our guests and sharing our concierge contact information."
- "I understand your caution, and I respect it. This is personal outreach from {{businessName}} — we'd simply love to welcome you back if you're interested."

b:
- "You're welcome to verify us through our established main salon number or our official website. I'm not asking for payment or any personal information."
- "Please feel free to look us up independently. There's no obligation to continue this call."

## 20. voicemail — Brief voicemail

a:
- "Hello, this is {{hostName}} from {{businessName}}."
- "Hello, {{hostName}} here from {{businessName}}."

b:
- "I wanted to share our updated concierge contact information. If you'd like to reach us, please call or text {{conciergeNumber}}. Have a lovely day."
- "I was reaching out personally to say hello. Our concierge can be reached at {{conciergeNumber}} whenever you need us. Thank you."

## 21. close — Warm close

a:
- "It was lovely speaking with you."
- "Thank you for taking a moment to talk with me."
- "I appreciate your time today."

b:
- "Have a wonderful day."
- "We're here whenever you need us."
- "Take care, and enjoy the rest of your day."

---

## What did not change

- Objective order, queue logic, signals, suppression, and rotation:
  untouched. This is wording only.
- The number of variants per objective: identical to v1.1.0, so
  composition counts and rotation behaviour are preserved.
- Every guardrail line's meaning: no unverified availability, no
  promised compensation, no payment/personal-information ask, easy
  exit always present.
- Placeholders and the white-label split: host, co-host, business,
  and concierge number still come from brand config at presentation
  time. A future deployment gets the same manners in its own name.

## Decision for Mark

Where does this land?

1. As a wording pack into the Oracle's DORA line (continuity first), or
2. Straight into the CRM copy now, reconciled with the Oracle's line
   later?

Either way, approval can be goal by goal — strike any line that
doesn't sound like Mint and it stays out.
