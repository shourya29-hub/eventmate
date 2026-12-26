# EventMate 🎉
A dependency-free, local-first event planning toolkit for school, community and small personal events. Plan a budget, track RSVP headcounts and payments, and prepare shareable invitation text without an account or a backend.

## Get started
Install Python 3 and Node.js 20+ (Node is only needed to run tests). In this folder:

```sh
npm start
```

Open <http://127.0.0.1:8000>. Do not double-click the HTML file: JavaScript modules need an HTTP origin in most browsers. Alternatively, host the source as static files on your own trusted service. No installation of npm dependencies is required.

## Features
- Event name, venue, date, times, invitation notes and per-attendee fee (INR).
- Individual or group RSVPs, editable headcounts, received payments, and outstanding amount.
- Budget items with separate planned and paid amounts, running cash balance and planned balance.
- Copy invitation to your clipboard. Nothing is sent automatically.
- Local browser storage plus a downloadable JSON data export. Try a fictional demo, or start blank.
- Responsive layout and keyboard-operable controls.

## Calculations
Money is stored in integer paise. Expected collections include confirmed attendees only; recorded receipts are summed regardless of RSVP. Outstanding is the sum of unpaid confirmed-group balances (an overpayment in one group never hides debt from another). Planned balance = expected collections − planned costs. Cash balance = received payments − actual paid costs. Expense remaining is calculated per item and never negative. These are planning estimates, not a substitute for formal accounting.

## Data and privacy
Event data is saved in the browser's local storage for the origin where EventMate is opened, not sent to a server. It is not encrypted, synchronized, or backed up automatically. Avoid sensitive information, don't store payment card or bank details, and use only a trusted device. The JSON export contains all records; guard it accordingly. Version 0.1 provides export only, not an automated import/restore feature. Clear workspace requires confirmation. If browser storage is unavailable, work lasts only for the current session.

## Development
```sh
npm test
```
The tests cover money conversion, headcount, budget accounting, invalid stored data, and invitation rendering. Manual smoke test: start the app, load the fictional demo, edit a guest, add an expense, reload, and verify the totals persist. Open on a narrow mobile viewport to check the layout. Clipboard support varies by browser; manual copy works if the clipboard permission is unavailable.

Contributions are welcome. Before filing an issue, remove private event data and use fictional examples. Suggested next improvements: JSON restore, multiple events, CSV reports and localization.

Licensed under the MIT License. See [LICENSE](LICENSE).
