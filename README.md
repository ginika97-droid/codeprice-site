# CodePrice website

Static, responsive marketing site for https://codeprice.co.uk/.

- `index.html` — cobalt studio landing page, light by default, dark mode toggle.
- `privacy.html` — existing privacy notice with display-preference disclosure and matching theme.
- `studio/` — original product art, local fonts (licences included), motion, and a local demonstration of the scanner and price receipt. The demo bridge reads only its same-origin fictional product iframe; it has no extension permissions or analytics.
- `sample-shop-product.html` — existing fictional store page for installed-extension testing.

No build step. Publish the repository root using the existing hosting configuration. Keep the custom-domain configuration, Chrome Web Store link and privacy URL intact. The Chrome extension itself is managed separately.
