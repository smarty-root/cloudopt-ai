import { Link } from "react-router-dom";
import { Logo } from "../components/ui.jsx";

// Replace with your real sales email before publishing.
const DEMO_EMAIL = "mailto:demo@your-company.com?subject=CloudOpt%20demo";

const Check = ({ color = "#0F6B5C" }) => <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3 3 7-7" fill="none" stroke={color} strokeWidth="2" /></svg>;

function Nav({ pricing }) {
  return (
    <header className="nb"><Link to="/" style={{ textDecoration: "none" }}><Logo dark /></Link>
      <a href="/#how">Product</a><Link to="/pricing" style={pricing ? { color: "#0F6B5C" } : null}>Pricing</Link><Link to="/security">Security</Link><span className="sp" />
      <Link to="/login">Sign in</Link><a className="bt" href={DEMO_EMAIL}>Book a demo</a></header>
  );
}
const Foot = () => <footer className="ft"><b style={{ color: "#101828" }}>CloudOpt</b><Link to="/">Product</Link><Link to="/pricing">Pricing</Link><Link to="/security">Security</Link><a href={DEMO_EMAIL}>Contact</a></footer>;

export function Landing() {
  return (
    <div className="lw"><Nav />
      <section className="sec"><div className="cols hero">
        <div style={{ flex: "1 1 440px" }}>
          <span className="chg">For teams running on AWS</span>
          <h1 className="big1">Understand your AWS bill. Catch waste before it costs you.</h1>
          <p className="lead" style={{ maxWidth: 480 }}>CloudOpt turns your AWS cost data into clear dashboards, flags unusual spend and answers questions in plain English, using read-only access.</p>
          <div className="row" style={{ marginTop: 28 }}><Link className="bt" to="/signup">Try with sample data</Link><a className="bo lg" href={DEMO_EMAIL}>Book a demo</a></div>
          <div className="sub" style={{ marginTop: 14 }}>Read-only access. Nothing in your account is ever changed.</div>
        </div>
        <div style={{ flex: "1 1 440px" }} className="card prev">
          <div className="g" style={{ gridTemplateColumns: "repeat(3,1fr)" }}>
            <div><div className="l">Month to date</div><div className="mv">$2,012</div></div>
            <div><div className="l">Vs last month</div><div className="mv up">+3.3%</div></div>
            <div><div className="l">Anomalies</div><div className="mv">1</div></div>
          </div>
          <svg viewBox="0 0 480 120" style={{ width: "100%", marginTop: 16 }} role="img" aria-label="Daily cost trend"><polygon points="20,40 100,52 180,34 260,60 340,44 420,50 460,38 460,110 20,110" fill="#E6F2EF" /><polyline points="20,40 100,52 180,34 260,60 340,44 420,50 460,38" fill="none" stroke="#0F6B5C" strokeWidth="2.5" /></svg>
        </div></div></section>
      <section className="sec alt" id="how"><h2 className="t">How it works</h2><p className="lead" style={{ marginBottom: 28 }}>From connection to insight in three steps.</p><div className="cols">
        {[["Connect read-only", "A guided setup creates a read-only role in your AWS account. You can revoke it at any time."], ["See where the money goes", "Daily cost by service, trends and month-to-date totals in a single dashboard."], ["Act on what changed", "Unusual spikes are flagged with evidence, and every answer shows the data behind it."]].map(([t, d], i) => (
          <div className="card" key={t}><div className="num">{i + 1}</div><div className="h2">{t}</div><p className="p">{d}</p></div>))}</div></section>
      <section className="sec"><h2 className="t">Built for cost clarity</h2><p className="lead" style={{ marginBottom: 28 }}>The essentials of cloud cost management, without the clutter.</p><div className="cols">
        {[["Cost visibility", "Break spend down by service and compare any two date ranges."], ["Anomaly detection", "A transparent 7-day baseline flags unusual increases and shows its working."], ["Ask your costs", "Ask questions in plain English. Answers come from approved, read-only queries."]].map(([t, d]) => (
          <div key={t}><div className="h2">{t}</div><p className="p">{d}</p></div>))}</div></section>
      <section className="sec" id="trust" style={{ background: "#0E1A2B", color: "#fff" }}><div className="cols" style={{ alignItems: "center", gap: 48 }}>
        <div style={{ flex: "1 1 380px" }}><h2 className="t">Read-only by design</h2><p className="lead" style={{ color: "#C9D1DD", marginBottom: 24 }}>Finance and security teams can approve CloudOpt with confidence.</p><Link className="bo lg" to="/security">Read the security overview</Link></div>
        <div style={{ flex: "1 1 380px", color: "#E4E7EC" }}>{["Only cost-reading permissions are requested", "No changes are ever made to your resources", "Access can be revoked from your AWS account at any time"].map((t) => <div className="li" key={t}><Check color="#2FA58F" />{t}</div>)}</div></div></section>
      <Foot /></div>
  );
}

const PLANS = [
  ["Starter", "For individuals and small projects.", ["1 AWS account", "3 months of history", "Cost dashboard and service analysis", "Anomaly detection", "Email support"], false],
  ["Team", "For teams that want answers and alerts.", ["Up to 5 AWS accounts", "12 months of history", "AI cost assistant", "Email and Slack alerts", "CSV and PDF reports"], true],
  ["Business", "For organisations with many accounts.", ["Unlimited AWS accounts", "24 months of history", "Cost by team and tag", "Single sign-on", "Priority support"], false],
];
const FAQ = [["Does CloudOpt change my AWS resources?", "No. It only requests permission to read cost data."], ["Can I try it before connecting AWS?", "Yes. Sample data is available so you can explore every page first."], ["Which clouds are supported?", "AWS today. Other clouds can follow later."]];

export function Pricing() {
  return (
    <div className="lw"><Nav pricing />
      <section className="sec"><div style={{ textAlign: "center", maxWidth: 620, margin: "0 auto 40px" }}><h1 className="big1" style={{ fontSize: 40 }}>Simple pricing for every team</h1>
        <p className="lead">Start with sample data. Connect your AWS account when you are ready.</p></div>
        <div className="cols" style={{ justifyContent: "center" }}>{PLANS.map(([n, d, f, hi]) => (
          <div className="card plan" key={n} style={hi ? { border: "2px solid #0F6B5C" } : null}>
            <div className="ttl"><div className="h2" style={{ margin: 0 }}>{n}</div>{hi && <span className="chg">Most popular</span>}</div>
            <p className="p" style={{ marginTop: 8, minHeight: 44 }}>{d}</p>
            <div style={{ margin: "20px 0" }}><span style={{ fontSize: 36, fontWeight: 600 }}>[Price]</span><span className="sub"> / month</span></div>
            {n === "Business" ? <a className="bo wide lg" href={DEMO_EMAIL}>Book a demo</a> : <Link className={hi ? "bt wide" : "bo wide lg"} to="/signup">Start free trial</Link>}
            <div style={{ marginTop: 20 }}>{f.map((x) => <div className="li" key={x}><Check />{x}</div>)}</div></div>))}</div>
        <div className="sub" style={{ textAlign: "center", marginTop: 24 }}>Plan names, limits and prices are placeholders to be finalised.</div></section>
      <section className="sec alt"><h2 className="t">Questions</h2><div className="cols" style={{ marginTop: 24 }}>
        {FAQ.map(([q, a]) => <div className="card" key={q}><div className="h2">{q}</div><p className="p">{a}</p></div>)}</div></section>
      <Foot /></div>
  );
}

const PERMS = [["ce:GetCostAndUsage", "Cost and usage totals by day and by service"], ["ce:GetDimensionValues", "The names of services and other cost dimensions"], ["ce:GetTags", "Cost allocation tag names"], ["ce:GetCostForecast", "AWS's own cost forecast"]];
export function Security() {
  return (
    <div className="lw"><Nav />
      <section className="sec"><h1 className="big1" style={{ fontSize: 40, marginTop: 0 }}>Security overview</h1>
        <p className="lead" style={{ maxWidth: 640 }}>CloudOpt is read-only by design. This page explains what it can see, what it cannot do, and who stays in control.</p></section>
      <section className="sec alt"><h2 className="t">What CloudOpt can read</h2>
        <p className="lead" style={{ marginBottom: 24 }}>You grant four read-only Cost Explorer permissions. Nothing else.</p>
        <div className="card"><div className="ow"><table><thead><tr><th>Permission</th><th>What it allows</th></tr></thead>
          <tbody>{PERMS.map(([a, d]) => <tr key={a}><td><code>{a}</code></td><td style={{ whiteSpace: "normal" }}>{d}</td></tr>)}</tbody></table></div></div></section>
      <section className="sec"><div className="cols">
        <div><h2 className="t" style={{ fontSize: 24 }}>What it cannot do</h2>
          {["Start, stop, resize or delete any resource", "Change any setting in your AWS account", "Read the contents of your storage buckets or databases"].map((t) => <div className="li" key={t}><Check />{t}</div>)}</div>
        <div><h2 className="t" style={{ fontSize: 24 }}>Who stays in control</h2>
          {["You create the permission in your own AWS account", "You can remove it at any time to end access", "AWS credentials stay on the server, never in the browser", "Passwords are stored as salted hashes, and sessions expire"].map((t) => <div className="li" key={t}><Check />{t}</div>)}</div></div></section>
      <Foot /></div>
  );
}
