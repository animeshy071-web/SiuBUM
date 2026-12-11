import { useState, useEffect, useRef, useCallback } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { storage } from '../services/storage';
import { dateKey } from '../services/goals';

// Two modes:
//  • Android app  → phone's hardware step counter (StepCounterPlugin.java). It
//    counts all day on a low-power chip, even with the app closed.
//  • Browser      → accelerometer fallback that only counts while the app is open.
// Manual +500/+1000 adds are kept separately and added on top in both modes.

const LOG_KEY = 'siuStepLog';      // { 'YYYY-MM-DD': total shown }
const MANUAL_KEY = 'siuStepManual'; // { 'YYYY-MM-DD': manual extra }
const ON_KEY = 'siuStepsOn';

const IS_NATIVE = Capacitor.isNativePlatform();
const NativeSteps = IS_NATIVE ? registerPlugin('StepCounter') : null;

const readLog = () => storage.getObject(LOG_KEY, {});
const readToday = () => readLog()[dateKey()] || 0;
const readManual = () => storage.getObject(MANUAL_KEY, {})[dateKey()] || 0;

const writeToday = (value) => {
  const log = readLog();
  log[dateKey()] = Math.max(0, Math.round(value));
  storage.setObject(LOG_KEY, log);
};

const addManualToday = (delta) => {
  const m = storage.getObject(MANUAL_KEY, {});
  m[dateKey()] = (m[dateKey()] || 0) + delta;
  storage.setObject(MANUAL_KEY, m);
};

// Browser accelerometer tuning (m/s² after removing gravity)
const RISE = 1.25, FALL = 0.35, MIN_GAP = 280, MAX_GAP = 2000, CONFIRM = 4;

export function useStepCounter() {
  const [steps, setSteps] = useState(readToday);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const webSupported = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  const supported = IS_NATIVE || webSupported;
  const needsPermission =
    !IS_NATIVE && webSupported && typeof window.DeviceMotionEvent.requestPermission === 'function';

  // ─────────────────────────── Native (Android app) ───────────────────────────
  const nativeToday = useRef(0);

  const showNative = useCallback(() => {
    const total = nativeToday.current + readManual();
    writeToday(total);
    setSteps(Math.max(0, total));
  }, []);

  const startNative = useCallback(async (ask) => {
    try {
      const info = await NativeSteps.isAvailable();
      if (!info.available) {
        setError('This phone has no step sensor. Use the manual buttons instead.');
        return;
      }
      if (!info.granted) {
        if (!ask) return;
        const res = await NativeSteps.requestPermission();
        if (!res.granted) {
          setError('Physical activity permission was denied. Allow it in Settings > Apps > siuBum > Permissions.');
          return;
        }
      }
      await NativeSteps.start();
      setActive(true);
      setError('');
      storage.setString(ON_KEY, '1');
    } catch (e) {
      setError(e?.message || 'Could not start the step sensor.');
    }
  }, []);

  useEffect(() => {
    if (!IS_NATIVE) return;
    let handle;
    NativeSteps.addListener('steps', ({ today }) => {
      nativeToday.current = today;
      showNative();
    }).then((h) => { handle = h; });

    startNative(false); // eslint-disable-line react-hooks/set-state-in-effect -- async, sets state after await
    // Plugin stops listening when the app is backgrounded; resume on return.
    const onVisible = () => { if (document.visibilityState === 'visible') startNative(false); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      handle?.remove();
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [startNative, showNative]);

  // ─────────────────────────── Browser fallback ───────────────────────────
  const s = useRef({
    baseline: 9.81, smooth: 0, above: false,
    lastStep: 0, pending: 0, gotEvent: false, day: dateKey(), count: readToday(),
  });

  const onMotion = useCallback((e) => {
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    const st = s.current;
    st.gotEvent = true;
    const mag = Math.sqrt(a.x * a.x + a.y * a.y + a.z * a.z);
    st.baseline = st.baseline * 0.92 + mag * 0.08;
    st.smooth = st.smooth * 0.55 + (mag - st.baseline) * 0.45;
    const now = e.timeStamp || performance.now();
    if (!st.above && st.smooth > RISE) {
      st.above = true;
      const gap = now - st.lastStep;
      if (gap < MIN_GAP) return;
      st.lastStep = now;
      if (gap > MAX_GAP) st.pending = 1;
      else if (st.pending > 0 && st.pending < CONFIRM - 1) st.pending += 1;
      else if (st.pending === CONFIRM - 1) { st.count += CONFIRM; st.pending = 0; }
      else st.count += 1;
    } else if (st.above && st.smooth < FALL) {
      st.above = false;
    }
  }, []);

  useEffect(() => {
    if (IS_NATIVE) return;
    const id = setInterval(() => {
      const st = s.current;
      const today = dateKey();
      if (today !== st.day) { st.day = today; st.count = readToday(); }
      setSteps((prev) => {
        if (prev === st.count) return prev;
        writeToday(st.count);
        return st.count;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (IS_NATIVE) return;
    if (storage.getString(ON_KEY, '0') === '1' && webSupported && !needsPermission) {
      window.addEventListener('devicemotion', onMotion);
      setActive(true); // eslint-disable-line react-hooks/set-state-in-effect
    }
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [webSupported, needsPermission, onMotion]);

  // ─────────────────────────── Public API ───────────────────────────
  const stop = useCallback(async () => {
    if (IS_NATIVE) {
      await NativeSteps.stop();
    } else {
      window.removeEventListener('devicemotion', onMotion);
    }
    setActive(false);
    storage.setString(ON_KEY, '0');
  }, [onMotion]);

  const start = useCallback(async () => {
    setError('');
    if (IS_NATIVE) return startNative(true);
    if (!webSupported) {
      setError('This device or browser has no motion sensor. Open the app on your phone.');
      return;
    }
    try {
      if (needsPermission) {
        const res = await window.DeviceMotionEvent.requestPermission();
        if (res !== 'granted') { setError('Motion permission was denied.'); return; }
      }
    } catch {
      setError('Motion permission was denied.');
      return;
    }
    s.current.gotEvent = false;
    window.addEventListener('devicemotion', onMotion);
    setActive(true);
    storage.setString(ON_KEY, '1');
    setTimeout(() => {
      if (!s.current.gotEvent) {
        window.removeEventListener('devicemotion', onMotion);
        setActive(false);
        storage.setString(ON_KEY, '0');
        setError('No data from the motion sensor. This only works on a phone, not a laptop.');
      }
    }, 3000);
  }, [webSupported, needsPermission, onMotion, startNative]);

  const addManual = useCallback((delta) => {
    if (IS_NATIVE) {
      addManualToday(delta);
      showNative();
      return;
    }
    const st = s.current;
    st.count = Math.max(0, st.count + delta);
    writeToday(st.count);
    setSteps(st.count);
  }, [showNative]);

  return { steps, active, supported, native: IS_NATIVE, error, start, stop, addManual };
}

export const getStepLog = readLog;
export const getTodaySteps = readToday;
