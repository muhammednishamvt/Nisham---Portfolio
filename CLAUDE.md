# CLAUDE.md — Nisham portfolio

Personal portfolio for Nisham, Creative Head (brand, creative direction, growth), based in Kochi, Kerala. Audience: clients who might hire him. Feeling: bold, modern, minimal, dark-first, with micro-animations throughout.

Plain static site: HTML, CSS and vanilla JS. Smooth scroll uses Lenis 1.1.13 (MIT) from jsDelivr, pinned with an integrity hash; the site works without it. No framework, no build step, no package manager. Hosted on Vercel (team "Southery", project `nisham-portfolio`).

## Read first

- `DESIGN.md`: the design system (colour roles, type scale, spacing, shape, components, imagery rules). Every visual decision follows it.
- `assets/css/tokens.css`: the same decisions as CSS custom properties. Use token names, never raw hex, px font sizes or ad-hoc spacing.

## Structure

```
index.html            Home: greeting curtain, hero + name marquee, intro, recent work, services
work/index.html       Work: filter chips, list/grid toggle, hover preview follower
work/southery/index.html  Southery case study: title + meta, cover, numbered chapters with sticky labels, palette + type, pinned horizontal gallery, results, next link
about/index.html      About: statement, bio + portrait, approach 01–03, quick facts
contact/index.html    Contact: numbered form + contact details
404.html              Not-found page
assets/css/tokens.css     Design tokens (colour, type, spacing, radius); responsive type steps
assets/css/site.css       Layout and component styles (p-* classes)
assets/css/motion.css     Hover, reveal, curtain, menu, cursor states; reduced-motion overrides
assets/js/site.js         All behaviour (see "Motion system")
assets/js/fx.js           Second motion layer: contour field, scramble text, scroll skew, tilt, progress line
favicon.ico / favicon.png / apple-touch-icon.png   Site icon (orange N mark on black, from Nisham's LOGO.png)
vercel.json           cleanUrls, no trailing slash; CSS/JS revalidate on every load, images cache for a day
```

Each page repeats the same shared blocks: the chrome (cursor, curtain, nav, menu button, slide-in menu) at the top of `<body>` and the footer at the bottom. **When you change the nav, menu or footer, change it in all five HTML files.** Grep for `class="p-chrome"` / `class="p-footer"`.

## Conventions

- Class prefix `p-` for everything. Component classes are flat (`p-work-row`, `p-work-title`), not BEM.
- Behaviour hooks are `data-*` attributes, not classes:
  - `data-reveal` fades and lifts in on scroll; `data-split` is a word-by-word heading reveal; `data-clip` is an image clip-reveal.
  - `data-magnetic` makes an element lean toward the cursor; `data-roll` gives text that rolls up on hover. Use it only on links whose content is plain text.
  - `data-parallax="0.1"` sets parallax strength on an image's inner layer; `data-marquee` marks the scrolling name strip.
  - `data-preview-index="n"` shows slide n of a hover preview (`.p-preview-slide` order must match). Add `data-preview-for="name"` to target a `.p-preview` with `data-preview="name"` (default is the work preview), and `data-cursor="Label"` to change the cursor circle text (default "View"). Home has one preview: the work list (landscape). Previews stay inside the viewport and below the nav. `data-preview-touch` on a trigger makes it work on touch screens too (the card shows above the finger and hides 0.9s after release); nothing uses it now that the hero photo has the focus lens.
  - `data-cat` / `data-filter` / `data-view` / `data-view-panel` drive the Work page filters and list/grid toggle.
  - `data-clock` shows the live Kochi time (IST).
  - `data-zoom` wraps the home hero for the "fly through the N" intro. The hero sits in a sticky 100vh frame inside a taller block (100vh + 200vh of scroll). Over it, `.p-zoom-cover` is black with Nisham's N mark cut out as a window (SVG mask, single-outline path traced from LOGO.png, 986×1097 units) and a thin orange outline; the portrait shows through the window, blurred exactly like the hero photo (7px, scale 1.06), so the handover to the hero is seamless. At rest the N is small (about the size of the cursor ring: 13% of the viewport height, at most 15.5% of its width). Scrolling scales the N around a point inside it (cubic ease, exponential scale) until the window fills the screen by 56% of the scroll (the photo eases from 1.35× to 1×). Then, from 58% to 93%, the full-screen photo floats into its place in the hero: its box glides and shrinks to the `.p-hero-media` frame (ease-in-out quart, a slight lift mid-flight, the hero scrim fading in), while the left column slides in from the left and the marquee rises in. Finally the cover cross-fades out (93–98%) and the real hero (blurred photo, lens, marquee) takes over. The scroll distance is 200vh. "Nisham / Creative Head, Brand & Growth" and a "Scroll" hint sit on the cover and fade in the first eighth. With reduced motion, or without JS, there is no cover and no pinning: the hero shows as normal.
  - `data-lens` on `.p-hero-media` is the focus lens: a sharp copy of the photo (`.p-lens-img`, same `srcset`) sits over the blurred one and is clipped to a circle that follows the pointer (120px radius desktop, 96 tablet, 78 phone) with a thin ivory ring (`.p-lens-ring`). Press and hold to bring the whole photo into focus. On touch screens the finger moves the lens and it closes 0.7s after release. With reduced motion it follows without easing. It replaced the old floating portrait card.
  - `data-field="1"` turns a section into a live WebGL contour field (topographic lines in `--color-border` / `--color-text-muted` that drift slowly; lines near the pointer or finger warm to `--color-primary`). The value is line strength: the home hero uses 1, the footer 0.55. It runs on phones too (Nisham asked for it back, Dec 2026). Colours are read from the tokens at runtime. Without WebGL the section just shows `--color-bg`; with reduced motion it draws one still frame.
  - `data-scramble` decodes text from random glyphs when it scrolls into view (eyebrows, meta labels, service and field numbers). Use it only on elements with plain text and no children. Put `data-scramble-host` on a parent to replay it on hover (the service blocks do this).
  - `data-skew` leans a container with scroll speed (max 3°): work list, work grid, services.
  - `data-tilt` tilts a card's `.p-card-media` toward the pointer (work grid cards).
  - `data-hscroll` on a `.p-cs-gallery` pins it and scrubs `.p-cs-track` sideways with vertical scroll (motion allowed: ≥992px with a mouse, any width on touch; it adds `.is-pinned`). Otherwise the track is a swipeable row with scroll snap.
  - `data-copy="#HEX"` copies the value on click (case-study palette swatches) and announces it in `.p-cs-hint`.
- Buttons: `p-btn-circle` (primary, orange, the one main action per screen) and `p-btn-pill` (secondary, outline). Both contain `<span class="p-fill">` / `<span class="p-fill-light">` + `<span class="p-btn-label">` for the hover wipe.
- Orange (`--color-primary`, #FF4D00) is only for actions, links, focus and the cursor. The one deliberate exception is the hero marquee separator: the inline SVG path `#p-mark` in `index.html`, a mark Nisham supplied and confirmed is his (28 Dec 2026), redrawn as vector from his JPG, in solid orange, 1.18em tall with .4em either side. It makes a half turn (180°), rests, and turns back, on its own (`p-mark-turn`, 6s loop, all screens; still under reduced motion). When its word outlines (hover, or `.is-focus` on touch) the mark becomes a 1px orange line drawing with the same .45s timing. It replaced the line-art star (`mark-star.svg`).
- The desktop cursor is Nisham's bitcoin coin (`assets/img/cursor-btc.webp`, cut to a circle from his BTC.png): 24px at rest, 44px over links and buttons, and a solid orange 96px circle with its label ("View" / "Hello") over previews. On mouse/trackpad screens (`html.p-fine`) every native cursor is hidden (`cursor: none` on everything in `motion.css`), so the coin is the only pointer; it still follows the mouse, without easing, when reduced motion is on. Touch screens keep their normal behaviour.
- Hard edges (radius 0) on images, cards and sections; pills only on buttons, chips and tags. No shadows, no gradients.
- Copy is British/Indian English ("organisation", "colour").

## Motion system (`assets/js/site.js`)

One IIFE that exits early on pages without `.p-page`. In order, it handles:
1. Marking the current nav link with `aria-current="page"`.
2. Wrapping `[data-roll]` text for the roll effect, with a duplicate hidden from screen readers.
3. Splitting `[data-split]` headings into words, keeping an `.p-sr` copy of the full sentence for screen readers.
4. An IntersectionObserver that adds `.is-in` to reveal elements.
5. The curtain. It plays the multilingual greeting on the first Home visit per session and shows the page name otherwise. It lifts by adding `html.p-loaded`, and a 4s fallback in `<head>` guarantees it lifts even if JS fails.
6. Page-leave transition: same-origin link clicks drop the curtain, then navigate.
7. The menu: open/close, focus trap, Escape closes, `inert` when closed, scrim click closes.
8. Magnetic hover, only for fine pointers with motion allowed.
9. One `requestAnimationFrame` loop for Lenis, the cursor, the preview follower, the marquee (direction follows scroll) and parallax.
10. Work filters and the list/grid toggle.
11. The contact form, which opens the visitor's mail app (see below).
12. The Kochi clock.

`assets/js/fx.js` loads after it (its own IIFE, same `RM` / fine-pointer rules) and runs the contour fields, scramble, skew, tilt, the touch layer and the `.p-progress` reading line (first child of `.p-chrome`, `--color-text` at 50%). `motion.css` also adds a site-wide film grain (`body::after`, 5% opacity, still under reduced motion), the hover outline on marquee words and the service hover (rule draws in, title nudges).

`.p-page` uses `overflow: clip` (not `hidden`) so `position: sticky` works inside pages. Keep it that way.

Nav links are marked current for their sub-pages too (`/work/southery` marks Work).

Rules: always respect `prefers-reduced-motion` (JS checks the `RM` flag; CSS has a reduce block in `motion.css`). Touch devices get no custom cursor, preview follower or magnetic lean (`html.p-fine` gates them); instead fx.js adds `html.p-touch` (no hover, motion allowed) and a touch layer: the work row, service, card, dish or next link nearest the screen's middle gets `.is-focus`, styled like its hover (dim others, lean, rule draws in, zoom; services replay their number scramble); the marquee word crossing the centre outlines; `data-tilt` cards tilt with their position as you scroll; buttons, chips and the avatar spring on press. The `data-hscroll` gallery pins on touch screens too (phones: frames 84vw wide). Keep keyboard parity: every hover effect has a `:focus-visible` twin.

## Contact form

There's no backend. On submit, `site.js` validates the form, then opens a `mailto:` to the address in `data-mailto` on `#contact-form`, with the fields as the body, and shows `.p-form-done`. To collect submissions properly, point the form at a form service (e.g. Formspree or Basin): set `action` and `method="post"`, then remove the `submit` handler in `site.js` or change it to `fetch()`.

## Real content so far

- Contact: muhammednishamvt@gmail.com and +91 87926 39660 (footer on every page, contact page, `data-mailto`).
- Footer pay button beside the contact pills on every page (`.p-btn-pay`, `data-wallet`): "International Payments", rolling to "Cryptocurrency Accepted" on hover/focus and alternating every 3.5s on touch (Nisham's wording, 29 Dec 2026). Click copies the wallet address and opens the wallet app (`bitcoin:` link). The address lives in one place, `WALLET` in `site.js`; it is empty until Nisham supplies his public receiving address, and until then a click says "Wallet address coming soon". Never put a made-up address there.
- Socials: X (https://x.com/Nisham_vt) and Reddit (https://www.reddit.com/user/Nishamvt/), opening in a new tab. Instagram is coming later; add it to the `.p-socials` lists (menu, footer, contact) on all five pages when it exists. No LinkedIn or Behance for now.
- Home: hero line, intro paragraph and the three service descriptions are real copy. The intro paragraph (28 Dec 2026) is Nisham's own story in brief: former CGI artist, learned to code, product developer, open to collaborating worldwide. The full personal story goes on the About page later.
- Home hero: split layout. Left: arrow, round avatar (`.p-avatar`) and "Digital Nomad" (Nisham's choice, 28 Dec 2026). Right: portrait photo, lightly blurred (7px, `.p-hero-media .p-cover-img`) with the focus lens over it (see `data-lens`), and top and bottom scrims (`.p-hero-media::after`) so the nav and marquee stay legible over the light snow. The marquee reads "Discover ✱ Design ✱ Direct ✱ Deploy" (each word is a `.p-marquee-item`; the separator is a `.p-marquee-sep` holding `.p-star` (an inline SVG using `#p-mark`); the set appears twice so the loop is seamless). Base speed is set in `site.js` (`mqx += dir * (1.1 + vel * 0.25)`), and scrolling still pushes it faster and flips its direction.
- Photos: `assets/img/portrait-900.webp` / `portrait-1600.webp` (3:4, used in the home hero and About portrait via `srcset`) and `avatar-256.webp` / `avatar-512.webp` (square, shown as a circle). All are cut from one source photo upscaled 4x with EDSR (OpenCV dnn_superres), with light sharpening. The source is only 736px wide, so a higher-resolution original would look better on large retina screens. Replace the files, keeping the same names and aspect ratios.

## Placeholders still to replace (all marked)

- Project names "Project Two…Six", services and years `20XX`, `href="#"` project links, and the grey numbered image blocks (`.p-card-inner`, `.p-preview-slide`). Nisham will supply the projects. Project One is now Southery (links to `/work/southery` from Home and Work).
- Southery case study (`work/southery/index.html`): keeps the portfolio's own look (dark, Clash Display headings, hard edges) and takes its content and images from Nisham's PDF "Southery: The Complete Brand Book" (Dec 2026, 44 pages): brand core, personality, pillars, positioning, voice (Vishnu's founder line, approved by Nisham), logo families, the five colours (swatches with `data-copy`), Iowan Old Style + Cabinet Grotesk, layout rules, photography, social, packaging and platforms, his role, and the closing line. Images in `assets/img/southery/` come from two sources. From Nisham's Southery design system (the originals, preferred): `dish-<name>-700/1400.webp` (the nine brand dish photos, 1400px square; chicken biriyani is the cover), and `logo-*.webp` (logo PNGs from the set, transparent margins trimmed: line/wordmark/oval/badge in gold for green grounds, swash in logo-green for ivory, line in white over the cover photo). From the brand book PDF (no originals exist): five 1920×1080 page spreads in the "In the work" gallery (website, app, menu, Instagram grid, statement posts; `.p-cs-frame-wide` = 16:9). Fonts: Cabinet Grotesk (Regular, Bold) is self-hosted from the design system in `assets/fonts/southery/` and used only on the case study. Iowan Old Style BT is a commercial Bitstream font whose embedding flag does not allow web hosting, so its file is not on the site: the typography specimen draws it as inline SVG outlines, and live serif text uses `--cs-serif` (Iowan where installed, else Palatino/Georgia). Results stay `hidden` until there are real numbers. Never pull Southery images from Drive on your own: the Drive creatives are not final posts; Nisham chooses images. A green, fully Southery-styled version (branch `southery-cs-v2`) was built and rejected by Nisham; don't revive it.

- About page: all lorem ipsum (statement, bio, "How I work" steps) and the "OPEN TO / Lorem ipsum" fact. Nisham will write the About copy himself.
- Work page heading ("Selected work, lorem ipsum…").
- When adding images, put them inside the existing inner layers (`.p-hero-media-inner`, `.p-portrait-inner`, `.p-card-inner`, `.p-preview-slide`) as `<img>` with `object-fit: cover; width: 100%; height: 100%`, so the reveal, parallax and zoom keep working. Always write real alt text.

Privacy: Nisham keeps his face hidden on purpose (curiosity, and privacy as a personal principle). The hero photo and the N intro stay blurred. The focus lens's sharp reveal is a deliberate exception he chose to keep, and the home avatar and About portrait stay sharp by his choice (Dec 2026). Don't add new sharp uses of his photo without asking.

Never invent testimonials, client logos, metrics or awards. Ask Nisham for them or leave a marked placeholder.

## Local preview

```
python3 -m http.server 8000
```
Open http://localhost:8000. Clean URLs like `/work` resolve via folder `index.html`; on Vercel `cleanUrls` handles it.

## Deploy

The project is `nisham-portfolio` on the Vercel team "Southery", a static deploy with no build command and output at the repo root.
- With the Vercel CLI: `vercel deploy --prod` from this folder.
- Or connect a Git repo to the project in the Vercel dashboard and push.

## Before shipping a change

- Bump the `?v=` value on the CSS/JS links in all five HTML files whenever CSS or JS changes, so browsers never pair new HTML with an old stylesheet.

- Check phone (390px), tablet (820px) and desktop (1440px): no horizontal scroll, nothing clipped.
- Tab through every page: visible orange focus ring, menu focus trap, Escape closes the menu.
- Turn on reduced motion: content is visible immediately, no curtain wait.
- Text contrast stays at least 4.5:1 (all token pairs in DESIGN.md are already measured).
