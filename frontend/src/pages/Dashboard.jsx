import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { ScanSearch, CheckCircle2, ShieldAlert, AlertTriangle, Layers, Info } from "lucide-react";
import { api } from "../services/api.js";

const COLORS = { Genuine: "#10b981", Suspicious: "#f59e0b", Fake: "#ef4444" };
const badge = { GENUINE: "bg-emerald-100 text-emerald-700", SUSPICIOUS: "bg-amber-100 text-amber-700", FAKE: "bg-red-100 text-red-700" };

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/dashboard/stats").then(setS).catch((e) => setErr(e.message)); }, []);
  if (err) return <p className="rounded-xl bg-red-50 p-4 text-red-600">{err}</p>;
  if (!s) return <p className="text-slate-500">Loading dashboard...</p>;

  const data = [
    { name: "Genuine", value: s.genuine },
    { name: "Suspicious", value: s.suspicious },
    { name: "Fake", value: s.fake },
  ];
  const cards = [
    ["Total Reviews Analyzed", s.total, Layers, "from-violet-500 to-blue-500"],
    ["Genuine Reviews", s.genuine, CheckCircle2, "from-emerald-500 to-green-400"],
    ["Fake Reviews", s.fake, ShieldAlert, "from-red-500 to-rose-400"],
    ["Suspicious Reviews", s.suspicious, AlertTriangle, "from-amber-500 to-orange-400"],
  ];

  return (
    <div className="fade-up space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link to="/app/analyzer" className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 font-semibold text-white transition hover:shadow-lg hover:shadow-violet-200">
          <ScanSearch size={18} /> Quick Analyze
        </Link>
      </div>
      <div className="flex items-start gap-2 rounded-2xl bg-blue-50 p-4 text-sm text-blue-800">
        <Info size={18} className="mt-0.5 shrink-0" />
        <span>Text engine: <b>{s.model.text_engine}</b>. All numbers below come from your own saved analyses.</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, val, Icon, g]) => (
          <div key={label} className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
            <div className={`mb-3 grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br ${g} text-white`}><Icon size={20} /></div>
            <p className="text-3xl font-bold">{val}</p>
            <p className="text-sm text-slate-500">{label}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-2 font-semibold">Genuine vs Fake</h2>
          {s.total === 0 ? <p className="py-16 text-center text-slate-400">No analyses yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} label>
                  {data.map((d) => <Cell key={d.name} fill={COLORS[d.name]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="mb-2 font-semibold">Review analysis</h2>
          {s.total === 0 ? <p className="py-16 text-center text-slate-400">No data yet.</p> : (
            <ResponsiveContainer width="100%" height={260}>
              <BarChart data={data}>
                <XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip />
                <Bar dataKey="value" radius={[8, 8, 0, 0]}>{data.map((d) => <Cell key={d.name} fill={COLORS[d.name]} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
      <div className="overflow-x-auto rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-semibold">Recent analyses</h2>
        {s.recent.length === 0 ? <p className="text-slate-400">Nothing yet.</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-slate-400"><tr><th className="pb-2">Product</th><th>Result</th><th>Confidence</th><th>Date</th></tr></thead>
            <tbody>
              {s.recent.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="py-2">{r.product_name || "-"}</td>
                  <td><span className={`rounded-full px-3 py-1 text-xs font-semibold ${badge[r.prediction]}`}>{r.prediction}</span></td>
                  <td>{r.confidence}%</td>
                  <td className="text-slate-500">{r.created_at}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
