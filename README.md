# Fleitman Mouthguard builder (Nike By You style)

A rebuild of the Fleitman configurator (the black site, in the `fleitman-site-black` repo) on the same stack as Nike By You:
**Next.js + React** for the site and **Babylon.js** for the 3D model. Steps, wording (Hebrew and
English), colours, patterns, fonts, logo library, design codes and the WhatsApp order are carried
over from the original. The look follows the Nike builder: grey studio stage, white tray with
"← Step n/6 →" navigation, ringed swatches, pill buttons, a Menu panel, and a product-page style
order screen. Interface font: Inter (Heebo for Hebrew letters).

## Run

```
npm install
npm run dev      # http://localhost:3100
npm run build    # static website in ./out, upload that folder to any static host
```

## Structure

| Path | What it does |
| --- | --- |
| `lib/data.js`, `lib/i18n.json` | Texts, colours, fonts, logo icons, defaults, design-code format (`FM2.`, compatible with the original site's links) |
| `lib/geometry.js` | The mouthguard mesh, ported from the original three.js code |
| `lib/paint.js` | Artwork painting: base colours, 11 patterns, name, side numbers, logo placement |
| `lib/viewer.js` | Babylon.js scene: camera, studio lighting, clear-coat material, shadow, snapshots |
| `lib/store.js` | Design state, saving/restoring, fonts, logos, summary, WhatsApp message |
| `components/` | Builder, tray, menu panel, order page |
| `assets/` → `public/` | Logos from the original site; `npm run logo` rebuilds the dark logo for the light background |
