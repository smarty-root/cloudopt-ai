import os
from pathlib import Path
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[2]
load_dotenv(ROOT / "backend" / ".env")

DATA_SOURCE = os.getenv("DATA_SOURCE", "local").strip().lower()
DATA_FILE = Path(os.getenv("DATA_FILE") or ROOT / "data" / "aws_cost_daily.csv")
DBX = {
    "host": os.getenv("DATABRICKS_HOST", "").replace("https://", "").rstrip("/"),
    "http_path": os.getenv("DATABRICKS_HTTP_PATH", ""),
    "token": os.getenv("DATABRICKS_TOKEN", ""),
    "catalog": os.getenv("DATABRICKS_CATALOG", "workspace"),
    "schema": os.getenv("DATABRICKS_SCHEMA", "cloudopt"),
}
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
DEMO_USER = os.getenv("DEMO_USER", "admin@cloudopt.local")
DEMO_PASSWORD = os.getenv("DEMO_PASSWORD", "cloudopt123")
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",") if o.strip()]

DB_FILE = Path(os.getenv("DB_FILE") or ROOT / "backend" / "cloudopt.db")
SESSION_HOURS = int(os.getenv("SESSION_HOURS", "12"))
CACHE_SECONDS = int(os.getenv("CACHE_SECONDS", "60"))
REFRESH_SECONDS = int(os.getenv("REFRESH_SECONDS", "60"))   # how often the website re-reads Databricks data
LIVE_DEMO = os.getenv("LIVE_DEMO", "true").strip().lower() in ("1", "true", "yes")  # simulated live data (local mode only)
LIVE_DAY_SECONDS = int(os.getenv("LIVE_DAY_SECONDS", "120"))  # one simulated day passes every N seconds
