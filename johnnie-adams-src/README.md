# Johnnie Adams Homes concept: source

Source for the pages served at `/johnnie-adams/` on onesrc.net.

## Build

```
npm install
npm run build        # writes dist-site/
```

Copy everything in `dist-site/` into `johnnie-adams/` on `main` to publish. The build stamps each stylesheet and script link with a hash of the file, so browsers pick up changes right away.

## Layout

- `site/layout.html`: shared head, concept bar, header and footer
- `site/pages/*.html`: one file per page; the JSON comment on line 1 sets the title, nav item, scripts and extra CSS
- `site/css/site.css`: all page styles (gray palette, Albert Sans); `site/css/map.css`: map styles
- `site/js/`: one script per page plus shared helpers
  - `home.js`: the model home build on the home page; the frame stays pinned and scroll position drives each stage
  - `plans.js`: plan list, filters and payment estimate
  - `design.js`: the 3D design studio (siding, door, time of day)
  - `oak-run.js`: the Oak Run map (Leaflet, OpenStreetMap tiles)
  - `contact.js`: the tour request form (demo only, sends nothing)
  - `data.js`: plan specs and starting prices
- `src/scene.js`: the 3D models (three.js)
  - `buildModelHome`: the Oak Run model home at 14960 S Red Bird St
  - `DEM`: USGS 3DEP 1 m lidar elevation around the lot
  - `LOT`: parcel outline from the City of Olathe GIS parcel layer
  - `buildRanch`, `buildTwoStory`: stand-in models by style

Pages link to each other without `.html` (for example `plans`), which works on Cloudflare Pages and GitHub Pages.

## Before it goes live for the builder

- Plan specs and starting prices in `site/js/data.js` came from public listings, December 2026
- The tour form needs a real destination
- Remove the `noindex` meta tag and the concept bar once it is their site
