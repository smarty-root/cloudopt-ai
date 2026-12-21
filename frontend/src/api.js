const BASE = import.meta.env.VITE_API_URL || "";

export const getToken = () => localStorage.getItem("cloudopt_token");
export const setToken = (t) => (t ? localStorage.setItem("cloudopt_token", t) : localStorage.removeItem("cloudopt_token"));

async function req(path, opts = {}) {
  const headers = { "Content-Type": "application/json", ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}) };
  const res = await fetch(BASE + path, { ...opts, headers });
  if (res.status === 401) {
    setToken(null);
    window.location.href = "/login";
    throw new Error("Your session ended. Please sign in again.");
  }
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).detail || msg; } catch { /* keep status text */ }
    throw new Error(msg);
  }
  return res;
}
const json = async (path, opts) => (await req(path, opts)).json();
const qs = (r) => `?start=${r.start}&end=${r.end}`;

async function authPost(path, body) {
  const res = await fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) {
    let msg = "Something went wrong. Try again.";
    try { msg = (await res.json()).detail || msg; } catch { /* keep default */ }
    throw new Error(msg);
  }
  return res.json();
}
export const login = (email, password) => authPost("/api/auth/login", { email, password });
export const register = (name, email, password) => authPost("/api/auth/register", { name, email, password });

export const api = {
  me: () => json("/api/auth/me"),
  logout: () => json("/api/auth/logout", { method: "POST" }).catch(() => null),
  spike: (service) => json("/api/live/spike", { method: "POST", body: JSON.stringify({ service }) }),
  meta: () => json("/api/meta"),
  summary: (r) => json("/api/cost/summary" + qs(r)),
  services: (r) => json("/api/cost/services" + qs(r)),
  trend: (r) => json("/api/cost/trend" + qs(r)),
  anomalies: () => json("/api/anomalies"),
  savings: (r) => json("/api/savings" + qs(r)),
  chat: (question, r) => json("/api/chat", { method: "POST", body: JSON.stringify({ question, ...r }) }),
  reportBlob: async (month) => (await req("/api/reports/monthly?month=" + month)).blob(),
};
