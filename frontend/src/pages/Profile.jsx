import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Mail, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../services/api.js";

export default function Profile() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [s, setS] = useState(null);
  useEffect(() => { api("/dashboard/stats").then(setS).catch(() => {}); }, []);
  const box = "rounded-2xl bg-white p-6 shadow-sm";
  const initial = (user?.name || user?.email || "?").charAt(0).toUpperCase();

  return (
    <div className="fade-up mx-auto max-w-2xl space-y-6">
      <h1 className="flex items-center gap-2 text-2xl font-bold"><User className="text-violet-600" /> Profile</h1>
      <div className={`${box} flex items-center gap-5`}>
        <div className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-violet-600 to-blue-600 text-2xl font-bold text-white">{initial}</div>
        <div>
          <p className="text-xl font-bold">{user?.name || "User"}</p>
          <p className="flex items-center gap-2 text-sm text-slate-500"><Mail size={14} /> {user?.email}</p>
        </div>
      </div>
      <div className={box}>
        <h2 className="mb-3 font-semibold">Your activity</h2>
        {!s ? <p className="text-slate-400">Loading...</p> : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[["Total", s.total], ["Genuine", s.genuine], ["Suspicious", s.suspicious], ["Fake", s.fake]].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-violet-50 p-4 text-center"><p className="text-2xl font-bold">{v}</p><p className="text-xs text-slate-500">{l}</p></div>
            ))}
          </div>
        )}
      </div>
      <button onClick={async () => { await logout(); nav("/login"); }} className="flex items-center gap-2 rounded-xl border border-red-200 px-5 py-2.5 font-medium text-red-600 transition hover:bg-red-50">
        <LogOut size={18} /> Logout
      </button>
    </div>
  );
}
