import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useState } from "react";
import { LayoutDashboard, ScanSearch, FileUp, History, BarChart3, Brain, LifeBuoy, User, LogOut, ShieldCheck, Menu, X } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";

const links = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["analyzer", "Review Analyzer", ScanSearch],
  ["bulk", "Bulk Review Analysis", FileUp],
  ["history", "Analysis History", History],
  ["analytics", "Analytics", BarChart3],
  ["model", "About AI Model", Brain],
  ["support", "Customer Support", LifeBuoy],
  ["profile", "Profile", User],
];

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const cls = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${isActive ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md shadow-violet-200" : "text-slate-600 hover:bg-violet-50 hover:text-violet-700"}`;
  return (
    <div className="min-h-screen lg:flex">
      <div className="flex items-center justify-between bg-white p-4 shadow lg:hidden">
        <b className="flex items-center gap-2 text-violet-700"><ShieldCheck size={20} /> ReviewGuard AI</b>
        <button onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
      </div>
      <aside className={`${open ? "block" : "hidden"} w-full shrink-0 border-r border-violet-100 bg-white p-5 lg:sticky lg:top-0 lg:block lg:h-screen lg:w-64`}>
        <div className="mb-8 hidden items-center gap-3 lg:flex">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-white"><ShieldCheck size={20} /></div>
          <b className="text-lg">ReviewGuard AI</b>
        </div>
        <nav className="space-y-1">
          {links.map(([to, label, Icon]) => (
            <NavLink key={to} to={`/app/${to}`} className={cls} onClick={() => setOpen(false)}><Icon size={18} />{label}</NavLink>
          ))}
          <button onClick={async () => { await logout(); nav("/login"); }} className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-red-500 transition hover:bg-red-50">
            <LogOut size={18} />Logout
          </button>
        </nav>
        <p className="mt-8 truncate text-xs text-slate-400">Signed in as {user?.email}</p>
      </aside>
      <main className="flex-1 p-4 md:p-8"><Outlet /></main>
    </div>
  );
}
