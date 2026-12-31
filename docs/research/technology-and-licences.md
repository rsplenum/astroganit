# Technology, licences, rival depth, validity

Collected 31 December 2026 by reading the pages listed. Quotes are the pages' own words. PRIMARY = the source itself, PRESS = reporting, REPORT-MILL = an estimate sold or published by a research or tools firm, BLOG = secondary. Lines marked snippet or [S] were seen only in search results and must be opened before anyone relies on them.

All pages were accessed 2026-12-31; "n.d." means no page date seen. Saved text is in (session folder, not kept) Marks: P = PRIMARY, PR = PRESS, B = BLOG/third party. No git repository was touched.

**1. Ephemerides and licences**
- "Swiss Ephemeris 3, released on 4 December 2026, is based on the JPL ephemeris DE441"; SE2 "receives only security fixes." https://www.astro.com/swisseph/swephinfo_e.htm n.d. P
- Dual licence: "must choose ... before they distribute software ... and before any public service using their software is activated." AGPL carries "the obligation to place their whole software project under the AGPL or a compatible license." Same page. P
- Professional: "costs CHF 700, is valid for 6 years and covers an unlimited number of their projects." Same page; price list "700.00 CHF" https://www.astro.com/swisseph/swephprice_e.htm n.d. P
- Contract covers server use ("The software runs on a server ... End users ... connect"), but "If the licensee provides API services to third parties ... this third party needs to purchase their own Swiss Ephemeris license". https://www.astro.com/swisseph/secont_e_2612.pdf, edition Sept 2026, update 2026-12-20. P
- Contract: "It is likely that from 2030 or earlier an annual subscription model at comparable cost will be offered". Same PDF. P
- Official WASM: "a website that runs swe3wasm in the browser distributes it." https://www.astro.com/swisseph/bindings/wasm/ n.d. P
- swe3wasm 3.2.0 (2026-12-18): AGPL or Professional; "`wasm/swe3.wasm` (5.4 MB)"; "For 1200 - 2400 no files are needed." https://raw.githubusercontent.com/aloistr/swe3wasm/master/README.md , https://registry.npmjs.org/swe3wasm P
- Accuracy: compressed files deviate from DE441 by "only 0.04 to 0.21 milliarcseconds" on average, "largest deviation is 1.7 milliarcseconds (Moon)". swephinfo page above. P
- Third-party builds (npm, P): sweph-wasm 2.6.9 AGPL-3.0-or-later (2025-09-09); swisseph-wasm 1.1.0 AGPL-3.0-or-later (2026-12-17); sweph (Node native, not WASM) 2.10.4, and "If you own a professional license ... you may use any version of this library under `LGPL-3.0`." https://registry.npmjs.org/sweph
- DE440 covers "years 1550-2650"; DE441 "-13,200 to +17,191" and "is less accurate than DE440 for the current century". https://ssd.jpl.nasa.gov/doc/de440_de441.html (2021 paper) P
- NAIF rules: kernels "may be downloaded and used by anyone"; redistribution "permitted as long as they have not been modified"; commercial use: "No fees or licensing are required." https://naif.jpl.nasa.gov/naif/rules.html n.d. P
- Astronomy Engine: MIT; "accurate to within ±1 arcminute"; "Minified JavaScript code less than 120K". https://raw.githubusercontent.com/cosinekitty/astronomy/master/README.md and /LICENSE P. Latest npm 2.1.19 is dated 2023-12-14. README shows no ayanamsa/sidereal feature.

**2. Open-source Vedic engines** (stars and commit activity: not found, github.com is blocked here)
- PyJHora 5.0.8.5: AGPL-3.0-or-later, Python, released 2026-12-17; "almost all the features" of PVR Narasimha Rao's book and JHora 8.0; "about 10000 tests"; needs pyswisseph; 22 Indian languages. Its dasha modules, ashtakavarga, Tajaka, "36 sahams" are listed. https://pypi.org/pypi/PyJHora/json P
- PyJHora caveat: "Some yoga messages displayed in UI are not consistent with implementation"; changelog mentions "mostly AI generated yoga code". Same. P
- jyotishganit 0.1.7 (2026-10-09): MIT, Python, "NASA JPL DE421", "D1-D60", Panchanga, Shadbala; Vimshottari only, "With more under development". https://raw.githubusercontent.com/northtara/jyotishganit/main/README.md P
- VedAstro: MIT, .NET core; "200+ astrology calculation endpoints"; uses Swiss Ephemeris in its API output; Python wrapper 1.23.36 (2026-12-12). https://raw.githubusercontent.com/VedAstro/VedAstro/master/README.md , /LICENSE.md P
- Maitreya: "GNU GPL v. 2.0 or later" https://raw.githubusercontent.com/martin-pe/maitreya8/master/COPYING ; desktop C++/wxWidgets, "Dasas..., Ashtakavarga, Shadbala, Yogas", Release 8.2 (2025-09-30). https://saravali.github.io/ P
- flatlib 0.2.3: MIT, last release 2021-04-05. https://pypi.org/pypi/flatlib/json P

**3. Depth benchmarks**
- JHora 8.0 (released 2016-01-01), https://www.vedicastrologer.org/jh/features.htm P. Items:
  - Models and charts: Drik and Surya Siddhanta; 23 vargas (D-1 to D-12 except D-9 listed as navamsa, D-16, 20, 24, 27, 30, 40, 45, 60, 81, 108, 144), several variants, D-mxn and custom D-N up to 300; nadiamsas; chalit with many house systems.
  - Points: outer planets, upagrahas, special lagnas, arudhas, sphutas, chara karakas, "Thirty six sahamas", mrityu bhaga; 7 named ayanamsas plus custom.
  - Strength: Shadbala, ishta/kashta, vimsopaka, vaiseshikamsa, avasthas, 3 Tajaka balas, BAV/sodhita/prastara ashtakavarga and sodhya pindas in all vargas; "184 different types of yogas".
  - Dashas: Vimsottari variants, Ashtottari, Kalachakra, Yogini and other conditional nakshatra dashas; many rasi dashas (Narayana, Chara, Sudasa, Drig, Shoola, Sthira, etc.); Moola, Tara, Sudarsana and others; six levels; dasha pravesh.
  - Other: transits with vedha/kakshya/search; chakras (Kalachakra, Kota, Sarvatobhadra, Kalanala, Sudarsana, Shoola, Tripataki); Tajaka, Tithi/Yoga/Nakshatra Pravesha; mundane charts and eclipses; KP to 5 sub levels and 1-249/1-1800 prasna; panchanga; 4 chart styles; 10 languages.
- Parashara's Light: natal, dasha, transit, ashtakavarga, varshaphal, prashna, muhurta, compatibility, KP, Lal Kitab, Jaimini, yogas, shadbala, bhava, vargas, ephemeris, aspects, nakshatra, panchang, reports. https://www.softwaresuggest.com/parashara-light n.d. B. Price ₹5,000 / ₹12,000 / ₹20,000 excl. GST: https://www.techjockey.com/detail/parasharas-light-commercial-edition B. Vendor site: connection reset.
- AstroSage Brihat Kundli: "250+ pages"; predictions on marriage, career, finance, health, children, property, family; "Dasha analysis for life. Varshphal for 5 years"; Rajyogas, numerology, gemstones and remedies, Sade-sati, Kaal Sarp, Mangal dosha, Bhav and Graha Phal, "KP, KCIL, Cuspal Interlinks, 4-Step, Nakshatra Nadi, Jaimini, Lal Kitab". PDF "Rs. 996" (list 1498), printed Rs. 1999. https://www.astrosage.com/offer/brihat-horoscope.asp n.d. P

**4. Astrology APIs**
- Prokerala: Free 5,000 credits/mo (5 req/min); $19 for 100,000; $49 for 350,000; $99 for 1,000,000 (shown as "51% OFF"); extra 100,000 for $49. Credits per call and endpoint count: not found. https://api.prokerala.com/pricing P
- AstrologyAPI: Indian "Starting from ₹1,500 / month"; calculator shows ₹1,000 for 10,000 calls; PDFs ₹1.5 to ₹100 per report (professional horoscope ₹60). Endpoint count: not found. https://astrologyapi.com/pricing P
- DivineAPI: "140+ endpoints"; Vedic Sampoorna $19/mo, 100K requests; Vedic Ananta $79/mo, 600K (adds KP, Yogini, muhurat, transits); 14-day trial. https://divineapi.com/pricing P
- VedAstro: free "20 requests/minute"; "Unlimited API calls for $1/month or $12/year". https://vedastro.org/API.html P
- FreeAstrologyAPI: "100+ API Endpoints" https://freeastrologyapi.com/ P. Paid price not found on vendor site; a third-party comparison says $8/mo for 50,000 requests (https://www.natalchart.ai/best-astrology-api , search snippet only) B.

**5. Hosting**
- Workers Free: "100,000 per day", "10 milliseconds of CPU time per invocation". Paid: "$5 USD per month", 10M requests then $0.30/M, 30M CPU-ms then $0.02/M; up to 5 min CPU. "Requests to static assets are free and unlimited." No egress charge. https://developers.cloudflare.com/workers/platform/pricing/ 2026-12-21 P
- Limits: Worker size 64 MiB uncompressed on both plans, 128 MB memory, 1 s startup; 20,000 (Free) / 100,000 (Paid) asset files, 25 MiB each. https://developers.cloudflare.com/workers/platform/limits/ 2026-12-22 P
- D1: Free 5M rows read/day, 100K written/day, 5 GB; Paid 25B read and 50M written included, $0.75/GB-mo over 5 GB (2026-10-30). R2: $0.0185/GB-mo, 10 GB free, egress free (2026-12-30). KV: Free 100K reads/day, 1K writes/day (2026-11-24). https://developers.cloudflare.com/{d1/platform,r2,kv/platform}/pricing/ P
- Durable Objects: 1M requests/mo included on Paid, +$0.15/M (2026-12-30). Queues: 1M operations/mo, +$0.40/M (2026-10-30). .../durable-objects/platform/pricing/ , .../queues/platform/pricing/ P
- Email: Sending is "Beta"; Free sends only to verified addresses; Paid 3,000/mo then $0.35 per 1,000. https://developers.cloudflare.com/email-service/platform/pricing/ 2026-11-24 P
- Browser Run (PDF rendering): Free 10 min/day; Paid 10 hours/mo then $0.09/hour. https://developers.cloudflare.com/browser-run/pricing/ 2026-11-20 P
- Workers AI: 10,000 Neurons/day free, then $0.011 per 1,000. .../workers-ai/platform/pricing/ 2026-12-23 P
- "The Astro Technology Company ... is joining Cloudflare." https://blog.cloudflare.com/astro-joins-cloudflare/ 2026-01-16 P
- Astro 7.0 (2026-06-22, https://astro.build/blog/astro-7/); npm latest astro 7.5.7, @astrojs/cloudflare 15.0.1 (MIT). Adapter v15 needs Astro 7.4.0 and "no longer supports deployment on Cloudflare Pages". https://docs.astro.build/en/guides/integrations-guide/cloudflare/ P
- Vercel Terms (version 2026-10-19), as quoted by a third party: "You shall only use the Services under a Hobby plan for your personal or non-commercial use"; Vercel's help article counts "running ads such as Google AdSense" as commercial. https://kelvinwang.info/en/blog/vercel-hobby-commercial-limits/ 2026-11-16 B (vercel.com/legal returned a security checkpoint)
- Vercel Pro: "$20/month Pro platform fee" with 1 seat and $20 credit; extra seats $20; Flat Rate CDN lowest tier "1 million CDN requests and 1 TB of data transfer each month". https://vercel.com/docs/plans/pro 2026-12-14 P
- Vercel usage: Hobby first 100 GB transfer; invocations $0.60/M; Active CPU "Starting at $0.128 per hour". Transfer overage is regional; a single per-GB price was not found on fetched pages. https://vercel.com/docs/pricing 2026-12-16; /docs/limits/fair-use-guidelines 2026-12-15 P

**6. Geo and time**
- GeoNames: "Creative Commons Attribution 4.0"; allCountries.zip 403M; cities500 13M (~185,000 places); cities1000 11M (~130,000). https://download.geonames.org/export/dump/ 2026-12-31 P
- tz Asia/Kolkata: LMT to 1854; HMT; Madras time to 1906; +0530 from 1906; +0630 from Oct 1941 to 15 May 1942 and Sep 1942 to 15 Oct 1945. https://raw.githubusercontent.com/eggert/tz/main/asia P
- Same file: "Shanks is our only (and dubious) source for the 1941-1945 data"; "Some municipalities retained their former time"; railway time is used for 1870-1941. P
- "The pre-1970 entries in this database cover only a tiny sliver of how clocks actually behaved"; most come from "unreliable sources, often astrology books". https://raw.githubusercontent.com/eggert/tz/main/theory.html P
- npm: geo-tz 8.1.11 MIT, about 74 MB unpacked; @photostructure/tz-lookup 11.8.0 CC0-1.0, 88 KB; tz-lookup 6.1.25 CC0 (2019). registry.npmjs.org P. The fork "trades speed and size for accuracy", about 10% mismatch with geo-tz on inhabited points (README via search, 2024 benchmark).

**7. Official standard**
- "point on the ecliptic whose true tropical longitude was 23°15′00″ as on 21 March 1956, 0 h UT", later recomputed for equinox changes. Bhatnagar abstract, https://www.cambridge.org/core/journals/symposium-international-astronomical-union/article/effect-of-the-new-equinox-definition-on-the-zeropoint-of-longitude-of-the-indian-calendar/93E5CF48518F9C350FB67FFC82E27187 P
- "23°15' 00.658"" (IAE 1985, SE default Lahiri, mode 1) versus "23°15' 00.0"" (ICRC, mode 46). SE says the value is "true, not mean". https://www.astro.com/swisseph/swisseph.htm P (Astrodienst, not the Indian government)
- Calendar Reform Committee formed 1952 (Saha chair, Lahiri secretary); PAC has published the Rashtriya Panchang "since 1879 Saka Era (1957-58 A.D.)". https://packolkata.imd.gov.in/history.php , /rp.php n.d. P

**8. LLM prices, USD per million tokens in/out**
- Claude Haiku 5.5 $0.10/$0.50 (prompts up to 100K; $0.50/$2.50 above); Haiku 4.5 $1/$5; Sonnet 5.6 $2/$10; Opus 5.6 $4/$20; Batch is 50% off. https://platform.claude.com/docs/en/about-claude/pricing n.d. P
- Gemini 3.8 Flash $0.75/$3.75 "through December 31, 2026", then $1.50/$7.50 from 2027-01-01. 3.5 Flash-Lite $0.30/$2.50; 3.1 Flash-Lite $0.25/$1.50. https://ai.google.dev/gemini-api/docs/pricing P
- Workers AI: glm-4.7-flash $0.060/$0.400; gemma-4-26b $0.100/$0.300; gpt-oss-20b $0.200/$0.300; llama-3.3-70b $0.293/$2.253. Cloudflare page above. P

**9. Validity**
- Narlikar et al. abstract: "success rate marginally less than what would be achieved by tossing a coin ... does not have any predictive power as far as academic ability is concerned." Current Science 96(5):641-643, March 2009; text copied at https://groups.google.com/g/iisc-freethinkers/c/Xh9RZ8fOdp0 B (journal PDF did not load)
- Narlikar's own account: 27 astrologers, average "17.25 hits, less than the twenty expected by chance". https://thoughtnaction.antisuperstition.org/?p=616 B
- Carlson: "Two double-blind tests were made of the thesis that astrological 'natal charts' can be used to describe accurately personality traits". https://www.nature.com/articles/318419a0 1985-12-05 P. Result: astrologers "were unable to match natal charts to their corresponding personality tests better than chance" https://en.wikipedia.org/wiki/Shawn_Carlson B. Search results show the result has been disputed (Ertel 2009; not fetched).

**Five findings that most affect the build**
1. **Licence:** a closed-source product using Swiss Ephemeris needs the CHF 700 licence before launch. It does not let third-party businesses use your API without their own licence. PyJHora is AGPL, so copying its code would bring AGPL with it (my inference; it can serve as a reference to check results against).
2. **Engine choice:** Swiss Ephemeris 3 with official WASM appeared this month (5.4 MB, no data files for 1200-2400). It fits the 64 MiB Worker limit. It is very new, so pin the version and test it. Running it in the browser counts as distribution. The MIT alternative, Astronomy Engine, is ±1 arcminute, which can matter near sign, nakshatra and dasha boundaries (my inference).
3. **Hosting:** Cloudflare Workers fits better. It is $5/mo with free static assets and owns Astro. Vercel Hobby bars commercial use including ads, so Vercel means Pro at $20/mo or more. Build for Workers, not Pages. The free tier's 10 ms CPU limit is probably too tight for report generation (untested).
4. **Birth time is the weak input:** tz data before 1970, and India in 1941-45 and local-time cities especially, is unreliable by the project's own account. Show the offset used and let the user override it. Ayanamsa variant must also be a stated setting.
5. **Claims and depth:** controlled tests do not support predictive claims, so word the product as traditional interpretation, not proven forecasting. JHora (free) and PyJHora already cover very deep calculation, so "most comprehensive" will be hard to win on calculation alone. My inference is that the advantage has to come from interpretation, the astrologer's expertise and the user experience.
