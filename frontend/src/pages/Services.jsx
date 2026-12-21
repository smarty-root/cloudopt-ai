import { api } from "../api.js";
import { useData, useRange } from "../state.jsx";
import { Async, money, pct, tone } from "../components/ui.jsx";

export default function Services() {
  const { range, meta } = useRange();
  const s = useData(() => api.services(range), [range.start, range.end]);
  const c = meta.currency;
  return (
    <div className="card">
      <div className="h2">Cost by service</div>
      <Async s={s}>{(rows) => (
        <div className="ow"><table>
          <thead><tr><th>Service</th><th className="r">Cost</th><th className="r">Share</th><th>Distribution</th><th className="r">Vs previous period</th></tr></thead>
          <tbody>{rows.map((r) => (
            <tr key={r.service}><td>{r.service}</td><td className="r">{money(r.cost, c)}</td><td className="r">{r.share}%</td>
              <td style={{ width: 200 }}><div className="tr"><i style={{ width: `${Math.min(100, r.share * 2.5)}%` }} /></div></td>
              <td className={`r ${tone(r.change_pct)}`}>{pct(r.change_pct)}</td></tr>
          ))}</tbody>
          <tfoot><tr><td><b>Total</b></td><td className="r"><b>{money(rows.reduce((a, r) => a + r.cost, 0), c)}</b></td><td className="r"><b>100%</b></td><td /><td /></tr></tfoot>
        </table></div>
      )}</Async>
    </div>
  );
}
