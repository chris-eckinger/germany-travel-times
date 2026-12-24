# Visitors whose first language is not English

**Decided by the lead on 24 December 2026: "Clear" stays; "Remove all" is dropped.**

Research note, 24 December 2026. The page is in English (decided). Who is left out, and does the browser's own translation help them? Nothing was built.

**In short:** about one in three people in Germany cannot hold a conversation in English. For them the browser's translation is the way in, and in a simulated translation **the page keeps working**: numbers go on changing, nothing breaks, nothing runs out of its box. One button should get a clearer word: "Clear".

## How many people

| Finding | Source | How good |
|---|---|---|
| In Germany 65% say they speak English well enough for a conversation, in the EU 47%. In 2012 it was 9 points less in Germany, 5 in the EU | [Special Eurobarometer 540, tables](https://europa.eu/eurobarometer/api/deliverable/download/file?deliverableId=92141), English, question D48 | 26,523 people in the EU, autumn 2023; they judged themselves |
| In Germany 40% use online translation at least several times a month, 60% rarely or never | the same, question QB8 | as above; any kind of translation, not only web pages |
| Visitors reach a site less when it does not offer their language. Those who know the subject then manage like native speakers, those who do not are held back | [Kralisch & Berendt 2005](https://doi.org/10.1080/13614560500402775), English | 277,809 visits and 165 people asked. **Abstract only** |
| Verbs of two words ("set up") are hard for French and German students | [Thrush 2001](https://openalex.org/W66219628), English | students of technical subjects. **Abstract only**, number of people not given there |
| Clearer rules for wording helped native and other readers to find and understand things more accurately | [Crabbe 2012](https://openalex.org/W96733201), thesis, English | instructions for electronic devices. **Abstract only** |

These are residents, not our visitors. Exchange students and people who get a link from friends probably know more English. That is my guess; the page does not track anybody.

## Does a translated page still work?

Browsers replace each piece of text by a new one. Pages that hold on to the old piece then show stale numbers or stop ([one of several developers' reports](https://dev.to/shivanshshekhar11/react-google-translate-2p7h)). So I played this on the interface branch (`8d40d256`): every text replaced as it appears, words about a third longer, as in German. Three places, three tapped spots, then "Longest trip", the other direction, Saturday, Sunday, "On average"; phone and laptop.

- In all 20 comparisons the page showed the same words and numbers as the untranslated page. The only differences were the seconds in the list of calculations.
- No script error, and nothing newly wider than its box.
- Names of places stay as they are: the interface session already marked them as not to be translated.

## What would change on the page

**"Clear" → "Remove all".** Alone on a button, "Clear" can also mean "easy to see" or "understood", for a translator as for a learner. The button's own hint already says "Remove all places". Effort: one word. Against it: it is a little wider, and next to the list most people will guess it. That a translator gets it wrong is my expectation, not tested.

**One more reason for the hours on the card.** "On average by day" can be read as "per day". "6:00–20:00" cannot. This belongs to the wording that is with the owner ([card-words.md](card-words.md)).

**No German version proposed.** One in three is a lot, but translation in the browser covers part of it, and every text would have to be kept twice. If the owner ever thinks about the language, the 65% above is the figure to start from.

## Limits

- No real translator was used. Mine answers at once and only makes words longer; a real one answers later and chooses words.
- Not tried: a page translated before it has finished loading, search results, sharing, the trials.
- Not readable for me: [Kukulska-Hulme 2000](https://doi.org/10.1016/s0953-5438(99)00025-9) on English interfaces and [Chu and others 2015](https://doi.org/10.1002/pra2.2015.145052010040) on searching in English; both sites refused.

## Searched

Web: English (languages in Europe; translated pages that break), German ("Browser automatische Übersetzung Nutzung Studie"), Chinese ("非英语母语 用户 英文界面 可用性 浏览器翻译"): no study of people using a translated page like ours. OpenAlex: by meaning, English, twice; by words ("phrasal verbs", "international English", "controlled language" with "non-native").

Script: [`translated_page.cjs`](other-languages/translated_page.cjs).
