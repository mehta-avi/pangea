# Pangea

Marketing site for Pangea — end-to-end consulting, design & CAD, manufacturing and stone services for jewelry businesses in the United States. A Whiterock partnership.

Plain HTML and CSS, no build step. Open `index.html` in a browser to preview.

## Structure

```
index.html          the whole page (glass nav, hero + film, proof, scroll story, recent work, bench films, about, services, process, testimonials, clients, why, contact form, footer)
css/styles.css      all styles; brand colors are CSS variables at the top
assets/favicon.svg  site icon
assets/js/motion.min.js   Motion 14.14 (motion.dev), tree-shaken: animate, scroll, inView, stagger, hover, press
assets/js/site-motion.js  hero entrance, scroll-scrubbed ring story, word-by-word statement, reveals, nav state
.nojekyll           tells GitHub Pages to serve files as-is
```

- **Accent color:** change `--accent` (and `--accent-hover`) at the top of `css/styles.css`. Alternates from the original design: `#B8BCC4` platinum, `#C99A86` rose, `#9DB5A8` sage.
- **Fonts** (Google Fonts, loaded in the `<head>` of `index.html`): Cormorant Garamond for headings, Manrope for body text and buttons, and IBM Plex Mono for the technical labels on the ring drawing.
- **Motion layer:** `assets/js/site-motion.js` adds the choreography on top of a page that is complete without it. Visitors with reduced motion, no JavaScript, or a failed script load see everything immediately.
- **Ring animation:** the inline SVG in the story section, animated with the `pgc-*` rules in the stylesheet. With motion allowed, scrolling drives its timeline (Sketch → CAD → Render → Finished). It shows a still, finished ring for visitors who have reduced motion turned on.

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
| Proof strip | five `[Client logo]` slots |
| Testimonials | `[Featured client quote…]`, `[Name]`, `[Role, Company]` (real quotes only, with permission) |
| From the bench | `[@handle]` Instagram link (`href="#"`) |
| Contact form | `data-endpoint=""` and `data-mailto="hello@pangea-domain.com"` on the `<form>`. Fill in one setup, as the HTML comment above the form explains: a form service (`data-endpoint` + `action` = the Formspree URL; on-page confirmation) or email only (`data-mailto` + `action="mailto:…" enctype="text/plain"`). Then delete the `<noscript>` line. Until then the form shows "online enquiries open at launch" and sends nothing |

## Media slots (placeholder stock, replace with your own)

All media lives in `assets/media/`. Everything there is **free stock used as a placeholder** (Unsplash and Pexels licences). Swap in real photos and footage before launch: keep the same file names, or update the `src`/`poster` attributes. Each slot has an HTML comment above it with the spec.

| Slot | Files | Spec |
|---|---|---|
| Hero film | `hero-reel.mp4` + `hero-reel.webp` (desktop), `hero-reel-m.mp4` + `hero-reel-m.webp` (phones) | 22s silent loop, twelve shots of about 1.8s joined by hard cuts (no dissolves, no zooms); 1920x1080 and 810x1440, H.264, 25fps. The still is the film's exact first frame. Pexels clips in order: 6262753 diamond, 26745835 dune, 9616096 pencil, 6263746 gold pour, 34016973 silhouette, 6262756 setting, 27444399 sea, 6469640 chains, 30106304 hand, 6263491 sapphire, 35574242 mountain, 6262753 diamond |
| Recent work | `piece-*.webp` | 4–8 finished pieces, roughly square or 4:5, ~1100px, dark surface preferred |
| From the bench | `reel-*.mp4` + `reel-*.webp` posters | 3 vertical 9:16 clips, 6–12s, silent, ~600px wide, under 600KB each (phone footage is fine) |
| Service + client tiles | `studio-review`, `bench-*`, `stone-pink`, `piece-worn` `.webp` | 16:10 crop, ~1200px |

Videos only play while on screen, never autoplay for visitors with reduced motion or Save-Data (they get the still and a play button), and load only when played (`preload="none"`).

Placeholder credits: Sabrianna, Cornelia Ng, Shoham Avisrur, Tahlia Doyle, Mario Gogh, GN Group, sameer Ali (Unsplash); Tima Miroshnichenko, Antoni Shkraba (Pexels).

