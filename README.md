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
python3 -I build/tools/serve.py 5173
```

then open http://localhost:5173

## Rebuild the 3D entrance

```bash
cd build && npm ci && npm run build
```

## Put it online (Render, free static site)

`render.yaml` sets everything up: it rebuilds the 3D entrance and publishes only the `site/` folder.

1. On render.com: New > Blueprint, connect this GitHub repo, branch `main`.
2. Check the plan it shows (one static site, `muskan-yogesh-invite`) and click Deploy Blueprint.
3. The invite goes live at `https://muskan-yogesh-invite.onrender.com` (or the name Render offers if that one is taken).
   Every push to `main` updates it.

Before sending the link to guests: fill the RSVP number in `site/data.js` and set `draft: false` there (with
`draft: true` the missing details show as yellow chips).

## Not in this repo yet

The song, the door creak and the two curtain pictures are waiting for licence approval (see
`site/img/CREDITS.txt` and `.gitignore`). The page works without them: no song button, no creak, no curtains.
Render builds from this repo, so the online invite has none of them until they are committed.
