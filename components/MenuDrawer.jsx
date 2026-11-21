"use client";
// Nike's builder "Menu": every step with its current choice, plus design actions.
import { useEffect, useRef, useState } from "react";
import { t, STEPS, goStep, summaryRows, designLink, designCode, loadCode, resetDesign, downloadImage, toast } from "../lib/store";
import { useStore } from "../lib/useStore";
import { CloseIcon } from "./icons";

export default function MenuDrawer({ open, onClose }) {
  const { st, step, lang } = useStore();
  const [loadOpen, setLoadOpen] = useState(false);
  const [code, setCode] = useState("");
  const panel = useRef(null);
  const rows = summaryRows();
  const valueFor = (s) => {
    const by = { model: 0, colors: 1, design: 2, text: 3 };
    if (s === "logo") return rows[rows.length - 1][1];
    if (s === "order") return "";
    if (s === "text" && st.number) return `${rows[3][1]} · ${rows[4][1]}`;
    return rows[by[s]]?.[1] ?? "";
  };

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const esc = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, onClose]);

  const copy = async () => {
    const v = designLink() || designCode();
    try {
      await navigator.clipboard.writeText(v);
      toast(t("copied"));
    } catch {
      setLoadOpen(true);
      setCode(v);
    }
  };

  return (
    <>
      <div className={"scrim" + (open ? " open" : "")} onClick={onClose} aria-hidden="true" />
      <aside className={"drawer" + (open ? " open" : "")} aria-hidden={!open} aria-label={t("summary")} ref={panel} tabIndex={-1} inert={!open ? true : undefined}>
        <div className="drawer-head">
          <h2>{t("summary")}</h2>
          <button type="button" className="circle-btn" onClick={onClose} aria-label="×">
            <CloseIcon width={18} height={18} />
          </button>
        </div>
        <ol className="parts">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button
                type="button"
                className={"part" + (s === step ? " on" : "")}
                onClick={() => {
                  goStep(s);
                  onClose();
                }}
              >
                <span className="part-n">{i + 1}</span>
                <span className="part-txt">
                  <span className="part-name">{t("tab_" + s)}</span>
                  {valueFor(s) && <span className="part-val">{valueFor(s)}</span>}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div className="drawer-actions">
          <button
            type="button"
            className="link-btn"
            onClick={async () => {
              const ok = await downloadImage();
              if (!ok) toast(t("gl_fail"), { bad: true });
            }}
          >
            {t("download")}
          </button>
          <button type="button" className="link-btn" onClick={copy}>
            {designLink() ? t("copy") : t("copy_code")}
          </button>
          <button type="button" className="link-btn" onClick={() => setLoadOpen((v) => !v)} aria-expanded={loadOpen}>
            {t("load")}
          </button>
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              resetDesign();
              onClose();
            }}
          >
            {t("reset")}
          </button>
        </div>
        {loadOpen && (
          <div className="loadbox">
            <input className="input" dir="ltr" value={code} placeholder={t("load_ph")} aria-label={t("a_code")} onChange={(e) => setCode(e.target.value)} />
            <button
              type="button"
              className="btn btn-dark"
              onClick={() => {
                if (!loadCode(code)) return toast(t("load_bad"), { bad: true });
                setCode("");
                setLoadOpen(false);
              }}
            >
              {t("load_go")}
            </button>
          </div>
        )}
        <p className="drawer-note" lang={lang}>
          {t("disclaimer")}
        </p>
      </aside>
    </>
  );
}
