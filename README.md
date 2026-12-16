# Kamela — behavioral psychology practice site

A static site for Kamela’s independent private practice in Philadelphia. It offers outpatient behavioral therapy — mental health, substance use counseling, family support for adults, trauma-informed care, and coordination with other providers — as a private practice with one dedicated therapist. It is not part of the City of Philadelphia, DBHIDS, or Community Behavioral Health, and it does not claim inpatient, residential, medication, or 24-hour crisis services.

Nothing here is a real biography, license, fee, address, or client review. Bracketed text and the sample testimonials are placeholders.

## Run it locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

```bash
npm test          # scheduling rules
npm run build     # writes dist/
npm run preview   # serves dist/ at http://localhost:4173
```

Host the contents of `dist/` on any static host (Netlify, Cloudflare Pages, GitHub Pages, S3). The default Vite `base` is `/`, which is right for a custom domain or a host that serves the site at the domain root. For a GitHub project site at `/Ka-thera/`, set `base: "/Ka-thera/"` in `vite.config.js` before building.

## Photographs

All images live in `assets/images/`. Replace a file by saving over it with the **same filename**, including the extension. Then update the `alt` text in `index.html` (search for the filename). Remove the “photograph to be added” captions once a real photo is in place.

| File | Used for |
| --- | --- |
| `assets/images/kamela-portrait.jpg` | Hero portrait. A vertical photo, about 4:5, works best. |
| `assets/images/studio-interior.jpg` | About section. The office, or another still photograph. |
| `assets/images/olive-branch.jpg` | Small decorative image in the approach section. Replace or leave it. |
| `assets/images/og-card.jpg` | Social sharing image, 1200×630. |
| `assets/images/apple-touch.jpg` | Home-screen icon. |
| `assets/images/favicon.svg` | Browser tab icon. |

`og:image` stays a root-relative path until you set `url` in `src/config/site.js`. After that, the page points social tags at the absolute image URL.

## Placeholder fields to fill in

Edit `src/config/site.js`. The page copies these into the about facts, FAQ, contact block, and footer. The same words are also written in `index.html` as a fallback if JavaScript does not run — update both if you change a phrase, or at least `site.js` for the normal site.

| Field | Current placeholder |
| --- | --- |
| `name` | Kamela (add a surname here if you want it in the header, title, and footer) |
| `license` | `[Pennsylvania license type and number]` |
| `cityLine` | `Philadelphia, PA` |
| `regionServed` | In person in Philadelphia and virtual — confirm the Pennsylvania license covers this |
| `languages` | `[Languages]` |
| `address` | `[Philadelphia street address, or city only]` — many therapists list only a city until someone is booked |
| `phoneDisplay` | `[Phone number]` |
| `email` | `[email@example.com]` |
| `feeIndividual` | `[Individual session fee]` |
| `feeDue` | `[When payment is due]` |
| `insurance` | `[Private pay, out of network, or enrolled with Medicaid / Community Behavioral Health — replace this sentence.]` |
| `cancellation` | `[Cancellation policy — …]` |
| `sessionLength` | `50 minutes` (keep this aligned with the session types below) |
| `virtualPlatform` | `[HIPAA-ready video platform]` |
| `url` | empty. Set the full origin, such as `https://example.com`, when the domain exists. Canonical, Open Graph, and structured data are added only after this is set and the email and phone are no longer placeholders. |

Also in `index.html`, before publishing:

- Replace the **placeholder biography** (the note and the stand-in paragraph in About).
- Delete the “Photograph to be added” and “Office photograph to be added” captions, and write real `alt` text.
- Remove any **service** you do not actually offer. There is an HTML comment above the methods list.
- Replace or delete **Sample testimonials**. They are marked on the page and wrapped in `data-nosnippet`. Do not publish invented reviews.
- Sentences that say “Kamela” by first name are in `index.html` if the public name should read differently.

Do not invent degrees, license numbers, or reviews. The site does not claim a specific license type.

## Availability

All opening hours, closures, and session types are in `src/config/availability.js`.

- `weeklyHours`: keys `0` (Sunday) through `6` (Saturday). Values are start times, `"HH:MM"`, 24-hour. `[]` means closed.
- `blockedDates`: `"YYYY-MM-DD"` with no openings.
- `dateOverrides`: a date mapped to its own list. An override replaces that day’s weekly hours. `[]` closes a day that would otherwise be open.
- `leadTimeHours`: how far ahead a slot must be. `24` means nothing in the next day is offered.
- `bookingWindowDays`: how far into the future people can request.
- `timezone`: `America/New_York` for Philadelphia. Change it only if the practice clock should differ.
- `timezoneLabel`: `Eastern Time`.
- `sessionTypes`: the choices on the form. Space the weekly slots far enough apart for the longest session. The 15-minute consultation uses the same grid so that hour is not double-booked.

This calendar is the practice’s front door, not a confirmed hold. Copy on the page says a request is not an appointment until you reply.

## How requests are delivered

`src/config/site.js` → `booking`:

- `delivery: "local"` (the default) stores the request in **this browser only** (`localStorage` key `kamela.bookingRequests.v1`) and says so, before submit and again on the confirmation. Nothing is emailed. Use this while you are building the site. Do not launch it this way if you expect requests to reach you.
- `delivery: "endpoint"` POSTs JSON to `booking.endpoint`. On a 2xx response the confirmation says the request was sent. The body is:

```json
{
  "id": "KM-7K2Q",
  "createdAt": "2026-12-16T15:00:00.000Z",
  "sessionTypeId": "consult",
  "sessionTypeName": "Free 15-minute consultation",
  "date": "2026-12-17",
  "time": "09:00",
  "timezone": "America/Chicago",
  "name": "Ada Lovelace",
  "email": "ada@example.com",
  "phone": "555-0100",
  "notes": ""
}
```

There is no health-history field. `notes` is optional and the form asks people not to include symptoms or history. Treat whatever arrives as sensitive anyway: store it privately, and do not drop it into a shared calendar description.

The submit function is `submitBookingRequest` in `src/booking/submit.js`. Slot math is in `src/booking/slots.js`, with no dependency on the page, so a later backend can reuse it.

A local request also blocks that slot in the same browser. It does **not** block the slot for anyone else. A real endpoint should be what decides which times are still open.

## Swapping in a real scheduler

### Calendly

1. Create event types that match `sessionTypes` (consultation, individual virtual, individual in person, relationship — or fewer).
2. In `src/config/site.js`, set `scheduler.mode` to `"calendly"`, `scheduler.externalUrl` to your link, and `scheduler.embed` to `true` or `false`.
3. The on-site calendar is replaced by a button and, if `embed` is true, an iframe. Calendly then owns availability, reminders, and confirmation.
4. Turn off intake questions that ask about symptoms. A therapy site should not collect health details in a scheduling form.

### Cal.com

Same steps, with `scheduler.mode` set to `"calcom"` and `externalUrl` set to your Cal.com link. `embed: true` iframes it.

### Any other link

Set `scheduler.mode` to `"link"` and `externalUrl` to the page (a Google appointment schedule, for example). Embed is only used for Calendly and Cal.com.

### Google Calendar, keeping this calendar

Keep `scheduler.mode` as `"builtin"`. Point `booking.delivery` at `"endpoint"` and `booking.endpoint` at a small server function you control (Cloudflare Workers, Netlify Functions, or similar).

That function should:

1. Ignore browser-supplied secrets. Keep the Google service account or OAuth refresh token in the host’s secret store, never in this repository.
2. Validate the JSON above (required name, email, phone, date, time, session type; notes optional and short).
3. Create a **tentative** event on the practice calendar, titled as a request, not as a confirmed session.
4. Avoid copying `notes` into an event description that other people or tools can see.
5. Return HTTP 200 and `{ "ok": true, "id": "KM-…" }`. The page shows an error if the response is not OK, and it does not pretend the request was sent.

Confirm the time yourself, then write to the person. The static site cannot send mail on its own.

## Privacy

The booking form asks for name, email, phone, and optional scheduling notes. It does not ask about symptoms, diagnoses, or history. There is no analytics script. Fonts are self-hosted (Cormorant Garamond and Outfit via `@fontsource`) so the page does not call Google Fonts.

The footer tells people in crisis to call or text **988** in the United States, or **911**. This practice is not an emergency service.
