# Muskan & Yogesh · Wedding Invitation

A one-page wedding invitation website: "Tap to open" palace doors, a 3D royal entrance you walk through by
scrolling (Three.js + GSAP), the celebrations, the venue, RSVP on WhatsApp and a closing night scene.
Midnight navy, antique gold and ivory; built for phones first (5 to 7 inch screens, slow networks).

- `site/` is the whole website: plain static files, host it anywhere.
- Every word on the page (names, dates, venue, RSVP number, music) is in `site/data.js`.
- `build/` bundles the 3D entrance into `site/js/entrance.js` and holds the tools that made the pictures and sounds.
- Picture and sound sources: `site/img/CREDITS.txt`.

## Preview

```bash
python3 -m http.server 5173 --directory site
```

then open http://localhost:5173

## Rebuild the 3D entrance and the calendar files

```bash
cd build && npm ci && npm run build
```

The build also writes `site/cal/<event>.ics` (one per event, for "Add to calendar" on iPhones and Macs) from the days
and times in `site/data.js`; `site/when.js` works the times out for the calendar files, the Google Calendar links and
the countdown. After changing an event's time, run the build (Render runs it on every push anyway).

## Online

Live: **https://wedding-card-2-de51.onrender.com**, a free Render static site made in the dashboard (branch `main`,
build command `cd build && npm ci --include=dev && npm run build`, publish directory `site`). Every push to `main`
updates it.

Visits are counted in the Varaha Studio admin under the short name `muyo` (the tracker line at the end of
`site/index.html`). Only visits on the live link above count: if the address ever changes, add the invitation
there again with the new link, and change the two addresses in the link-preview lines at the top of
`site/index.html` (`og:url`, `og:image`).

`render.yaml` is the same setup as a Render Blueprint (New > Blueprint), for making the site again from scratch;
that makes a new address.

Before sending the link to guests: fill the RSVP number in `site/data.js` and set `draft: false` there (with
`draft: true` the missing details show as yellow chips).

## Licences

The song (a film song), the door creak and the two curtain pictures are in the repo while their permissions
are being sorted out; see `site/img/CREDITS.txt`. If one has to go, delete the file: the page works without
it (no song button, no creak, no curtains).
