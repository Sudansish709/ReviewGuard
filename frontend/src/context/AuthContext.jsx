import { createContext, useContext, useState } from "react";
import { api } from "../services/api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("rg_user") || "null"));
  const save = (d) => {
    localStorage.setItem("rg_token", d.token);
    localStorage.setItem("rg_user", JSON.stringify(d.user));
    setUser(d.user);
  };
  const login = async (email, password) => save(await api("/auth/login", { method: "POST", body: { email, password } }));
  const register = async (name, email, password) => save(await api("/auth/register", { method: "POST", body: { name, email, password } }));
  const logout = async () => {
    try { await api("/auth/logout", { method: "POST" }); } catch {}
    localStorage.removeItem("rg_token");
    localStorage.removeItem("rg_user");
    setUser(null);
  };
  return <Ctx.Provider value={{ user, login, register, logout }}>{children}</Ctx.Provider>;
}
