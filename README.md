# Amazin Grazin Boards

Website for Amazin Grazin Boards LLC: charcuterie boards, cups, trees, letter boards and grazing tables by Casey McClain in Newcastle, Oklahoma.

- Current site, version 3: https://ursader.github.io/amazin-grazin-boards/
- Version 2, kept as it was: https://ursader.github.io/amazin-grazin-boards/v2/

Plain HTML, CSS and JavaScript with no build step. Pushing to `main` publishes it through GitHub Pages.

## Changing things

| To change | Edit |
| --- | --- |
| Prices, serving sizes | `MENU` at the top of `assets/site.js`, plus the menu cards, the price buttons and the `application/ld+json` block in `index.html` |
| Wording, photo captions | `index.html` |
| Hours | The order section and the `ld+json` block in `index.html`, plus the "open now" check near the end of `assets/site.js` |
| Phone number | Search for `4054765526` and `476-5526` in `index.html` and `assets/site.js` |
| Colors | The variables at the top of `assets/site.css` |
| Food that falls in at the top | `FOOD` (size on screen) and `SHAPE` (picture size) in `assets/site.js`, with the pictures in `assets/bites` |
| Foods for the snack tree | `ROWS` in `assets/site.js` |

After changing `assets/site.css` or `assets/site.js`, raise the `?v=3` number on their links in `index.html` so returning visitors get the new files.

## Version 2

`v2/` has its own page, styles and script, but shares the photos in `assets/img` and the Archivo font in `assets/fonts`. Don't delete those while it is still up. It asks search engines not to list it. The `v2` tag marks the last commit where it was the main page.

To go back to it, copy `index.html`, `assets/site.css` and `assets/site.js` from the `v2` tag.

## How ordering works

GitHub Pages can't take payments or send email. The order form writes a text message, which the visitor sends to Casey from their phone or copies from a computer. A link to the existing online shop covers card payments.

## Photos

Photos are WebP in several widths (`name-480.webp`, `name-960.webp`, `name-1600.webp`). The food in `assets/bites` is cut out of Casey's own photos. Remove location data from new photos before adding them.

## Credits

The typefaces are [Shrikhand](https://fonts.google.com/specimen/Shrikhand) and [Archivo](https://fonts.google.com/specimen/Archivo), used under the SIL Open Font License (`assets/fonts/OFL-Shrikhand.txt` and `assets/fonts/OFL.txt`). The logo and the newer photos come from the business's [Facebook page](https://www.facebook.com/profile.php?id=61590153669429).
