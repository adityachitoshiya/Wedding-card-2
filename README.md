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

## Not in this repo yet

The song, the door creak and the two curtain pictures are waiting for licence approval (see
`site/img/CREDITS.txt` and `.gitignore`). The page works without them: no song button, no creak, no curtains.
