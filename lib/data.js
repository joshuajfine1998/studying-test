// Product data carried over unchanged from the original Fleitman configurator (index.html):
// texts, colour lists, fonts, logo library, default design, validation and the design-code format.
import I18N from "./i18n.json";

export { I18N };

export const WHATSAPP = "972523020449";
export const PHONE_DISPLAY = "052-302-0449";

// [value, Hebrew name, English name]
export const COLORS = [
  ["#111214", "שחור", "Black"],
  ["#f4f4f1", "לבן", "White"],
  ["#8ef02a", "ירוק ניאון", "Neon green"],
  ["#e8358a", "פוקסיה", "Fuchsia"],
  ["#1554c0", "כחול", "Blue"],
  ["#4fb6e8", "תכלת", "Sky blue"],
  ["#f39ac0", "ורוד", "Pink"],
  ["#d62828", "אדום", "Red"],
  ["#ff7a1a", "כתום", "Orange"],
  ["#ffd21f", "צהוב", "Yellow"],
  ["#7a3fd0", "סגול", "Purple"],
];

// Guard base colours: [value, he, en, opacity]
export const BASE_COLORS = [
  ["#111214", "שחור", "Black", 1],
  ["#f4f4f1", "לבן", "White", 1],
  ["#8ef02a", "ירוק ניאון", "Neon green", 1],
  ["#e8358a", "פוקסיה", "Fuchsia", 1],
  ["#1554c0", "כחול", "Blue", 1],
  ["#4fb6e8", "תכלת", "Sky blue", 1],
  ["#f7c3d6", "ורוד בייבי", "Baby pink", 1],
  ["#f39ac0", "ורוד שקוף", "Clear pink", 0.5],
  ["#6cc4ef", "תכלת שקוף", "Clear sky blue", 0.5],
  ["#e6eef3", "שקוף", "Clear", 0.3],
];

export const METALS = [
  ["gold", "זהב", "Gold"],
  ["silver", "כסף", "Silver"],
];

export const METAL_STOPS = {
  gold: ["#6e4f10", "#f3d684", "#b68628", "#fff0b8", "#8a6719"],
  silver: ["#5f6670", "#eef1f4", "#9aa2ac", "#ffffff", "#6c737c"],
};

// [family, weight, script]
export const FONTS = [
  ["Anton", 400, "Latin"],
  ["Bangers", 400, "Latin"],
  ["Luckiest Guy", 400, "Latin"],
  ["Graduate", 400, "Latin"],
  ["Black Ops One", 400, "Latin"],
  ["Audiowide", 400, "Latin"],
  ["Bungee", 400, "Latin"],
  ["Alfa Slab One", 400, "Latin"],
  ["Cinzel", 700, "Latin"],
  ["Pirata One", 400, "Latin"],
  ["Permanent Marker", 400, "Latin"],
  ["Sedgwick Ave Display", 400, "Latin"],
  ["Creepster", 400, "Latin"],
  ["Metal Mania", 400, "Latin"],
  ["Kaushan Script", 400, "Latin"],
  ["Yellowtail", 400, "Latin"],
  ["Adamina", 400, "Latin"],
  ["Aladin", 400, "Latin"],
  ["Amatic SC", 700, "Latin"],
  ["Arimo", 700, "Latin"],
  ["Arizonia", 400, "Latin"],
  ["Berkshire Swash", 400, "Latin"],
  ["Condiment", 400, "Latin"],
  ["Cookie", 400, "Latin"],
  ["Damion", 400, "Latin"],
  ["EB Garamond", 600, "Latin"],
  ["Fondamento", 400, "Latin"],
  ["Gloria Hallelujah", 400, "Latin"],
  ["IM Fell English", 400, "Latin"],
  ["Indie Flower", 400, "Latin"],
  ["Kirang Haerang", 400, "Latin"],
  ["Leckerli One", 400, "Latin"],
  ["Merienda", 700, "Latin"],
  ["Pacifico", 400, "Latin"],
  ["Patrick Hand", 400, "Latin"],
  ["Ramaraja", 400, "Latin"],
  ["Rock Salt", 400, "Latin"],
  ["Tinos", 700, "Latin"],
  ["Train One", 400, "Latin"],
  ["Rubik", 800, "Hebrew"],
  ["Secular One", 400, "Hebrew"],
];
export const HEBREW_FALLBACK_FONT = "Secular One";
const FONT_RENAMES = { "Rubik Wet Paint": "Creepster", Allura: "Yellowtail" };
export const FONTS_CSS =
  "https://fonts.googleapis.com/css2?" +
  FONTS.map(([f, w]) => "family=" + f.replace(/ /g, "+") + (w !== 400 ? ":wght@" + w : "")).join("&") +
  "&display=swap";
export const HEBREW_RE = /[֐-׿]/;

export const NEON = "#8ef02a";
export const NEON_SWATCH = "#95e106";

export const PATTERNS = ["none", "stripes", "flames", "fangs", "camo", "leopard", "splatter", "lightning", "claws", "stars", "flag"];

// Logo library: SVG bodies drawn in a 100x100 box; "C" is replaced by the colour.
export const ICONS = {
  crown: '<path fill="C" d="M10 72 L6 28 L30 48 L50 16 L70 48 L94 28 L90 72 Z"/><rect fill="C" x="10" y="78" width="80" height="10" rx="3"/>',
  star_david: '<g fill="none" stroke="C" stroke-width="7" stroke-linejoin="miter"><path d="M50 8 L88 72 L12 72 Z"/><path d="M50 92 L12 28 L88 28 Z"/></g>',
  bolt: '<path fill="C" d="M58 4 L18 56 H44 L36 96 L82 38 H54 Z"/>',
  flame: '<path fill="C" d="M52 4 C58 26 80 34 80 62 C80 82 66 96 50 96 C32 96 20 82 20 64 C20 48 30 40 34 30 C38 42 42 48 48 50 C50 34 44 20 52 4 Z M50 92 C60 92 66 84 66 74 C66 62 56 58 54 46 C48 56 36 62 36 76 C36 86 42 92 50 92 Z" fill-rule="evenodd"/>',
  heart: '<path fill="C" d="M50 90 C20 68 6 52 6 34 C6 20 17 10 30 10 C40 10 46 16 50 24 C54 16 60 10 70 10 C83 10 94 20 94 34 C94 52 80 68 50 90 Z"/>',
  star: '<path fill="C" d="M50 5 L62 37 L96 38 L69 59 L79 92 L50 72 L21 92 L31 59 L4 38 L38 37 Z"/>',
  shield: '<path fill="C" fill-rule="evenodd" d="M50 4 L90 16 V46 C90 72 72 88 50 96 C28 88 10 72 10 46 V16 Z M50 16 L22 24 V46 C22 64 34 76 50 83 Z"/>',
  glove: '<path fill="C" d="M30 14 C30 8 36 4 46 4 H64 C80 4 90 14 90 30 V50 C90 62 84 70 74 72 V80 H34 V72 C22 68 14 58 14 46 C14 38 20 32 28 32 H30 Z M38 32 C38 26 42 22 48 22 H60 C62 22 62 26 60 26 H48 C44 26 42 30 42 34 V48 H38 Z" fill-rule="evenodd"/><rect fill="C" x="30" y="84" width="48" height="12" rx="3"/>',
  basketball: '<g fill="none" stroke="C" stroke-width="5"><circle cx="50" cy="50" r="42"/><path d="M8 50 H92 M50 8 V92 M22 18 C36 34 36 66 22 82 M78 18 C64 34 64 66 78 82"/></g>',
  soccer: '<g fill="none" stroke="C" stroke-width="4.5"><circle cx="50" cy="50" r="42"/><path d="M50 30 L69 44 L62 66 H38 L31 44 Z" fill="C"/><path d="M50 30 V10 M69 44 L88 38 M62 66 L74 84 M38 66 L26 84 M31 44 L12 38"/></g>',
  skull: '<path fill="C" fill-rule="evenodd" d="M50 6 C26 6 10 22 10 44 C10 58 16 66 24 70 V86 C24 90 28 94 32 94 H68 C72 94 76 90 76 86 V70 C84 66 90 58 90 44 C90 22 74 6 50 6 Z M34 40 C26 40 22 46 22 52 C22 58 28 62 34 62 C40 62 44 56 44 50 C44 44 40 40 34 40 Z M66 40 C60 40 56 44 56 50 C56 56 60 62 66 62 C72 62 78 58 78 52 C78 46 74 40 66 40 Z M50 64 L44 76 H56 Z M38 82 V94 H42 V82 Z M48 82 V94 H52 V82 Z M58 82 V94 H62 V82 Z"/>',
  claws: '<g fill="C"><path d="M20 92 C30 60 44 30 70 4 C52 34 40 62 28 94 Z"/><path d="M40 96 C50 64 62 36 86 10 C70 40 58 66 48 98 Z"/><path d="M4 82 C12 56 24 32 46 10 C32 34 22 58 12 84 Z"/></g>',
};
export const ICON_IDS = Object.keys(ICONS);
export const ICON_NAMES = {
  crown: ["כתר", "Crown"],
  star_david: ["מגן דוד", "Star of David"],
  bolt: ["ברק", "Bolt"],
  flame: ["להבה", "Flame"],
  heart: ["לב", "Heart"],
  star: ["כוכב", "Star"],
  shield: ["מגן", "Shield"],
  glove: ["כפפת אגרוף", "Boxing glove"],
  basketball: ["כדורסל", "Basketball"],
  soccer: ["כדורגל", "Football"],
  skull: ["גולגולת", "Skull"],
  claws: ["שריטות", "Claws"],
  fleitman: ["Fleitman", "Fleitman"],
};
export const iconSvg = (id, color) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="512" height="512">${ICONS[id].replace(/"C"/g, `"${color}"`)}</svg>`;

// Guard shape per model (both models share the same geometry in the original).
export const MODELS = {
  fight: { Hf: 1.62, Hb: 0.95, notch: 0.34, t: 0.24, wf: 0.4, wb: 0.56, L: 0.62 },
  team: { Hf: 1.62, Hb: 0.95, notch: 0.34, t: 0.24, wf: 0.4, wb: 0.56, L: 0.62 },
};

export const DEFAULTS = {
  model: "fight",
  color1: "#111214",
  color2: "#1554c0",
  colorMode: "solid",
  finish: "gloss",
  pattern: "fangs",
  patternColor: "#4fb6e8",
  logoId: null,
  logoColor: "#f4f4f1",
  text: "",
  font: "Anton",
  fontWeight: 400,
  textSize: 1,
  textColor: "silver",
  outline: true,
  outlineColor: "#111214",
  number: "",
  logoPlace: "beside",
  logoSize: 1,
  seed: 11,
  textBg: false,
  numberColor: "silver",
};

const isBase = (v) => BASE_COLORS.some((c) => c[0] === v);
const isColor = (v) => v === "gold" || v === "silver" || (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v));
const inRange = (a, b) => (v) => typeof v === "number" && v >= a && v <= b;
const isBool = (v) => typeof v === "boolean";
const VALIDATE = {
  model: (v) => Object.hasOwn(MODELS, v),
  color1: isBase,
  color2: isBase,
  colorMode: (v) => v === "solid" || v === "split",
  finish: () => true,
  pattern: (v) => PATTERNS.includes(v),
  patternColor: isColor,
  logoId: (v) => v === null || v === "fleitman" || ICON_IDS.includes(v),
  logoColor: isColor,
  text: (v) => typeof v === "string" && v.length <= 14,
  font: (v) => FONTS.some((f) => f[0] === v),
  fontWeight: () => true,
  textSize: inRange(0.6, 1.3),
  textColor: isColor,
  numberColor: isColor,
  outline: isBool,
  outlineColor: isColor,
  number: (v) => typeof v === "string" && /^[0-9A-Za-z֐-׿]{0,3}$/.test(v),
  logoPlace: (v) => ["beside", "both", "center", "sides"].includes(v),
  logoSize: inRange(0.5, 1.4),
  seed: (v) => Number.isInteger(v),
  textBg: isBool,
};

function sanitize(obj) {
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) return null;
  if (Object.hasOwn(FONT_RENAMES, obj.font)) obj = { ...obj, font: FONT_RENAMES[obj.font] };
  const out = { ...DEFAULTS };
  for (const [k, v] of Object.entries(obj)) {
    if (!Object.hasOwn(VALIDATE, k)) continue;
    if (!VALIDATE[k](v)) return null;
    out[k] = v;
  }
  out.finish = "gloss";
  out.textBg = false;
  if (!Object.hasOwn(obj, "numberColor")) out.numberColor = out.textColor;
  out.fontWeight = FONTS.find((f) => f[0] === out.font)[1];
  return out;
}

const b64e = (s) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64d = (s) => decodeURIComponent(escape(atob(s.replace(/-/g, "+").replace(/_/g, "/"))));

/** Design code, same "FM2." format as the original site, so existing links keep working. */
export function encodeDesign(st) {
  const diff = {};
  for (const k of Object.keys(DEFAULTS)) {
    if (k !== "fontWeight" && k !== "finish" && st[k] !== DEFAULTS[k]) diff[k] = st[k];
  }
  if (st.number) diff.numberColor = st.numberColor;
  return "FM2." + b64e(JSON.stringify(diff));
}

export function decodeDesign(input) {
  try {
    let s = String(input).trim();
    const m = s.match(/#d=([^&\s]+)/);
    if (m) s = decodeURIComponent(m[1]);
    let json;
    if (s.startsWith("FM2.")) json = b64d(s.slice(4));
    else if (s.startsWith("FM1.")) json = decodeURIComponent(escape(atob(s.slice(4))));
    else return null;
    return sanitize(JSON.parse(json));
  } catch {
    return null;
  }
}

export const storage = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

export const opacityOf = (c) => BASE_COLORS.find((x) => x[0] === c)?.[3] ?? 1;
export const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
export const solidOf = (c) => (c === "gold" ? "#c9a043" : c === "silver" ? "#b9c0c8" : c);
