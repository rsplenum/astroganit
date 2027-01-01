# How to build it

> **1 January 2027:** replaced by [PLATFORM.md](PLATFORM.md). Kept for what the engine covers and for the checks before taking money.

31 December 2026, after two rounds of criticism. The reasons are in the [feasibility report](FEASIBILITY.md).

## The idea in one paragraph

A visitor gives a date, a time and a place. Their own phone works out the chart and explains it, with the reason under every line, free. That earns trust. Some of them then want a person, and book an hour with the Jyotishi. Each reading teaches us a rule. The rule goes into the engine under his name, and the next chart is read better. That loop is the business.

## Where it stands today

**Working and checked**
- **The engine.** Works in any browser, needs no server, has no borrowed code. Births from 1851 to 2148.
- **The site.** Birth chart and reading, matching, panchang, a good-day finder, and a page on method and limits. Phone and desktop, dark and light. Birth details stay on the device.
- **The proof.** Compared with two other programs, and with 20,000 random births to learn how common each yoga is.

**Not done:** his review of the wording, booking, payment, paid reports, Hindi, AI. Nothing is on the public internet.

## The stages

People first, code second. Weeks count from the day he says yes. A “session” is one sitting of work with me. Expect about 8 hours a week from you.

### 0. Ten readings by hand (weeks 1 to 3) — no new code
- You check him: how he is on video, five past clients, what he earns, other contracts.
- Ask thirty people to pay for an hour: friends of friends, families abroad, a few of his past clients. Write down who says no, and at what price. Quote ₹2,999 in India; quote $99 to half of those abroad and $59 to the rest. ($149 waits for the live site.)
- **Taking the money.** In India, UPI. From abroad, a relative in India can pay by UPI, or use PayPal once we have read its rules; Indian card gateways want a registered business and a live site first. Nobody in New York, Europe or the United Kingdom yet.
- **He keeps all of it.** These ten are a test, not a sale.
- He reads from the software he trusts. You send him our chart as a PDF and he marks where the two differ. We learn what clients ask.
- **Go on if** ten of the thirty pay, five of those were not his clients before, six would pay again, and he enjoys it. **Otherwise stop;** almost nothing has been spent.

### 1. The papers, then his voice (weeks 3 to 8)
- **Before he marks a chart, both sign:** what he is paid, who owns each rule, that his name stays on it, that his own clients stay his, and that no AI speaks in his name without his written yes.
- You settle with an accountant whose name the business is in. One gateway approves in writing.
- He reads ten sample charts and marks the engine's reading of each, on [his worksheet](JYOTISHI.md).
- His corrections go in as rules with his name. “Draft” comes off the page only when he signs.
- **Done when** he would show the free reading to his own clients. *About 4 sessions.*

### 2. Open for booking (weeks 8 to 11)
- A page about him: photo, a two-minute film, limits, price.
- Booking: pick a slot in your own time zone, pay, get a confirmation. He gets one page before the call: the chart, the periods, the question.
- Afterwards, a written summary. A recording only if both agree, deleted after 30 days.
- No-shows: one free change with a day's notice, then the fee is kept. If he cancels, the client chooses a full refund or a new slot with a free half hour.
- The site goes live on its own domain. **The clock for the stop rules starts here.**
- *About 6 sessions.*

### 3. Written reports (months 5 to 6), only if day 90 passed
- Life report, matching report, the year ahead. Made by the engine on our server, with his best rules, as a well-set PDF.
- Birth-time check: give five dated events and see which nearby times fit, and how strong or weak the fit is.
- **Done when** 20 are sold and fewer than 1 in 20 ask for money back. *About 6 sessions.*

### 4. Reach (months 9 to 12), only if day 180 passed
- Hindi, then one more language chosen from who visits.
- Pages people search for: each nakshatra, each yoga with its true rarity, festival dates by city.
- A short weekly film of him explaining one idea. His face is the marketing.
- **Done when** half of new clients are strangers. *About 8 sessions.*

### 5. Beyond one man (the second year), only if his diary is full
- A second astrologer trained on the same rules, or a paid desk for astrologers, whichever customers asked for.
- The AI helper, below.

**This week:** talk to him, list thirty people to ask, write to one payment gateway, and book an hour with an accountant.

## The AI helper, when it comes

It answers questions such as “why does my chart say work asks for care?”

1. The engine hands it numbered facts about this chart.
2. It may only explain those facts, and must give the number for every claim.
3. A plain program checks each answer. A planet, sign, house, date or number that is not in the list means the answer is thrown away.
4. It does not start on death, illness, pregnancy, court cases, investments or children.
5. It is off until the visitor turns it on. It says that it is an AI, and that the chart will leave the device.

A question would send about 4,000 words of facts and get about 400 back. We will measure what that costs before offering it.

## What it costs

| Each month | |
|---|---:|
| Pages and charts, however many visitors | ₹0 |
| Booking, email and storage on Cloudflare's paid plan | about ₹465 ($5) |
| Domain, accountant, video and calendar tools | about ₹7,500 (my guess) |
| Marketing: filming, small events, showing his films to more people | ₹10,000 (my guess) |

Once: agreements, registration and policies, about ₹1,25,000 (my guess; ask for quotes). Building sessions are not priced here: about 24 across stages 1 to 4.

## How we keep it right

- `npm run verify` runs every check in under a minute: the engine against two other programs, the pages at phone and desktop size, and the money tables worked two ways.
- Every number on the site or in a report comes from the engine. None comes from AI.
- A change to a rule is a dated line in [DECISIONS.md](DECISIONS.md), with who decided it.
- Words that frighten or promise fail the tests.

How close the planets are to Swiss Ephemeris, the reference most software uses, over 240 moments: the Sun, Moon and planets to Saturn within 0.2 of an arcsecond (one part in 3,600 of a degree); Rahu and Ketu 0.3 (4.2 if you switch to the true node); Uranus, Neptune and Pluto 0.6. A birth time wrong by one second moves the ascendant by about 15. So the chart is limited by the clock in the hospital, not by us.

## Before taking the first rupee through the site

- [ ] His agreement signed, with rights and limits
- [ ] Written approval from a payment gateway
- [ ] Terms, privacy, refund and complaints pages, with your legal name and address and a named complaints officer, read by a lawyer
- [ ] What happens to a booking's data: who sees it, where it is kept, when it is deleted
- [ ] Business registration, and an accountant's note on GST, foreign receipts and tax held back from his fees
- [ ] Trademark search on the name; domain bought
- [ ] Bookings closed to New York, Europe and the United Kingdom until a lawyer and an accountant have looked, and closed for anyone under 18
- [ ] A consent line for recording
- [ ] Helpline text for a client in distress, and he knows how to use it

## Appendix: what the engine covers

Measured against Jagannatha Hora 8, the free program astrologers treat as the deepest.

| | Ours today | Jagannatha Hora | Next |
|---|---|---|---|
| Divisional charts | 23: Parashara's 16 and 7 more | 23, with variants, and custom ones | Variants he uses |
| Period systems | Vimshottari to 5 levels, Yogini, Ashtottari, Chara, and 7 conditional ones with a test for whether each applies | Dozens | Narayana, Kalachakra, others he uses |
| Yogas | 64, each with its source and how rare it is | 184 | The ones he uses, not all |
| Strength | Shadbala, ashtakavarga with reductions, vimsopaka, three kinds of avastha | Also Tajika balas | As he asks |
| Special points | Arudhas, karakas, KP cusps and sub lords, 6 special ascendants, Gulika, Mandi, 5 shadow points, 22 sahams | Also sphutas and 36 sahams | As he asks |
| Timing | Dasha and sub-dasha tied to a house, then the months when Jupiter and Saturn both touch it | Tables to search by hand | Dasha read by house and strength |
| Year chart | Muntha, and the year's small periods | Full Tajika | Year lord, Tajika yogas |
| Panchang | Five limbs, month, good and bad hours, choghadiya, hora | Same and more | Festivals by city |
| Muhurta | Seven purposes, with reasons, for any town | Search tools for experts | Ascendant for weddings |
| Matching | 36 points with exceptions, Mars in both | Yes | South Indian ten-fold test |
| Explains itself in plain words | Yes, with reasons | No | Deeper, from his rules |
| Says how sure it is | Yes | No | Birth-time check with life events |

**What a deep reader will still miss** is listed for him, in the order I would add it, on [his sheet](JYOTISHI.md#7-what-it-does-not-do-yet).

**The rule for adding:** a method goes in when he uses it in a reading, or a paying customer asks. Tables nobody reads are not depth.
