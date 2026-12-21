"""Where the billing rows come from: a local CSV or a Databricks silver table."""
import time
import pandas as pd
from . import config as C

_cache = {"t": 0.0, "df": None}


def _normalize(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    df["date"] = pd.to_datetime(df["date"])
    df["amount"] = pd.to_numeric(df["amount"], errors="coerce")
    df = df.dropna(subset=["date", "amount"])
    df = df.drop_duplicates(["date", "service"])
    return df.sort_values(["date", "service"]).reset_index(drop=True)


def _databricks_query(sql_text: str) -> pd.DataFrame:
    from databricks import sql  # installed from requirements-databricks.txt

    d = C.DBX
    if not (d["host"] and d["http_path"] and d["token"]):
        raise RuntimeError("Set DATABRICKS_HOST, DATABRICKS_HTTP_PATH and DATABRICKS_TOKEN in backend/.env")
    with sql.connect(server_hostname=d["host"], http_path=d["http_path"], access_token=d["token"]) as conn:
        with conn.cursor() as cur:
            cur.execute(sql_text)
            cols = [c[0] for c in cur.description]
            return pd.DataFrame([list(r) for r in cur.fetchall()], columns=cols)


def live_enabled() -> bool:
    return C.LIVE_DEMO and C.DATA_SOURCE != "databricks"


def refresh_seconds() -> int:
    if live_enabled():
        return 5
    return C.REFRESH_SECONDS if C.DATA_SOURCE == "databricks" else 0


def daily() -> pd.DataFrame:
    base = _base()
    if live_enabled():
        from . import live
        return live.overlay(base)
    return base


def _base() -> pd.DataFrame:
    if _cache["df"] is not None and time.time() - _cache["t"] < C.CACHE_SECONDS:
        return _cache["df"]
    if C.DATA_SOURCE == "databricks":
        table = f"{C.DBX['catalog']}.{C.DBX['schema']}.silver_aws_cost_daily"
        df = _databricks_query(f"SELECT date, service, CAST(amount AS DOUBLE) AS amount, unit FROM {table}")
    else:
        df = pd.read_csv(C.DATA_FILE)
    df = _normalize(df)
    if df.empty:
        raise RuntimeError("The cost table is empty")
    _cache.update(t=time.time(), df=df)
    return df


def source_name() -> str:
    if C.DATA_SOURCE == "databricks":
        return "Databricks (silver_aws_cost_daily)"
    return "Local CSV + live simulation" if live_enabled() else "Local CSV file"
