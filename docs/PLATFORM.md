# The platform

2 January 2027. This replaces the paid-practice plan of 31 December. The owner's decision: free for everybody, paid for by advertisements, with a question to a real Jyotishi at about a tenth of the going rate. The website comes first and the Android app last.

## The idea

**India's almanac, exact, free, and in your own language.** A person opens it each morning to see the day. They print the year's calendar for the wall. They come back for festivals, a chart, a match, a good date. When someone has frightened them with a dosha, they check it here for nothing. If they still want a person, they ask one, for ₹49.

Four things make it worth coming to:

1. **The day is drawn, not listed.** One wheel shows your own town's day: the good hours, Rahu Kalam, the Moon as it stands, and a hand that moves.
2. **It calms.** 95 people in 100 have at least one feared dosha. We counted. No other site says so, because fear is what they sell.
3. **23 languages without machine sentences.** Outside English the pages use only names, numbers and drawings. Most names come from Wikidata, CLDR and printed almanacs; the rest Claude chose, one almanac word at a time, and a native reader should check them. Sentences appear in a language when that reader has signed.
4. **The whole craft, in the open.** An astrologer finds a workbench and a printed report that leave nothing out, with every line traced to its verse. Programs sold for this cost thousands of rupees and name no source. What is inside is counted in [COVERAGE.md](COVERAGE.md).

## How it earns

<!-- money -->
| Visits a month | Advertisements, a month | Questions answered | To him, a month | What the site might sell for |
|---|---:|---:|---:|---:|
| 1 lakh | ₹25,500 to ₹68,500 | 50 | ₹2,000 | ₹6.6 lakh to ₹17.9 lakh |
| 5 lakh | ₹1.3 lakh to ₹3.4 lakh | 250 | ₹10,000 | ₹33.1 lakh to ₹89.9 lakh |
| 20 lakh | ₹5.1 lakh to ₹13.7 lakh | 600 | ₹24,000 | ₹1.3 crore to ₹3.6 crore |
| 1 crore | ₹25.5 lakh to ₹68.5 lakh | 600 | ₹24,000 | ₹6.7 crore to ₹18.0 crore |

One question at ₹49: ₹7.47 is GST once registered, ₹1.16 is Razorpay's, and ₹40.37 is left. At 6 minutes an answer that is about ₹400 an hour for him.
<!-- /money -->

### Astrologers, who come first from 2 January 2027

₹99 buys 30 reports on the astrologer's own letterhead and cover. The nearest rival's monthly plan is listed at ₹999 before GST by [a reseller](https://www.techjockey.com/detail/astrosage-dhruv-astro-software); check it on their own page before quoting it.

<!-- pro -->
| Astrologers paying | Left each month | Visits that would earn the same by advertisements |
|---:|---:|---:|
| 100 | ₹8,000 | 0.1 to 0.3 lakh |
| 1,000 | ₹81,500 | 1.2 to 3.2 lakh |
| 5,000 | ₹4.1 lakh | 6.0 to 16 lakh |
| 20,000 | ₹16.3 lakh | 24 to 64 lakh |

One month at ₹99: ₹15.10 is GST once registered, ₹2.34 is Razorpay's, and ₹81.56 is left. A report costs us nothing to make: the astrologer's own phone or computer does the work.
<!-- /pro -->

What this says:
- **A thousand astrologers are worth more than a lakh of visitors**, and each of them shows our work to clients every week.
- **Advertisements carry the site only at scale.** Visitors from abroad are about one in seven, yet bring two thirds of the income or more.
- **The ₹49 answer is not the income.** It brings people and trust. I would give him all that is left of it, since he does the work.
- **A buyer pays for steady profit.** A typical content site sold for 2.2 times a year's profit ([Empire Flippers](https://empireflippers.com/how-to-value-a-website/), November 2026). Visitors who return each morning and a name people search for raise that. Borrowed code or copied words would sink a sale; there are none here.
- **Size for scale.** Drik Panchang had about 1.3 crore visits in November 2026, AstroSage 90 lakh ([our notes](research/global-demand-and-money.md)).

The guesses are marked in `tools/platform.mjs`. Replace them with real numbers after the first month.

## What limits it

- **Google serves advertisements in 11 of the 23 languages** ([list](https://support.google.com/adsense/answer/9727?hl=en)): English, Hindi, Bengali, Marathi, Telugu, Tamil, Gujarati, Urdu, Kannada, Malayalam and Punjabi. Its code may not be placed on the other 12. Those pages are a gift, and a reason to be talked about.
- **No advertisement beside birth details.** Google's code can read the page it runs on. The build stops if one is placed there.
- **His hours.** Twenty answers a day is the most we accept. The queue closes by itself.

## The paid question

- One question, one topic, ₹49. The answer comes by voice or in writing within 48 hours, or the money goes back by itself.
- Three questions in 30 days for one chart, then we stop selling. Worry is not a subscription.
- Refused and refunded: illness, length of life, pregnancy, lottery, share prices, court cases.
- He sees the chart, the period running, the evidence for that topic, Saturn and the day's sky on one screen, with a record button. That is why ₹49 is possible: the going rate is ₹32 to ₹34 a minute ([Topmate's survey](https://topmate.io/blog/online-astrology-consultation-in-india-per-minute-apps-or-a-booked-call)), and much of each minute goes on reading the chart.
- We ask for no name, phone or email. The answer opens with a private link and is deleted after 180 days.

## To switch it on

| What | Who | How |
|---|---|---|
| Domain | Owner | Buy it; put it on Cloudflare |
| Razorpay account | Owner | Business name, address, PAN. Razorpay publishes [a case study of an astrology platform](https://razorpay.com/case-studies/astrotalk) it serves, so the trade is not barred; get the yes in writing |
| Razorpay keys and the desk key | Owner | Five secrets, listed in `apps/web/wrangler.paid.jsonc`. Until all are set the Ask page says it is not open |
| AdSense | Owner | Apply once the site is live; then set `PUBLIC_ADSENSE_CLIENT`. Everything else follows, `ads.txt` too |
| Name, address and email on Terms and Privacy | Owner | `PUBLIC_BUSINESS`, `PUBLIC_ADDRESS`, `PUBLIC_EMAIL` |
| He signs the method and the refusals | Jyotishi | [His sheet](JYOTISHI.md) |
| A native reader for each language | Owner finds, one evening each | They check the words page and sign |

## What comes next

1. The owner tries the site on a phone and a computer.
2. Put it online, apply for AdSense, take the first real ₹49.
3. Native readers, one language at a time, starting with Hindi. Each signature opens festivals and explanations in that language.
4. The Android app, last: the same engine offline, the day as a widget, a notice at sunrise. Payments inside the app stay with the website, since Google asks for its own billing on recorded answers ([rule](https://support.google.com/googleplay/android-developer/answer/10281818?hl=en)).
