// Logo helpers ported from the original: trim transparent edges, load library icons, tint them.
import { iconSvg, METAL_STOPS } from "./data";

/** Downscales to max 1024px and crops away fully transparent borders. */
export function trimImage(img) {
  const c = document.createElement("canvas");
  const k = Math.min(1, 1024 / Math.max(img.width, img.height));
  c.width = Math.max(1, Math.round(img.width * k));
  c.height = Math.max(1, Math.round(img.height * k));
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let y = 0; y < c.height; y++)
    for (let x = 0; x < c.width; x++)
      if (d[(y * c.width + x) * 4 + 3] > 10) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
      }
  if (x1 <= x0) return c;
  const out = document.createElement("canvas");
  out.width = x1 - x0 + 1;
  out.height = y1 - y0 + 1;
  out.getContext("2d").drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return out;
}

const cache = new Map();
/** The Fleitman "F" mark is used as-is; library icons are rendered white and trimmed. */
export function loadLibraryLogo(id) {
  if (cache.has(id)) return cache.get(id);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      if (id === "fleitman") return resolve(img);
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      c.getContext("2d").drawImage(img, 0, 0, 512, 512);
      resolve(trimImage(c));
    };
    img.onerror = () => resolve(null);
    img.src = id === "fleitman" ? "/logo-f.png" : "data:image/svg+xml;charset=utf-8," + encodeURIComponent(iconSvg(id, "#ffffff"));
  });
  cache.set(id, p);
  return p;
}

/** Recolours a white icon (metals get their gradient). */
export function tint(src, color) {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(src, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  if (METAL_STOPS[color]) {
    const g = ctx.createLinearGradient(0, 0, 0, c.height);
    METAL_STOPS[color].forEach((s, i) => g.addColorStop(i / 4, s));
    ctx.fillStyle = g;
  } else ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

/** Reads an uploaded image file; resolves to a trimmed canvas, or null if it is not an image. */
export function readUpload(file) {
  return new Promise((resolve) => {
    if (!file || !file.type.startsWith("image/")) return resolve(null);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(trimImage(img));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}
