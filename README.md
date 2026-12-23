# pruthvideepam.in

Portfolio of Pruthvi Deepam L A. One 3D space, four projects you can play with. Vite and three.js, no framework.

## Run it

```
npm install
npm run dev      # local site
npm run build    # finished site goes into dist/
npm run preview  # look at the finished site
```

Needs Node 20.19+ or 22.12+.

## Where things are

| File | What it holds |
| --- | --- |
| `index.html` | All the text and links |
| `src/style.css` | Layout, type and colours |
| `src/engine.js` | Renderer, lights, floor and floor titles, shared by every scene |
| `work/*/index.html` | The four project pages, text and links |
| `src/page.css`, `src/page.js` | Look of the project pages, and their small demos |
| `src/visits.js` | Vercel Analytics, live site only |
| `src/main.js` | Scrolling, camera, dragging, clicking |
| `src/scenes/route.js` | Shortest Path: city data, Dijkstra, the race |
| `src/scenes/notes.js` | TempNotepad: bending sheets, writing, tearing off |
| `src/scenes/queue.js` | Smart Queue |
| `src/scenes/shelf.js` | NIF Inventory |
| `src/scenes/ending.js` | Last screen, where the cord writes the word |
| `src/word.js`, `src/script.js` | The visitor's word, and the cord's handwriting |
| `public/` | Icon, share picture, robots, sitemap, 404 page, fallback pictures |

## Good to know

- **Résumé:** put `resume.pdf` in `public/`, then uncomment the two résumé links in `index.html`.
- **Visitor counts:** switch on Analytics for the project in the Vercel dashboard.
- **The visitor's word:** `src/word.js` keeps the first word of a torn-off note (up to 10 letters). The queue, shelves and ending read it from there. `src/script.js` holds the joined handwriting for the cord, from the Hershey fonts.
- **Portrait:** `src/pruthvi.webp`, a cut-out with a transparent background.
- **Share picture:** `public/share.jpg`, 1200 by 630.
- **Slow devices:** if a device stays under about 28 frames a second, the 3D is drawn with fewer pixels.
- **No 3D support:** visitors get still pictures. With JavaScript off, they get the text and links.
- **Reduced motion:** the system setting is respected.

The typeface is Host Grotesk, under the SIL Open Font License 1.1. three.js is under the MIT licence.
