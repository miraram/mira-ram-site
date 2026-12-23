# mira-ram.com — redesign

A static site: no build step, no server code. Open it through any web server (ES modules don't load from `file://`):

    cd mira-ram-site && python3 -m http.server 8000     # then http://localhost:8000

## What's here

- `index.html` — the home page. `projects/` — the three project pages.
- `css/site.css` — every style. Colours and type are the variables at the top.
- `js/scene.js` — the 3D: the prosthetic (a ray-marched distance field) and the particle forms.
- `js/main.js` — the hero's effect ladder, the scroll choreography (`PLACE` says where the model sits per section), the skills drum.
- `js/case.js` — the project pages' header.
- `kit/` — the hero-effects kit from charles-skills (charles-hero-effects), unmodified: the effect ladder, Paper Shaders, grain.
- `vendor/three/` — three.js r170. `fonts/` — Anybody, Newsreader and Gloock (all SIL Open Font License).

## Checking the hero

`?state=0` … `?state=3` holds the hero at one step of its ladder (clean page, grainy gradient, god rays, 3D print); keys 0–3 jump between them.

## Licences to keep with the files

- `kit/vendor/paper-shaders/LICENSE` and `NOTICE` (Apache-2.0)
- `vendor/three/LICENSE` (MIT)
- `fonts/*-LICENSE` (OFL-1.1)

## The home page (three parts)

`index.html` is one long scroll, driven by `js/home.js` and styled by `css/home.css`:

1. **Quiet page**: a narrow text column (bio, projects, links).
2. **The ride** (`#ride`): a tunnel of tiles (`js/tunnel.js`, tiles drawn by `js/tiles.js`), then the portrait
   (`js/portrait.js`): a pencil sketch with a liquid blob that follows the pointer and shows the colour cartoon,
   then the stage darkens for the message and signature.
3. **Editions** (`#work`): cover, index, and seven chapters of cards, with a node graph behind (`js/graph.js`)
   and three live models in cards (`js/scene.js`).

The earlier home page is kept as `classic.html`.

### Your own photos and videos in the tunnel
Put files in `media/` and list them in `media/manifest.json`, e.g.
`{ "images": ["robot.jpg", "print.jpg"], "videos": ["auton-run.mp4"] }`. Images join the wall tiles; up to four
videos replace the animated tiles. Square crops look best.

### Portrait images
`img/sketch.jpg` (pencil drawing on white), `img/toon.jpg` (the same drawing in colour on one flat background colour)
and `img/mask.png` (white where the figure is). All three must line up exactly. The sketch and cartoon were
generated from a reference photo with an image model.

Fonts added for this page: Inter, IBM Plex Mono and Mrs Saint Delafield (all SIL Open Font License 1.1), from Fontsource.

## Home page: how the pieces work

- **Tunnel** (`js/tunnel.js`, `js/tiles.js`): one seamless grid of tiles on a cylinder. Still tiles are drawn in code to look like screenshots;
  about one in seven is a small animated interface piece (switch, slider, spinner, checklist, typing code...). Photos come from `img/tile-*.jpg`
  and `media/manifest.json`; videos listed there replace the first animated pieces.
- **Paper plane** (`#flight` in `index.html`, `drawPlane` in `js/home.js`): hovers after the tunnel. Pressing it carries the scroll on to the
  portrait page; scrolling past it does the same. The timeline is in the comment above `update()`.
- **Portrait** (`js/portrait.js`): pencil sketch plus a glass blob. The glass shows the colour cartoon over the drawing and a light-blue,
  frosted view of the big name elsewhere. `THEMES` in `js/home.js` sets the name colour and the sweater colour seen through the glass;
  `GLASS` is the tint. The first theme is the default.
- **Editions modes**: Expo mode (the page laid on a curving road over a black blueprint) is the default on wide screens with a mouse; the
  bottom-left button switches to Simple mode. Phones and reduced-motion visitors always get Simple mode. The road is built in `buildRoad()`
  and placed each frame by `drive()` in `js/home.js`; chapter colours (`data-chap`, `data-chap2`, `data-acc`) are set per chapter in `index.html`.

- `js/plane.js` — the paper plane: one sheet folded like a real dart in 3D (corners in, edges in, fold in half, wings out). `draw({ fold })` runs it either way; the first page folds into it before the tunnel, and pressing it at the end of the tunnel unfolds it into the portrait page.
