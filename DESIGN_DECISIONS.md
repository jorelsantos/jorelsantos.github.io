# Design decisions

This file is the Milestone 1 record. It lists every locked decision, design token, rejected option, and the Phase 2 plan. Later work must follow this file unless Jor-El changes a lock.

## Design system

The site uses dark mode by default.

| Token | Value | Role |
|---|---|---|
| Ground | `#000000` | Page ground and open sky |
| Card surface | `#141414` | Cards, pills, and controls |
| Hairline | `#292929` | Borders and dividers |
| Text | `#F8F8F6` | Primary type |
| Muted | `#8A8F98` | Secondary type |
| Cobalt | `#2E6BFF` | Contour ink |
| Blue | `#4A80FF` | Accent and hover |
| Light | `#7FB0FF` | Arrows, focus, and ridges |
| Aviation red | `#E43C3C` | Beacon glow |
| Gold | `#F09C30` | Warm accent |

Type:
- Sans: Inter Variable
- Mono: Geist Mono

## Locked hero copy

- Eyebrow: `PRODUCT & GROWTH · ANN ARBOR`
- Headline: `I build practical AI<br> that pushes creative<br> minds forward.`
- CTA: `View my work ↓`

Keep the three headline lines. Keep desktop and mobile clearance so the headline does not overlap Willis Tower.

## Locked v16 hero visuals and motion

- Plate: unified semi-realistic banknote Chicago skyline in `assets/hero/v17-skyline-4k.webp`.
- Crop: Willis Tower sits at 40 percent.
- Sky contours: 5.5 px banknote sky contours at 8.5 px/s and 50 percent opacity.
- Contour clip: pixel-accurate 1,920 px rooftop silhouette mask.
- Beacons: building-synced red aviation beacons.
- Ground: Rolling Hills. One continuous contour field runs from the tight Palmisano crest into Selected Work. Line spacing opens from the crest spacing to 13 CSS px over the first 390 px, then holds. Field alpha is `0.30 * 0.85` on accent lines and `0.055` less on fine lines, with no mid-page drop. The field fades to black before Photography. Lines ripple in place with two-layer motion and gentle scroll parallax. `prefers-reduced-motion` shows a still frame. There is no light sweep or crest sheen.
- Interactions: Reading Curve and Category Ink. Motion rules, tunables, isolation queries, and proof paths live in `MOTION.md`. Scrolling leaves the skyline stage untransformed.

## Locked Selected Work structure

Jor-El approved layout C, Project list, on 2026-12-30. It is the default Selected Work layout. No `?layout` query is required.

- `Featured` shows three compact cards on desktop, with no descriptions: `Data TA`, `MISO ML Forecast`, `FRIENDS Fall Break`.
- On 2026-12-30 the Featured project formerly titled `SOS:BIO (Data TA)` was renamed to `Data TA`. SOS:BIO is the research group, not the project name. Internal ids, CSS class names, and asset paths stay unchanged.
- `Additional Work` shows full-width stacked rows with descriptions, in this order: `Spiffy`, `Vinland`, `Know Ball`, `Noiseful`. No dates.
- Filter tabs stay: `All` · `Products` · `Experiments` · `Stories`. They hide and show cards in both groups. If a group has no matching projects, its title hides too.
- There is no project count beside the tabs, and no count next to `Featured` or `Additional Work`.
- Each project except FRIENDS Fall Break has a `View project` button. It opens a dialog with the project title, description, and any status note. Close and Escape dismiss the dialog. Focus returns to the button.
- FRIENDS Fall Break `View project` opens the full-page write-up. Jor-El approved variation B on 2026-12-31. No `?writeup` query is required. The shareable URL is `#friends-fall-break`. That hash fits this static GitHub Pages site: one `index.html`, existing hash navigation, no rewrite rule, and a direct open still shows the write-up. Back and the browser back button return to Selected Work at the FRIENDS card. The video uses the committed 720p file, poster, native controls, `preload="none"`, and `playsinline`. There is no autoplay.
- Reel 2 Meal and the Metro Manila project card are not in Selected Work. Photography, its gallery, and About stay as they were.
- Full-color Photography gallery band below Selected Work.

## Design review, 2026-12-29

Jor-El approved these fixes on top of the locked Milestone 1 layout.

- Nav is `Work`, `About`, and `Email`. Resume stays hidden until he provides one. There are no disabled nav items.
- About sits between Photography and the footer. It uses his live-site bio, with linked email and LinkedIn. The footer email stays.
- Spiffy copy is `Built in 48 hours at Grokathon: an Ann Arbor cleanup service with customer intake, a live tracker, an ops board, and Grok-powered dispatch. I designed the user flows for both customers and the business.`
- Every project screenshot opens in the image viewer by click, tap, or keyboard. Layered card layouts stay unchanged. The viewer has a visible Close button and returns focus to the opener.
- Left and Right arrows move focus between filter tabs. Enter or Space selects. Category Ink previews stay separate from selection. The later layout C change removed the project count.
- Project links are short underlined labels: Live demo, GitHub, and Play. URLs stay the same. Phone tap height is about 44 px.
- The Metro Manila card links to Photography. Gallery order is 02, 01, then 03 to 09.
- The back-to-top arrow sits in the footer. The gap above Photography is shorter, and the ground stays fully black before that band.

## Locked project card style

Variant C, Layered Multi-Screen System, is locked.

- Stack 2 to 3 real screens at clean flat depth.
- Use 1 px borders and soft shadows.
- Place the stack on a `#141414` stage.
- Use a single clean frame for film or photo stories.

## Rejected options

Do not reopen these unless Jor-El asks.

- Military tracker radar and reticles
- Ground B treeline mist and warm base lights
- Ground A crest drawn apart from the Selected Work field
- Rolling Hills mockup options Current, Switchbacks, Islands, Long Swell, Ravines, and Eddies
- Scan beam
- HUD pings
- Cursor HUD
- v7 floating-island framing
- Invented buildings
- "School" category label
- Generic icon cards
- Park View zoom

## Pinned future idea

A subtle Michigan block M hidden in background contours. This is not built yet.

## Phase 2 next steps

1. Capture real clean assets for each project.
2. Finalize the project shortlist.

Phase 2 cards now use the committed webp files under `assets/cards/`. Data TA and Noiseful stay honest pending slots until those captures land. Use the word Example for unknown text. Do not invent metrics, quotes, or personal health data. Do not rewrite Jor-El's copy.
