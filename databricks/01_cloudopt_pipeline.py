# Databricks notebook source
# MAGIC %md
# MAGIC # CloudOpt pipeline: Bronze -> Silver -> Gold
# MAGIC Before running: upload `aws_cost_daily.csv` to the volume `/Volumes/workspace/cloudopt/raw/`
# MAGIC (Catalog -> workspace -> cloudopt -> raw -> Upload to this volume). Run the first cell once to create them.

# COMMAND ----------

CATALOG = "workspace"      # Databricks Free Edition default catalog; change if yours differs
SCHEMA = "cloudopt"
T = f"{CATALOG}.{SCHEMA}"
RAW_FILE = f"/Volumes/{CATALOG}/{SCHEMA}/raw/aws_cost_daily.csv"

spark.sql(f"CREATE SCHEMA IF NOT EXISTS {T}")
spark.sql(f"CREATE VOLUME IF NOT EXISTS {T}.raw")

# COMMAND ----------

# BRONZE: raw rows exactly as loaded, plus lineage columns. Overwrite keeps reruns idempotent.
from pyspark.sql.functions import col, current_timestamp, to_date

bronze = (spark.read.option("header", True).option("inferSchema", True).csv(RAW_FILE)
          .withColumn("source_file", col("_metadata.file_path"))
          .withColumn("ingested_at", current_timestamp()))
bronze.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(f"{T}.bronze_aws_cost_daily")
print("bronze rows:", spark.table(f"{T}.bronze_aws_cost_daily").count())

# COMMAND ----------

# SILVER: typed, validated, de-duplicated (one row per date + service). The web app reads this table.
silver = (spark.table(f"{T}.bronze_aws_cost_daily")
          .withColumn("date", to_date(col("date")))
          .withColumn("amount", col("amount").cast("decimal(18,6)"))
          .filter(col("date").isNotNull() & col("amount").isNotNull())
          .dropDuplicates(["date", "service"])
          .select("date", "service", "amount", "unit"))
silver.write.format("delta").mode("overwrite").option("overwriteSchema", "true").saveAsTable(f"{T}.silver_aws_cost_daily")
print("silver rows:", spark.table(f"{T}.silver_aws_cost_daily").count())

# COMMAND ----------

# GOLD: reporting tables (also handy for Databricks SQL dashboards and Genie)
spark.sql(f"""
CREATE OR REPLACE TABLE {T}.gold_service_monthly AS
SELECT date_trunc('MONTH', date) AS month, service, unit AS currency, SUM(amount) AS total_cost
FROM {T}.silver_aws_cost_daily GROUP BY 1, 2, 3""")

spark.sql(f"""
CREATE OR REPLACE TABLE {T}.gold_daily_total AS
SELECT date, unit AS currency, SUM(amount) AS total_cost
FROM {T}.silver_aws_cost_daily GROUP BY 1, 2""")

# COMMAND ----------

# GOLD: potential anomalies. Rule: cost > 1.5x the average of the previous 7 days and at least 5 above it.
spark.sql(f"""
CREATE OR REPLACE TABLE {T}.gold_cost_anomalies AS
WITH d AS (
  SELECT date, service, SUM(amount) AS actual_cost FROM {T}.silver_aws_cost_daily GROUP BY date, service
),
base AS (
  SELECT *,
    AVG(actual_cost)   OVER (PARTITION BY service ORDER BY date ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING) AS baseline_cost,
    COUNT(actual_cost) OVER (PARTITION BY service ORDER BY date ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING) AS prior_days
  FROM d
)
SELECT date, service, actual_cost, baseline_cost,
       CAST((actual_cost - baseline_cost) / baseline_cost * 100 AS DOUBLE) AS variance_pct,
       'Above 1.5x the 7-day baseline and at least 5 higher' AS detection_reason
FROM base
WHERE prior_days = 7 AND baseline_cost > 0 AND actual_cost > baseline_cost * 1.5 AND actual_cost - baseline_cost > 5""")

# COMMAND ----------

# Check: you should see the 3 planted spikes (EC2 on 2026-03-14, S3 on 2026-07-02, Glue on 2026-10-20)
display(spark.table(f"{T}.gold_cost_anomalies").orderBy("date"))
