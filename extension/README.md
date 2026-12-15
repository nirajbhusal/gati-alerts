# Gati for Chrome

A toolbar button for [Gati](https://gatialerts.com/): official disaster and weather alerts for Nepal, relayed with source and time.

- **Popup:** the same answer as Gati's home screen. Your district, today's date (Bikram Sambat and Gregorian) and Nepal time; one status line; any alert in force; today's cards for highways, weather and Kathmandu Valley traffic; the weather department's five days ahead in plain words; quick actions (Route check, Nepal Now, Report, Call for help) and the emergency numbers. Nepali or English. Colours: automatic (follows the computer), light or dark, changed with the button at the top.
- **Badge:** the number of active alerts that name your district, coloured by the most severe one. Checked every 15 minutes. A five-day weather bulletin that shows no warning anywhere is not counted and not notified, as on the site.
- **Notifications:** off by default. When turned on, a new alert is shown once. Nothing is shown for alerts that were already active when you installed it.

Only alerts labelled Official or Verified are shown. Gati relays agencies' notices; it does not issue warnings.

## Install from the Chrome Web Store
[Gati on the Chrome Web Store](https://chromewebstore.google.com/detail/efgiglmglpchhjbphigpndkdkgmnlgbe)

## Install without the Chrome Web Store
1. Download `assets/downloads/gati-chrome-extension.zip` from the repository and unzip it (or use this `extension/` folder directly).
2. Open `chrome://extensions`, turn on **Developer mode** (top right).
3. Press **Load unpacked** and choose the unzipped folder.

Works in Chrome, Edge, Brave and other Chromium browsers.

## Privacy
The extension reads four public files from `gatialerts.com/` (`data/alerts.json`, `data/weather.json`, `data/roads.json`, `data/traffic.json`) and nothing else. Your district, language and the list of alerts already shown stay in the browser (`chrome.storage.local`). There is no account, no analytics and no tracking.

Permissions: `alarms` (the 15-minute check), `storage` (your settings), `notifications` (only used if you turn them on), and access to the Gati site to read its data.

## Preview the popup in a tab
Open `extension/popup.html` from a local copy of the site (for example `python3 -m http.server` in the repository root, then `/extension/popup.html?lang=en&theme=dark&district=NP0436`). Outside Chrome's extension runtime the popup reads the data files beside it and keeps settings in the page.

## Publish to the Chrome Web Store
Upload `assets/downloads/gati-chrome-extension.zip` in the [developer dashboard](https://chrome.google.com/webstore/devconsole). Rebuild the zip with `python3 scripts/make_extension.py` after any change, and raise `version` in `manifest.json` first.
