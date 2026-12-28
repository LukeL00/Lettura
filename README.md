# Lettura

A reader for learning languages by reading and listening: Italian, Russian, French, Spanish, Portuguese, German, Mandarin (with pinyin) and Lithuanian.

- **Tap a word** for its meaning from an offline dictionary that knows word forms (*ringraziò* → *ringraziare*). Hold and slide to pick a phrase.
- New words are blue, words you're learning are amber (levels 1 to 3), known words are plain. When you finish a page, Lettura asks before marking the words you didn't tap as known, and you can undo it.
- **Aa** opens text size, spacing, font and theme, voices, and "words I already know" (treat the most common 500 to 5,000 as known).
- **Discover** has graded stories with a translation for every sentence, plus classic books. You can also import text, PDF, .txt and .srt.
- **Natural voices** run on the device (about 93 MB once per first language, then about 63 MB each). They're free and work offline. There isn't one for Lithuanian.
- **Listening practice**, spaced-repetition review, a daily goal and progress charts.
- **Parola link:** words you save here become Parola cards on the same phone, and words you know in Parola show as known here. Turn it off under Aa.

## Running it

A static site served by GitHub Pages from `main`. Add it to the Home Screen; it works offline once opened. Dictionaries, books and voices are kept the first time you use them.

Words and lessons are stored in the browser (IndexedDB) on that device. Use **Words → Download backup** now and then.

## Files

- `index.html`: the whole app
- `dict/<lang>.js`: dictionaries, one line per word: word, part of speech, meanings, then word forms (or pinyin). Lines are in order of how common the word is
- `library/index.js`: story texts and the book list. `library/<book>.js`: one book each
- `voice-worker.js`: the on-device voice
- After changing `dict/` or `library/`, raise `VER` in `index.html`, and the `?v=` and cache names in `sw.js`

## Sources

- Dictionaries: English Wiktionary by way of [open-dsl-dict/wiktionary-dict](https://github.com/open-dsl-dict/wiktionary-dict) (CC BY-SA 3.0), [CC-CEDICT](https://www.mdbg.net/chinese/dictionary?page=cc-cedict) (CC BY-SA 4.0) and [FreeDict](https://freedict.org) for Lithuanian (GPL). Word forms from [simplemma](https://github.com/adbar/simplemma) (MIT), word order from [FrequencyWords](https://github.com/hermitdave/FrequencyWords) (CC BY-SA 4.0). The files in `dict/` are adapted from these and stay under the same licences.
- Books: [ELTeC](https://github.com/COST-ELTeC) (CC BY 4.0) and [RusLit](https://github.com/d0rj/RusLit), all out of copyright. The short stories were written for this app.
- Voices: [Piper](https://github.com/rhasspy/piper), downloaded from Hugging Face, with ONNX Runtime and eSpeak NG.
