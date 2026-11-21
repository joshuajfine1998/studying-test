"use client";
// Nike-style option controls: swatch row, pill row, range, text field.
import { useRef } from "react";
import { BASE_COLORS, COLORS, METALS, NEON, NEON_SWATCH, rgba } from "../lib/data";
import { t, colorName } from "../lib/store";
import { useStore } from "../lib/useStore";
import { PlusIcon } from "./icons";

const swatchStyle = (value, alpha = 1) => {
  if (value === "gold") return { background: "linear-gradient(135deg,#6e4f10,#f3d684 40%,#b68628 60%,#fff0b8 80%,#8a6719)" };
  if (value === "silver") return { background: "linear-gradient(135deg,#5f6670,#eef1f4 40%,#9aa2ac 60%,#fff 80%,#6c737c)" };
  if (alpha < 1)
    return {
      background: `linear-gradient(${rgba(value, Math.max(0.72, alpha))},${rgba(value, Math.max(0.72, alpha))}),repeating-conic-gradient(#d6d6d6 0 25%,#fff 0 50%) 0 0/10px 10px`,
    };
  return { background: value === NEON ? NEON_SWATCH : value };
};

/**
 * One row of round colour swatches; the selected one is ringed and named underneath (Nike style).
 * kind: "base" (guard colours, with a clear group) or "art" (palette + gold/silver + custom colour).
 */
export function Swatches({ field, kind = "art", onPick }) {
  const { st, lang } = useStore();
  const value = st[field];
  const list = kind === "base" ? BASE_COLORS : [...COLORS, ...METALS];
  const known = list.some((c) => c[0] === value);
  const raf = useRef(0);
  return (
    <div className="swatches" role="radiogroup" aria-label={t(field)}>
      {list.map(([v, he, en, alpha = 1]) => {
        const name = lang === "he" ? he : en;
        const on = v === value;
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={name}
            title={name}
            className={"sw" + (on ? " on" : "")}
            onClick={() => onPick(v)}
          >
            <span className="sw-dot" style={swatchStyle(v, alpha)} />
            {on && <span className="sw-name">{name}</span>}
          </button>
        );
      })}
      {kind !== "base" && (
        <label className={"sw sw-custom" + (!known ? " on" : "")} title={t("custom")}>
          <span className="sw-dot" style={!known && value?.startsWith("#") ? { background: value } : undefined}>
            <PlusIcon width={14} height={14} />
          </span>
          <input
            type="color"
            aria-label={t("custom")}
            value={value?.startsWith("#") ? value : "#ffffff"}
            onChange={(e) => {
              const c = e.target.value;
              cancelAnimationFrame(raf.current);
              raf.current = requestAnimationFrame(() => onPick(c));
            }}
          />
          {!known && <span className="sw-name">{colorName(value, field)}</span>}
        </label>
      )}
    </div>
  );
}

export function Pills({ options, value, onPick, label }) {
  return (
    <div className="pills" role="radiogroup" aria-label={label}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={"pill" + (value === v ? " on" : "")} onClick={() => onPick(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Range({ id, min, max, step, value, onChange, label }) {
  return (
    <div className="range">
      <input id={id} type="range" min={min} max={max} step={step} value={value} aria-label={label} onChange={(e) => onChange(+e.target.value)} />
    </div>
  );
}
