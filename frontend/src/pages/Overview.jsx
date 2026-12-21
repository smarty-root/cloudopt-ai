import { Link } from "react-router-dom";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../api.js";
import { addDays, useData, useRange } from "../state.jsx";
import { Async, Kpi, money, pct, tone } from "../components/ui.jsx";

export default function Overview() {
  const { range, meta } = useRange();
  const dep = [range.start, range.end];
  const sum = useData(() => api.summary(range), dep);
  const trend = useData(() => api.trend(range), dep);
  const sv = useData(() => api.services(range), dep);
  const c = meta.currency;
  const today = useData(() => (meta.partial_date ? api.summary({ start: meta.partial_date, end: addDays(meta.partial_date, 1) }) : Promise.resolve(null)), [meta.partial_date]);
  return (
    <>
      <Async s={sum}>{(d) => (
        <>
          <div className="g">
            <Kpi label="Total spend" value={money(d.total, c)} sub={`${d.start} to ${d.end_inclusive}`} />
            <Kpi label="Vs previous period" value={pct(d.change_pct)} sub={`${money(d.prev_total, c)} before`} />
            <Kpi label="Top service" value={d.top_service?.name ?? "–"} sub={d.top_service ? `${money(d.top_service.cost, c)} · ${d.top_service.share}% of spend` : ""} />
            <Kpi label="Potential anomalies" value={d.anomaly_count} sub="Last 90 days" />
            {today.data && <Kpi label="Today so far (live)" value={money(today.data.total, c)} sub={`${today.data.start}, still in progress`} />}
          </div>
          <div className="fx">
            <div className="card" style={{ flex: "2 1 460px" }}>
              <div className="h2">Daily cost</div>
              <Async s={trend}>{(t) => (
                <ResponsiveContainer width="100%" height={260}>
                  <AreaChart data={t} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#EEF0F3" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={(v) => v.slice(5)} stroke="#5B6577" fontSize={12} />
                    <YAxis stroke="#5B6577" fontSize={12} tickFormatter={(v) => "$" + v} width={52} />
                    <Tooltip formatter={(v) => money(v, c)} />
                    <Area type="monotone" dataKey="cost" stroke="#0F6B5C" strokeWidth={2.5} fill="#E6F2EF" />
                  </AreaChart>
                </ResponsiveContainer>
              )}</Async>
            </div>
            <div className="card" style={{ flex: "1 1 280px" }}>
              <div className="h2">Top services</div>
              <Async s={sv}>{(rows) => rows.slice(0, 4).map((r) => (
                <div className="mini" key={r.service}>
                  <div className="nm">{r.service}</div>
                  <div className="tr"><i style={{ width: `${Math.min(100, r.share * 2.4)}%` }} /></div>
                  <div className="am">{money(r.cost, c)}</div>
                </div>
              ))}</Async>
            </div>
          </div>
          {d.latest_anomaly && (
            <div className="card strip">
              <div><span className="ch">Potential anomaly</span>
                <span style={{ marginLeft: 12 }}>{d.latest_anomaly.service} cost on {d.latest_anomaly.date} was {(d.latest_anomaly.actual_cost / d.latest_anomaly.baseline_cost).toFixed(1)}× its 7-day baseline ({money(d.latest_anomaly.actual_cost, c)} vs {money(d.latest_anomaly.baseline_cost, c)}).</span></div>
              <Link className="bo" to="/app/anomalies">View details</Link>
            </div>
          )}
        </>
      )}</Async>
    </>
  );
}
