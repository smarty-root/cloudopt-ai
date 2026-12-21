"""Fetch daily AWS cost per service from Cost Explorer into a CSV with the same columns as the synthetic data.
Each page of results is one billed API request (about $0.01 at the time of writing), so keep the range small.

  python ingestion/fetch_aws_costs.py --start 2026-12-01 --end 2026-12-15 --profile cloudopt
End date is exclusive."""
import argparse
import csv
from datetime import date, timedelta

import boto3

p = argparse.ArgumentParser()
p.add_argument("--start")
p.add_argument("--end")
p.add_argument("--profile", default="cloudopt")
p.add_argument("--out", default="data/aws_real_cost_daily.csv")
a = p.parse_args()
end = a.end or date.today().isoformat()
start = a.start or (date.today() - timedelta(days=30)).isoformat()

ce = boto3.Session(profile_name=a.profile).client("ce", region_name="us-east-1")
rows, token = [], None
while True:
    kw = dict(TimePeriod={"Start": start, "End": end}, Granularity="DAILY", Metrics=["UnblendedCost"],
              GroupBy=[{"Type": "DIMENSION", "Key": "SERVICE"}])
    if token:
        kw["NextPageToken"] = token
    r = ce.get_cost_and_usage(**kw)
    for day in r["ResultsByTime"]:
        for g in day.get("Groups", []):
            m = g["Metrics"]["UnblendedCost"]
            rows.append({"date": day["TimePeriod"]["Start"], "service": g["Keys"][0], "amount": m["Amount"], "unit": m["Unit"]})
    token = r.get("NextPageToken")
    if not token:
        break
with open(a.out, "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=["date", "service", "amount", "unit"])
    w.writeheader()
    w.writerows(rows)
print(f"Saved {len(rows)} rows to {a.out}")
