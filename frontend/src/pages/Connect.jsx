import { useState } from "react";

const POLICY = `{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetDimensionValues",
        "ce:GetTags",
        "ce:GetCostForecast"
      ],
      "Resource": "*"
    }
  ]
}`;
const STEPS = [["Create a read-only policy", "Copy the policy into IAM"], ["Create a role or user", "Attach the policy to it"], ["Connect and test", "Save credentials in backend/.env"]];

export default function Connect() {
  const [copied, setCopied] = useState(false);
  const copy = async () => { await navigator.clipboard.writeText(POLICY); setCopied(true); setTimeout(() => setCopied(false), 1500); };
  return (
    <div className="fx">
      <div className="card" style={{ flex: "1 1 260px" }}>
        {STEPS.map(([t, s], i) => (
          <div className="step" key={t}><div className={`dot ${i === 0 ? "on" : ""}`}>{i + 1}</div><div><b>{t}</b><div className="sub">{s}</div></div></div>
        ))}
      </div>
      <div style={{ flex: "2 1 460px", display: "flex", flexDirection: "column", gap: 16 }}>
        <div className="card">
          <div className="h2">Step 1: Create a read-only policy</div>
          <p className="p" style={{ marginBottom: 14 }}>In the AWS console, open IAM, then Policies, then Create policy. Choose JSON and paste the policy below.</p>
          <pre>{POLICY}</pre>
          <div style={{ marginTop: 16 }}><button className="bo" onClick={copy}>{copied ? "Copied" : "Copy policy"}</button></div>
        </div>
        <div className="card cols">
          <div><div className="h2">CloudOpt can</div><div className="li">Read cost and usage totals</div><div className="li">Read cost forecasts and tags</div></div>
          <div><div className="h2">CloudOpt cannot</div><div className="li">Start, stop or resize resources</div><div className="li">Delete or change anything</div></div>
        </div>
        <div className="card"><div className="h2">Using real data</div>
          <p className="p">Run <code>python ingestion/fetch_aws_costs.py --profile cloudopt</code>, load the CSV into Databricks (or point DATA_FILE at it), and the dashboard will show your real spend. See the README for the full steps.</p></div>
      </div>
    </div>
  );
}
