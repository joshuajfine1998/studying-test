// Artwork painting for the guard, ported from the original configurator (functions qc / Zc).
// Everything is 2D canvas drawing; the 3D viewer only maps the resulting canvases onto the mesh.
import { METAL_STOPS, solidOf } from "./data";

const hexRgb = (h) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Mix two colours (metals use their flat stand-in colour). */
export const mix = (a, b, t) => {
  const x = hexRgb(solidOf(a)), y = hexRgb(solidOf(b));
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const lerp = (a, b, t) => a + (b - a) * t;

/** Fill style for a colour: metals become a gradient, anything else stays as-is. */
function fillFor(ctx, c, x0, y0, x1, y1) {
  if (!METAL_STOPS[c]) return c;
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  METAL_STOPS[c].forEach((s, i, arr) => g.addColorStop(i / (arr.length - 1), s));
  return g;
}

/** Deterministic random generator (mulberry32), so patterns look the same on every render. */
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 1831565813) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Maps guard coordinates (u along the arch, y height) to canvas pixels for a canvas of width W. */
export function canvasMap(guard, W) {
  const Hc = Math.round((W * (guard.Hmax - guard.b)) / guard.arcLen);
  return {
    W,
    Hc,
    X: (u) => u * W,
    Y: (y) => (1 - guard.yToV(y)) * Hc,
    H: guard.H,
    lm: guard.landmarks,
    b: guard.b,
  };
}

/** Base colour layer (solid / split, plus the unused-but-kept glitter finish). */
export function paintBase(ctx, map, st) {
  const { W, Hc } = map;
  const c1 = solidOf(st.color1), c2 = solidOf(st.color2);
  if (st.colorMode === "split") {
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, W / 2, Hc);
    ctx.fillStyle = c2;
    ctx.fillRect(W / 2, 0, W / 2, Hc);
  } else if (st.colorMode === "fade") {
    const g = ctx.createLinearGradient(map.X(map.lm.frontL), 0, map.X(map.lm.frontR), 0);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, Hc);
  } else {
    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, W, Hc);
  }
  if (st.finish === "glitter") {
    const r = rng(7);
    for (let i = 0; i < (W * Hc) / 260; i++) {
      ctx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.75)" : "rgba(255,255,255,0.3)";
      const s = 1 + r() * 2.2;
      ctx.fillRect(r() * W, r() * Hc, s, s);
    }
  }
}

function band(ctx, map, top, bottom) {
  ctx.beginPath();
  for (let s = 0; s <= 200; s++) {
    const u = s / 200, y = map.Y(map.H(u) - top);
    s ? ctx.lineTo(map.X(u), y) : ctx.moveTo(map.X(u), y);
  }
  for (let s = 200; s >= 0; s--) {
    const u = s / 200;
    ctx.lineTo(map.X(u), map.Y(map.H(u) - bottom));
  }
  ctx.closePath();
}

function starPath(ctx, x, y, R, r, n = 5, a0 = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = a0 + (i * Math.PI) / n, rad = i % 2 ? r : R;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
}

function starOfDavid(ctx, x, y, r, w) {
  ctx.lineWidth = w;
  ctx.lineJoin = "miter";
  for (const a0 of [-Math.PI / 2, Math.PI / 2]) {
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = a0 + (i * 2 * Math.PI) / 3;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.stroke();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Artwork layer: pattern, name, side numbers and logo.
 * `assets.logo` is a canvas/image of the active logo (or null).
 */
export function paintArtwork(ctx, map, st, assets = {}) {
  const { W, Hc, X, Y, H, lm } = map;
  const pc = st.patternColor;
  const pfill = fillFor(ctx, pc, 0, 0, W * 0.12, Hc);
  const r = rng(st.seed || 11);
  const front = H(0.42);
  const gx = (u) => X(u);
  const unit = Y(0) - Y(1);

  if (st.colorMode === "rim") {
    ctx.fillStyle = fillFor(ctx, st.color2, 0, 0, W, Hc);
    band(ctx, map, -0.05, 0.24);
    ctx.fill();
  }

  switch (st.pattern) {
    case "stripes":
      ctx.fillStyle = pfill;
      band(ctx, map, 0.16, 0.34);
      ctx.fill();
      ctx.fillRect(0, Y(0.3), W, unit * 0.18);
      break;
    case "flag": {
      ctx.fillStyle = "#f4f6f8";
      ctx.fillRect(0, 0, W, Hc);
      ctx.fillStyle = "#0a3aa8";
      band(ctx, map, 0.1, 0.36);
      ctx.fill();
      ctx.fillRect(0, Y(0.32), W, unit * 0.26);
      ctx.strokeStyle = "#0a3aa8";
      for (const u of [lm.sideL + 0.02, lm.sideR - 0.02]) starOfDavid(ctx, gx(u), Y(0.72), unit * 0.3, unit * 0.06);
      break;
    }
    case "flames": {
      const inner = METAL_STOPS[pc] ? "#fff3c4" : mix(pc, "#ffd21f", 0.6);
      for (const side of [-1, 1]) {
        const edge = side < 0 ? lm.frontL + 0.05 : lm.frontR - 0.05;
        for (const [layer, fill, scale] of [[0, pfill, 1], [1, inner, 0.6]]) {
          ctx.fillStyle = fill;
          const q = rng(31 + layer);
          const count = layer ? 16 : 26;
          for (let i = 0; i < count; i++) {
            const k = i / (count - 1);
            const u = side < 0 ? lerp(0, edge, k) : lerp(edge, 1, k);
            const g = side < 0 ? k : 1 - k;
            const h = (0.35 + 0.75 * g * (0.6 + 0.4 * q())) * front * scale;
            const w = unit * (0.22 + 0.1 * q()) * (layer ? 0.7 : 1);
            const x = gx(u), y0 = Y(-0.05), lean = -side * unit * 0.25 * g;
            ctx.beginPath();
            ctx.moveTo(x - w, y0);
            ctx.quadraticCurveTo(x - w * 0.6, Y(h * 0.55), x + lean, Y(h));
            ctx.quadraticCurveTo(x + w * 0.2, Y(h * 0.5), x + w, y0);
            ctx.fill();
          }
        }
      }
      break;
    }
    case "fangs": {
      const a = lm.frontL - 0.04, b = lm.frontR + 0.04, n = 12;
      ctx.lineJoin = "round";
      ctx.lineWidth = unit * 0.055;
      ctx.strokeStyle = pfill;
      ctx.fillStyle = "#f3f3ef";
      for (let k = 0; k < n; k++) {
        const u = lerp(a, b, (k + 0.5) / n), hw = ((b - a) / n / 2) * 0.92;
        const top = H(u) - 0.08, len = (0.34 + 0.18 * (1 - Math.abs((u - 0.5) / (b - 0.5)))) * front;
        ctx.beginPath();
        ctx.moveTo(gx(u - hw), Y(top));
        ctx.quadraticCurveTo(gx(u - hw * 0.4), Y(top - len * 0.6), gx(u + hw * 0.15), Y(top - len));
        ctx.quadraticCurveTo(gx(u + hw * 0.3), Y(top - len * 0.4), gx(u + hw), Y(top));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      for (let k = 0; k < n - 1; k++) {
        const u = lerp(a, b, (k + 1) / n), hw = ((b - a) / n / 2) * 0.8, len = 0.3 * front;
        ctx.beginPath();
        ctx.moveTo(gx(u - hw), Y(-0.04));
        ctx.quadraticCurveTo(gx(u - hw * 0.2), Y(len * 0.5), gx(u), Y(len));
        ctx.quadraticCurveTo(gx(u + hw * 0.3), Y(len * 0.5), gx(u + hw), Y(-0.04));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case "camo": {
      const cols = METAL_STOPS[pc] ? [pfill, "#3b3324", "#8c7a4a"] : [pc, mix(pc, "#000000", 0.45), mix(pc, solidOf(st.color1), 0.5)];
      for (let i = 0; i < 170; i++) {
        ctx.fillStyle = cols[i % 3];
        const x = r() * W, y = r() * Hc, s = unit * (0.12 + r() * 0.22);
        ctx.beginPath();
        for (let k = 0; k <= 9; k++) {
          const a = (k / 9) * Math.PI * 2, d = s * (0.6 + 0.6 * r());
          const px = x + Math.cos(a) * d * 1.8, py = y + Math.sin(a) * d;
          k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case "leopard": {
      const ring = METAL_STOPS[pc] ? "#4a3510" : mix(pc, "#000000", 0.5);
      for (let i = 0; i < 150; i++) {
        const x = r() * W, y = r() * Hc, s = unit * (0.07 + r() * 0.07);
        ctx.fillStyle = METAL_STOPS[pc] ? pfill : mix(pc, "#ffffff", 0.25);
        ctx.beginPath();
        ctx.ellipse(x, y, s * 0.8, s * 0.6, r() * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = ring;
        ctx.lineWidth = s * 0.42;
        ctx.lineCap = "round";
        const a0 = r() * 6.28;
        for (let k = 0; k < 3; k++) {
          ctx.beginPath();
          ctx.arc(x, y, s * 1.25, a0 + k * 2.2, a0 + k * 2.2 + 1.3);
          ctx.stroke();
        }
      }
      break;
    }
    case "splatter": {
      ctx.fillStyle = pfill;
      for (let i = 0; i < 70; i++) {
        const x = r() * W, y = r() * Hc, s = unit * (0.03 + r() * 0.1);
        ctx.beginPath();
        ctx.arc(x, y, s, 0, 7);
        ctx.fill();
        for (let k = 0; k < 6; k++) {
          const a = r() * 6.28, d = s * (1.4 + r() * 2.2);
          ctx.beginPath();
          ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s * (0.1 + r() * 0.25), 0, 7);
          ctx.fill();
        }
      }
      break;
    }
    case "lightning": {
      ctx.strokeStyle = pfill;
      ctx.lineJoin = "miter";
      ctx.lineCap = "round";
      ctx.shadowColor = solidOf(pc);
      ctx.shadowBlur = unit * 0.12;
      for (let i = 0; i < 9; i++) {
        let x = r() * W, y = Y(H(x / W) - 0.05);
        ctx.lineWidth = unit * (0.03 + r() * 0.03);
        ctx.beginPath();
        ctx.moveTo(x, y);
        while (y < Y(-0.1)) {
          x += (r() - 0.5) * unit * 0.6;
          y += unit * (0.15 + r() * 0.2);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }
    case "claws": {
      ctx.fillStyle = pfill;
      for (const side of [-1, 1]) {
        const u = side < 0 ? lm.sideL + 0.035 : lm.sideR - 0.035;
        for (let k = -1; k <= 1; k++) {
          const x = gx(u) + k * unit * 0.2, lean = side * unit * 0.35;
          ctx.beginPath();
          ctx.moveTo(x - lean, Y(front * 0.9));
          ctx.quadraticCurveTo(x + unit * 0.09, Y(front * 0.5), x + lean, Y(0.05));
          ctx.quadraticCurveTo(x - unit * 0.02, Y(front * 0.5), x - lean, Y(front * 0.9));
          ctx.fill();
        }
      }
      break;
    }
    case "stars": {
      ctx.fillStyle = pfill;
      for (let i = 0; i < 46; i++) {
        const s = unit * (0.06 + r() * 0.1);
        starPath(ctx, r() * W, Y(r() * front), s, s * 0.45, 5, r());
        ctx.fill();
      }
      break;
    }
  }

  /* ----- Name, logo and numbers (layout identical to the original) ----- */
  const baseSize = unit * front * 0.42 * st.textSize;
  const minSize = unit * front * 0.16;
  const room = (gx(lm.frontR) - gx(lm.frontL)) * 0.92;
  const logo = assets.logo;
  const text = (st.text || "").trim();
  const place = st.logoPlace;
  const fontOf = (px) => `${st.fontWeight || 400} ${px}px "${st.font}", sans-serif`;
  const measure = (px) => ((ctx.font = fontOf(px)), ctx.measureText(text).width);
  let cy = Y(front * 0.44), size = baseSize, textW = 0, cx = W / 2;
  let box1 = null, box2 = null, lw = 0, lh = 0;

  if (logo) {
    lh = unit * front * 0.62 * st.logoSize;
    lw = (lh * logo.width) / logo.height;
  }
  if (!(logo && place === "sides")) {
    if (logo && text && place === "center") {
      size = Math.min(baseSize, unit * front * 0.26);
      const ty = front * 0.17;
      cy = Y(ty);
      const lo = ty + (size / unit) * 0.45 + front * 0.05, hi = front * 0.62;
      let h = unit * front * 0.3 * st.logoSize, w = (h * logo.width) / logo.height;
      if (w > room * 0.6) {
        h *= (room * 0.6) / w;
        w = room * 0.6;
      }
      const maxH = (hi - lo) * unit;
      if (h > maxH) {
        w *= maxH / h;
        h = maxH;
      }
      box1 = { x: W / 2 - w / 2, y: Y(lo) - h, w, h };
    } else if (logo && text && (place === "beside" || place === "both")) {
      const max = room * (place === "both" ? 0.3 : 0.45);
      if (lw > max) {
        lh *= max / lw;
        lw = max;
      }
    } else if (logo && !text) {
      let w = lw, h = lh;
      if (w > room) {
        h *= room / w;
        w = room;
      }
      box1 = { x: W / 2 - w / 2, y: cy - h / 2, w, h };
    }
  }
  if (text) {
    const gap = unit * 0.12;
    const logos = logo ? (place === "beside" ? 1 : place === "both" ? 2 : 0) : 0;
    const maxW = Math.max(room * 0.4, room - logos * (lw + gap));
    textW = measure(size);
    if (textW > maxW) {
      size = Math.max(minSize, (size * maxW) / textW);
      textW = measure(size);
    }
    if (logo && place === "beside") {
      const total = lw + gap + textW;
      box1 = { x: W / 2 - total / 2, y: cy - lh / 2, w: lw, h: lh };
      cx = W / 2 - total / 2 + lw + gap + textW / 2;
    } else if (logo && place === "both") {
      const total = lw + gap + textW + gap + lw, x0 = W / 2 - total / 2;
      box1 = { x: x0, y: cy - lh / 2, w: lw, h: lh };
      box2 = { x: x0 + total - lw, y: cy - lh / 2, w: lw, h: lh };
    }
  }
  if (text && st.textBg === true && st.pattern !== "none") {
    const px = size * 0.3, py = size * 0.68 + (st.outline ? size * 0.08 : 0);
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    roundRect(ctx, cx - textW / 2 - px, cy - py, textW + px * 2, py * 2, size * 0.28);
    ctx.fill();
    ctx.restore();
  }
  if (logo && place === "sides") {
    const h = lh * 0.7, w = lw * 0.7;
    for (const u of [lm.sideL + 0.012, lm.sideR - 0.012]) ctx.drawImage(logo, gx(u) - w / 2, cy - h / 2, w, h);
  }
  if (box1) ctx.drawImage(logo, box1.x, box1.y, box1.w, box1.h);
  if (box2) ctx.drawImage(logo, box2.x, box2.y, box2.w, box2.h);

  const write = (str, x, y, px, color = st.textColor) => {
    ctx.font = `${st.fontWeight || 400} ${px}px "${st.font}", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.direction = /[֐-׿]/.test(str) ? "rtl" : "ltr";
    const m = ctx.measureText(str);
    if (m.actualBoundingBoxAscent !== undefined && m.actualBoundingBoxAscent + m.actualBoundingBoxDescent > 0) {
      y += (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      x += (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
    } else y += px * 0.35;
    if (st.outline) {
      ctx.lineJoin = "round";
      ctx.lineWidth = px * 0.16;
      ctx.strokeStyle = fillFor(ctx, st.outlineColor, 0, y - px, 0, y);
      ctx.strokeText(str, x, y);
    }
    ctx.fillStyle = fillFor(ctx, color, 0, y - px, 0, y);
    ctx.fillText(str, x, y);
  };
  if (text) write(text, cx, cy, size);
  const num = (st.number || "").trim();
  if (num) {
    const px = Math.min(baseSize * 0.85, unit * front * 0.42);
    const off = logo && place === "sides" ? 0.03 : 0;
    const col = st.numberColor || st.textColor;
    write(num, gx(lm.sideL - off), Y(front * 0.4), px, col);
    write(num, gx(lm.sideR + off), Y(front * 0.4), px, col);
  }
}
