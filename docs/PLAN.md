# How to build it

31 December 2026. Draft 1. The reasons are in the [feasibility report](FEASIBILITY.md).

## The idea in one paragraph

A visitor gives a date, a time and a place. Their own phone works out the chart and explains it, with the reason under every line, free. That earns trust. Some of them then want a person: they book an hour with the Jyotishi, or buy a written report he has approved. Each reading teaches us a rule. The rule goes into the engine under his name, and the free reading gets better. That loop is the business.

## Where it stands today

Working now, and checked:

- **The engine.** Works in any browser, needs no server, has no borrowed code. It covers births from 1851 to 2148.
- **The site.** Four tools: birth chart and reading, matching, panchang, and a page on method and limits. Works on a phone, in dark and light. Birth details never leave the device.
- **The proof.** 240 moments compared with Swiss Ephemeris, 12 full charts with a second program, and 20,000 random births counted to learn how common each yoga is.

Not done: his review of the wording, booking, payment, paid reports, Hindi, AI. Nothing is on the public internet yet.

## What the engine covers

Measured against Jagannatha Hora 8, the free program astrologers treat as the deepest.

| | Ours today | Jagannatha Hora | Next |
|---|---|---|---|
| Divisional charts | 16 (D1 to D60) | 23, with variants | D5, D6, D8, D11, D81, D108, D144 |
| Period systems | Vimshottari to 5 levels, Yogini, Ashtottari, Chara | Dozens | Narayana, Kalachakra, others he uses |
| Yogas | 62, each with source and how rare it is | 184 | The ones he uses, not all |
| Strength | Shadbala, ashtakavarga with reductions | Also vimsopaka, avasthas, Tajika balas | Vimsopaka, avasthas |
| Special points | Arudhas, karakas, KP cusps and sub lords | Also upagrahas, sphutas, 36 sahams | Upagrahas, special ascendants |
| Year chart | Muntha, year lord candidates left to him | Full Tajika | Year lord, Tajika yogas |
| Panchang | Five limbs, month, muhurtas, choghadiya, hora | Same and more | Festivals, muhurta finder |
| Matching | 36 points with exceptions, Mars in both | Basic | South Indian ten-fold test |
| Explains itself in plain words | Yes, with reasons | No | Deeper, from his rules |
| Says how sure it is | Yes | No | Birth-time check with life events |

**The rule for adding:** a method goes in when he uses it in a reading, or a paying customer asks. Tables nobody reads are not depth.

## The five stages

Each ends with something you can try. A “session” is one sitting of work with me.

### 1. His voice (weeks 1 to 4)
- He reads ten sample charts and marks the engine's reading of each: right, wrong, or “I would say it this way”.
- His corrections go in as rules with his name on them. “Draft” comes off the page only when he signs.
- You settle his agreement and one payment gateway's written approval.
- **Done when** he says he would show the free reading to his own clients. *About 4 sessions.*

### 2. First money (weeks 3 to 8)
- A page about him: his photo, his words, his limits, his price.
- Booking: choose a slot in your own time zone, pay, get a confirmation. He gets one page before the call with the chart, the periods and what the client asked.
- After the call the client gets the recording, if both agreed, and a written summary.
- The site goes live on its own domain.
- **Done when** three strangers have paid and been read. *About 6 sessions.*

### 3. Written reports (months 3 to 4)
- Full life report, matching report, year ahead. Made by the engine, in words he has approved, as a well-set PDF.
- Birth-time check: give five dated events and see which nearby times fit best, with how weak or strong the fit is.
- **Done when** 20 are sold and fewer than 1 in 20 asks for money back. *About 6 sessions.*

### 4. Reach (months 4 to 8)
- Hindi, then one more language chosen from who actually visits.
- Useful pages people search for: each nakshatra, each yoga with its true rarity, festival dates by city.
- A short weekly film of him explaining one idea. His face is the marketing.
- **Done when** half of new clients come from people you do not know. *About 8 sessions.*

### 5. Beyond one man (months 9 to 12)
- A paid desk for astrologers, or a second astrologer trained on the same rules, whichever customers asked for.
- Optional AI helper, below. *Scope set by what stages 1 to 4 showed.*

## The AI helper, when it comes

It answers questions such as “why does my chart say work asks for care?”

1. The engine hands it a list of facts about this chart, each with a number.
2. It may only explain those facts, and must cite the number for every claim.
3. A plain program checks each answer. A planet, sign, house, date or number that is not in the list means the answer is thrown away.
4. It is refused before it starts on death, illness, pregnancy, court cases, investments and children.
5. It is off until the visitor turns it on, says it is an AI, and says that the chart will leave the device.

A question would send about 4,000 words of facts and get about 400 back. At today's list price for a small model that is well under one rupee. We will measure it before we offer it.

## What it costs to run

| | Each month |
|---|---:|
| Pages and charts, however many visitors | ₹0 |
| Booking, email and storage on Cloudflare's paid plan | about ₹465 ($5) |
| Domain | about ₹100 |
| Accountant, and the video and calendar tools | about ₹7,400 (my guess) |

One-time: agreements, registration and policies, about ₹1,25,000 (my guess; ask for quotes).

## How we keep it right

- `npm run verify` runs every check in under a minute: engine against two other programs, page tests at phone and desktop size, and the money tables.
- Every number on the site or in a report comes from the engine. None comes from AI.
- A change to a rule is a dated line in [DECISIONS.md](DECISIONS.md), with who decided it.
- Words that frighten or promise fail the tests.

## Before taking the first rupee

- [ ] His agreement signed, with rights and limits
- [ ] Written approval from a payment gateway
- [ ] Terms, privacy, refund and grievance pages, read by a lawyer
- [ ] Business registration and an accountant's note on GST and foreign receipts
- [ ] Trademark search on the name; domain bought
- [ ] A consent line for recording
- [ ] Bookings closed to New York, and for anyone under 18
- [ ] Helpline text for a client in distress, and he knows how to use it
