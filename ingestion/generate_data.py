import pandas as pd, numpy as np

rng = np.random.default_rng(42)
days = pd.date_range("2026-01-01", "2026-12-15")
services = {
    "Amazon EC2": 40, "Amazon S3": 12, "Amazon RDS": 25, "AWS Lambda": 4,
    "Amazon CloudFront": 6, "Amazon DynamoDB": 8, "AWS Glue": 10,
}

frames = []
for s, base in services.items():
    trend = np.linspace(1, 1.3, len(days))
    weekly = np.where(days.dayofweek >= 5, 0.8, 1.0)
    cost = base * trend * weekly * rng.normal(1, 0.05, len(days))
    frames.append(pd.DataFrame({"date": days.strftime("%Y-%m-%d"), "service": s,
                                "amount": cost.round(6), "unit": "USD"}))
df = pd.concat(frames, ignore_index=True)

# planted anomalies
anoms = [("2026-03-14", "Amazon EC2", 2.8), ("2026-07-02", "Amazon S3", 4.0),
         ("2026-10-20", "AWS Glue", 3.2)]
for d, s, m in anoms:
    df.loc[(df.date == d) & (df.service == s), "amount"] *= m
df["amount"] = df["amount"].round(6)

df = df.sort_values(["date", "service"]).reset_index(drop=True)
df.to_csv("data/aws_cost_daily.csv", index=False)

print(len(df), "rows;", df.date.min(), "to", df.date.max())
print(df.isna().sum().sum(), "nulls;", df.duplicated(["date","service"]).sum(), "dupes")
print(df.groupby("service").amount.sum().round(2))
for d, s, m in anoms:
    print(df[(df.date == d) & (df.service == s)].to_string(header=False))
