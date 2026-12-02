# Johnnie Adams Homes concept: source

Source for the page served at `/johnnie-adams/` on onesrc.net. The live page is one
self-contained HTML file (fonts and the 3D engine are inlined), built from these files.

## Build

```
npm install
node build.mjs        # writes dist/index.html
```

Copy `dist/index.html` to `johnnie-adams/index.html` on `main` to publish.

## Files

- `src/index.html`: markup, styles and all page copy
- `src/site.js`: plans table, payment estimate, studio controls, tour form (demo only, sends nothing)
- `src/scene.js`: the 3D models (three.js)
  - `buildModelHome`: the Oak Run model home at 14960 S Red Bird St
  - `DEM`: USGS 3DEP 1 m lidar elevation, sampled on a 2 m grid around the lot
  - `LOT`: parcel outline from the City of Olathe GIS parcel layer
  - `buildRanch`, `buildTwoStory`: stand-in models by style
- `build.mjs`: bundles everything into one file

## Things to update before it goes live for the builder

- Plan specs and starting prices in `PLANS` (`src/site.js`) came from public listings, December 2026
- The tour form needs a real destination
- Remove the `noindex` meta tag and the concept ribbon once it is their site
