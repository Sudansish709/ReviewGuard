import { useState, useEffect } from "react";
import { ScanSearch, Package, MessageSquareText, UserCheck, Loader2, CheckCircle2, ShieldAlert, AlertTriangle, ImagePlus, Info } from "lucide-react";
import { api } from "../services/api.js";

const CATEGORIES = ["Electronics", "Fashion", "Home & Kitchen", "Beauty", "Books", "Sports", "Toys", "Other"];
const today = () => new Date().toISOString().slice(0, 10);
const empty = {
  product_name: "", category: "Electronics", review_text: "", rating: "5", review_date: today(),
  total_reviews: "", account_age: "", verified_purchase: "no", recent_reviews: "", average_rating: "",
};
const FAKE_EX = {
  product_name: "Wireless Earbuds", category: "Electronics", review_text: "Best product ever!!! Amazing perfect buy now!!!",
  rating: "5", review_date: today(), total_reviews: "0", account_age: "5", verified_purchase: "no", recent_reviews: "9", average_rating: "4.9",
};
const REAL_EX = {
  product_name: "Wireless Earbuds", category: "Electronics",
  review_text: "Battery lasts about two days and the sound is clear, though the charging case feels a bit flimsy and bass is weak.",
  rating: "3", review_date: today(), total_reviews: "20", account_age: "800", verified_purchase: "yes", recent_reviews: "1", average_rating: "3.5",
};
const STEPS = ["Cleaning and tokenizing the review text", "Analyzing text with the language model", "Evaluating reviewer behaviour features", "Combining both results"];
const THEME = {
  GENUINE: { ring: "border-emerald-300 bg-emerald-50", text: "text-emerald-700", bar: "bg-emerald-500", Icon: CheckCircle2, title: "GENUINE REVIEW" },
  SUSPICIOUS: { ring: "border-amber-300 bg-amber-50", text: "text-amber-700", bar: "bg-amber-500", Icon: AlertTriangle, title: "SUSPICIOUS REVIEW" },
  FAKE: { ring: "border-red-300 bg-red-50", text: "text-red-700", bar: "bg-red-500", Icon: ShieldAlert, title: "FAKE REVIEW" },
};
const inp = "w-full rounded-xl border border-indigo-100 bg-white px-4 py-2.5 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100";

function validate(f) {
  const e = {};
  if (f.product_name.trim().length < 2) e.product_name = "Enter the product name.";
  if (f.review_text.trim().length < 5) e.review_text = "Review text must be at least 5 characters.";
  if (f.review_text.length > 5000) e.review_text = "Review text is too long (max 5000 characters).";
  if (!f.review_date) e.review_date = "Choose the review date.";
  else if (f.review_date > today()) e.review_date = "Review date cannot be in the future.";
  const int = (k, label, min, max) => {
    const v = f[k];
    if (v === "" || !Number.isInteger(Number(v)) || Number(v) < min || Number(v) > max) e[k] = `${label}: whole number ${min}-${max}.`;
  };
  int("total_reviews", "Previous reviews", 0, 100000);
  int("account_age", "Account age", 0, 100000);
  int("recent_reviews", "Recent reviews", 0, 10000);
  const a = Number(f.average_rating);
  if (f.average_rating === "" || !(a >= 1 && a <= 5)) e.average_rating = "Average rating: number between 1 and 5.";
  return e;
}

function Field({ label, error, hint, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-600">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-slate-400">{hint}</span>}
      {error && <span className="text-xs text-red-500">{error}</span>}
    </label>
  );
}

function Card({ icon: Icon, title, children }) {
  return (
    <section className="rounded-2xl bg-white p-6 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 font-semibold"><Icon size={18} className="text-violet-600" />{title}</h2>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export default function Analyzer() {
  const [f, setF] = useState(empty);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState(null);
  const [apiErr, setApiErr] = useState("");
  const [img, setImg] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    if (!loading) return;
    setStep(0);
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 700);
    return () => clearInterval(t);
  }, [loading]);

  const submit = async (e) => {
    e.preventDefault();
    setApiErr(""); setResult(null);
    const v = validate(f);
    setErrors(v);
    if (Object.keys(v).length) return;
    setLoading(true);
    const started = Date.now();
    try {
      const r = await api("/reviews/analyze", {
        method: "POST",
        body: {
          product_name: f.product_name.trim(), category: f.category, review_text: f.review_text.trim(),
          rating: Number(f.rating), account_age: Number(f.account_age), total_reviews: Number(f.total_reviews),
          recent_reviews: Number(f.recent_reviews), average_rating: Number(f.average_rating),
          verified_purchase: f.verified_purchase === "yes",
        },
      });
      await new Promise((res) => setTimeout(res, Math.max(0, 2200 - (Date.now() - started))));
      setResult(r);
      setTimeout(() => document.getElementById("result")?.scrollIntoView({ behavior: "smooth" }), 100);
    } catch (x) {
      setApiErr(x.message);
    } finally {
      setLoading(false);
    }
  };

  const onImg = (e) => {
    const file = e.target.files?.[0];
    if (!file) return setImg(null);
    if (!file.type.startsWith("image/") || file.size > 2 * 1024 * 1024) {
      setErrors({ ...errors, image: "Choose an image under 2 MB." });
      return setImg(null);
    }
    setErrors({ ...errors, image: undefined });
    setImg(URL.createObjectURL(file));
  };

  const th = result && THEME[result.prediction];
  const demo = result && !result.text_engine.startsWith("BERT");

  return (
    <div className="fade-up mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-2xl font-bold"><ScanSearch className="text-violet-600" /> Review Analyzer</h1>
        <div className="flex gap-2 text-sm">
          <button type="button" onClick={() => { setF(FAKE_EX); setErrors({}); }} className="rounded-lg border border-red-200 px-3 py-1.5 text-red-600 transition hover:bg-red-50">Fake example</button>
          <button type="button" onClick={() => { setF(REAL_EX); setErrors({}); }} className="rounded-lg border border-emerald-200 px-3 py-1.5 text-emerald-600 transition hover:bg-emerald-50">Genuine example</button>
        </div>
      </div>

      <form onSubmit={submit} className="space-y-6" noValidate>
        <Card icon={Package} title="Product information">
          <Field label="Product name" error={errors.product_name}><input className={inp} value={f.product_name} onChange={set("product_name")} placeholder="e.g. Wireless Earbuds" /></Field>
          <Field label="Category">
            <select className={inp} value={f.category} onChange={set("category")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Product image (optional, preview only)" error={errors.image}>
              <div className="flex items-center gap-4">
                <span className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-300 px-4 py-2.5 text-sm text-violet-600 transition hover:bg-violet-50">
                  <ImagePlus size={18} /> Choose image
                  <input type="file" accept="image/*" className="hidden" onChange={onImg} />
                </span>
                {img && <img src={img} alt="Product preview" className="h-14 w-14 rounded-xl object-cover" />}
              </div>
            </Field>
          </div>
        </Card>

        <Card icon={MessageSquareText} title="Review information">
          <div className="sm:col-span-2">
            <Field label="Review text" error={errors.review_text}>
              <textarea rows={4} className={inp} value={f.review_text} onChange={set("review_text")} placeholder="Paste the product review here..." />
            </Field>
          </div>
          <Field label="Star rating">
            <select className={inp} value={f.rating} onChange={set("rating")}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? "s" : ""}</option>)}</select>
          </Field>
          <Field label="Review date" error={errors.review_date}><input type="date" max={today()} className={inp} value={f.review_date} onChange={set("review_date")} /></Field>
        </Card>

        <Card icon={UserCheck} title="Reviewer behaviour">
          <Field label="Previous reviews" error={errors.total_reviews}><input type="number" min="0" className={inp} value={f.total_reviews} onChange={set("total_reviews")} /></Field>
          <Field label="Account age (days)" error={errors.account_age}><input type="number" min="0" className={inp} value={f.account_age} onChange={set("account_age")} /></Field>
          <Field label="Verified purchase">
            <select className={inp} value={f.verified_purchase} onChange={set("verified_purchase")}><option value="yes">Yes</option><option value="no">No</option></select>
          </Field>
          <Field label="Reviews posted recently" error={errors.recent_reviews} hint="Reviews posted by this account in the last 7 days"><input type="number" min="0" className={inp} value={f.recent_reviews} onChange={set("recent_reviews")} /></Field>
          <Field label="Average rating given" error={errors.average_rating}><input type="number" step="0.1" min="1" max="5" className={inp} value={f.average_rating} onChange={set("average_rating")} /></Field>
        </Card>

        {apiErr && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600">{apiErr}</p>}
        <button disabled={loading} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-blue-600 py-4 text-lg font-semibold text-white transition hover:shadow-xl hover:shadow-violet-200 disabled:opacity-70">
          {loading ? <Loader2 className="animate-spin" /> : <ScanSearch />} Analyze Review with AI
        </button>
      </form>

      {loading && (
        <div className="fade-up rounded-2xl bg-white p-6 shadow-sm">
          <p className="mb-4 flex items-center gap-2 font-semibold text-violet-700"><Loader2 className="animate-spin" size={18} /> Analyzing...</p>
          <ul className="space-y-2">
            {STEPS.map((s, i) => (
              <li key={s} className={`flex items-center gap-2 text-sm transition ${i <= step ? "text-slate-800" : "text-slate-300"}`}>
                {i < step ? <CheckCircle2 size={16} className="text-emerald-500" /> : i === step ? <Loader2 size={16} className="animate-spin text-violet-500" /> : <span className="h-4 w-4 rounded-full border" />}
                {s}
              </li>
            ))}
          </ul>
        </div>
      )}

      {result && th && (
        <div id="result" className={`fade-up rounded-3xl border-2 p-6 ${th.ring}`}>
          <div className="flex flex-wrap items-center gap-3">
            <th.Icon size={36} className={th.text} />
            <div>
              <h2 className={`text-2xl font-extrabold ${th.text}`}>{th.title}</h2>
              <p className="text-sm text-slate-600">Confidence score: <b>{result.confidence}%</b></p>
            </div>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-white">
            <div className={`h-full ${th.bar} transition-all duration-700`} style={{ width: `${result.confidence}%` }} />
          </div>
          {demo && (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-sm text-blue-800">
              <Info size={16} className="mt-0.5 shrink-0" /> DEMO MODE: the text result comes from a {result.text_engine}, not from BERT. A fine-tuned BERT model has not been loaded.
            </p>
          )}
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl bg-white p-4">
              <p className="text-xs uppercase text-slate-400">Text analysis</p>
              <p className="text-xl font-bold">{(result.text_probability * 100).toFixed(1)}%</p>
              <p className="text-xs text-slate-500">chance of fake wording · {result.text_engine}</p>
            </div>
            <div className="rounded-xl bg-white p-4">
              <p className="text-xs uppercase text-slate-400">Reviewer behaviour</p>
              <p className="text-xl font-bold">{(result.behaviour_probability * 100).toFixed(1)}%</p>
              <p className="text-xs text-slate-500">chance of suspicious behaviour · Random Forest</p>
            </div>
            <div className="rounded-xl bg-white p-4">
              <p className="text-xs uppercase text-slate-400">Final classification</p>
              <p className={`text-xl font-bold ${th.text}`}>{result.prediction}</p>
              <p className="text-xs text-slate-500">0.6 text + 0.4 behaviour = {(result.fake_probability * 100).toFixed(1)}%</p>
            </div>
          </div>
          <div className="mt-4 rounded-xl bg-white p-4">
            <p className="mb-2 font-semibold">Suspicious indicators</p>
            {result.indicators.length === 0 ? (
              <p className="text-sm text-slate-500">No suspicious indicators found.</p>
            ) : (
              <ul className="list-inside list-disc space-y-1 text-sm text-slate-700">{result.indicators.map((i) => <li key={i}>{i}</li>)}</ul>
            )}
          </div>
          <p className="mt-3 text-xs text-slate-500">{result.note} This result was saved to your Analysis History.</p>
        </div>
      )}
    </div>
  );
}
