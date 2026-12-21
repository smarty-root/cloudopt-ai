import csv
import io
from contextlib import asynccontextmanager
from typing import Optional

import pandas as pd
from fastapi import Depends, FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

from . import analytics as A, assistant, auth, config as C, sources

@asynccontextmanager
async def lifespan(_app):
    auth.init()
    yield


app = FastAPI(title="CloudOpt API", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=C.CORS_ORIGINS, allow_methods=["*"], allow_headers=["*"])

def _token(authorization: str) -> str:
    return authorization.removeprefix("Bearer ").strip()


def auth_dep(authorization: str = Header(default="")) -> dict:
    user = auth.user_for(_token(authorization))
    if not user:
        raise HTTPException(401, "Not signed in")
    return user


def data() -> pd.DataFrame:
    try:
        return sources.daily()
    except Exception as e:
        raise HTTPException(502, f"Could not load cost data: {e}")


def window(df, start: Optional[str], end: Optional[str]):
    """Default window: month to date for the latest month in the data. End is exclusive."""
    try:
        if not start or not end:
            last = df.date.max()
            return last.replace(day=1).strftime("%Y-%m-%d"), (last + pd.Timedelta(days=1)).strftime("%Y-%m-%d")
        pd.Timestamp(start), pd.Timestamp(end)
    except Exception:
        raise HTTPException(400, "Dates must look like 2026-12-31")
    if pd.Timestamp(end) <= pd.Timestamp(start):
        raise HTTPException(400, "End date must be after start date")
    return start, end


class Login(BaseModel):
    email: str
    password: str


class Register(BaseModel):
    name: str
    email: str
    password: str


class Spike(BaseModel):
    service: str


class Chat(BaseModel):
    question: str
    start: Optional[str] = None
    end: Optional[str] = None


@app.get("/api/health")
def health():
    return {"ok": True, "source": sources.source_name()}


def _auth_call(fn, *args):
    try:
        return fn(*args)
    except auth.AuthError as e:
        raise HTTPException(e.status, e.message)


@app.post("/api/auth/register")
def register(body: Register):
    return _auth_call(auth.register, body.name, body.email, body.password)


@app.post("/api/auth/login")
def login(body: Login):
    return _auth_call(auth.login, body.email, body.password)


@app.get("/api/auth/me")
def me(user: dict = Depends(auth_dep)):
    return user


@app.post("/api/auth/logout")
def logout(authorization: str = Header(default=""), user: dict = Depends(auth_dep)):
    auth.logout(_token(authorization))
    return {"ok": True}


@app.get("/api/meta", dependencies=[Depends(auth_dep)])
def meta():
    df = data()
    return {**A.meta(df), "partial_date": A._iso(df.date.max()) if sources.live_enabled() else None, "source": sources.source_name(), "live": sources.live_enabled(),
            "refresh_seconds": sources.refresh_seconds(), "day_seconds": C.LIVE_DAY_SECONDS}


@app.post("/api/live/spike", dependencies=[Depends(auth_dep)])
def live_spike(body: Spike):
    if not sources.live_enabled():
        raise HTTPException(400, "Live demo mode is off")
    from . import live
    try:
        return live.add_spike(sources._base(), body.service)
    except ValueError as e:
        raise HTTPException(400, str(e))


@app.get("/api/cost/summary", dependencies=[Depends(auth_dep)])
def cost_summary(start: Optional[str] = None, end: Optional[str] = None):
    df = data()
    return A.summary(df, *window(df, start, end))


@app.get("/api/cost/services", dependencies=[Depends(auth_dep)])
def cost_services(start: Optional[str] = None, end: Optional[str] = None):
    df = data()
    return A.services(df, *window(df, start, end))


@app.get("/api/cost/trend", dependencies=[Depends(auth_dep)])
def cost_trend(start: Optional[str] = None, end: Optional[str] = None):
    df = data()
    return A.trend(df, *window(df, start, end))


@app.get("/api/anomalies", dependencies=[Depends(auth_dep)])
def get_anomalies():
    return A.anomalies(data())


@app.get("/api/savings", dependencies=[Depends(auth_dep)])
def get_savings(start: Optional[str] = None, end: Optional[str] = None):
    df = data()
    return A.savings(df, *window(df, start, end))


@app.post("/api/chat", dependencies=[Depends(auth_dep)])
def chat(body: Chat):
    df = data()
    s, e = window(df, body.start, body.end)
    return assistant.answer(df, body.question, s, e, sources.source_name())


@app.get("/api/reports/monthly", dependencies=[Depends(auth_dep)])
def monthly_report(month: str):
    df = data()
    try:
        start = pd.Timestamp(month + "-01")
    except Exception:
        raise HTTPException(400, "Month must look like 2026-11")
    end = start + pd.DateOffset(months=1)
    rows = A.services(df, start, end)
    if not rows:
        raise HTTPException(404, "No data for that month")
    cur = str(df.unit.iloc[0])
    out = io.StringIO()
    w = csv.writer(out)
    w.writerow(["service", f"cost_{cur}", "share_pct", f"previous_month_cost_{cur}", "change_pct"])
    for r in rows:
        w.writerow([r["service"], r["cost"], r["share"], r["prev_cost"], r["change_pct"]])
    w.writerow(["TOTAL", round(sum(r["cost"] for r in rows), 2), 100, round(sum(r["prev_cost"] for r in rows), 2), ""])
    return Response(out.getvalue(), media_type="text/csv",
                    headers={"Content-Disposition": f'attachment; filename="cloudopt_report_{month}.csv"'})
