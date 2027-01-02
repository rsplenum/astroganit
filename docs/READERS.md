# How a language is kept clean when the owner cannot read it

Three locks. The first two are code and run on every check; the third is a person.

| Lock | What it does | Where |
|---|---|---|
| 1. No sentence without a name on it | Outside English, a page may hold only words found in our lists (printed almanacs, CLDR, Wikidata) or our Sanskrit names carried letter by letter. Any other word stops the build. So no machine can slip in a sentence, good or bad | `npm run slop`, rule 2 |
| 2. Phrases machines lean on | A list for English and one for Hindi. Whoever sees a new one adds a line, and it is then hunted in every page, rule and report | `packages/words/slop.json` |
| 3. Two readers and a blind reading back | See below. Only then does a sentence enter `packages/words/signed.json`, with the reader's name and the date | This page |

## The blind reading back

For the owner, who reads English and Hindi. It needs no knowledge of the language.

1. **Writer.** A person who works in the language (a pandit, a teacher, a newspaper's sub-editor) writes the line himself. He is given the meaning in Hindi, never a machine draft to mend: a mended draft keeps the machine's bones.
2. **Reader.** A second person, who has not seen the Hindi, reads the line aloud and tells the owner in Hindi what it says. The owner compares the two Hindi lines. If they differ, the line goes back.
3. **Three questions to the reader.** Would your mother say it this way? Which word would she not use? Does it sound translated? One "yes, translated" and it goes back.
4. Both names go in `signed.json`. Nobody signs his own line.

Order: Hindi first, where the owner is himself the second reader. Then the languages in which astrologers are already paying, since they are the writers.

## Where the writers come from

The astrologers. A year of letterhead reports for an evening's work on his own language, and his name on the words page if he wants it.

## What is never done

- No machine translation, even as a first draft.
- No text from another site or a modern book.
- No line that is only there to fill a page. If a table says it, the sentence goes.
