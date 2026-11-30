---
name: MyPDF Tools
version: 1
description: Design identity for MyPDF Tools — free PDF tools that run entirely in the visitor's browser.

colors:
  brand: "#D81B60"        # primary pink — actions, accents, the M of the monogram
  brand-deep: "#C2185B"   # hover/pressed state of brand
  brand-ink: "#AD1457"    # brand text on tinted grounds
  brand-tint: "#FCE4EC"   # icon tiles, soft fills, progress track
  violet: "#5E35B1"       # secondary — Pro/premium signals, the Y of the monogram
  violet-deep: "#4527A0"  # violet hover/pressed
  violet-tint: "#EDE7F6"  # premium gate icon ground
  ink: "#2A1E26"          # headings and body text — warm plum-black
  ink-soft: "#6D5A66"     # secondary text
  paper: "#FFFFFF"        # every public background — full white, always
  line: "#E9DEE4"         # hairlines, card borders — plum-tinted neutral
  line-strong: "#D9C6D0"  # dropzone dash, stronger dividers
  danger: "#B3372C"
  danger-tint: "#FBEAE7"

typography:
  display:
    fontFamily: '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
    usage: "Logo wordmark, hero headline, section titles, tool-page titles, price names"
    weight: 650
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    usage: "Everything else — UI text, card copy, forms"
  scale:
    hero: "clamp(2.1rem, 4.6vw, 3.4rem) / 1.08"
    section-title: "1.7rem / 1.2"
    tool-title: "clamp(1.8rem, 3.6vw, 2.5rem)"
    card-title: "1.06rem"
    body: "1rem / 1.55"

rounded:
  card: 14px
  panel: 14px
  frame: 22px        # app preview frame, premium band, gates
  pill: 999px        # buttons, tabs, chips, search
  icon-tile: 12px

spacing:
  wrap: 1180px       # content column, 20px side padding
  section-gap: 56px
  grid-gap: 16px

components:
  button-primary: "brand bg, white text, pill, hover lifts 1px and deepens to brand-deep, active presses 1px"
  button-violet: "violet bg — reserved for Premium/Pro actions"
  button-ghost: "white bg, line border, hover border and text turn brand"
  tool-card: "white, 1px line border, 14px radius; hover lifts 2px, border turns brand-deep, icon tile fills brand with white glyph"
  icon-tile: "46px, brand-tint ground, brand glyph; one tile style everywhere"
  dropzone: "2px dashed line-strong, 20px radius; hover and drag states fill brand-tint and deepen the dash"
  badge-pro: "violet pill, white 0.64rem uppercase text — the only Pro signal"

motion:
  rule: "Quiet and quick. Hover answers in 150ms; the hero enters once on load (fade + 10px rise, 600ms). Nothing animates on scroll. prefers-reduced-motion turns it all off."
---

# MyPDF Tools — design identity

## Who this is for

People who work with PDFs every day — contracts, invoices, theses, visa forms —
and want the job done in seconds without handing a private document to a server.
The design has to feel like a well-kept workshop: confident, tidy, honest.

## The look in one paragraph

Full white ground, always. A warm plum-black ink for words, one decisive pink
(#D81B60) doing the talking, and a deep violet (#5E35B1) kept in reserve for
anything Pro. Serif display type (Palatino/Georgia family) gives the wordmark
and headlines an editorial, printed-document feel — fitting for a tool that
works on documents — while the UI itself stays in a clean system sans. The
"MY" monogram (pink M, violet Y) is the only logo; nothing else decorative
competes with it.

## Colour rules

- Pink is the action colour: primary buttons, links on hover, the hero's
  emphasised words, icon glyphs. If everything is pink, nothing is — keep it
  for what the visitor should notice first.
- Violet means Premium. It never appears on free-tool actions.
- Headings are ink, not pink. Pink headlines on white read as candy; ink
  headlines with a pink emphasised word read as print.
- Neutrals are plum-tinted (#E9DEE4 lines, #6D5A66 soft text) so the whites
  feel warm against the brand colours instead of clinical blue-grey.
- The one loud surface is the Premium band: a deliberate violet-deep → brand
  diagonal with white text. One band per page, nowhere else.

## Layout rules

- One content column (1180px), equal edges, no sideways scroll at any width.
- The homepage is: hero (headline, search, three proof points, a live preview
  of the Merge tool) → the toolbox (category tabs + card grid) → how it works
  in three steps → Premium band → trust features → footer.
- Every tool page is the same walk: category label, serif title, one-line
  promise, then the shared shell — dropzone, file list, options, progress,
  results. A returning visitor should never have to relearn a page.
- Cards are one family: same radius, same border, same hover answer
  (lift 2px, border deepens, icon tile fills).

## Voice

Plain, concrete, a little dry. Headings name the thing ("Every PDF task"),
buttons are a verb and an object ("Select files", "Download"). Where a
conversion is a best-effort approximation, the page says so before the
visitor starts — honesty is a feature of this brand, not fine print.

## Never

- No gradient text, no purple-blue "AI" gradients, no glassmorphism, no
  stock photos of smiling offices. The product's own UI is the visual.
- No scroll-triggered fade-ins, no parallax, no tilt.
- No second button style, no second card style, no new colour without
  adding it to the tokens above first.
- No background other than white on public pages (tinted fills inside
  components — brand-tint, violet-tint — are fills, not backgrounds).
