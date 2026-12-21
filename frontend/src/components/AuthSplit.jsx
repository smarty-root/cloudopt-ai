import { Logo } from "./ui.jsx";

export default function AuthSplit({ title, sub, children }) {
  return (
    <div className="app split">
      <section className="brand">
        <Logo />
        <div>
          <h2>Know why your AWS bill changed.</h2>
          <p>CloudOpt reads your AWS cost data, flags unusual spend and explains it in plain language, without ever touching your resources.</p>
          <div className="pts"><div>Daily cost by service, with clear trends</div><div>Anomaly detection with a visible baseline</div><div>Answers backed by your own numbers</div></div>
        </div>
        <small>Read-only access. No changes are ever made to your AWS account.</small>
      </section>
      <section className="formside"><div className="fbox"><h1>{title}</h1><div className="sub" style={{ marginBottom: 28 }}>{sub}</div>{children}</div></section>
    </div>
  );
}
