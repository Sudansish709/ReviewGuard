import { useEffect, useMemo, useState } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer, CartesianGrid } from "recharts";
import { BarChart3 } from "lucide-react";
import { api } from "../services/api.js";

const COLORS = { Genuine: "#10b981", Suspicious: "#f59e0b", Fake: "#ef4444" };
const KEY = { GENUINE: "Genuine", SUSPICIOUS: "Suspicious", FAKE: "Fake" };
const BUCKETS = [["Below 60%", 0, 60], ["60-69%", 60, 70], ["70-79%", 70, 80], ["80-89%", 80, 90], ["90-100%", 90, 101]];

export default function Analytics() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => { api("/reviews/history").then(setRows).catch((e) => setErr(e.message)); }, []);

  const m = useMemo(() => {
    if (!rows) return null;
    const count = { Genuine: 0, Suspicious: 0, Fake: 0 };
    const sum = { Genuine: 0, Suspicious: 0, Fake: 0 };
    const days = {};
    rows.forEach((r) => {
      const k = KEY[r.prediction];
      if (!k) return;
      count[k] += 1;
      sum[k] += Number(r.confidence) || 0;
      const day = String(r.created_at).slice(0, 10);
      days[day] = days[day] || { date: day, Genuine: 0, Suspicious: 0, Fake: 0 };
      days[day][k] += 1;
    });
    const pie = Object.keys(count).map((name) => ({ name, value: count[name] }));
    const avg = Object.keys(count).map((name) => ({ name, value: count[name] ? +(sum[name] / count[name]).toFixed(1) : 0 }));
    const trend = Object.values(days).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
    const buckets = BUCKETS.map(([label, lo, hi]) => ({ label, value: rows.filter((r) => r.confidence >= lo && r.confidence < hi).length }));
    return { total: rows.length, pie, avg, trend, buckets };
  }, [rows]);

  if (err) return <p className="rounded-xl bg-red-50 p-4 text-red-600">{err}</p>;
  if (!m) return <p className="text-slate-500">Loading analytics...</p>;

  const box = "rounded-2xl bg-white p-5 shadow-sm";
  return (
    <div className="fade-up space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><BarChart3 className="text-violet-600" /> Analytics</h1>
      {m.total === 0 ? (
        <div className={`${box} py-16 text-center text-slate-400`}>No analyses yet. Analyze a few reviews first, then come back.</div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {m.avg.map((a) => (
              <div key={a.name} className={box}>
                <p className="text-sm text-slate-500">Average confidence: {a.name}</p>
                <p className="text-3xl font-bold" style={{ color: COLORS[a.name] }}>{a.value}%</p>
              </div>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className={box}>
              <h2 className="mb-2 font-semibold">Result distribution ({m.total} analyses)</h2>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={m.pie} dataKey="value" nameKey="name" outerRadius={95} label>
                    {m.pie.map((d) => <Cell key={d.name} fill={COLORS[d.name]} />)}
                  </Pie>
                  <Tooltip /><Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className={box}>
              <h2 className="mb-2 font-semibold">Confidence spread</h2>
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={m.buckets}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip />
                  <Bar dataKey="value" name="Analyses" fill="#7c3aed" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <div className={box}>
            <h2 className="mb-2 font-semibold">Daily activity (last 14 days with data)</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={m.trend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" /><YAxis allowDecimals={false} /><Tooltip /><Legend />
                <Bar dataKey="Genuine" stackId="a" fill={COLORS.Genuine} />
                <Bar dataKey="Suspicious" stackId="a" fill={COLORS.Suspicious} />
                <Bar dataKey="Fake" stackId="a" fill={COLORS.Fake} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
