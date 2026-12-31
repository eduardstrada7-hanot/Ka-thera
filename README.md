# Kamela — behavioral psychology practice site

A static site for Kamela’s independent private practice in Philadelphia. It offers outpatient behavioral therapy — mental health, substance use counseling, family support for adults, trauma-informed care, and coordination with other providers — as a private practice with one dedicated therapist. It is not part of the City of Philadelphia, DBHIDS, or Community Behavioral Health, and it does not claim inpatient, residential, medication, or 24-hour crisis services.

The calendar defaults to a local preview. Use sample data. No scheduling request reaches the practice until a delivery endpoint or external scheduler is connected.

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

## The 3D experience

The Vite build type-checks the application and outputs a static site. React drives the navigation, dialogs and accessible controls. The WebGL module loads separately. Its single React Three Fiber canvas composites a particle field, glass surfaces, the gallery and bloom. Smaller devices start with lower resolution and particle density and skip bloom. On slower desktops, the particle count decreases gradually without resizing the canvas or removing bloom. Motion off and reduced motion use a lightweight view without WebGL.

- Edit panel captions, descriptions, colors and chapter stops in `src/journey/story.ts`. The eight scenes correspond to the eight terrain presets in `src/journey/art.ts`.
- `World.tsx` converts scroll position into the camera path and spiral transforms. `objects.ts` constructs the glass meshes. `shaders.ts` contains the material, atmosphere, and particle shaders.
- `useJourney.ts` links Lenis to ScrollTrigger. Move with the wheel, touch, page or arrow keys. Use Home and End for the endpoints. In the gallery, select a panel or use View details. Escape returns to the same scroll position.
- Practice questions and contact controls are in `src/main.tsx`. The calendar uses the existing availability and submission modules. The default sharing image lives at `assets/images/og-card.jpg`.

## Brain and spine sculptures

The opening isolates the brain. Drag or swipe horizontally to rotate it, drag vertically with a mouse to tilt it, or hover over a marker to read its care guide. The opening draws the matte brain and its background directly in one WebGL pass, on demand. Its tissue color is anchored to the mesh. The markers fade while dragging and the gallery bloom starts only after the brain has left the scene. With the brain focused, use the arrow keys to turn and Home to reset. Each numbered marker opens a care area. The markers are navigation links with matching positions on both hemispheres, without clinical significance. Reduced motion mode presents the same options as a list.

As the panels pass each other, the gallery reveals the articulated column in `src/journey/spine.ts`. It uses four instanced meshes for the cervical, thoracic and lumbar vertebrae and the tapered base. Each joint follows the tangent of a moving curve. The scroll distance in `World.tsx` turns the column by a quarter turn per panel.

The paired hemispheres in `src/journey/cortex.ply` adapt the [FreeSurfer fsaverage5 template](https://nilearn.github.io/stable/modules/description/fsaverage5.html) distributed with Nilearn 0.14.1. The mesh uses smoothed and quantized coordinates, with shading weights derived from the original sulcal depth and local surface curvature. `brain.ts` adds a stylized cerebellum and brainstem. This is an artistic illustration. The [FreeSurfer license and attribution](public/brain-license.txt) travel with the PLY header and the static build.

## Before publishing

Confirm the services, contact details, license, fees and practice policies in `src/config/site.js` and the public wording in `src/main.tsx`, `src/journey/story.ts` and `index.html`. The interface hides incomplete contact and license fields. The delivery options are described below.

| Field | Current placeholder |
| --- | --- |
| `name` | Kamela (add a surname here if you want it in the header and title) |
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

The booking form asks for name, email, phone, and optional scheduling notes. It does not ask about symptoms, diagnoses, or history. There is no analytics script. Fonts are self-hosted (Lora, Orbitron, Space Grotesk and Space Mono via `@fontsource`) so the page does not call Google Fonts.

The FAQ and scheduling dialogs tell people in crisis to call or text **988** in the United States, or **911**. This practice is not an emergency service.
