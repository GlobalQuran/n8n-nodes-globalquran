# n8n-nodes-globalquran

This is an n8n community node. It lets you use [Global Quran](https://globalquran.com) in your n8n workflows.

Global Quran serves the Quran text in Arabic with about 95 translations in 41 languages, tafsir and transliteration editions, and audio recitations by nearly 200 reciters. You can read an ayah, a surah, a page of the Madinah mushaf or a juz in several editions side by side, and get the audio file of a recitation.

The node works without an API key and can be used as a tool by n8n AI agents.

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/sustainable-use-license/) workflow automation platform.

[Installation](#installation) ·
[Operations](#operations) ·
[Credentials](#credentials) ·
[Compatibility](#compatibility) ·
[Usage](#usage) ·
[Example workflows](#example-workflows) ·
[Resources](#resources) ·
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-globalquran`.

## Operations

| Resource | Operation | What it returns |
| --- | --- | --- |
| Ayah | Get | One ayah (`2:255` or a global number from 1 to 6236) in one or more editions |
| Surah | Get | A surah (1 to 114), or a range of its ayahs, in one or more editions |
| Surah | Get Many | The 114 surahs with Arabic and English names, number of ayahs, juz and Meccan or Medinan revelation |
| Page | Get | One page (1 to 604) of the standard Madinah mushaf in one or more editions |
| Juz | Get | One juz (1 to 30) in one or more editions |
| Edition | Get Many | The text editions you can request (Arabic texts, translations, tafsir, transliterations), filtered by language and type |
| Reciter | Get Many | The reciters and their recordings (verse by verse or whole surah, mp3 or ogg), filtered by language, name or kind of recording |
| Reciter | Get Audio URL | The audio file address for a whole surah or for one ayah by a reciter |

Verses come in reading order, each with its reference (`2:255`), surah, ayah, global number and one text per edition:

```json
{
  "reference": "1:1",
  "surah": 1,
  "ayah": 1,
  "number": 1,
  "texts": {
    "quran-simple": "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
    "en.sahih": "In the name of Allah, the Entirely Merciful, the Especially Merciful."
  }
}
```

Surah, page and juz have the option **One Item per Ayah**.

## Credentials

An API key is optional today. A key gives you your own rate limit and lets Global Quran keep the service free.

1. Get a free key at <https://docs.globalquran.com/keys>.
2. In n8n, create a **Global Quran API** credential and paste the key. n8n tests it against `https://api.globalquran.com/v1/key/check`.
3. Select the credential on the Global Quran node. The key is sent in the `X-API-Key` header.

Leave the credential empty to use the node without a key.

## Compatibility

Built with the n8n node CLI (`@n8n/node-cli`) for n8n 1.x and 2.x on Node.js 20 and later. It has no runtime dependencies.

## Usage

- **Editions**: pick them from the list, or give IDs with an expression, comma-separated (`quran-simple,en.sahih`). The default is the Arabic text (`quran-simple`) with Sahih International (`en.sahih`). Use Edition > Get Many to find others, for example `ur.jalandhry` or `fr.hamidullah`.
- **Juz** answers are long (a juz has up to several hundred ayahs), so ask for one or two editions.
- **Audio**: Get Audio URL with an Ayah Number needs a reciter with verse-by-verse recordings. Without an Ayah Number you get the whole surah; for reciters that only have verse-by-verse recordings, the surah comes as a playlist (`urls`, one file per ayah).
- **AI agents**: add the node as a tool of an AI Agent node, so the model can look up verses ("What does 2:255 say in English?") and recitations.

## Example workflows

**Verse of the day.** Schedule Trigger (every day at 7:00) → Code node that picks a random number from 1 to 6236 → Global Quran (Ayah > Get, Reference `{{ $json.number }}`, editions `quran-simple` and `en.sahih`) → Telegram, Slack or Email node with:

```
{{ $json.texts['quran-simple'] }}

{{ $json.texts['en.sahih'] }} ({{ $json.reference }})
```

**Surah with audio.** Manual Trigger → Global Quran (Surah > Get, Surah Number `36`, option One Item per Ayah) and Global Quran (Reciter > Get Audio URL, Reciter `ar.alafasy`, Surah Number `36`) → your app, site or sheet.

**Translations to a sheet.** Manual Trigger → Global Quran (Edition > Get Many, filter Language Code `en`) → Google Sheets.

**AI assistant.** Chat Trigger → AI Agent with the Global Quran node as a tool.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Global Quran API documentation](https://docs.globalquran.com)
- [Free API keys](https://docs.globalquran.com/keys)

## Version history

### 0.1.0

First release: ayah, surah, page and juz in any editions; surah, edition and reciter lists; recitation audio URLs; optional API key; usable as an AI agent tool.

## License

[MIT](LICENSE)
