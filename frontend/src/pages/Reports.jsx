import { useMemo, useState } from "react";
import { api } from "../api.js";
import { useRange } from "../state.jsx";

export default function Reports() {
  const { meta } = useRange();
  const months = useMemo(() => {
    const out = [];
    let [y, m] = meta.min_date.split("-").map(Number);
    const [ey, em] = meta.max_date.split("-").map(Number);
    while (y < ey || (y === ey && m <= em)) { out.push(`${y}-${String(m).padStart(2, "0")}`); m++; if (m > 12) { m = 1; y++; } }
    return out.reverse();
  }, [meta]);
  const [month, setMonth] = useState(months[0]);
  const [err, setErr] = useState("");
  const download = async (mo = month) => {
    setErr("");
    try {
      const url = URL.createObjectURL(await api.reportBlob(mo));
      const a = Object.assign(document.createElement("a"), { href: url, download: `cloudopt_report_${mo}.csv` });
      a.click(); URL.revokeObjectURL(url);
    } catch (e) { setErr(e.message); }
  };
  return (
    <>
      <div className="card">
        <div className="h2">Generate a report</div>
        <div className="row">
          <label className="pill">Month <select value={month} onChange={(e) => setMonth(e.target.value)}>{months.map((m) => <option key={m}>{m}</option>)}</select></label>
          <button className="bt" onClick={() => download()}>Download CSV</button>
          <button className="bo" onClick={() => window.print()}>Print or save as PDF</button>
        </div>
        {err && <div className="err" role="alert" style={{ marginTop: 12 }}>{err}</div>}
        <div className="sub" style={{ marginTop: 12 }}>Reports include totals, service breakdown and the change from the previous month. Recommendations are advisory.</div>
      </div>
      <div className="card">
        <div className="h2">Recent reports</div>
        <div className="ow"><table>
          <thead><tr><th>Report</th><th>Period</th><th className="r">Download</th></tr></thead>
          <tbody>{months.slice(0, 3).map((mo) => (
            <tr key={mo}><td>Monthly cost summary</td><td>{mo}</td><td className="r"><button className="bo" onClick={() => download(mo)}>CSV</button></td></tr>
          ))}</tbody>
        </table></div>
      </div>
    </>
  );
}
