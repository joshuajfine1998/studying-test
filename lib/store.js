// Configurator state and behaviour, ported from the original site's controller.
// A small external store (React reads it through useSyncExternalStore in lib/useStore.js).
import {
  I18N, DEFAULTS, MODELS, BASE_COLORS, COLORS, METALS, FONTS, FONTS_CSS, HEBREW_RE, HEBREW_FALLBACK_FONT,
  NEON, ICON_NAMES, WHATSAPP, encodeDesign, decodeDesign, storage, opacityOf, rgba,
} from "./data";
import { buildGuard } from "./geometry";
import { canvasMap, paintBase, paintArtwork } from "./paint";
import { loadLibraryLogo, tint, readUpload } from "./logos";

export const STEPS = ["model", "colors", "design", "text", "logo", "order"];

let state = {
  st: { ...DEFAULTS },
  lang: "he",
  step: "model",
  visited: [],
  hasLogo: false, // an active logo (library or upload) exists
  uploadName: "",
  fontNote: "",
  toast: null,
  artVersion: 0, // bumps whenever the artwork is repainted (pattern thumbnails listen to it)
  booted: false,
  glFailed: false,
};
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const set = (patch) => {
  state = { ...state, ...patch };
  emit();
};
export const getState = () => state;
export const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export const t = (key, lang = state.lang) => I18N[lang][key] ?? key;

/* ---------------- runtime objects (not React state) ---------------- */
const rt = {
  viewer: null,
  guard: null,
  map: null,
  baseCanvas: null,
  artCanvas: null,
  logo: null, // canvas/image drawn on the guard
  upload: null,
  paintQueued: false,
  fontsPromise: null,
  saveTimer: 0,
  toastTimer: 0,
  texSize: 4096,
};
export const runtime = rt;

const reduceMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isMobile = () => typeof window !== "undefined" && window.matchMedia("(max-width: 900px)").matches;

/* ---------------- naming helpers ---------------- */
export function colorName(value, key) {
  if (!value) return "";
  const list = key === "color1" || key === "color2" ? BASE_COLORS : [...COLORS, ...METALS];
  const hit = list.find((c) => c[0] === value);
  return hit ? (state.lang === "he" ? hit[1] : hit[2]) : value.toUpperCase();
}

function logoSummary() {
  const st = state.st;
  if (st.logoId) return ICON_NAMES[st.logoId][state.lang === "he" ? 0 : 1] + (st.logoId !== "fleitman" ? ` · ${colorName(st.logoColor, "logoColor")}` : "");
  return rt.upload ? t("logo_uploaded") : t("no");
}

export function summaryRows() {
  const st = state.st;
  return [
    [t("s_model"), st.model === "fight" ? "Fight" : "Team"],
    [t("s_colors"), st.colorMode === "solid" ? colorName(st.color1, "color1") : `${colorName(st.color1, "color1")} · ${colorName(st.color2, "color2")} (${t("cm_" + st.colorMode)})`],
    [t("s_pattern"), t("p_" + st.pattern) + (st.pattern !== "none" && st.pattern !== "flag" ? ` · ${colorName(st.patternColor, "patternColor")}` : "")],
    [t("s_text"), st.text ? `${st.text} · ${colorName(st.textColor, "textColor")}` : t("no")],
    ...(st.number ? [[t("s_number"), `${st.number} · ${colorName(st.numberColor, "numberColor")}`]] : []),
    [t("s_logo"), logoSummary()],
  ];
}

const shareBase = () => {
  try {
    if (window.top === window && /^https?:$/.test(location.protocol)) return location.origin + location.pathname;
  } catch {}
  return "";
};
export const designLink = () => {
  const b = shareBase();
  return b ? `${b}#d=${encodeDesign(state.st)}` : "";
};
export const designCode = () => encodeDesign(state.st);

/* ---------------- painting ---------------- */
const isNeon = () => state.st.color1 === NEON && (state.st.colorMode === "solid" || state.st.color2 === NEON);
// Neon is painted at its true bright value; the viewer adds a slight glow so it reads as fluorescent
// plastic on the light studio background (the original darkened it for its dark page).
const neonShade = (c) => c;

function rebuildGuard() {
  rt.guard = buildGuard(MODELS[state.st.model]);
  rt.map = canvasMap(rt.guard, rt.texSize);
  for (const c of [rt.baseCanvas, rt.artCanvas]) {
    c.width = rt.map.W;
    c.height = rt.map.Hc;
  }
  rt.viewer?.setGuard(rt.guard, rt.baseCanvas, rt.artCanvas);
}

function applyLook() {
  const st = state.st;
  const transparent = opacityOf(st.color1) < 1 || (st.colorMode === "split" && opacityOf(st.color2) < 1);
  rt.viewer?.setLook({ transparent, neon: isNeon() });
}

export function repaint() {
  if (rt.paintQueued || !rt.map) return;
  rt.paintQueued = true;
  requestAnimationFrame(() => {
    rt.paintQueued = false;
    const st = state.st;
    const b = rt.baseCanvas.getContext("2d"), a = rt.artCanvas.getContext("2d");
    const baseSt = { ...st, color1: rgba(neonShade(st.color1), opacityOf(st.color1)), color2: rgba(neonShade(st.color2), opacityOf(st.color2)) };
    b.clearRect(0, 0, rt.map.W, rt.map.Hc);
    paintBase(b, rt.map, baseSt);
    a.clearRect(0, 0, rt.map.W, rt.map.Hc);
    paintArtwork(a, rt.map, st, { logo: rt.logo });
    rt.viewer?.refreshArt();
    set({ artVersion: state.artVersion + 1 });
    scheduleSave();
  });
}

function scheduleSave() {
  clearTimeout(rt.saveTimer);
  rt.saveTimer = setTimeout(() => {
    const code = encodeDesign(state.st);
    storage.set("fm-design", code);
    if (shareBase())
      try {
        history.replaceState(null, "", "#d=" + code);
      } catch {}
  }, 250);
}

/* ---------------- fonts ---------------- */
export function loadFontCatalog() {
  if (rt.fontsPromise) return rt.fontsPromise;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = FONTS_CSS;
  rt.fontsPromise = new Promise((res) => {
    link.onload = res;
    link.onerror = res;
    setTimeout(res, 4000);
  });
  document.head.append(link);
  rt.fontsPromise.then(ensureFont);
  return rt.fontsPromise;
}

async function ensureFont() {
  const st = state.st;
  try {
    await document.fonts.load(`${st.fontWeight} 80px "${st.font}"`, (st.text || "A") + (st.number || "1"));
  } catch {}
  repaint();
}

/** Hebrew text needs a Hebrew font: switch automatically, as the original did. */
function checkHebrew(st) {
  const heb = HEBREW_RE.test(st.text + st.number);
  const f = FONTS.find((x) => x[0] === st.font);
  if (heb && f[2] === "Latin") {
    return { st: { ...st, font: HEBREW_FALLBACK_FONT, fontWeight: 400 }, note: t("font_switched").replace("{f}", HEBREW_FALLBACK_FONT) };
  }
  return { st, note: heb ? state.fontNote : "" };
}

/* ---------------- logos ---------------- */
async function refreshLogo() {
  const st = state.st;
  if (!st.logoId) {
    rt.logo = rt.upload;
    set({ hasLogo: !!rt.logo });
    repaint();
    return;
  }
  const id = st.logoId, color = st.logoColor;
  const img = await loadLibraryLogo(id);
  if (state.st.logoId !== id || state.st.logoColor !== color || !img) return;
  rt.logo = id === "fleitman" ? img : tint(img, color);
  set({ hasLogo: true });
  repaint();
}

export async function uploadLogo(file) {
  const c = await readUpload(file);
  if (!c) return false;
  rt.upload = c;
  rt.logo = c;
  set({ st: { ...state.st, logoId: null }, uploadName: file.name, hasLogo: true });
  repaint();
  return true;
}

export function removeLogo() {
  rt.logo = null;
  rt.upload = null;
  set({ st: { ...state.st, logoId: null }, uploadName: "", hasLogo: false });
  repaint();
}

export function pickLibraryLogo(id) {
  if (state.st.logoId === id) return update("logoId", null);
  rt.upload = null;
  set({ uploadName: "" });
  update("logoId", id);
}

/* ---------------- updates ---------------- */
export function update(key, value) {
  let st = { ...state.st, [key]: value };
  let note = state.fontNote;
  if (key === "text" || key === "number") {
    const r = checkHebrew(st);
    st = r.st;
    note = r.note;
  }
  if (key === "font") note = "";
  set({ st, fontNote: note });
  if (key === "model") rebuildGuard();
  if (key === "color1" || key === "color2" || key === "colorMode" || key === "model") applyLook();
  if (key === "logoId" || key === "logoColor") refreshLogo();
  if (key === "text" || key === "number" || key === "font") {
    loadFontCatalog();
    ensureFont();
  }
  repaint();
}

export function setFont(family, weight) {
  set({ st: { ...state.st, font: family, fontWeight: weight }, fontNote: "" });
  ensureFont();
}

export function goView(name, dur) {
  rt.viewer?.goView(name, dur);
}

export function setLang(lang) {
  storage.set("fm-lang", lang);
  set({ lang });
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "he" ? "rtl" : "ltr";
  document.title = lang === "he" ? "Fleitman Mouthguard · עיצוב מגן שיניים" : "Fleitman Mouthguard · Design your mouthguard";
}

export function goStep(step) {
  const visited = state.visited.includes(state.step) || step === state.step ? state.visited : [...state.visited, state.step];
  set({ step, visited });
  storage.set("fm-step", step);
  if (step === "text") loadFontCatalog();
}

export function toast(text, { bad = false, action = null, ms = 3200 } = {}) {
  clearTimeout(rt.toastTimer);
  set({ toast: { text, bad, action } });
  rt.toastTimer = setTimeout(() => set({ toast: null }), ms);
}
export const clearToast = () => set({ toast: null });

function replaceDesign(st) {
  const modelChanged = st.model !== state.st.model;
  set({ st });
  if (modelChanged) rebuildGuard();
  applyLook();
  refreshLogo();
  const r = checkHebrew(st);
  set({ st: r.st, fontNote: r.note });
  if (st.text || st.number) loadFontCatalog();
  ensureFont();
}

export function loadCode(code) {
  const st = decodeDesign(code);
  if (!st) return false;
  replaceDesign(st);
  return true;
}

export function resetDesign() {
  const prev = { st: { ...state.st }, upload: rt.upload, uploadName: state.uploadName };
  rt.logo = null;
  rt.upload = null;
  set({ uploadName: "", hasLogo: false });
  replaceDesign({ ...DEFAULTS });
  goView("front");
  toast(t("reset_done"), {
    ms: 8000,
    action: {
      label: t("undo"),
      fn: () => {
        rt.upload = prev.upload;
        set({ uploadName: prev.uploadName });
        replaceDesign(prev.st);
      },
    },
  });
}

/* ---------------- order ---------------- */
export function orderMessage(form) {
  const v = (k) => (form[k] || "").trim();
  const minor = v("age") !== "" && +v("age") >= 3 && +v("age") < 18;
  const lines = [t("m_hello"), "", `${t("o_name")}: ${v("name")}`, `${t("o_phone")}: ${v("phone")}`, `${t("o_age")}: ${v("age")}`];
  if (minor && v("parent")) lines.push(`${t("o_parent")}: ${v("parent")}`);
  lines.push(
    `${t("o_sport")}: ${v("sport")}`,
    `${t("o_braces")} ${form.braces ? t(form.braces === "yes" ? "yes" : "o_no") : ""}`,
    "",
    ...summaryRows().map(([k, val]) => `${k}: ${val}`),
  );
  if (v("notes")) lines.push("", `${t("o_notes").replace(/ \(.*\)/, "")}: ${v("notes")}`);
  const link = designLink();
  lines.push("", link ? `${t("m_link")}: ${link}` : `${t("m_code")}: ${designCode()}`);
  lines.push("", t("m_img"));
  if (rt.upload) lines.push(t("m_logo"));
  return lines.join("\n");
}
export const whatsappUrl = (form) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(orderMessage(form))}`;

export function validateOrder(form) {
  const v = (k) => (form[k] || "").trim();
  const e = {};
  if (v("name").length < 2) e.name = t("e_name");
  const digits = v("phone").replace(/\D/g, "");
  if (digits.length < 9 || digits.length > 13) e.phone = t("e_phone");
  const age = +v("age");
  if (!v("age") || !(age >= 3 && age <= 99)) e.age = t("e_age");
  if (v("sport").length < 2) e.sport = t("e_sport");
  if (v("age") !== "" && age >= 3 && age < 18 && v("parent").length < 2) e.parent = t("e_parent");
  if (!form.braces) e.braces = t("e_braces");
  return e;
}

export const hasUpload = () => !!rt.upload;

export const imageFileName = () =>
  `fleitman-${(state.st.text || "").trim().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").toLowerCase() || "design"}.png`;

export async function snapshotCanvas(w, h) {
  if (!rt.viewer) return null;
  try {
    return await rt.viewer.snapshot(w, h);
  } catch {
    return null;
  }
}

export async function downloadImage() {
  const c = await snapshotCanvas(1600, 1200);
  if (!c) return false;
  const a = document.createElement("a");
  a.href = c.toDataURL("image/png");
  a.download = imageFileName();
  document.body.append(a);
  a.click();
  a.remove();
  return true;
}

/* ---------------- boot ---------------- */
export function attachViewer(viewer) {
  rt.viewer = viewer;
  if (rt.guard) {
    viewer.setGuard(rt.guard, rt.baseCanvas, rt.artCanvas);
    applyLook();
    repaint();
  }
}

export function boot() {
  if (state.booted) return;
  rt.baseCanvas = document.createElement("canvas");
  rt.artCanvas = document.createElement("canvas");
  const small = Math.min(screen.width, screen.height) < 700 || (navigator.deviceMemory && navigator.deviceMemory <= 4);
  rt.texSize = small ? 2048 : 4096;

  const lang = storage.get("fm-lang") === "en" ? "en" : "he";
  const fromLink = location.hash.includes("d=") ? decodeDesign(location.hash) : null;
  const saved = !fromLink && storage.get("fm-design") ? decodeDesign(storage.get("fm-design")) : null;
  const st = fromLink || saved || { ...DEFAULTS };
  const restored = !!saved && JSON.stringify(saved) !== JSON.stringify(DEFAULTS);
  const savedStep = storage.get("fm-step");
  set({ st, booted: true, step: restored && STEPS.includes(savedStep) && savedStep !== "order" ? savedStep : "model" });
  setLang(lang);
  rebuildGuard();
  applyLook();
  if (st.logoId) refreshLogo();
  if (st.text || st.number) loadFontCatalog();
  ensureFont();
  document.fonts?.ready.then(() => repaint());
  if (restored) setTimeout(() => toast(t("restored")), 600);
  // Same debugging handle the original exposed as window.__fm.
  window.__fm = { get st() { return state.st; }, set: update, goView, openTab: goStep, encode: designCode, decode: decodeDesign, orderText: orderMessage, runtime: rt };
}

export const setGlFailed = () => set({ glFailed: true });
export const isMobileView = isMobile;
export const prefersReducedMotion = reduceMotion;
