import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

export default function Login() {
  const { login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e, demo = false) => {
    e?.preventDefault();
    setErr("");
    const email = demo ? "demo@reviewguard.ai" : f.email.trim();
    const password = demo ? "Demo@1234" : f.password;
    if (!demo) {
      if (mode === "register" && f.name.trim().length < 2) return setErr("Please enter your name.");
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr("Enter a valid email address.");
      if (password.length < 8) return setErr("Password must be at least 8 characters.");
    }
    setBusy(true);
    try {
      if (mode === "register" && !demo) await register(f.name.trim(), email, password);
      else await login(email, password);
      nav("/app/dashboard");
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  };

  const input = "w-full rounded-xl border border-indigo-100 bg-white px-4 py-3 outline-none transition focus:border-violet-400 focus:ring-4 focus:ring-violet-100";
  return (
    <div className="min-h-screen grid place-items-center bg-gradient-to-br from-violet-100 via-white to-blue-100 p-4">
      <form onSubmit={submit} className="fade-up w-full max-w-md rounded-3xl bg-white p-8 shadow-xl shadow-violet-100">
        <div className="mb-6 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-violet-600 to-blue-600 text-white"><ShieldCheck /></div>
          <div>
            <h1 className="text-xl font-bold">ReviewGuard AI</h1>
            <p className="text-sm text-slate-500">{mode === "login" ? "Welcome back" : "Create your account"}</p>
          </div>
        </div>
        <div className="space-y-4">
          {mode === "register" && <input className={input} placeholder="Full name" value={f.name} onChange={set("name")} />}
          <input className={input} placeholder="Email" type="email" value={f.email} onChange={set("email")} />
          <input className={input} placeholder="Password (min 8 characters)" type="password" value={f.password} onChange={set("password")} />
        </div>
        {err && <p className="mt-4 rounded-xl bg-red-50 px-4 py-2 text-sm text-red-600">{err}</p>}
        <button disabled={busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 py-3 font-semibold text-white transition hover:shadow-lg hover:shadow-violet-200 disabled:opacity-60">
          {busy && <Loader2 className="animate-spin" size={18} />}
          {mode === "login" ? "Login" : "Create account"}
        </button>
        <button type="button" onClick={(e) => submit(e, true)} className="mt-3 w-full rounded-xl border border-violet-200 py-3 font-medium text-violet-700 transition hover:bg-violet-50">
          Use demo account
        </button>
        <p className="mt-5 text-center text-sm text-slate-500">
          {mode === "login" ? "New here?" : "Already registered?"}{" "}
          <button type="button" className="font-semibold text-violet-600" onClick={() => { setMode(mode === "login" ? "register" : "login"); setErr(""); }}>
            {mode === "login" ? "Create account" : "Login"}
          </button>
        </p>
      </form>
    </div>
  );
}
