import { useEffect, useState } from "react";
import { History as HistoryIcon, Search, Eye, Trash2, X, Loader2 } from "lucide-react";
import { api } from "../services/api.js";

const badge = { GENUINE: "bg-emerald-100 text-emerald-700", SUSPICIOUS: "bg-amber-100 text-amber-700", FAKE: "bg-red-100 text-red-700" };
const pct = (v) => (v != null ? (v * 100).toFixed(1) + "%" : "-");

export default function History() {
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("");
  const [err, setErr] = useState("");
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const load = () => {
    const p = new URLSearchParams();
    if (q.trim()) p.set("q", q.trim());
    if (filter) p.set("prediction", filter);
    api(`/reviews/history?${p}`).then(setRows).catch((e) => setErr(e.message));
  };
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [q, filter]);

  const view = async (id) => {
    setLoadingDetail(true);
    try { setDetail(await api(`/reviews/${id}`)); } catch (e) { setErr(e.message); }
    setLoadingDetail(false);
  };
  const remove = async (id) => {
    if (!window.confirm("Delete this analysis permanently?")) return;
    try { await api(`/reviews/${id}`, { method: "DELETE" }); setDetail(null); load(); } catch (e) { setErr(e.message); }
  };
  const d = detail?.details || {};

  return (
    <div className="fade-up space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><HistoryIcon className="text-violet-600" /> Analysis History</h1>
      <div className="flex flex-wrap gap-3">
        <div className="relative min-w-60 flex-1">
          <Search size={18} className="absolute left-3 top-3 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search review text or product..." className="w-full rounded-xl border border-indigo-100 bg-white py-2.5 pl-10 pr-4 outline-none focus:border-violet-400 focus:ring-4 focus:ring-violet-100" />
        </div>
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-xl border border-indigo-100 bg-white px-4 py-2.5 outline-none">
          <option value="">All results</option>
          <option value="GENUINE">Genuine</option>
          <option value="SUSPICIOUS">Suspicious</option>
          <option value="FAKE">Fake</option>
        </select>
      </div>
      {err && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-600">{err}</p>}
      <div className="overflow-x-auto rounded-2xl bg-white p-5 shadow-sm">
        {!rows ? (
          <p className="text-slate-400">Loading...</p>
        ) : rows.length === 0 ? (
          <p className="py-10 text-center text-slate-400">No analyses found.</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-slate-400">
              <tr><th className="pb-2">Review</th><th>Product</th><th>Result</th><th>Confidence</th><th>Date</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100 transition hover:bg-violet-50/50">
                  <td className="max-w-xs truncate py-2.5 pr-3" title={r.review_text}>{r.review_text}</td>
                  <td>{r.product_name || "-"}</td>
                  <td><span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge[r.prediction]}`}>{r.prediction}</span></td>
                  <td>{r.confidence}%</td>
                  <td className="whitespace-nowrap text-slate-500">{r.created_at}</td>
                  <td className="whitespace-nowrap text-right">
                    <button title="View details" onClick={() => view(r.id)} className="rounded-lg p-2 text-violet-600 hover:bg-violet-100"><Eye size={16} /></button>
                    <button title="Delete" onClick={() => remove(r.id)} className="rounded-lg p-2 text-red-500 hover:bg-red-50"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {(detail || loadingDetail) && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onClick={() => setDetail(null)}>
          <div className="fade-up max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6" onClick={(e) => e.stopPropagation()}>
            {!detail ? (
              <Loader2 className="animate-spin" />
            ) : (
              <div>
                <div className="mb-3 flex items-start justify-between">
                  <h2 className="text-lg font-bold">Analysis details</h2>
                  <button onClick={() => setDetail(null)}><X /></button>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge[detail.prediction]}`}>{detail.prediction} · {detail.confidence}%</span>
                <p className="mt-3 rounded-xl bg-slate-50 p-3 text-sm">{detail.review_text}</p>
                <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                  <dt className="text-slate-400">Product</dt><dd>{detail.product_name || "-"}</dd>
                  <dt className="text-slate-400">Category</dt><dd>{detail.category || "-"}</dd>
                  <dt className="text-slate-400">Star rating</dt><dd>{detail.rating}</dd>
                  <dt className="text-slate-400">Account age</dt><dd>{detail.account_age} days</dd>
                  <dt className="text-slate-400">Previous reviews</dt><dd>{detail.total_reviews}</dd>
                  <dt className="text-slate-400">Verified purchase</dt><dd>{detail.verified_purchase ? "Yes" : "No"}</dd>
                  <dt className="text-slate-400">Recent reviews</dt><dd>{detail.recent_reviews}</dd>
                  <dt className="text-slate-400">Average rating</dt><dd>{detail.average_rating}</dd>
                  <dt className="text-slate-400">Text engine</dt><dd>{d.text_engine || "-"}</dd>
                  <dt className="text-slate-400">Text probability</dt><dd>{pct(d.text_probability)}</dd>
                  <dt className="text-slate-400">Behaviour probability</dt><dd>{pct(d.behaviour_probability)}</dd>
                </dl>
                <p className="mt-3 font-semibold">Indicators</p>
                {d.indicators?.length ? (
                  <ul className="list-inside list-disc text-sm">{d.indicators.map((i) => <li key={i}>{i}</li>)}</ul>
                ) : (
                  <p className="text-sm text-slate-500">None found.</p>
                )}
                <button onClick={() => remove(detail.id)} className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 px-4 py-2 text-sm text-red-600 hover:bg-red-50"><Trash2 size={16} /> Delete this analysis</button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
