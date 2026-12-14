# jorelsantos.github.io

Personal portfolio. Plain HTML, CSS, and `data/works.json`. No framework and no build step.
Work on the `redesign` branch. GitHub Pages still serves `main` until the cutover.

## Add a work entry in 2 minutes

Use the GitHub web editor on the `redesign` branch.

1. Open `data/works.json`.
2. Copy one object in `entries`.
3. Paste the copy as a new object.
4. Set `id` to kebab case. Set `title`, `org`, `teaser`, `stack`, and `detail`.
5. Set `tags` to one or more of `work`, `school`, `tool`, `project`. A new tag is a change to `data/works.schema.json`.
6. Set `start` to a year (`2026`) or a year and month (`2026-01`). Set `end` to the same kind of value, or `null` for a current role.
7. If you know the month, set `startMonth` from `01` to `12`, and make `start` use that month. If you do not know the month, set `startMonth` to `Example` and leave `start` as a year.
8. For a text-only entry, set `media` to `[]` and `preview` to `{ "placeholder": "Example" }`.
9. Put the object in sort order, then commit on `redesign`.

Sort by start year, newest first. In the same year, an `Example` month comes before a known month. Known months go newest first. `Example` entries from the old page keep that page's order among themselves: Research Discovery Knowledge Graph, then Vinland. A new `Example` entry in that year comes after those, ordered by `id`. U6 renders the list in file order.

The card date is built from `start` and `end`. `2026` with `null` renders as `2026–Present`. `2026-01` with `2026-04` renders as `Jan–Apr 2026`.

`node tools/check_works.mjs` checks the file and prints the dates. `node tools/check_works.mjs --release` fails while any value is still `Example`.

## Page text

Text that is not a work entry lives in `index.html` and `css/`. Push those edits to `redesign`.

## Demo assets

Screenshots and clips live in `assets/demos/<slug>/`. List them on the matching entry in `data/works.json`. See `assets/demos/README.md` for export specs.

## TODO

- [ ] Add a `resume.pdf` to this repo and link it from the nav once you have a polished resume ready.
