# Kentwell-kilowott-prototypes

Website redesign research and prototypes for Kentwell Hall (https://www.kentwell.co.uk/).

## Contents

- `docs/01-research-verification.md`: research report cross-checked against the live site (17 Dec 2026)
- `site/`: scroll-film homepage prototype (static HTML, CSS and JS)

## Run the prototype

```bash
cd site && python3 -m http.server 8080
```

Then open http://localhost:8080. It must be served over HTTP (not opened as a file) because the film is preloaded with `fetch`.

## How it works

- One fixed film (`assets/video/kentwell-desktop.mp4`, 1920x1080, keyframe every 12 frames for smooth scrubbing; a 1280px version for phones) plays behind the whole page. Scroll position sets the playhead.
- Each film section owns a slice of the film via `data-v="start,end"` (seconds): gates and Avenue (hero), west front (The House), moat aerial (The Estate), Pied Piper topiary (Gardens), Temple rose garden (Living History), rising aerial (finale). Content sections hold a frame behind a frosted cream veil (`data-veil`).
- Light glass UI in Kentwell's palette: brick `#A74D4A` and oxblood `#3A0E0E` on warm cream.
- Fonts: Cormorant Garamond and Manrope (open licence) stand in for Kentwell's Adobe fonts, Ivy Presto Display and Degular.
- Libraries: GSAP + ScrollTrigger, Lenis (vendored in `assets/vendor`).
- Respects `prefers-reduced-motion` (no scrubbing or smooth scroll).

## Content notes

- Photography is Kentwell's own, taken from kentwell.co.uk for pitch purposes. Originals and permission should be confirmed with Kentwell before any public use.
- Facts, prices and dates come from kentwell.co.uk (Dec 2026). Event months follow the 2026 programme; only the 2027 schools dates are confirmed.
- Forms are front-end only. Booking links go to Kentwell's existing pages and Beyonk.
