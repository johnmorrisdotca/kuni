---
title: Disputed places
section: explanation
order: 37
description: How Kuni lists seven disputed places, what ISO and the UN say, and where Chizu draws each one.
---

## Disputed places

Why does Kuni list Crimea under Ukraine while the map shows it in Russia? Kuni uses [ISO 3166](https://www.iso.org/obp/ui/) codes for countries and subdivisions, with one extra country code for Kosovo. Chizu's default maps use Natural Earth's outlines. For these places the lines generally follow who controls the land.

Kuni's `status` describes a country entry. The value `disputed` applies to Kosovo, Western Sahara and Taiwan. A subdivision can be disputed even when its country is a UN member.

Chizu uses `disputed: true` in the region data to flag a dispute. The map shows no special symbol. A page can show the region's `disputedNote` in English or `disputedNoteJa` in Japanese beside the map.

### Kosovo

Kuni lists Kosovo separately as `XK`. ISO 3166-1 assigns Kosovo no code. `XK` is a user-assigned code, so Kuni sets `kind` to `user`.

Kosovo is neither a UN member nor an observer state. [Security Council resolution 1244](https://docs.un.org/en/S/RES/1244(1999)) set up an interim UN administration and called for substantial autonomy. Kosovo declared independence in 2008. Serbia still claims it. Many states recognise Kosovo; Serbia and others do not.

Chizu draws Kosovo separately from Serbia and sets `disputed: true` on `XK`.

### Western Sahara

Kuni lists Western Sahara separately from Morocco under the ISO 3166-1 code `EH`.

The UN has listed Western Sahara as a [Non-Self-Governing Territory](https://www.un.org/dppa/decolonization/en/nsgt/western-sahara) since 1963. Morocco administers most of the territory. The Polisario Front seeks independence for the Sahrawi people. [Morocco claims sovereignty over Western Sahara](https://digitallibrary.un.org/record/597424).

Chizu draws most of Western Sahara inside Morocco's outline. The part east of the sand wall, or berm, appears separately as `EH` with `disputed: true`. Kuni's `EH` entry refers to the whole territory.

### Palestine

Kuni calls `PS` Palestinian Territories, with the short name Palestine. It lists 16 governorates and gives Ramallah as the capital. [Palestine claims East Jerusalem as its capital](https://press.un.org/en/2025/gapal1488.doc.htm); Ramallah is the seat of the Palestinian Authority. ISO 3166-1 calls `PS` the State of Palestine.

The UN lists the State of Palestine as a [non-member observer state](https://www.un.org/en/about-us/non-member-states). Kuni records this as `un-observer`.

Chizu labels `PS` Palestine. Its 1:110 million world map shows only the West Bank. The finer world map and the map of Palestine show both the West Bank and the Gaza Strip.

[Israel does not recognise the State of Palestine](https://embassies.gov.il/nepal/en/news/no-palestinian-state-says-prime-minister-benjamin-netanyahu-21092025). Chizu does not flag `PS` as disputed.

### Taiwan

Kuni lists Taiwan as `TW` in the country list. Among China's provinces, it lists Taiwan as `CN-TW`. In Japanese, `TW` is 台湾 and `CN-TW` is 台湾省. Use `TW` to look up Taiwan's own subdivisions.

ISO 3166-1 lists `TW` as Taiwan, Province of China. ISO 3166-2 also lists `CN-TW` under China. The government in Taipei administers Taiwan. The People's Republic of China claims it. The government in Taipei says [the Republic of China (Taiwan) is a sovereign state](https://en.mofa.gov.tw/News_Content.aspx?n=1328&s=123023).

[UN General Assembly resolution 2758](https://docs.un.org/en/A/RES/2758(XXVI)) recognised the representatives of the People's Republic of China as China's sole representatives at the UN. The text does not mention Taiwan. The [UN statistics division](https://unstats.un.org/unsd/methodology/m49/) counts Taiwan as part of China.

Chizu draws Taiwan separately from China as `TW` with `disputed: true`.

### Crimea and Sevastopol

Kuni follows ISO 3166-2 and lists both under Ukraine. `UA-43` is the Autonomous Republic of Crimea and `UA-40` is Sevastopol.

Russia has controlled both since 2014. Russia says [both became part of Russia in 2014](http://en.kremlin.ru/events/president/news/20604). Ukraine says [they are its territory under Russian occupation](https://zakon.rada.gov.ua/laws/show/1207-18). [UN General Assembly resolution 68/262](https://docs.un.org/en/A/RES/68/262) affirmed Ukraine's territorial integrity within its internationally recognised borders and said the March 2014 referendum had no validity.

Chizu draws both in Russia by default. On Russia's regions map, both keep their Ukrainian codes and have `disputed: true`. The `ukr` view draws them in Ukraine and removes them from Russia's regions map.

### Northern Territories (southern Kuril Islands)

Japan claims Etorofu, Kunashiri, Shikotan and the Habomai islets. Russia administers them as part of Sakhalin. [Japan treats the four islands as part of Hokkaido](https://www.mofa.go.jp/region/europe/russia/territory/overview.html). Russia says [they became its territory as a result of the Second World War](https://mid.ru/ru/foreign_policy/news/1628006/?lang=en). Kuni lists Hokkaidō as `JP-01` and Sakhalin as `RU-SAK`. ISO 3166-2 gives the four islands no separate codes, and Kuni has no separate entries for them.

The UN has made no ruling on sovereignty over the islands. Article 9 of the [1956 Japan–Soviet Joint Declaration](https://treaties.un.org/doc/Publication/UNTS/Volume%20263/volume-263-I-3576-English.pdf) provides for the transfer of Habomai and Shikotan to Japan after a peace treaty.

Chizu draws the islands in Russia by default. The `jpn` view draws them in Japan on the finer world map and the maps of Japan and Russia. The 1:110 million world map omits them at that scale.

### Kashmir

Kuni uses the ISO 3166-2 codes for the areas India and Pakistan administer. India has Jammu and Kashmir (`IN-JK`) and Ladakh (`IN-LA`). Pakistan has Azad Kashmir (`PK-JK`) and Gilgit-Baltistan (`PK-GB`). China controls Aksai Chin, which India claims as part of Ladakh. Kuni has no separate subdivision code for Aksai Chin.

[UN Security Council resolution 47](https://docs.un.org/en/S/RES/47(1948)) called for a vote on whether Jammu and Kashmir should join India or Pakistan, subject to conditions including troop withdrawals. That vote has never taken place.

Chizu draws the Line of Control between the Indian and Pakistani parts. On India's regions map, Jammu and Kashmir and Ladakh both have `disputed: true`. It draws Aksai Chin in China, outside Ladakh.

For the map details, see [Chizu's disputed areas guide](https://johnmorrisdotca.github.io/chizu/docs/guides/disputed-areas.html).
