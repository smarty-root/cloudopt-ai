"""Grounded cost assistant: picks an approved read-only analytics function, then explains its output.
Numbers always come from analytics.py. An optional LLM (Gemini) only rewords the answer."""
import pandas as pd
import requests
from . import analytics as A, config as C


def _d(x):
    t = pd.Timestamp(x)
    return f"{t.day} {t.strftime('%b %Y')}"


def _m(x, cur):
    sign = "-" if x < 0 else ""
    return f"{sign}{'$' if cur == 'USD' else cur + ' '}{abs(x):,.2f}"


def _s(x, cur):
    return ("+" if x > 0 else "") + _m(x, cur)


def _polish(question, facts):
    if not C.GEMINI_API_KEY:
        return None
    prompt = ("You are CloudOpt, a cloud cost analysis assistant. Use ONLY the facts below, never invent numbers. "
              "State the date range and currency. Separate observed facts from possible explanations. "
              "Recommend checks only; never suggest the assistant changes resources. Under 120 words.\n\n"
              f"Question: {question}\n\nFacts:\n{facts}")
    try:
        r = requests.post(f"https://generativelanguage.googleapis.com/v1beta/models/{C.GEMINI_MODEL}:generateContent",
                          params={"key": C.GEMINI_API_KEY}, json={"contents": [{"parts": [{"text": prompt}]}]}, timeout=20)
        r.raise_for_status()
        text = r.json()["candidates"][0]["content"]["parts"][0]["text"].strip()
        return text or None
    except Exception:
        return None


def answer(df, question, start, end, source):
    q = question.lower()
    cur = str(df.unit.iloc[0])
    last = pd.Timestamp(end) - pd.Timedelta(days=1)
    rng = f"{_d(start)} to {_d(last)}"
    table, tool = None, "get_total_cost"

    if any(k in q for k in ("anomal", "spike", "unusual", "jump", "sudden")):
        tool = "get_cost_anomalies"
        an = A.anomalies(df)[:5]
        if not an:
            text = f"No potential anomalies were found in the data. Checked in {cur}."
        else:
            lines = [f"{a['service']} on {_d(a['date'])}: {_m(a['actual_cost'], cur)} against a 7-day baseline of {_m(a['baseline_cost'], cur)} ({a['variance_pct']:+.0f}%)" for a in an]
            text = (f"I found {len(an)} recent potential anomalies (currency {cur}):\n- " + "\n- ".join(lines) +
                    "\nThese are unusual increases, not confirmed causes. Check the service's usage for those days.")
        table = [{"Service": a["service"], "Date": a["date"], "Actual": a["actual_cost"], "Baseline": a["baseline_cost"]} for a in an]
        rng = "all available data"
    elif any(k in q for k in ("compare", "last month", "previous", "change", "increase", "decrease", "biggest", "why", "explain")):
        tool = "compare_periods"
        s, movers = A.compare(df, start, end)
        top = movers[0] if movers else None
        diff = s["total"] - s["prev_total"]
        text = (f"From {rng}, spend was {_m(s['total'], cur)} compared with {_m(s['prev_total'], cur)} for the previous period "
                f"({_d(s['prev_start'])} to {_d(s['prev_end_inclusive'])}): a change of {_s(diff, cur)}"
                + (f" ({s['change_pct']:+.1f}%)." if s["change_pct"] is not None else "."))
        if top:
            td = top["cost"] - top["prev_cost"]
            text += (f"\nObserved: the biggest change was {top['service']} ({_s(td, cur)}). "
                     "Possible explanation: more usage or running hours. Billing data alone cannot confirm the cause, so check usage for that service.")
        table = [{"Service": r["service"], "This period": r["cost"], "Previous": r["prev_cost"], "Change %": r["change_pct"]} for r in movers[:5]]
    elif any(k in q for k in ("top", "most", "highest", "service", "breakdown", "where")):
        tool = "get_service_breakdown"
        sv = A.services(df, start, end)[:5]
        text = f"Top services from {rng} (currency {cur}):\n- " + "\n- ".join(f"{r['service']}: {_m(r['cost'], cur)} ({r['share']}%)" for r in sv)
        table = [{"Service": r["service"], "Cost": r["cost"], "Share %": r["share"]} for r in sv]
    elif any(k in q for k in ("total", "spend", "cost", "bill", "how much")):
        s = A.summary(df, start, end)
        text = f"Total spend from {rng} was {_m(s['total'], cur)} (currency {cur})."
    else:
        return {"answer": "I can answer questions about total spend, the top services, how this period compares with the previous one, and unusual cost spikes. Try: \"Compare this period with the previous one and explain the biggest change.\"",
                "tool": None, "table": None, "data_used": {"tool": "none", "range": rng, "currency": cur, "source": source}}

    polished = _polish(question, text + ("\nTable: " + str(table) if table else ""))
    return {"answer": polished or text, "tool": tool, "table": table,
            "data_used": {"tool": tool, "range": rng, "currency": cur, "source": source}}
