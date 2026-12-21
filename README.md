# CloudOpt: AI-powered AWS cost optimization platform

A web app that shows where AWS money goes, flags unusual spend, suggests checks, and answers cost questions.
Read-only by design: nothing here changes any AWS resource.

```
cloudopt-ai/
  data/                 aws_cost_daily.csv (synthetic billing data, 2,443 rows, 3 planted anomalies)
  ingestion/            generate_data.py (make synthetic data), fetch_aws_costs.py (real Cost Explorer extract)
  databricks/           01_cloudopt_pipeline.py (notebook: Bronze -> Silver -> Gold Delta tables)
  backend/              FastAPI app (reads local CSV or Databricks)
  frontend/             React + Vite app (landing, pricing, login, dashboard pages)
```

## 1. Run it locally (works right now, no Databricks or AWS needed)

You need Python 3.10+ and Node.js 18+.

**Terminal 1: backend**
```
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows      (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env          # Windows      (macOS/Linux: cp .env.example .env)
uvicorn app.main:app --reload
```
Check http://localhost:8000/api/health. API docs are at http://localhost:8000/docs.

**Terminal 2: frontend**
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173. Click "Try with sample data" or go to /login.
Click **Create account** to sign up, or use the demo account `admin@cloudopt.local` / `cloudopt123`
(created automatically; change it in `backend/.env`).

## How sign-in works

1. **Sign up**: the browser sends your name, email and password to `POST /api/auth/register` over your connection.
   The backend stores the email and a *salted PBKDF2 hash* of the password in a local SQLite file (`backend/cloudopt.db`).
   The password itself is never stored.
2. **Sign in**: `POST /api/auth/login` checks the password against the hash. On success the backend creates a random
   session token, stores only its hash, and returns the token (valid for `SESSION_HOURS`, default 12).
3. **Using the site**: the browser keeps the token and sends it as `Authorization: Bearer ...` on every API call.
   Without a valid token the API returns 401 and the site sends you back to the sign-in page.
4. **Sign out** deletes the session on the server. After 5 wrong passwords an email is locked for 5 minutes.

Not built yet: forgot-password emails, email verification, and separate data per customer (every signed-in user currently
sees the same dataset). For a paid product, consider a managed login service (Auth0, Clerk, Supabase Auth or AWS Cognito)
instead of maintaining your own, and always serve the site over HTTPS.

## Live data

* **Live demo mode (default, `LIVE_DEMO=true`)**: the backend simulates billing. A new simulated day starts every
  `LIVE_DAY_SECONDS` (120) and today's cost builds up second by second. The website re-reads every 5 seconds, so numbers and
  charts change by themselves. On the Anomalies page, **Simulate cost spike** adds a one-off charge and the detector flags it within seconds.
  The badge in the header says "simulated" on purpose. Set `LIVE_DEMO=false` for a fixed dataset.
* **Real AWS data is not real time.** Cost Explorer refreshes roughly once a day, so the honest options are hourly or daily
  ingestion. Schedule `fetch_aws_costs.py` and the Databricks notebook (for example as a Databricks job), and set
  `DATA_SOURCE=databricks`. The website then re-reads the table every `REFRESH_SECONDS` (60) and shows new rows automatically.

## 2. Connect Databricks (so the data comes from your lakehouse)

1. Sign up for Databricks Free Edition and open your workspace.
2. Create the schema and volume: in a notebook run the first cell of `databricks/01_cloudopt_pipeline.py`
   (or import the whole file as a notebook: Workspace -> Import).
3. Upload `data/aws_cost_daily.csv` into the volume: Catalog -> workspace -> cloudopt -> raw -> Upload to this volume.
4. Run all cells. You get `bronze_aws_cost_daily`, `silver_aws_cost_daily`, `gold_service_monthly`,
   `gold_daily_total` and `gold_cost_anomalies`. The last cell should show 3 anomalies.
5. Get connection details: SQL Warehouses -> your warehouse -> Connection details -> copy **Server hostname** and **HTTP path**.
   Create a token: Settings -> Developer -> Access tokens. (Menu labels can change between releases.)
6. Edit `backend/.env`:
   ```
   DATA_SOURCE=databricks
   DATABRICKS_HOST=...
   DATABRICKS_HTTP_PATH=...
   DATABRICKS_TOKEN=...
   DATABRICKS_CATALOG=workspace
   DATABRICKS_SCHEMA=cloudopt
   ```
7. `pip install -r requirements-databricks.txt`, restart the backend, and the sidebar will show
   "Databricks (silver_aws_cost_daily)" as the source.

Notes: the web app reads the **silver** table and runs the analytics in the backend (the same 7-day-baseline rule as the
`gold_cost_anomalies` table). The gold tables are for Databricks SQL dashboards and Genie. Free Edition has compute limits and
its SQL warehouse may start slowly the first time.

## 3. Use real AWS data (optional)

1. Create the AWS account, budget alert and read-only IAM user as described in the implementation guide.
2. `pip install boto3` and run `aws configure --profile cloudopt` (region us-east-1).
3. `python ingestion/fetch_aws_costs.py --start 2026-12-01 --end 2026-12-15 --profile cloudopt`
   (end date is exclusive; every result page is a billed API request, so keep ranges small).
4. Load `data/aws_real_cost_daily.csv` into Databricks the same way as the synthetic file, or set `DATA_FILE`
   in `backend/.env` to point the local mode at it.
A new account has almost no spend, so the synthetic file remains the better demo dataset.
To see new real data appear automatically, schedule this script and the notebook (see "Live data").

## 4. Optional AI wording (Gemini)

The assistant already works without any AI key: it picks an approved analytics function and writes the answer from the numbers.
To have Gemini phrase the answer, put a free key from Google AI Studio in `GEMINI_API_KEY`. The model only receives the computed
facts, and if the call fails the app falls back to the built-in answer.

## API

`POST /api/auth/login` | `GET /api/meta` | `GET /api/cost/summary` | `GET /api/cost/services` | `GET /api/cost/trend`
| `GET /api/anomalies` | `GET /api/savings` | `POST /api/chat` | `GET /api/reports/monthly?month=2026-11`
(date endpoints take `start` and `end`; end is exclusive).

## Troubleshooting

| Problem | Fix |
|---|---|
| Page says "Could not load cost data" | Check `DATA_SOURCE` and the Databricks values in `backend/.env`, then restart the backend |
| Login fails | Use Create account, or the demo account from `backend/.env`. Five wrong tries lock an email for 5 minutes. Delete `backend/cloudopt.db` to reset all accounts |
| Frontend cannot reach the API | Start the backend on port 8000, or set `VITE_API_URL` in `frontend/.env` |
| Databricks connection times out | The warehouse may be starting. Wait a minute and refresh |
| PowerShell blocks the venv | Run `Set-ExecutionPolicy -Scope Process RemoteSigned` first |

## Before you sell this

This is an MVP. Accounts work, but every user sees the same data, so a paid product still needs separate data per
customer, secure storage of customers' AWS role details (use cross-account IAM roles with an external ID, not access keys),
HTTPS, payments, and terms and privacy policies. The pricing page shows placeholder plans and prices, and the Book a demo links use a placeholder email (`DEMO_EMAIL` in `frontend/src/pages/Marketing.jsx`). Savings items are
checks based on billing data, not guaranteed savings. Never commit `.env` files or AWS keys.
