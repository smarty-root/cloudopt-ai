import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { login, setToken } from "../api.js";
import AuthSplit from "../components/AuthSplit.jsx";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError("");
    try { setToken((await login(email, password)).token); nav("/app"); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  };
  return (
    <AuthSplit title="Sign in" sub="Welcome back. Enter your details to continue.">
      <form onSubmit={submit}>
        <label htmlFor="em">Work email</label>
        <input id="em" className="in" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.com" required />
        <label htmlFor="pw">Password</label>
        <input id="pw" className="in" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required />
        {error && <div className="err" role="alert" style={{ marginBottom: 12 }}>{error}</div>}
        <button className="bt wide" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        <div className="sub" style={{ marginTop: 16 }}>New to CloudOpt? <Link to="/signup">Create an account</Link></div>
      </form>
    </AuthSplit>
  );
}
