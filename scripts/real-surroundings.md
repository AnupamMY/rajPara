# Real tower surroundings

The 360 tour loads OpenFreeMap vector tiles using the `SITE` settings in `src/data/site.js`.

- Plot centre: 19.28187, 72.86887, the confirmed tower marker.
- `frontBearing`: 20.97 degrees clockwise from north, aligning the tower front (+Z) toward the nearest mapped road, about 19 m from the plot centre. This is a visual road-facing calibration, not a surveyed facade bearing. Run `node scripts/calibrate-road-facing.mjs` to inspect the source road directions.
- `offset`: shifts map geometry in model metres to fine-tune the plot alignment.
- `radius`: 900 metres; loading is capped at 2000 metres.
- `excludeRadius`: omits the tower's own map footprint.
- `keepViewClear`: preserves the opening view corridor. Set false to show all mapped buildings.

Real data replaces and disposes the sample city, roads and trees after successful loading. On failure the sample scene remains. Map requests time out after 15 seconds and are cancelled when leaving the page. Panorama photographs retain their original colours.

Keep the map attribution visible. Buildings without recorded heights use an approximate height.

Run `node scripts/verify-real-surroundings.mjs` to check real tile decoding and geometry at the configured location. This check requires internet access. Visual alignment and map orientation need browser review.

## Preview facade alignment in development

Run `npm run dev`, open `/360-view`, and wait for real surroundings to load. In the tower overview, `[` rotates the city -5 degrees and `]` rotates +5 degrees; hold Shift for 1-degree steps. The console prints the resulting `frontBearing`, preserving decimal precision. Shortcuts are disabled while typing and while inside a panorama.

Copy the chosen value to `SITE.frontBearing` in `src/data/site.js` and reload. Live rotation previews orientation only; reloading recalculates the view corridor and offsets. The shortcut is excluded from production builds and removed when the tour is disposed.