import { useState } from "react";
import { LifeBuoy, ChevronDown, Mail } from "lucide-react";

const FAQ = [
  ["How does ReviewGuard AI decide if a review is fake?", "It combines a text score (BERT, or a baseline model in demo mode) with a reviewer-behaviour score from a Random Forest. The combined fake probability is mapped to Genuine, Suspicious or Fake."],
  ["What does the confidence score mean?", "It shows how certain the model is about the chosen verdict. It is not a guarantee that the verdict is correct."],
  ["What is demo mode?", "If no fine-tuned BERT model is loaded, the app uses a simpler TF-IDF baseline for the text score and says so on the result card."],
  ["What format does the bulk upload need?", "A CSV file up to 2 MB and 500 rows, with columns Product_Name, Review_Text, Rating, Reviewer_ID, Account_Age, Total_Reviews and Verified_Purchase. A template can be downloaded on the Bulk page."],
  ["Where are my past results?", "Every analysis is saved to Analysis History, where you can search, filter, view details or delete it."],
  ["Why does it say it cannot reach the server?", "The backend must be running on port 5001. Start it in its own Terminal tab and reload the page."],
];

export default function Support() {
  const [open, setOpen] = useState(0);
  const [f, setF] = useState({ subject: "", message: "" });
  const [err, setErr] = useState("");
  const inp = "w-full rounded-xl border border-indigo-100 bg-white px-4 py-2.5 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100";

  const send = (e) => {
    e.preventDefault();
    if (f.subject.trim().length < 3) return setErr("Enter a subject.");
    if (f.message.trim().length < 10) return setErr("Describe your issue in at least 10 characters.");
    setErr("");
    const url = `mailto:support@reviewguard.ai?subject=${encodeURIComponent(f.subject)}&body=${encodeURIComponent(f.message)}`;
    window.location.href = url;
  };

  return (
    <div className="fade-up mx-auto max-w-3xl space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><LifeBuoy className="text-violet-600" /> Customer Support</h1>
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="mb-3 font-semibold">Frequently asked questions</h2>
        <div className="divide-y divide-slate-100">
          {FAQ.map(([q, a], i) => (
            <div key={q}>
              <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-3 py-3 text-left text-sm font-medium">
                {q}<ChevronDown size={18} className={`shrink-0 transition ${open === i ? "rotate-180" : ""}`} />
              </button>
              {open === i && <p className="pb-3 text-sm text-slate-600">{a}</p>}
            </div>
          ))}
        </div>
      </div>
      <form onSubmit={send} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm" noValidate>
        <h2 className="flex items-center gap-2 font-semibold"><Mail size={18} className="text-violet-600" /> Contact us</h2>
        <input className={inp} placeholder="Subject" value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} />
        <textarea rows={5} className={inp} placeholder="Describe your issue..." value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        {err && <p className="rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{err}</p>}
        <button className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-2.5 font-semibold text-white transition hover:shadow-lg">Open in email app</button>
        <p className="text-xs text-slate-400">This opens your email app with the message ready to send.</p>
      </form>
    </div>
  );
}
