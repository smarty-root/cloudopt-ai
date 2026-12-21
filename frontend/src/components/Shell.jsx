import { useEffect, useState } from "react";
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { RangeProvider, useRange, addDays } from "../state.jsx";
import { api, getToken, setToken } from "../api.js";
import { Logo } from "./ui.jsx";

const NAV = [
  ["/app", "Overview", true], ["/app/services", "Services"], ["/app/anomalies", "Anomalies"],
  ["/app/savings", "Savings"], ["/app/assistant", "AI Assistant"], ["/app/reports", "Reports"], ["/app/connect", "Connect account"],
];
const TITLES = {
  "/app": ["Overview", "AWS spend summary"], "/app/services": ["Service analysis", "Where the money goes, by AWS service"],
  "/app/anomalies": ["Potential anomalies", "Unusual cost increases, shown with their evidence"],
  "/app/savings": ["Savings opportunities", "Ranked checks based on your cost data"],
  "/app/assistant": ["AI assistant", "Ask about your costs. Every answer shows the data behind it"],
  "/app/reports": ["Reports", "Export summaries for finance and engineering"],
  "/app/connect": ["Connect your AWS account", "Read-only access. You can revoke it at any time."],
};

function Frame() {
  const { meta, range, setRange, err, updatedAt } = useRange();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const [user, setUser] = useState(null);
  useEffect(() => { api.me().then(setUser).catch(() => {}); }, []);
  const [title, sub] = TITLES[pathname] || TITLES["/app"];
  const inclusiveEnd = range ? addDays(range.end, -1) : "";
  const lastDay = meta ? (meta.live ? addDays(meta.max_date, -1) : meta.max_date) : "";
  const showRange = !["/app/anomalies", "/app/reports", "/app/connect"].includes(pathname);
  const signOut = async () => { await api.logout(); setToken(null); nav("/login"); };
  const time = updatedAt ? updatedAt.toLocaleTimeString() : "";
  return (
    <div className="app">
      <nav className="sb" aria-label="Main">
        <Logo />
        {NAV.map(([to, label, end]) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => "nv" + (isActive ? " on" : "")}>{label}</NavLink>
        ))}
        <div className="sbf">
          {user && <div style={{ color: "#fff" }}>{user.name}<br />{user.email}</div>}
          <div>{meta ? meta.source : "Connecting…"}</div>
          <button className="lnk" onClick={signOut}>Sign out</button>
        </div>
      </nav>
      <main className="mn">
        <div className="hd">
          <div><h1>{title}</h1><div className="sub">{sub}</div></div>
          <div className="pills">
            {meta?.live && <span className="live" role="status"><i />Live demo (simulated) · updated {time}</span>}
            {meta && !meta.live && meta.refresh_seconds > 0 && <span className="live" role="status"><i />Refreshes every {meta.refresh_seconds}s · updated {time}</span>}
            {range && showRange && (<>
              <label className="pill">From <input type="date" value={range.start} min={meta.min_date} max={inclusiveEnd}
                onChange={(e) => e.target.value && setRange({ ...range, start: e.target.value })} /></label>
              <label className="pill">To <input type="date" value={inclusiveEnd} min={range.start} max={lastDay}
                onChange={(e) => e.target.value && setRange({ ...range, end: addDays(e.target.value, 1) })} /></label>
              <span className="pill">{meta.currency}</span>
            </>)}
          </div>
        </div>
        {err && !range ? <div className="card err" role="alert">{err}</div> : range ? <Outlet /> : <div className="card sub">Loading…</div>}
      </main>
    </div>
  );
}

export default function Shell() {
  if (!getToken()) return <Navigate to="/login" replace />;
  return <RangeProvider><Frame /></RangeProvider>;
}
