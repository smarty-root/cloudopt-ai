import { useState } from "react";
import { api } from "../api.js";
import { useRange } from "../state.jsx";

const IDEAS = ["Compare this period with the previous one and explain the biggest change.", "Which service costs the most?", "Are there any unusual cost spikes?"];

export default function Assistant() {
  const { range } = useRange();
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const last = [...msgs].reverse().find((m) => m.role === "bot");
  const send = async (q) => {
    const question = (q ?? text).trim();
    if (!question || busy) return;
    setText(""); setBusy(true);
    setMsgs((m) => [...m, { role: "user", text: question }]);
    try {
      const r = await api.chat(question, range);
      setMsgs((m) => [...m, { role: "bot", text: r.answer, table: r.table, used: r.data_used }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "bot", text: "Something went wrong: " + e.message }]);
    } finally { setBusy(false); }
  };
  return (
    <div className="fx">
      <div className="card chat" style={{ flex: "2 1 460px" }}>
        {msgs.length === 0 && (
          <div><div className="h2">Ask about your costs</div>
            <div className="ideas">{IDEAS.map((i) => <button key={i} className="bo" onClick={() => send(i)}>{i}</button>)}</div></div>
        )}
        {msgs.map((m, i) => m.role === "user"
          ? <div key={i} className="me">{m.text}</div>
          : <div key={i} className="bot"><p style={{ whiteSpace: "pre-line", margin: 0 }}>{m.text}</p>
              {m.table && m.table.length > 0 && (
                <div className="ow" style={{ marginTop: 10 }}><table>
                  <thead><tr>{Object.keys(m.table[0]).map((k) => <th key={k}>{k}</th>)}</tr></thead>
                  <tbody>{m.table.map((r, j) => <tr key={j}>{Object.values(r).map((v, k) => <td key={k}>{v ?? "–"}</td>)}</tr>)}</tbody>
                </table></div>)}
            </div>)}
        {busy && <div className="sub">Thinking…</div>}
        <form className="ask" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <input className="in" style={{ margin: 0 }} aria-label="Ask a question" placeholder="Ask about your AWS costs" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="bt" disabled={busy}>Send</button>
        </form>
      </div>
      <div className="card" style={{ flex: "1 1 280px" }}>
        <div className="h2">Data used for this answer</div>
        {last?.used ? (<>
          <div className="l">Query</div><div className="val">{last.used.tool}</div>
          <div className="l">Period</div><div className="val">{last.used.range}</div>
          <div className="l">Currency</div><div className="val">{last.used.currency}</div>
          <div className="l">Source</div><div className="val">{last.used.source}</div>
        </>) : <div className="sub">Details appear here after your first question.</div>}
        <div className="sub">Answers come from approved read-only queries. The assistant never has access to AWS credentials.</div>
      </div>
    </div>
  );
}
