"""All cost analytics. Pure functions over a DataFrame with date, service, amount, unit."""
import pandas as pd

CHECKS = {
    "Amazon EC2": "Look for extra instances, longer running hours or data transfer.",
    "Amazon RDS": "Review instance sizes, and whether commitment pricing suits steady usage.",
    "Amazon S3": "Review lifecycle rules and storage classes for older data.",
    "AWS Glue": "Review job schedules, worker types and retries.",
    "AWS Lambda": "Check invocation counts and function duration.",
    "Amazon DynamoDB": "Check capacity mode and table growth.",
    "Amazon CloudFront": "Check data transfer volume and cache hit ratio.",
}
DEFAULT_CHECK = "Review recent usage and configuration for this service."


def _ts(x):
    return pd.Timestamp(x)


def _iso(x):
    return pd.Timestamp(x).strftime("%Y-%m-%d")


def _slice(df, start, end):
    return df[(df.date >= _ts(start)) & (df.date < _ts(end))]


def _prev_range(start, end):
    s, e = _ts(start), _ts(end)
    return s - (e - s), s


def _pct(a, b):
    return None if not b else round((a - b) / b * 100, 1)


def meta(df):
    return {"min_date": _iso(df.date.min()), "max_date": _iso(df.date.max()),
            "currency": str(df.unit.iloc[0]), "services": sorted(df.service.unique().tolist())}


def anomalies(df):
    """Potential anomaly: cost > 1.5x the average of the previous 7 days and at least 5 above it."""
    out = []
    for svc, g in df.groupby("service"):
        g = g.sort_values("date").copy()
        g["baseline"] = g.amount.shift(1).rolling(7, min_periods=7).mean()
        hit = g[(g.baseline > 0) & (g.amount > g.baseline * 1.5) & (g.amount - g.baseline > 5)]
        for r in hit.itertuples():
            out.append({"date": _iso(r.date), "service": svc, "actual_cost": round(float(r.amount), 2),
                        "baseline_cost": round(float(r.baseline), 2),
                        "variance_pct": round((r.amount - r.baseline) / r.baseline * 100, 1),
                        "suggested_check": CHECKS.get(svc, DEFAULT_CHECK), "status": "Potential anomaly"})
    return sorted(out, key=lambda a: a["date"], reverse=True)


def summary(df, start, end):
    cur = _slice(df, start, end)
    ps, pe = _prev_range(start, end)
    prev = _slice(df, ps, pe)
    total, prev_total = float(cur.amount.sum()), float(prev.amount.sum())
    by = cur.groupby("service").amount.sum().sort_values(ascending=False)
    top = {"name": by.index[0], "cost": round(float(by.iloc[0]), 2), "share": round(float(by.iloc[0]) / total * 100, 1)} if total > 0 else None
    cutoff = df.date.max() - pd.Timedelta(days=90)  # "last 90 days" is measured from the latest data
    recent = [a for a in anomalies(df) if _ts(a["date"]) >= cutoff]
    return {"start": _iso(start), "end_inclusive": _iso(_ts(end) - pd.Timedelta(days=1)),
            "prev_start": _iso(ps), "prev_end_inclusive": _iso(pe - pd.Timedelta(days=1)),
            "currency": str(df.unit.iloc[0]), "total": round(total, 2), "prev_total": round(prev_total, 2),
            "change_pct": _pct(total, prev_total), "top_service": top,
            "anomaly_count": len(recent), "latest_anomaly": recent[0] if recent else None}


def services(df, start, end):
    cur = _slice(df, start, end).groupby("service").amount.sum()
    ps, pe = _prev_range(start, end)
    prev = _slice(df, ps, pe).groupby("service").amount.sum()
    total = float(cur.sum())
    return [{"service": s, "cost": round(float(c), 2), "share": round(float(c) / total * 100, 1) if total else 0,
             "prev_cost": round(float(prev.get(s, 0)), 2), "change_pct": _pct(float(c), float(prev.get(s, 0)))}
            for s, c in cur.sort_values(ascending=False).items()]


def trend(df, start, end):
    g = _slice(df, start, end).groupby("date").amount.sum()
    return [{"date": _iso(d), "cost": round(float(v), 2)} for d, v in g.items()]


def savings(df, start, end):
    """Rule-based checks from billing data only. These are suggestions to check, not guaranteed savings."""
    cur = _slice(df, start, end)
    total = float(cur.amount.sum())
    if total <= 0:
        return {"items": [], "covered_share": 0}
    share = (cur.groupby("service").amount.sum() / total * 100).sort_values(ascending=False)
    items = {}
    ec2 = cur[cur.service == "Amazon EC2"]
    wk = ec2[ec2.date.dt.dayofweek >= 5].amount.mean()
    wd = ec2[ec2.date.dt.dayofweek < 5].amount.mean()
    if pd.notna(wk) and pd.notna(wd) and wd > 0 and wk / wd > 0.7:
        items["Amazon EC2"] = (f"Weekend cost is only {round((1 - wk / wd) * 100)}% lower than weekday cost.",
                               "Consider stopping non-production instances outside working hours.")
    for s in share.index[:3]:
        if share[s] >= 20 and s not in items:
            items[s] = (f"{s} is {share[s]:.1f}% of spend.", CHECKS.get(s, DEFAULT_CHECK))
    for a in anomalies(df):  # newest first
        if a["service"] not in items:
            items[a["service"]] = (f"Cost jumped {a['actual_cost'] / a['baseline_cost']:.1f}x on {a['date']}.", a["suggested_check"])
    rows = [{"service": s, "impact": "High" if share.get(s, 0) >= 20 else "Medium", "share": round(float(share.get(s, 0)), 1),
             "evidence": ev, "check": chk} for s, (ev, chk) in items.items()]
    rows.sort(key=lambda r: r["share"], reverse=True)
    return {"items": rows, "covered_share": round(sum(r["share"] for r in rows), 1)}


def compare(df, start, end):
    s = summary(df, start, end)
    sv = services(df, start, end)
    movers = sorted(sv, key=lambda r: abs(r["cost"] - r["prev_cost"]), reverse=True)
    return s, movers
