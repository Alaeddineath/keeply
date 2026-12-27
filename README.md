<p align="center"><img src="docs/banner.svg" alt="Keeply: never lose a warranty again" width="100%"></p>

# Keeply

A small app for the things you buy and the papers that come with them. Note a purchase in a few seconds, snap the receipt, and Keeply tells you when the last day to return it is close, how long the warranty still runs, and what to say to the shop when something breaks.

No account, no server, no tracking. Everything stays in your browser, receipt photos included, and it works offline.

## Features

- **What needs you now.** The home screen puts first what is about to close: a return window ending in the next few days, or a warranty ending soon. Then what can still be returned, what is covered, what has run out and what never had a warranty. Search, filter by room or by category.
- **Return windows and warranties.** Pick a return window (7, 14, 15 or 30 days) and a warranty (6 months to 5 years, or lifetime) in one tap. Add an extended warranty on top, and Keeply shows when the shop's warranty ends and when the extra one does.
- **Receipt photos.** Take or pick a photo of each receipt, warranty card or box label. Photos are shrunk to a sensible size and kept on your device, with a viewer to flip through them and save a copy.
- **Claim messages.** When something breaks, Keeply writes a clear message for the shop or the maker with the model, serial number, where and when you bought it, what went wrong and whether it is still covered. Write it in English, French or Arabic whatever language the app is in, then share or copy it. The claim is noted in the thing's history.
- **Repairs, claims and notes.** Keep a log for each thing: what was repaired, by whom, what it cost and whether the warranty paid. Keeply works out what each thing has really cost you, per month of use, and how much warranties have saved you.
- **Coming up.** Every return day and warranty end for the next twelve months, by month, with a chart of how many warranties end each month.
- **Stats.** How much you have bought and what is still covered, the coverage mix, spending by year and by category, and the things that needed the most repairs.
- **Let go.** When you sell, give away, throw out, lose or replace something, move it to the let-go list with the reason, and bring it back if you change your mind.
- **Category guessed as you type,** in English, French and Arabic, with brands, shops and rooms you used before suggested.
- **Calendar and spreadsheet.** Export coming dates as an `.ics` file with a reminder the day before a return closes and two weeks before a warranty ends, or everything as CSV.
- **Any currency.** Dinar, euro, dollar, pound, dirham, riyal and more, with amounts typed the way you write them: `1 500`, `1.500,50`, `2k` or with Arabic digits.
- **Undo.** Every change can be undone from the message that appears.
- **Your data, your files.** Save a full backup as JSON, receipt photos included, and restore it on another device.
- **Three languages.** English, French and Arabic, with right-to-left layout and Arabic plural forms.
- **Light and dark.** Follows your device, or pick one.
- **Offline and installable.** A service worker caches the app; add it to your home screen and it opens like an app.

Want to look around first? On the first screen, tap **Try with examples**.

## Keyboard

| Key | Action |
| --- | --- |
| N | Add something you bought |
| H | Your things (home) |
| C | Coming up |
| S | Stats |
| / | Search |
| Z | Undo |
| Esc | Close a dialog |

## Run it

It's a static site with no build step and no dependencies.

```sh
npm start          # serves on http://localhost:8000
```

Or open `index.html` directly (the offline cache needs a server).

## Tests

```sh
npm test
```

The tests cover date spans and typed amounts, checking what you enter, return and warranty end dates (extended and lifetime), coverage and status groups, sorting, search and filters, the repairs log and the cost of owning, letting go and bringing back, the coming-up timeline and monthly chart, stats, category guessing, the calendar and CSV exports, loading saved data and backups with photos, the offline cache, and that every language has every string.

## How it's built

- `core.js`: dates, money, purchases, return windows, warranties, statuses, the repairs log, the timeline and the exports, with no access to the page so it can be tested in Node. Amounts are kept in whole cents so totals never drift.
- `i18n.js`: the English, French and Arabic text.
- `app.js`: the screens, dialogs, storage and receipt photos (kept in IndexedDB).
- `sw.js`: the offline cache.

## License

MIT
