"use client";
// Nike By You-style builder for the Fleitman mouthguard.
import { useCallback, useEffect, useRef, useState } from "react";
import { createViewer } from "../lib/viewer";
import { boot, attachViewer, t, goStep, setLang, designLink, designCode, toast, clearToast, setGlFailed, prefersReducedMotion } from "../lib/store";
import { useStore } from "../lib/useStore";
import { PHONE_DISPLAY } from "../lib/data";
import Tray from "./Tray";
import MenuDrawer from "./MenuDrawer";
import OrderPage from "./OrderPage";
import { ShareIcon } from "./icons";

export default function Builder() {
  const canvasRef = useRef(null);
  const { step, lang, st, toast: note, glFailed, artVersion } = useStore();
  const [menu, setMenu] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const ordering = step === "order";

  useEffect(() => {
    boot();
    let viewer = null;
    try {
      viewer = createViewer(canvasRef.current, { reducedMotion: prefersReducedMotion() });
      attachViewer(viewer);
      setTimeout(() => viewer.goView("intro", 10), 0);
    } catch (e) {
      console.error(e);
      setGlFailed();
    }
    return () => viewer?.dispose();
  }, []);

  const share = useCallback(async () => {
    const v = designLink() || designCode();
    try {
      if (navigator.share && window.matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "Fleitman Mouthguard", url: designLink() || undefined, text: designLink() ? undefined : v });
        return;
      }
      await navigator.clipboard.writeText(v);
      toast(t("copied"));
    } catch {}
  }, []);

  const otherLang = lang === "he" ? "en" : "he";

  return (
    <div className={"app" + (ordering ? " is-order" : "")}>
      <a className="skip" href="#tray">
        {t("title")}
      </a>

      {/* ---------- Builder ---------- */}
      <div className="builder" aria-hidden={ordering} inert={ordering ? true : undefined}>
        <section className="stage" aria-label={t("a_stage")}>
          <canvas ref={canvasRef} className="stage-canvas" role="img" aria-label={t("a_stage")} />
          {!glFailed && artVersion === 0 && <div className="stage-msg">{t("loading")}</div>}
          {glFailed && (
            <div className="stage-msg">
              <div>
                <p>{t("gl_fail")}</p>
                <p>
                  <a href="https://wa.me/972523020449" target="_blank" rel="noopener noreferrer">
                    {t("gl_wa")}
                  </a>{" "}
                  ·{" "}
                  <a href="tel:+972523020449" dir="ltr">
                    {PHONE_DISPLAY}
                  </a>
                </p>
              </div>
            </div>
          )}

          <header className="stage-top">
            <div className="product">
              <img className="brand" src="/logo-round-dark.png" alt="Fleitman Mouthguard" width={44} height={44} />
              <div className="product-txt">
                <h1 className="product-name">Fleitman Mouthguard</h1>
                <p className="product-sub">{st.model === "fight" ? "Fight" : "Team"}</p>
              </div>
            </div>
            <div className="top-actions">
              <button type="button" className="lang-btn" lang={otherLang} onClick={() => setLang(otherLang)} aria-label={t("a_lang")}>
                {otherLang === "he" ? "עברית" : "English"}
              </button>
              <button type="button" className="circle-btn" onClick={share} aria-label={designLink() ? t("copy") : t("copy_code")} title={designLink() ? t("copy") : t("copy_code")}>
                <ShareIcon width={16} height={16} />
              </button>
              <button type="button" className="done-btn" onClick={() => goStep("order")}>
                {t("order_go")}
              </button>
            </div>
          </header>
          <p className="disclaimer">{t("disclaimer")}</p>
        </section>

        <div id="tray">
          <Tray onMenu={() => setMenu(true)} collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
        </div>
      </div>

      <MenuDrawer open={menu} onClose={() => setMenu(false)} />

      {/* ---------- Order (product page) ---------- */}
      {ordering && (
        <div className="order-shell">
          <header className="order-top">
            <img className="brand" src="/logo-round-dark.png" alt="Fleitman Mouthguard" width={48} height={48} />
            <button type="button" className="lang-btn" lang={otherLang} onClick={() => setLang(otherLang)} aria-label={t("a_lang")}>
              {otherLang === "he" ? "עברית" : "English"}
            </button>
          </header>
          <OrderPage />
        </div>
      )}

      <div className={"toast" + (note?.bad ? " bad" : "")} role="status" aria-live="polite">
        {note && (
          <>
            <span>{note.text}</span>
            {note.action && (
              <button
                type="button"
                onClick={() => {
                  note.action.fn();
                  clearToast();
                }}
              >
                {note.action.label}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
