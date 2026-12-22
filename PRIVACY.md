# Privacy policy

[नेपालीमा](PRIVACY.ne.md) · On the site: https://gatialerts.com/privacy/

Last updated: 2026-12-22. If the English and Nepali texts differ, the English text is the reference. This describes the live site at https://gatialerts.com/ and the code
in this repository. A fork run by someone else must publish its own policy.

## In short

- Public pages stay open without an account. An optional account uses an email one-time link. No password is needed. There are no cookies, ads, or anything that follows you from page to page.
- Gati counts page views only as totals per page per day (see "Page totals and feedback"). Nothing about you or your device is kept with them.
- For public notices the site is static files. If you open an account, email, display name, language, followed districts, the email-alert preference, citizen reports and their photos are stored with Supabase.
- Your settings stay in your own browser.

## Account

An account is optional. Sign-in uses an email one-time link, not a password. Stored items are email, display name, language, followed districts, the email-alert preference, citizen reports and their photos. These are kept for alert preferences and report review. The data is stored with Supabase, in the Mumbai, India region. Access is limited to you and Gati moderators. Citizen reports are unverified, reviewed, never shown as official alerts, and kept and archived rather than deleted. For help or to ask for account removal, use the [contact page](https://gatialerts.com/contact/).

## Page totals and feedback

To see which pages people actually use, Gati's own Worker (on Cloudflare) counts page views. It receives only the
page's address on Gati (for example `/weather/`; an alert page is counted as "an alert page", not which one) and,
for three actions, the action's name: choosing a district, checking a road route, opening the full home page. It
keeps a total per page per day. It does not keep IP addresses, cookies, identifiers, the browser's name or the page
you came from, so the totals cannot be traced to a person. Totals are public at the Worker's `/stats` address.

If your browser sends "Do Not Track" or "Global Privacy Control", Gati does not count your visits at all.

At the foot of a page you can press Useful, Unclear or Wrong. That sends the page's address and your choice, and a
short note only if you write one. Do not put a name, phone number or email in the note; anything that looks like one
is removed before it is saved. Notes are read only by the maintainer.

## What stays on your device

The site saves your choices in the browser's local storage: language, theme, chosen district, watched places,
which notifications you have read, calendar view, regional interface language and similar preferences. A service worker keeps an offline copy
of pages and data, and of map tiles you have already looked at. The offline street map is downloaded only if you
press the button to save it. None of this is sent to Gati. Clearing site data in your browser removes it.

## Location

Location is used only when you press a button that asks for it, and only after your browser asks your permission.

- Finding your district, nearby services and your position on the map is worked out in your browser.
- The "Am I affected" check asks Open-Meteo for air quality at a point, with coordinates rounded to three
  decimals (about 100 m).
- On the report form, your position is rounded to four decimals (about 11 m) and is placed in the report only if
  you submit it.
- A live report sends your position to Gati's Worker, which keeps only a place rounded to about 100 m.

## Requests to other services

Your browser contacts these services directly, so they see your IP address as any website would:

| Service | When | What is sent |
|---|---|---|
| GitHub Pages | Every page | Standard web request. GitHub hosts the site and keeps its own server logs. |
| GitHub API | Home and Reports pages | A request for public report issues. |
| OpenStreetMap tile servers | Pages with a map | The map tiles for the area you view. |
| Open-Meteo | Weather, air quality and "Am I affected" | Coordinates of a place (see Location). |
| GDACS, EMSC, Open-Meteo Flood API, IFRC GO | Only when you open "Meanwhile, from global sources" (Sources, Rivers) or the Sources page | A standard web request for fixed places in Nepal. Nothing about you or your location. |
| Ask Gati Worker (Cloudflare) | Only when you send a question in Ask Gati | Your question text and language. |
| Report Worker (Cloudflare) | Only if you press "Send without an account" | The report you wrote, and a photo if you added one. |
| Gati Worker, live reports (Cloudflare) | Pages that show live reports, when that option is switched on, and when you send or answer one | A request for the public reports. For a report, its kind and your position. For an answer, your choice. |
| Gati Worker, page totals (Cloudflare) | Every page, unless your browser asks not to be tracked | The page's address on Gati. No identifier. |
| Gati Worker, feedback (Cloudflare) | Only if you press Useful, Unclear or Wrong | The page's address, your choice, and a note if you wrote one. |
| Supabase | When you open an account, save preferences, or send a report from an account | Account details, preferences, the report, and a photo if you added one. Region Mumbai, India. |

Fonts and the map library are served from Gati itself, not from a third party.

## Ask Gati

When you send a question, it goes to a small Cloudflare Worker that passes it, together with Gati's public alert
data, to Anthropic's API to write an answer with citations. The Worker does not store questions. It keeps short
counters keyed by IP address to limit abuse; they expire within about a day. Cloudflare and Anthropic process the
request under their own terms. Do not put personal details in a question. If the Worker is not configured, Ask
Gati answers from local data and nothing is sent.

## Citizen reports

A report sent through GitHub, or without an account, creates a **public GitHub issue**. A citizen report sent from an account goes to the review queue and does not create a public GitHub issue.

**With your GitHub account.** Your GitHub username, the text, the location and any photos you attach are public and
are handled by GitHub under its terms.

**Without an account** (offered only when the report Worker is switched on). No name or contact is taken. The
Worker removes phone numbers, emails and links from the text and rounds the location to about 11 m. Your IP address
is used only for short abuse counters that expire within about a day; it is not stored with the report or sent to
GitHub. A photo is redrawn in your browser, has its hidden data (such as GPS position) stripped, is **not published**,
and is kept for moderators for 30 days and then deleted.

- The form does not ask for a phone number or email, and none is put into the issue.
- If you write to the maintainer by email about a report, that email is used only for follow-up and then deleted.
- Moderators may coarsen a location that points at a private home, and the Reports page hides emails and phone
  numbers found in report text.
- To have a report or a detail removed, comment on the issue or write to the maintainer.

**Live reports** (the "There is a jam here" and "I can see something" buttons; only when this option is switched on)
are a third, quicker way and make no GitHub issue. You choose the kind of thing you see, and your browser sends that
and your position to Gati's Worker on Cloudflare. The report is public at once: its kind, the time and a place
rounded to about 100 m. Your exact position is used only to check that you are near that place, and is not kept. No
name, number, text or photo is taken. To stop repeat reports and double answers, the Worker keeps a short scrambled
code made from your IP address, not the address itself, and it expires within about a day. A report clears by itself
within hours.

## Messaging channels and SMS

If you follow Gati's Telegram or Viber channel, that service knows you follow it; Gati does not receive a list of
followers' details. WhatsApp and SMS alerts, where switched on, go only to numbers whose owners asked for them; the
list is kept in a private secret store and a number is removed on request.

## Push notifications

Browser push by district is built but not switched on. Nothing is sent to any server. If it is enabled later, this
policy will be updated first: it would store a push subscription and a district, and nothing else.

## Chrome extension

The Gati Chrome extension reads only four public files from the Gati site (alerts, the weather alert, roads and Kathmandu Valley rush hours). The district and language you choose, and the list of alerts already shown, stay in your own browser and are not sent anywhere. There is no account, analytics, advertising or tracking, and it does not read the other websites you visit. Notifications are off until you turn them on.

## Children, sale of data, profiling

For public use, Gati does not knowingly collect data from anyone. If you open an account, only the items listed above are kept. Gati sells nothing and does no profiling.

## Law

Gati is run by an individual in Nepal and aims to follow Nepal's Individual Privacy Act 2075 (2018) and, for
visitors from elsewhere, the principles of the EU GDPR: collect the minimum, say what happens, delete on request.

## Contact

Privacy questions and removal requests: the maintainer email on the
[contact page](https://gatialerts.com/contact/), or a GitHub issue if the matter is not private.
