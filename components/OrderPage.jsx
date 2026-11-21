"use client";
// After "Done": a Nike product-detail style page (image left, details right) with the WhatsApp order form.
import { useEffect, useMemo, useState } from "react";
import { PHONE_DISPLAY, storage } from "../lib/data";
import {
  t, goStep, summaryRows, whatsappUrl, validateOrder, hasUpload, snapshotCanvas, downloadImage, imageFileName, getState,
} from "../lib/store";
import { useStore } from "../lib/useStore";
import { ArrowLeft, ArrowRight, WhatsAppIcon } from "./icons";

const EMPTY = { name: "", phone: "", age: "", parent: "", sport: "", braces: "", notes: "" };
const loadForm = () => {
  try {
    const f = JSON.parse(storage.get("fm-form") || "null");
    if (!f) return EMPTY;
    const out = { ...EMPTY };
    for (const k of Object.keys(EMPTY)) if (typeof f[k] === "string") out[k] = f[k];
    if (["boxing", "mma", "basketball", "football", "other"].includes(out.sport)) out.sport = "";
    out.braces = f.braces === "yes" ? "yes" : f.braces ? "no" : "";
    return out;
  } catch {
    return EMPTY;
  }
};

const canShareFiles = () => {
  try {
    return (
      window.matchMedia("(pointer: coarse)").matches &&
      window.top === window &&
      !!navigator.canShare &&
      navigator.canShare({ files: [new File([""], "x.png", { type: "image/png" })] })
    );
  } catch {
    return false;
  }
};

export default function OrderPage() {
  const { st, lang, uploadName } = useStore();
  const [img, setImg] = useState("");
  const [form, setForm] = useState(EMPTY);
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(null);
  const rtl = lang === "he";
  const Back = rtl ? ArrowRight : ArrowLeft;

  useEffect(() => {
    setForm(loadForm());
    let alive = true;
    snapshotCanvas(1200, 900).then((c) => alive && c && setImg(c.toDataURL("image/jpeg", 0.88)));
    window.scrollTo(0, 0);
    return () => {
      alive = false;
    };
  }, []);

  const errors = validateOrder(form);
  const minor = form.age !== "" && +form.age >= 3 && +form.age < 18;
  const href = useMemo(() => whatsappUrl(form), [form, st, lang]); // eslint-disable-line react-hooks/exhaustive-deps
  const setField = (k, v) => {
    const f = { ...form, [k]: v };
    setForm(f);
    storage.set("fm-form", JSON.stringify(f));
  };
  const err = (k) => tried && errors[k];

  const send = async (e) => {
    setTried(true);
    const first = Object.keys(errors)[0];
    if (first) {
      e.preventDefault();
      const el = document.getElementById(first === "braces" ? "o-braces-yes" : "o-" + first);
      el?.closest(".field")?.scrollIntoView({ block: "start", behavior: "smooth" });
      el?.focus({ preventScroll: true });
      return;
    }
    const share = canShareFiles();
    let downloaded = false;
    if (!share) downloaded = await downloadImage();
    setSent({ share, downloaded, logo: hasUpload() ? uploadName || "logo" : "" });
    setTimeout(() => document.getElementById("sent")?.scrollIntoView({ block: "start", behavior: "smooth" }), 60);
  };

  const shareImage = async () => {
    const c = await snapshotCanvas(1600, 1200);
    if (!c) return;
    const blob = await new Promise((r) => c.toBlob(r, "image/png"));
    try {
      await navigator.share({ files: [new File([blob], imageFileName(), { type: "image/png" })], text: "Fleitman Mouthguard · " + (form.name || "") });
    } catch {}
  };

  const sport_ph = t(getState().st.model === "team" ? "sport_ph_team" : "sport_ph_fight");

  return (
    <div className="pdp">
      <div className="pdp-media">
        <div className="pdp-img">{img ? <img src={img} alt={t("a_stage")} /> : <span className="pdp-img-ph">{t("loading")}</span>}</div>
      </div>
      <div className="pdp-info">
        <button type="button" className="back-link" onClick={() => goStep("logo")}>
          <Back width={18} height={18} />
          <span>{t("back_edit")}</span>
        </button>
        <h1 className="pdp-title">Fleitman Mouthguard</h1>
        <p className="pdp-sub">{st.model === "fight" ? "Fight" : "Team"} · {t(st.model === "fight" ? "model_fight_d" : "model_team_d")}</p>

        <dl className="pdp-summary">
          {summaryRows().map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>

        {sent && (
          <div className="sent" id="sent" tabIndex={-1}>
            <h2>{t("sent_t")}</h2>
            <ol>
              <li>{t("sent_1")}</li>
              {sent.share ? <li>{t("sent_img_share")}</li> : sent.downloaded ? <li>{t("sent_img")}</li> : null}
              {sent.logo && <li>{t("sent_logo").replace("{f}", sent.logo)}</li>}
            </ol>
            <p className="note">{t("sent_next")}</p>
            <div className="sent-acts">
              {sent.share && (
                <button type="button" className="btn btn-dark" onClick={shareImage}>
                  {t("share_img")}
                </button>
              )}
              <a className="btn btn-outline" href={href} target="_blank" rel="noopener noreferrer">
                {t("sent_again")}
              </a>
            </div>
          </div>
        )}

        <form className="order-form" noValidate onSubmit={(e) => e.preventDefault()}>
          {tried && Object.keys(errors).length > 0 && (
            <p className="note bad" role="alert">
              {t("e_fix")}
            </p>
          )}
          <Field id="name" label={t("o_name")} error={err("name")}>
            <input className="input" id="o-name" autoComplete="name" value={form.name} aria-invalid={!!err("name")} onChange={(e) => setField("name", e.target.value)} />
          </Field>
          <Field id="phone" label={t("o_phone")} error={err("phone")}>
            <input className="input" id="o-phone" type="tel" dir="ltr" autoComplete="tel" inputMode="tel" value={form.phone} aria-invalid={!!err("phone")} onChange={(e) => setField("phone", e.target.value)} />
          </Field>
          <div className="grid2">
            <Field id="age" label={t("o_age")} error={err("age")}>
              <input className="input" id="o-age" type="number" min={3} max={99} inputMode="numeric" value={form.age} aria-invalid={!!err("age")} onChange={(e) => setField("age", e.target.value)} />
            </Field>
            <Field id="sport" label={t("o_sport")} error={err("sport")}>
              <input className="input" id="o-sport" autoComplete="off" placeholder={sport_ph} value={form.sport} aria-invalid={!!err("sport")} onChange={(e) => setField("sport", e.target.value)} />
            </Field>
          </div>
          {minor && (
            <Field id="parent" label={t("o_parent")} error={err("parent")}>
              <input className="input" id="o-parent" autoComplete="off" value={form.parent} aria-invalid={!!err("parent")} onChange={(e) => setField("parent", e.target.value)} />
            </Field>
          )}
          <fieldset className="field">
            <legend className="label">{t("o_braces")}</legend>
            <div className="pills pills-wide">
              {[
                ["yes", t("yes")],
                ["no", t("o_no")],
              ].map(([v, txt]) => (
                <label key={v} className={"pill" + (form.braces === v ? " on" : "")}>
                  <input type="radio" name="braces" id={"o-braces-" + v} value={v} checked={form.braces === v} onChange={() => setField("braces", v)} />
                  {txt}
                </label>
              ))}
            </div>
            <p className="note">{t("o_braces_why")}</p>
            {err("braces") && <p className="note bad">{errors.braces}</p>}
          </fieldset>
          <Field id="notes" label={t("o_notes")}>
            <textarea className="input" id="o-notes" rows={3} value={form.notes} onChange={(e) => setField("notes", e.target.value)} />
          </Field>
          <a className="btn btn-dark btn-xl" href={href} target="_blank" rel="noopener noreferrer" onClick={send}>
            <WhatsAppIcon width={22} height={22} />
            <span>{t("o_send")}</span>
          </a>
          <p className="note">{t("o_hint")}</p>
          <p className="note">
            {t("o_call")}{" "}
            <a className="tel" href="tel:+972523020449" dir="ltr">
              {PHONE_DISPLAY}
            </a>
          </p>
        </form>
      </div>
    </div>
  );
}

function Field({ id, label, error, children }) {
  return (
    <div className="field">
      <label className="label" htmlFor={"o-" + id}>
        {label}
      </label>
      {children}
      {error && <p className="note bad">{error}</p>}
    </div>
  );
}
