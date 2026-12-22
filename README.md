# Amazin Grazin Boards

Website for Amazin Grazin Boards LLC: charcuterie boards, cups, trees, letter boards and grazing tables by Casey McClain in Newcastle, Oklahoma.

- Current site, version 4: https://ursader.github.io/amazin-grazin-boards/
- Version 3, kept as it was: https://ursader.github.io/amazin-grazin-boards/v3/
- Version 2, kept as it was: https://ursader.github.io/amazin-grazin-boards/v2/

Plain HTML, CSS and JavaScript with no build step. Pushing to `main` publishes it through GitHub Pages.

## Changing things

| To change | Edit |
| --- | --- |
| Prices, serving sizes | `MENU` at the top of `assets/site.js`, plus the menu list and the `application/ld+json` block in `index.html` |
| Wording, photo captions | `index.html` |
| Hours | The order section and the `ld+json` block in `index.html`, plus the "open now" check near the end of `assets/site.js` |
| Phone number | Search for `4054765526` and `476-5526` in `index.html` and `assets/site.js` |
| Colors, spacing, typefaces | The variables at the top of `assets/site.css` |
| Letter board preview | `assets/letters.js`. It packs whole pieces of food into each letter. The pieces are in `assets/img/pieces.webp`, and their positions are at the top of the file |
| Gallery photos | The buttons inside `#grid` in `index.html`. `--r` is the photo's width divided by its height |

After changing `assets/site.css`, `assets/site.js` or `assets/letters.js`, raise the `?v=` number on their links in `index.html` so returning visitors get the new files.

## Earlier versions

`v2/` and `v3/` each have their own page, styles and script, but share the photos in `assets/img`, the fonts in `assets/fonts` and, for version 3, the food cutouts in `assets/bites`. Don't delete those while the earlier versions are still up. Both ask search engines not to list them.

The `v2` and `v3` tags mark the last commit where each was the main page. To go back to one, copy `index.html`, `assets/site.css` and `assets/site.js` from its tag.

## How ordering works

GitHub Pages can't take payments or send email. The order form writes a text message, which the visitor sends to Casey from their phone or copies from a computer. A link to the existing online shop covers card payments.

## Logo

The round logo from the business's Facebook page, split into parts so it sits directly on the page instead of on a black disc:

- `assets/img/wreath-*.webp`: the olive wreath, with a transparent background
- `assets/img/lockup.svg`: the lettering with "Boards" beneath it
- `assets/img/lettering-cream.svg` and `lettering-ink.svg`: the lettering alone, for dark and light backgrounds
- `assets/img/logo-*.webp`: the original round logo, used by version 3

## Photos

Photos are WebP in several widths (`name-480.webp`, `name-960.webp`, `name-1600.webp`). `round-*.webp` is the medium board cut out of its background for the top of the page. Remove location data from new photos before adding them.

## Credits

The typefaces are [Libre Caslon Display](https://fonts.google.com/specimen/Libre+Caslon+Display), [Ysabeau](https://fonts.google.com/specimen/Ysabeau), [Archivo](https://fonts.google.com/specimen/Archivo) (letter board preview) and [Shrikhand](https://fonts.google.com/specimen/Shrikhand) (version 3), used under the SIL Open Font License. The license texts are in `assets/fonts`. The logo and the newer photos come from the business's [Facebook page](https://www.facebook.com/profile.php?id=61590153669429).
