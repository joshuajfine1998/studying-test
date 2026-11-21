// Builds the logo files in /public from the originals in /assets (taken from the current index.html).
// The round Fleitman logo is white-on-transparent (made for a dark page); on the Nike-style light
// background its white strokes are recoloured to near-black. The blue stays as it is.
import fs from "node:fs";
import { PNG } from "pngjs";

const darken = (src, dst, ink = [17, 17, 17]) => {
  const png = PNG.sync.read(fs.readFileSync(src));
  const d = png.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = [d[i], d[i + 1], d[i + 2]];
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const neutral = max - min < 40; // white/grey strokes, not the blue
    if (neutral) {
      const k = max / 255; // keep anti-aliasing: lighter grey -> stronger ink
      d[i] = ink[0]; d[i + 1] = ink[1]; d[i + 2] = ink[2];
      d[i + 3] = Math.round(d[i + 3] * Math.min(1, k * 1.05));
    }
  }
  fs.writeFileSync(dst, PNG.sync.write(png));
};

darken("assets/logo-round.png", "public/logo-round-dark.png");
darken("assets/favicon.png", "public/favicon-dark.png");
fs.copyFileSync("assets/logo-f.png", "public/logo-f.png");
fs.copyFileSync("assets/favicon.png", "public/favicon.png");
console.log("logos written to /public");
