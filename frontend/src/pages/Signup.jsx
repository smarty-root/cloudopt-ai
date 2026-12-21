import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { register, setToken } from "../api.js";
import AuthSplit from "../components/AuthSplit.jsx";

export default function Signup() {
  const nav = useNavigate();
  const [f, setF] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { setToken((await register(f.name, f.email, f.password)).token); nav("/app"); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <AuthSplit title="Create your account" sub="Start with sample data. Connect AWS when you are ready.">
      <form onSubmit={submit}>
        <label htmlFor="nm">Your name</label>
        <input id="nm" className="in" value={f.name} onChange={set("name")} required />
        <label htmlFor="em">Work email</label>
        <input id="em" className="in" type="email" value={f.email} onChange={set("email")} placeholder="name@company.com" required />
        <label htmlFor="pw">Password</label>
        <input id="pw" className="in" type="password" value={f.password} onChange={set("password")} minLength={8} required aria-describedby="pwh" />
        <div id="pwh" className="sub" style={{ margin: "-10px 0 18px" }}>At least 8 characters</div>
        {error && <div className="err" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
        <button className="bt wide" disabled={busy}>{busy ? "Creating account…" : "Create account"}</button>
        <div className="sub" style={{ marginTop: 16 }}>Already have an account? <Link to="/login">Sign in</Link></div>
      </form>
    </AuthSplit>
  );
}
