# Brand identity

## Mark
Two square coding brackets form a rounded "Q" around a medical cross. The Q's tail (royal blue) breaks out of the
lower-right corner and doubles as a magnifier handle, signalling search and audit. No clip art, gradients or illustration.

- Cross: Medical Teal `#00A896` (light) / `#14C7B2` (dark)
- Brackets and wordmark: Midnight Navy `#10243E` (light) / `#F5F7FA` (dark)
- Tail: Royal Blue `#2563EB` (light) / `#6B9BFF` (dark)
- Wordmark: "MedCode" + teal "IQ", Inter 700, tight tracking; tagline Inter 500, uppercase, tracked.

## Files (`public/brand`)
| File | Use |
|---|---|
| medcodeiq-horizontal-light.svg / -dark.svg | Headers, documents, login screen |
| medcodeiq-icon-light.svg / -dark.svg | Icon-only mark on light/dark backgrounds |
| medcodeiq-app-icon.svg | App icon (navy tile) |
| favicon.svg, /favicon.ico (16/32/48), /icon-192.png, /icon-512.png, /apple-touch-icon.png | Browser and PWA icons |
| brand-sheet-preview.png | Rendered preview of all variants |

The favicon is a simplified drawing with heavier strokes for legibility at 16 px. SVGs carry `<title>`/`<desc>` for
screen readers. The wordmark SVG uses live text with an Inter fallback stack; convert text to outlines before print use.

## UI colour rules
Success `#16A34A`, Warning `#D97706`, Error `#DC2626`, Background `#F5F7FA`. Teal text on white uses the darker
`#007a6d` to meet WCAG AA contrast; bright teal is reserved for dark surfaces.

The mark is original work created for MedCodeIQ. A trademark clearance search has not been done.


## Redesign, 17 Dec 2026 ("Graphite + Iris")
Mahesh asked for new colours and a cleaner structure. The navy and teal palette is replaced by neutral graphite surfaces
(#F7F7F8 background, #FFFFFF panels, #E5E5EA lines, #18181B text, #5E5F6B secondary text) and one indigo accent (#4F46E5,
hover #4338CA, text #4338CA). A secondary sky-blue (#0369A1) marks in-progress items and synthetic procedures. In dark mode:
#0E0F12 background, #16171B panels, accent text #A5B4FC. Type scale: 13.5px base, 15px for record headers, 22px for page
titles, 44px for the landing headline. Corners: 8px controls, 12px cards. Shadows: one soft card shadow and one pop-over
shadow. Logo geometry is unchanged; it is recoloured to indigo. Tokens live in src/app/globals.css, and the old token names
(navy, teal, royal) are kept as aliases. The design does not imitate any encoder vendor.
