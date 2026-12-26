const BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:5001/api";
export const getToken = () => localStorage.getItem("rg_token");

export async function api(path, { method = "GET", body, form } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";
  let res;
  try {
    res = await fetch(BASE + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  } catch {
    throw new Error("Cannot reach the server. Is the backend running on port 5001?");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    localStorage.removeItem("rg_token");
    localStorage.removeItem("rg_user");
    window.location.href = "/login";
  }
  if (!res.ok) throw new Error(data.error || "Something went wrong");
  return data;
}
