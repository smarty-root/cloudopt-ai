import { useState } from "react";
import { api } from "../api.js";
import { useData, useRange } from "../state.jsx";
import { Async, Kpi } from "../components/ui.jsx";

export default function Savings() {
  const { range } = useRange();
  const s = useData(() => api.savings(range), [range.start, range.end]);
  const [done, setDone] = useState({});
  return (
    <Async s={s}>{(d) => (
      <>
        <div className="g">
          <Kpi label="Opportunities to check" value={d.items.length} sub="Ranked by share of spend" />
          <Kpi label="Spend covered" value={`${d.covered_share}%`} sub="Of the selected period" />
        </div>
        {d.items.map((o) => (
          <div className="card opp" key={o.service}>
            <div style={{ flex: "1 1 420px" }}>
              <div className="ttl"><b>{o.service}</b><span className={`ch ${o.impact === "High" ? "hi" : ""}`}>{o.impact} impact</span></div>
              <div style={{ color: "#344054" }}>{o.evidence}</div>
              <div className="sub">Check: {o.check}</div>
            </div>
            <div style={{ minWidth: 110 }}><div className="l">Share of spend</div><div className="big">{o.share}%</div></div>
            <button className="bo" onClick={() => setDone({ ...done, [o.service]: !done[o.service] })}>{done[o.service] ? "Reviewed" : "Mark reviewed"}</button>
          </div>
        ))}
        <div className="card"><div className="h2">About these suggestions</div>
          <p className="p">These are checks based on your billing data, not guaranteed savings. Confirming things like instance rightsizing needs usage metrics such as CPU, which CloudOpt can read later with additional permissions.</p></div>
      </>
    )}</Async>
  );
}
