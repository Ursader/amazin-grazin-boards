# Amazin Grazin Boards

Website for Amazin Grazin Boards LLC: charcuterie boards, cups, trees, letter boards and grazing tables by Casey McClain in Newcastle, Oklahoma.

Live at https://ursader.github.io/amazin-grazin-boards/

Plain HTML, CSS and JavaScript with no build step. Pushing to `main` publishes it through GitHub Pages.

## Changing things

| To change | Edit |
| --- | --- |
| Prices, serving sizes | `MENU` at the top of `assets/site.js`, plus the menu cards and the `application/ld+json` block in `index.html` |
| Wording, photo captions | `index.html` |
| Hours | The order section and the `ld+json` block in `index.html`, plus the "open now" check near the end of `assets/site.js` |
| Phone number | Search for `4054765526` and `476-5526` in `index.html` and `assets/site.js` |
| Colors | The variables at the top of `assets/site.css` |

## How ordering works

GitHub Pages can't take payments or send email. The order form writes a text message, which the visitor sends to Casey from their phone or copies from a computer. A link to the existing online shop covers card payments.

## Photos

Photos are WebP in several widths (`name-480.webp`, `name-960.webp`, `name-1600.webp`). Remove location data from new photos before adding them.

## Credits

The typeface is [Archivo](https://fonts.google.com/specimen/Archivo), used under the SIL Open Font License (`assets/fonts/OFL.txt`). The logo and the newer photos come from the business's [Facebook page](https://www.facebook.com/profile.php?id=61590153669429).
