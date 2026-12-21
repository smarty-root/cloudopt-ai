export const money = (x, c = "USD") =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: c }).format(x ?? 0);
export const pct = (x) => (x == null ? "–" : `${x > 0 ? "+" : ""}${x}%`);
export const tone = (x) => (x == null ? "" : x > 0 ? "up" : x < 0 ? "dn" : "");

export function Kpi({ label, value, sub, subClass = "" }) {
  return (
    <div className="card">
      <div className="l">{label}</div>
      <div className="v">{value}</div>
      <div className={`sub ${subClass}`}>{sub}</div>
    </div>
  );
}

export function Async({ s, children }) {
  if (s.loading) return <div className="card sub">Loading…</div>;
  if (s.error) return <div className="card err" role="alert">{s.error}</div>;
  return children(s.data);
}

export const Logo = ({ dark }) => (
  <div className="logo" style={dark ? { color: "#101828" } : null}><span className="mk" />CloudOpt</div>
);
