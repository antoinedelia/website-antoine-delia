# CV Website

This repository contains the source code for my personal CV website.

The live version can be found at: **[antoinedelia.fr](https://antoinedelia.fr)**


## Workflow

- Opening a pull request publishes a preview on GitHub Pages (see "View deployment" on the pull request) and shows the Terraform plan. The preview is removed when the pull request is closed.
- Merging into `main` deploys the infrastructure and the website to production.

## How the website is made

Plain HTML, CSS and JavaScript in `web/`: there is no build step. Serve the folder to work on it, for example with `python3 -m http.server -d web`.

- There is no PDF résumé to maintain: the "Download my résumé" buttons print the page, and the end of `css/site.css` (`@media print`) turns it into a one-page CV. The browser then offers to save it as PDF.
- `index.html` holds the content in French. The English version is in `js/i18n.js`, keyed by the `data-i18n` attributes. Link to it with `?lang=en`.
- `js/scene.js` draws the 3D sky. Sections with a `data-phase` attribute set the time of day (the `PHASES` at the top of the file). Without WebGL, the page falls back to a plain CSS sky.
- `js/vendor/three.min.js` is Three.js 0.187.0, reduced to the classes that `scene.js` uses. To use another class or to update it, list the exports in an `entry.js` (`export { Scene, Mesh, ... } from 'three';`) and run `esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=web/js/vendor/three.min.js`.
- The `*-ja-subset.woff2` fonts only contain the Japanese characters used on the page. A new character needs a new subset: `https://fonts.googleapis.com/css2?family=Dela+Gothic+One&text=...`
