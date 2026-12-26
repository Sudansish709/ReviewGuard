import { useEffect, useState } from "react";
import { Brain, Layers, Scale, AlertTriangle, ArrowRight } from "lucide-react";
import { api } from "../services/api.js";

const PIPELINE = [
  ["1. Input", "Review text plus reviewer details: account age, number of reviews, verified purchase, recent activity, average rating."],
  ["2. Text model", "BERT reads the wording and estimates how likely the text is fake. If BERT is not loaded, a TF-IDF + Logistic Regression baseline is used and clearly labelled."],
  ["3. Behaviour model", "A Random Forest scores the reviewer's behaviour, such as a brand-new account posting many reviews in a short time."],
  ["4. Hybrid score", "Both scores are combined into one fake probability."],
  ["5. Verdict", "The probability is mapped to Genuine, Suspicious or Fake, with indicators that explain the result."],
];
const RULES = [
  ["FAKE", "Fake probability 65% or higher", "bg-red-100 text-red-700"],
  ["SUSPICIOUS", "Fake probability 45% to 65%", "bg-amber-100 text-amber-700"],
  ["GENUINE", "Fake probability below 45%", "bg-emerald-100 text-emerald-700"],
];

export default function ModelInfo() {
  const [engine, setEngine] = useState("");
  useEffect(() => { api("/dashboard/stats").then((s) => setEngine(s.model?.text_engine || "")).catch(() => {}); }, []);
  const demo = engine && !engine.startsWith("BERT");
  const box = "rounded-2xl bg-white p-6 shadow-sm";

  return (
    <div className="fade-up mx-auto max-w-4xl space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><Brain className="text-violet-600" /> About the AI Model</h1>

      <div className={`${box} ${demo ? "border border-amber-200 bg-amber-50" : ""}`}>
        <p className="text-sm text-slate-500">Text engine currently running</p>
        <p className="text-xl font-bold">{engine || "Loading..."}</p>
        {demo && <p className="mt-2 text-sm text-amber-800">Demo mode: a fine-tuned BERT model has not been loaded, so the text score comes from the baseline model.</p>}
      </div>

      <div className={box}>
        <h2 className="mb-4 flex items-center gap-2 font-semibold"><Layers size={18} className="text-violet-600" /> How a review is analysed</h2>
        <ol className="space-y-3">
          {PIPELINE.map(([t, d]) => (
            <li key={t} className="flex gap-3">
              <ArrowRight size={18} className="mt-0.5 shrink-0 text-violet-500" />
              <p className="text-sm"><b>{t}</b> {d}</p>
            </li>
          ))}
        </ol>
      </div>

      <div className={box}>
        <h2 className="mb-4 flex items-center gap-2 font-semibold"><Scale size={18} className="text-violet-600" /> Hybrid formula and thresholds</h2>
        <p className="rounded-xl bg-violet-50 p-4 text-center font-mono text-sm">Fake probability = 0.6 x text score + 0.4 x behaviour score</p>
        <div className="mt-4 space-y-2">
          {RULES.map(([name, rule, cls]) => (
            <div key={name} className="flex flex-wrap items-center gap-3 text-sm">
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${cls}`}>{name}</span>{rule}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">The confidence shown is the model's certainty in the chosen verdict, not a guarantee that it is correct.</p>
      </div>

      <div className={`${box} border border-amber-200`}>
        <h2 className="mb-3 flex items-center gap-2 font-semibold"><AlertTriangle size={18} className="text-amber-500" /> Limitations</h2>
        <ul className="list-inside list-disc space-y-2 text-sm text-slate-700">
          <li>The sample dataset in this project is synthetic. Any accuracy measured on it does not prove real-world performance.</li>
          <li>Real use needs a labelled dataset of real reviews, and honest evaluation on data the model never saw during training.</li>
          <li>Fake-review labels are hard to obtain, so even good models make mistakes. Treat results as a signal for human review, not a final judgement.</li>
          <li>Short reviews carry little text signal, so the behaviour score matters more for them.</li>
        </ul>
      </div>
    </div>
  );
}
