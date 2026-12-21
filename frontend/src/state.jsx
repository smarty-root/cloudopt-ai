import { createContext, useContext, useEffect, useState } from "react";
import { api } from "./api.js";

const Ctx = createContext(null);
export const useRange = () => useContext(Ctx);

export const addDays = (iso, n) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
// Live mode follows the latest 30 complete days (today is still in progress); otherwise month to date. End is exclusive.
const defaultRange = (m) => m.live
  ? { start: addDays(m.max_date, -30), end: m.max_date }
  : { start: m.max_date.slice(0, 8) + "01", end: addDays(m.max_date, 1) };

export function RangeProvider({ children }) {
  const [meta, setMeta] = useState(null);
  const [range, setRangeState] = useState(null);
  const [auto, setAuto] = useState(true);
  const [tick, setTick] = useState(0);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [err, setErr] = useState(null);

  useEffect(() => {
    api.meta()
      .then((m) => {
        setMeta(m);
        setUpdatedAt(new Date());
        setErr(null);
        if (auto) setRangeState((r) => { const n = defaultRange(m); return r && r.start === n.start && r.end === n.end ? r : n; });
      })
      .catch((e) => setErr(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tick]);

  const every = meta?.refresh_seconds || 0;
  useEffect(() => {
    if (!every) return undefined;
    const id = setInterval(() => setTick((t) => t + 1), every * 1000);
    return () => clearInterval(id);
  }, [every]);

  const setRange = (r) => { setAuto(false); setRangeState(r); };
  return <Ctx.Provider value={{ meta, range, setRange, err, tick, updatedAt, refresh: () => setTick((t) => t + 1) }}>{children}</Ctx.Provider>;
}

// Re-fetches when deps change or on every live tick. Keeps old data on screen while refreshing.
export function useData(fn, deps) {
  const ctx = useContext(Ctx);
  const [s, setS] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    let live = true;
    setS((x) => (x.data ? { ...x, error: null } : { data: null, error: null, loading: true }));
    fn().then((d) => live && setS({ data: d, error: null, loading: false }))
        .catch((e) => live && setS((x) => ({ data: x.data, error: e.message, loading: false })));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, ctx?.tick]);
  return s;
}
