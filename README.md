# Pangea

Marketing site for Pangea — end-to-end consulting, design & CAD, manufacturing and stone services for jewelry businesses in the United States. A Whiterock partnership.

Plain HTML and CSS, no build step. Open `index.html` in a browser to preview.

## Structure

```
index.html          the whole page (header, hero, about, services, process, stones, clients, why, contact, footer)
css/styles.css      all styles; brand colors are CSS variables at the top
assets/favicon.svg  site icon
assets/js/motion.min.js   Motion 14.14 (motion.dev), tree-shaken: animate, scroll, inView, stagger, hover, press
assets/js/site-motion.js  entrances, scroll reveals, parallax, ring tilt + stage buttons, nav indicator
.nojekyll           tells GitHub Pages to serve files as-is
```

- **Accent color:** change `--accent` (and `--accent-hover`) at the top of `css/styles.css`. Alternates from the original design: `#B8BCC4` platinum, `#C99A86` rose, `#9DB5A8` sage.
- **Fonts** (Google Fonts, loaded in the `<head>` of `index.html`): Cormorant Garamond for headings, Manrope for body text and buttons, and IBM Plex Mono for the hero eyebrow and the technical labels on the ring and stone-tray drawings.
- **Motion layer:** `assets/js/site-motion.js` adds the choreography on top of a page that is complete without it. Visitors with reduced motion, no JavaScript, or a failed script load see everything immediately.
- **Hero animation:** the inline SVG in the hero section, animated with the `pgc-*` rules in the stylesheet. It shows a still, finished ring for visitors who have reduced motion turned on.

## Deploy (GitHub Pages)

1. On GitHub: **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to *Deploy from a branch*, then pick `master` and `/ (root)`, and save.
3. After a minute the site is live at `https://mehta-avi.github.io/pangea/`. Every push to `master` redeploys it.

To use your own domain, enter it under **Custom domain** on the same page and add the DNS records GitHub lists.

## Placeholders to fill in

Search the code for `[` to find them all.

| Where | Placeholder |
|---|---|
| About | `Bonnie [Last name]` |
| Why Pangea | `[XX]%`, `[X] wks`, `[MOQ]` |
| Contact band + footer | `[hello@pangea-domain.com]`, `[(000) 000-0000]`, `[Studio address, City, State]` |
| All `mailto:` links | `hello@pangea-domain.com` (no brackets; replace with the real address) |
| Footer | `Pangea [LLC legal name]` |

The stones section uses a line drawing in place of a photo. To swap in a photo, replace the `<svg>` inside `.stones-visual` with an `<img>`; the HTML comment there shows how.
