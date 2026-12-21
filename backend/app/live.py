"""Simulated live billing. Starting after the last day in the CSV, a new simulated day begins every LIVE_DAY_SECONDS.
The current day's cost builds up while you watch, and finished days stay in the data.
Real AWS billing is not live (Cost Explorer refreshes about once a day), so this is for demos only."""
import time
import zlib

import numpy as np
import pandas as pd

from . import config as C

T0 = time.time()
_SPIKES: dict = {}  # (date, service) -> extra cost added on that simulated day


def _rng(*key):
    return np.random.default_rng(zlib.crc32("|".join(map(str, key)).encode()))


def _clock():
    elapsed = time.time() - T0
    k = min(int(elapsed // C.LIVE_DAY_SECONDS), 2000)
    return k, (elapsed % C.LIVE_DAY_SECONDS) / C.LIVE_DAY_SECONDS


def _profile(base):
    recent = base[base.date > base.date.max() - pd.Timedelta(days=28)]
    wd = recent[recent.date.dt.dayofweek < 5].groupby("service").amount.mean()
    wk = recent[recent.date.dt.dayofweek >= 5].groupby("service").amount.mean()
    return wd, (wk / wd).fillna(1.0)


def overlay(base):
    k, frac = _clock()
    last, unit = base.date.max(), str(base.unit.iloc[0])
    wd, ratio = _profile(base)
    rows = []
    for i in range(k + 1):
        d = last + pd.Timedelta(days=i + 1)
        iso = d.strftime("%Y-%m-%d")
        for s in wd.index:
            target = wd[s] * (ratio[s] if d.dayofweek >= 5 else 1.0) * _rng(iso, s).normal(1, 0.05)
            rows.append((d, s, float(target * (1 if i < k else frac) + _SPIKES.get((iso, s), 0.0)), unit))
    return pd.concat([base, pd.DataFrame(rows, columns=["date", "service", "amount", "unit"])], ignore_index=True)


def add_spike(base, service):
    wd, _ = _profile(base)
    if service not in wd.index:
        raise ValueError("Unknown service")
    k, _ = _clock()
    iso = (base.date.max() + pd.Timedelta(days=k + 1)).strftime("%Y-%m-%d")
    extra = round(float(3.5 * wd[service]), 2)
    _SPIKES[(iso, service)] = _SPIKES.get((iso, service), 0.0) + extra
    return {"service": service, "date": iso, "extra_cost": extra}
