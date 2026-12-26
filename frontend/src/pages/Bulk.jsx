import { useMemo, useState } from "react";
import { FileUp, Download, Loader2, FileText } from "lucide-react";
import { api } from "../services/api.js";

const COLS = ["Product_Name", "Review_Text", "Rating", "Reviewer_ID", "Account_Age", "Total_Reviews", "Verified_Purchase"];
const badge = { GENUINE: "bg-emerald-100 text-emerald-700", SUSPICIOUS: "bg-amber-100 text-amber-700", FAKE: "bg-red-100 text-red-700" };
const quote = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const download = (name, text) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = name;
  a.click();
};

export default function Bulk() {
  const [file, setFile] = useState(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState("");

  const pick = (e) => {
    const f = e.target.files?.[0];
    setErr(""); setData(null);
    if (!f) return setFile(null);
    if (!f.name.toLowerCase().endsWith(".csv")) { setFile(null); return setErr("Please choose a .csv file."); }
    if (f.size > 2 * 1024 * 1024) { setFile(null); return setErr("File is too large (max 2 MB)."); }
    setFile(f);
  };
  const run = async () => {
    if (!file) return setErr("Choose a CSV file first.");
    setBusy(true); setErr("");
    try {
      const form = new FormData();
      form.append("file", file);
      setData(await api("/reviews/bulk-analyze", { method: "POST", form }));
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  const rows = useMemo(() => {
    if (!data) return [];
    let r = data.results.filter((x) => !filter || x.prediction === filter || (filter === "INVALID" && x.error));
    if (sort === "desc") r = [...r].sort((a, b) => (b.confidence ?? -1) - (a.confidence ?? -1));
    if (sort === "asc") r = [...r].sort((a, b) => (a.confidence ?? 999) - (b.confidence ?? 999));
    return r;
  }, [data, filter, sort]);

  const exportCsv = () => {
    const head = ["Row", "Product_Name", "Reviewer_ID", "Review_Text", "Prediction", "Confidence", "Indicators"];
    const lines = data.results.map((r) => [r.row, r.Product_Name, r.Reviewer_ID, r.Review_Text, r.error ? "INVALID" : r.prediction, r.confidence, r.indicators].map(quote).join(","));
    download("reviewguard_results.csv", [head.join(","), ...lines].join("\n"));
  };
  const template = () => download("reviewguard_template.csv", COLS.join(",") + "\nEarbuds,\"Battery is fine but case feels flimsy.\",3,U1,800,20,1\nEarbuds,\"Best ever!!! Buy now!!!\",5,U2,4,0,0");
  const s = data?.summary;

  return (
    <div className="fade-up space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><FileUp className="text-violet-600" /> Bulk Review Analysis</h1>
      <div className="rounded-2xl bg-white p-6 shadow-sm">
        <p className="text-sm text-slate-600">Upload a CSV (max 2 MB, 500 rows) with columns:</p>
        <p className="mt-2 flex flex-wrap gap-2">{COLS.map((c) => <code key={c} className="rounded bg-violet-50 px-2 py-0.5 text-xs text-violet-700">{c}</code>)}</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-violet-300 px-4 py-2.5 text-violet-600 transition hover:bg-violet-50">
            <FileText size={18} /> {file ? file.name : "Choose CSV file"}
            <input type="file" accept=".csv" className="hidden" onChange={pick} />
          </label>
          <button onClick={run} disabled={busy} className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 font-semibold text-white transition hover:shadow-lg disabled:opacity-60">
            {busy && <Loader2 size={18} className="animate-spin" />} Analyze file
          </button>
          <button onClick={template} className="text-sm text-violet-600 underline">Download template</button>
        </div>
        {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{err}</p>}
      </div>

      {s && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            {[["Total", s.total, ""], ["Genuine", s.genuine, "text-emerald-600"], ["Suspicious", s.suspicious, "text-amber-600"], ["Fake", s.fake, "text-red-600"], ["Invalid rows", s.invalid, "text-slate-500"]].map(([l, v, c]) => (
              <div key={l} className="rounded-2xl bg-white p-4 shadow-sm"><p className={`text-3xl font-bold ${c}`}>{v}</p><p className="text-sm text-slate-500">{l}</p></div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border border-indigo-100 bg-white px-4 py-2">
              <option value="">All results</option>
              <option value="GENUINE">Genuine</option>
              <option value="SUSPICIOUS">Suspicious</option>
              <option value="FAKE">Fake</option>
              <option value="INVALID">Invalid rows</option>
            </select>
            <select value={sort} onChange={(e) => setSort(e.target.value)} className="rounded-xl border border-indigo-100 bg-white px-4 py-2">
              <option value="">Original order</option>
              <option value="desc">Confidence: high to low</option>
              <option value="asc">Confidence: low to high</option>
            </select>
            <button onClick={exportCsv} className="ml-auto flex items-center gap-2 rounded-xl border border-violet-200 px-4 py-2 font-medium text-violet-700 transition hover:bg-violet-50"><Download size={16} /> Download results CSV</button>
          </div>
          <div className="overflow-x-auto rounded-2xl bg-white p-5 shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="text-slate-400"><tr><th className="pb-2">Row</th><th>Product</th><th>Reviewer</th><th>Review</th><th>Result</th><th>Confidence</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.row} className="border-t border-slate-100">
                    <td className="py-2">{r.row}</td>
                    <td>{r.Product_Name}</td>
                    <td>{r.Reviewer_ID}</td>
                    <td className="max-w-xs truncate pr-3" title={r.Review_Text}>{r.Review_Text}</td>
                    <td>{r.error ? <span className="rounded-full bg-slate-100 px-3 py-1 text-xs">INVALID</span> : <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge[r.prediction]}`}>{r.prediction}</span>}</td>
                    <td>{r.confidence != null ? `${r.confidence}%` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {rows.length === 0 && <p className="py-6 text-center text-slate-400">No rows match this filter.</p>}
          </div>
        </div>
      )}
    </div>
  );
}
