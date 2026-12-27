# Tech Pack

A tech pack maker for clothing: to-scale flat sketch, size chart with grading, stitching, materials, art placement, and a printable factory sheet. Static site, no server. Packs are stored in the browser.

- `index.html`, `css/`, `js/`: the app
- `data/blanks.js`: brand blank size charts, built from `data/src/*.json` by `tools/build_blanks.py`

Size charts in `data/src` are the brands' or distributors' published numbers with their source links. Anything the app marks ESTIMATE is not a brand number.
