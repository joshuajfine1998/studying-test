"use client";
// The Nike By You builder tray: "← Step n/6 →" navigation, section pills, and one row of options.
import { useEffect, useMemo, useRef, useState } from "react";
import { PATTERNS, FONTS, HEBREW_RE, ICONS, ICON_IDS, ICON_NAMES } from "../lib/data";
import { canvasMap, paintBase, paintArtwork } from "../lib/paint";
import {
  t, STEPS, update, setFont, goStep, goView, pickLibraryLogo, uploadLogo, removeLogo, runtime, loadFontCatalog,
} from "../lib/store";
import { useStore } from "../lib/useStore";
import { Swatches, Pills, Range } from "./Controls";
import { ArrowLeft, ArrowRight, ChevronDown, MenuIcon, UploadIcon } from "./icons";

/** Sections shown inside each of the six original steps. `view` is the camera angle. */
function sectionsFor(step, st, hasLogo) {
  switch (step) {
    case "model":
      return [{ id: "model", label: "tab_model", view: "intro" }];
    case "colors":
      return [
        { id: "color1", label: "color1", view: "three" },
        { id: "colorMode", label: "colorMode", view: "three" },
        ...(st.colorMode === "split" ? [{ id: "color2", label: "color2", view: "front" }] : []),
      ];
    case "design":
      return [
        { id: "pattern", label: "pattern", view: "front" },
        ...(st.pattern !== "none" && st.pattern !== "flag" ? [{ id: "patternColor", label: "patternColor", view: "front" }] : []),
      ];
    case "text":
      return [
        { id: "text", label: "text", view: "name" },
        { id: "font", label: "font", view: "name" },
        { id: "size", label: "size", view: "name" },
        { id: "textColor", label: "textColor", view: "name" },
        { id: "outline", label: "outline", view: "name" },
        { id: "number", label: "number", view: "side" },
        ...(st.number ? [{ id: "numberColor", label: "numberColor", view: "side" }] : []),
      ];
    case "logo":
      return [
        { id: "lib", label: "lib", view: "front" },
        ...(st.logoId && st.logoId !== "fleitman" ? [{ id: "logoColor", label: "lib_color", view: "front" }] : []),
        { id: "upload", label: "logo", view: "front" },
        ...(hasLogo ? [{ id: "logoPlace", label: "logo_place", view: "front" }, { id: "logoSize", label: "logo_size", view: "front" }] : []),
      ];
    default:
      return [];
  }
}

function PatternTiles() {
  const { st, artVersion } = useStore();
  const refs = useRef({});
  const [hover, setHover] = useState(null);
  // Thumbnails reuse the real painter on a small canvas (same approach as the original site).
  const key = `${st.color1}|${st.color2}|${st.colorMode}|${st.patternColor}|${st.model}`;
  useEffect(() => {
    const guard = runtime.guard;
    if (!guard) return;
    const dark = (c) => {
      if (!c?.startsWith("#")) return c;
      const n = parseInt(c.slice(1), 16);
      const l = (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
      return l < 0.14 ? "#3a3a3c" : c;
    };
    const s = { ...st, text: "", number: "", color1: dark(st.color1), color2: dark(st.color2), logoId: null };
    const map = canvasMap(guard, 1024);
    const base = document.createElement("canvas"), art = document.createElement("canvas");
    base.width = art.width = 1024;
    base.height = art.height = map.Hc;
    paintBase(base.getContext("2d"), map, { ...s, finish: "gloss" });
    const x0 = map.X(map.lm.sideL - 0.03), w = map.X(map.lm.sideR + 0.03) - x0, h = base.height * 0.98;
    for (const p of PATTERNS) {
      const c = refs.current[p];
      if (!c) continue;
      const a = art.getContext("2d");
      a.clearRect(0, 0, 1024, art.height);
      paintArtwork(a, map, { ...s, pattern: p }, {});
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, c.width, c.height);
      if (p !== "none") ctx.drawImage(base, x0, 0, w, h, 0, 0, c.width, c.height);
      ctx.drawImage(art, x0, 0, w, h, 0, 0, c.width, c.height);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, artVersion > 0]);
  return (
    <div className="tiles" role="radiogroup" aria-label={t("pattern")}>
      {PATTERNS.map((p) => {
        const on = st.pattern === p;
        return (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={on}
            className={"tile" + (on ? " on" : "")}
            data-val={p}
            onClick={() => update("pattern", p)}
            onMouseEnter={() => setHover(p)}
            onMouseLeave={() => setHover(null)}
            title={t("p_" + p)}
          >
            <canvas ref={(el) => (refs.current[p] = el)} width={240} height={100} />
            {(on || hover === p) && <span className="sw-name">{t("p_" + p)}</span>}
          </button>
        );
      })}
    </div>
  );
}

function FontChips() {
  const { st, fontNote } = useStore();
  useEffect(() => {
    loadFontCatalog();
  }, []);
  const heb = HEBREW_RE.test(st.text + st.number);
  const preview = (st.text || "").trim() || "NOAM";
  const list = useMemo(() => {
    const l = [...FONTS];
    if (heb) l.sort((a, b) => (a[2] === "Hebrew" ? -1 : 0) - (b[2] === "Hebrew" ? -1 : 0));
    return l;
  }, [heb]);
  return (
    <>
      <div className="fonts" role="radiogroup" aria-label={t("font")}>
        {list.map(([f, w, script]) => {
          const off = heb && script === "Latin";
          const on = st.font === f;
          return (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={on}
              aria-disabled={off}
              disabled={off}
              title={off ? t("font_latin_off") : script === "Hebrew" ? `${f} · ${t("font_he")}` : f}
              className={"font-chip" + (on ? " on" : "")}
              onClick={() => setFont(f, w)}
            >
              <span style={{ fontFamily: `"${f}"`, fontWeight: w }}>{preview}</span>
              {on && <span className="sw-name">{script === "Hebrew" ? `${f} · ${t("font_he")}` : f}</span>}
            </button>
          );
        })}
      </div>
      {fontNote && (
        <p className="note ok" role="status">
          {fontNote}
        </p>
      )}
    </>
  );
}

function LogoLibrary() {
  const { st, lang } = useStore();
  return (
    <div className="icons" role="radiogroup" aria-label={t("lib")}>
      {["fleitman", ...ICON_IDS].map((id) => {
        const name = ICON_NAMES[id][lang === "he" ? 0 : 1];
        const on = st.logoId === id;
        return (
          <button key={id} type="button" role="radio" aria-checked={on} aria-label={name} title={name} className={"icon" + (on ? " on" : "")} onClick={() => pickLibraryLogo(id)}>
            {id === "fleitman" ? (
              <img src="/logo-f.png" alt="" className="icon-f" />
            ) : (
              <svg viewBox="0 0 100 100" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[id].replace(/"C"/g, '"currentColor"') }} />
            )}
            {on && <span className="sw-name">{name}</span>}
          </button>
        );
      })}
    </div>
  );
}

function LogoUpload() {
  const { uploadName, hasLogo } = useStore();
  const [over, setOver] = useState(false);
  const [bad, setBad] = useState(false);
  const fileRef = useRef(null);
  const take = async (file) => {
    if (!file) return;
    const ok = await uploadLogo(file);
    setBad(!ok);
    if (!ok && fileRef.current) fileRef.current.value = "";
  };
  return (
    <div className="upload-row">
      <label
        className={"drop" + (over ? " over" : "")}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          take(e.dataTransfer.files[0]);
        }}
      >
        <UploadIcon width={20} height={20} />
        <span>{uploadName || t("logo_drop")}</span>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp" onChange={(e) => take(e.target.files[0])} />
      </label>
      {hasLogo && (
        <button
          type="button"
          className="link-btn"
          onClick={() => {
            removeLogo();
            if (fileRef.current) fileRef.current.value = "";
          }}
        >
          {t("logo_remove")}
        </button>
      )}
      {bad ? (
        <p className="note bad" role="alert">
          {t("logo_bad")}
        </p>
      ) : (
        <p className="note">{t("logo_hint")}</p>
      )}
    </div>
  );
}

function Section({ id }) {
  const { st } = useStore();
  switch (id) {
    case "model":
      return (
        <div className="stack">
          <Pills label={t("tab_model")} value={st.model} onPick={(v) => update("model", v)} options={[["fight", "Fight"], ["team", "Team"]]} />
          <p className="note">{t(st.model === "fight" ? "model_fight_d" : "model_team_d")}</p>
        </div>
      );
    case "color1":
      return <Swatches field="color1" kind="base" onPick={(v) => update("color1", v)} />;
    case "color2":
      return <Swatches field="color2" kind="base" onPick={(v) => update("color2", v)} />;
    case "colorMode":
      return <Pills label={t("colorMode")} value={st.colorMode} onPick={(v) => update("colorMode", v)} options={[["solid", t("cm_solid")], ["split", t("cm_split")]]} />;
    case "pattern":
      return <PatternTiles />;
    case "patternColor":
      return <Swatches field="patternColor" onPick={(v) => update("patternColor", v)} />;
    case "text":
      return (
        <div className="field-row">
          <input
            className="input"
            id="text"
            maxLength={14}
            autoComplete="off"
            placeholder={t("text_ph")}
            aria-label={t("text")}
            value={st.text}
            onChange={(e) => update("text", e.target.value)}
          />
          <span className="count" aria-hidden="true">
            {st.text.length}/14
          </span>
        </div>
      );
    case "font":
      return <FontChips />;
    case "size":
      return <Range id="size" min={0.6} max={1.3} step={0.05} value={st.textSize} label={t("size")} onChange={(v) => update("textSize", v)} />;
    case "textColor":
      return <Swatches field="textColor" onPick={(v) => update("textColor", v)} />;
    case "outline":
      return (
        <div className="stack">
          <Pills label={t("outline")} value={st.outline} onPick={(v) => update("outline", v)} options={[[false, t("no")], [true, t("yes")]]} />
          {st.outline && <Swatches field="outlineColor" onPick={(v) => update("outlineColor", v)} />}
        </div>
      );
    case "number":
      return (
        <div className="stack">
          <div className="field-row">
            <input
              className="input input-sm"
              id="number"
              maxLength={3}
              autoComplete="off"
              placeholder={t("number_ph")}
              aria-label={t("number")}
              value={st.number}
              onFocus={() => goView("side")}
              onChange={(e) => update("number", e.target.value.replace(/[^0-9A-Za-z֐-׿]/g, "").slice(0, 3))}
            />
          </div>
          <p className="note">{t("number_hint")}</p>
        </div>
      );
    case "numberColor":
      return <Swatches field="numberColor" onPick={(v) => update("numberColor", v)} />;
    case "lib":
      return <LogoLibrary />;
    case "logoColor":
      return <Swatches field="logoColor" onPick={(v) => update("logoColor", v)} />;
    case "upload":
      return <LogoUpload />;
    case "logoPlace":
      return (
        <Pills
          label={t("logo_place")}
          value={st.logoPlace}
          onPick={(v) => update("logoPlace", v)}
          options={[["beside", t("lp_beside")], ["both", t("lp_both")], ["center", t("lp_center")], ["sides", t("lp_sides")]]}
        />
      );
    case "logoSize":
      return <Range id="logoSize" min={0.5} max={1.4} step={0.05} value={st.logoSize} label={t("logo_size")} onChange={(v) => update("logoSize", v)} />;
    default:
      return null;
  }
}

export default function Tray({ onMenu, collapsed, onToggleCollapse }) {
  const { st, step, hasLogo, lang } = useStore();
  const sections = sectionsFor(step, st, hasLogo);
  const [active, setActive] = useState(sections[0]?.id);
  const index = STEPS.indexOf(step);
  const rtl = lang === "he";

  // New step: open its first section and move the camera there.
  useEffect(() => {
    const first = sectionsFor(step, st, hasLogo)[0];
    if (first) {
      setActive(first.id);
      goView(first.view);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);
  // A section can disappear (e.g. split -> solid hides "second colour").
  useEffect(() => {
    if (!sections.some((s) => s.id === active) && sections[0]) setActive(sections[0].id);
  }, [sections, active]);

  const pickSection = (s) => {
    setActive(s.id);
    goView(s.view);
  };
  const go = (d) => {
    const next = STEPS[index + d];
    if (next) goStep(next);
  };
  const Prev = rtl ? ArrowRight : ArrowLeft;
  const Next = rtl ? ArrowLeft : ArrowRight;

  return (
    <section className={"tray" + (collapsed ? " collapsed" : "")} aria-label={t("a_steps")}>
      <div className="tray-head">
        <button type="button" className="circle-btn" onClick={onToggleCollapse} aria-expanded={!collapsed} aria-label={t(collapsed ? "a_expand" : "a_shrink")}>
          <ChevronDown width={18} height={18} style={{ transform: collapsed ? "rotate(180deg)" : "none" }} />
        </button>
        <nav className="stepper" aria-label={t("a_steps")}>
          <button type="button" className="arrow" onClick={() => go(-1)} disabled={index === 0} aria-label={t("back")}>
            <Prev width={20} height={20} />
          </button>
          <span className="step-label" aria-live="polite">
            {t("tab_" + step)} <span className="step-count">{index + 1}/{STEPS.length}</span>
          </span>
          <button
            type="button"
            className="arrow"
            onClick={() => go(1)}
            aria-label={STEPS[index + 1] === "order" ? t("order_go") : t("next_to").replace("{s}", t("tab_" + STEPS[index + 1]))}
          >
            <Next width={20} height={20} />
          </button>
        </nav>
        <button type="button" className="menu-btn" onClick={onMenu}>
          <MenuIcon width={16} height={16} />
          <span>{t("summary")}</span>
        </button>
      </div>
      {!collapsed && (
        <div className="tray-body">
          {sections.length > 1 && (
            <div className="sections" role="tablist" aria-label={t("tab_" + step)}>
              {sections.map((s) => (
                <button key={s.id} type="button" role="tab" aria-selected={active === s.id} className={"section" + (active === s.id ? " on" : "")} onClick={() => pickSection(s)}>
                  {t(s.label)}
                </button>
              ))}
            </div>
          )}
          <div className="options" key={active}>
            <Section id={active} />
          </div>
        </div>
      )}
    </section>
  );
}
