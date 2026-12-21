import { useState } from "react";
import { api } from "../api.js";
import { useData, useRange } from "../state.jsx";
import { Async, money, pct } from "../components/ui.jsx";

export default function Anomalies() {
  const { meta, refresh } = useRange();
  const [svc, setSvc] = useState(meta.services[0]);
  const [busy, setBusy] = useState(false);
  const spike = async () => { setBusy(true); try { await api.spike(svc); refresh(); } finally { setBusy(false); } };
  const a = useData(() => api.anomalies(), []);
  const c = meta.currency;
  return (
    <>
      <div className="card rules">
        <div><div className="l">Baseline</div><div>Average of the previous 7 days</div></div>
        <div><div className="l">Flag when</div><div>Cost is above 1.5× baseline and at least 5 higher</div></div>
        <div><div className="l">Note</div><div>Findings are advisory. Causes need to be confirmed.</div></div>
      </div>
      {meta.live && (
        <div className="card strip">
          <div><div className="h2" style={{ marginBottom: 4 }}>Try it live</div><div className="sub" style={{ marginTop: 0 }}>Add a one-off charge to a service and watch the detector flag it within seconds.</div></div>
          <div className="row"><label className="pill">Service <select value={svc} onChange={(e) => setSvc(e.target.value)}>{meta.services.map((x) => <option key={x}>{x}</option>)}</select></label>
            <button className="bt" onClick={spike} disabled={busy}>Simulate cost spike</button></div>
        </div>
      )}
      <div className="card">
        <div className="h2">Findings</div>
        <Async s={a}>{(rows) => rows.length === 0 ? <div className="sub">No potential anomalies found.</div> : (
          <div className="ow"><table>
            <thead><tr><th>Date</th><th>Service</th><th className="r">Actual</th><th className="r">Baseline</th><th className="r">Variance</th><th>Suggested check</th><th>Status</th></tr></thead>
            <tbody>{rows.map((r) => (
              <tr key={r.date + r.service}><td>{r.date}</td><td>{r.service}</td><td className="r">{money(r.actual_cost, c)}</td><td className="r">{money(r.baseline_cost, c)}</td>
                <td className="r up">{pct(Math.round(r.variance_pct))}</td><td>{r.suggested_check}</td><td><span className="ch">{r.status}</span></td></tr>
            ))}</tbody>
          </table></div>
        )}</Async>
      </div>
    </>
  );
}
