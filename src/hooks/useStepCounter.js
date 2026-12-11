import { useState, useEffect, useRef, useCallback } from 'react';
import { storage } from '../services/storage';
import { dateKey } from '../services/goals';

// Phone-accelerometer step counter.
// Web limitation: browsers only deliver motion events while the app is open and
// the screen is on, so this counts walks done with the app in the foreground.
// Manual "+500" buttons cover the rest.

const LOG_KEY = 'siuStepLog'; // { 'YYYY-MM-DD': number }
const ON_KEY = 'siuStepsOn';

const readLog = () => storage.getObject(LOG_KEY, {});
const readToday = () => readLog()[dateKey()] || 0;

const writeToday = (value) => {
  const log = readLog();
  log[dateKey()] = Math.max(0, Math.round(value));
  storage.setObject(LOG_KEY, log);
};

// Tuned for a phone in hand or pocket. Values are m/s² after removing gravity.
const RISE = 1.25;      // signal must cross this to count as a step
const FALL = 0.35;      // and drop back below this before the next one (hysteresis)
const MIN_GAP = 280;    // ms; faster than ~3.5 steps/s is noise
const MAX_GAP = 2000;   // ms; a pause longer than this starts a fresh walk
const CONFIRM = 4;      // ignore stray bumps: a walk counts once 4 steps come in rhythm

export function useStepCounter() {
  const [steps, setSteps] = useState(readToday);
  const [active, setActive] = useState(false);
  const [error, setError] = useState('');
  const supported = typeof window !== 'undefined' && 'DeviceMotionEvent' in window;
  const needsPermission =
    supported && typeof window.DeviceMotionEvent.requestPermission === 'function';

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
    st.baseline = st.baseline * 0.92 + mag * 0.08;       // slow: tracks gravity
    st.smooth = st.smooth * 0.55 + (mag - st.baseline) * 0.45; // fast: the bounce

    const now = e.timeStamp || performance.now();
    if (!st.above && st.smooth > RISE) {
      st.above = true;
      const gap = now - st.lastStep;
      if (gap < MIN_GAP) return;
      st.lastStep = now;
      if (gap > MAX_GAP) {
        st.pending = 1; // new walk, wait for rhythm
      } else if (st.pending > 0 && st.pending < CONFIRM - 1) {
        st.pending += 1;
      } else if (st.pending === CONFIRM - 1) {
        st.count += CONFIRM; // rhythm confirmed, credit the held steps
        st.pending = 0;
      } else {
        st.count += 1;
      }
    } else if (st.above && st.smooth < FALL) {
      st.above = false;
    }
  }, []);

  // Flush the ref counter to state + storage once a second (not on every event).
  useEffect(() => {
    const id = setInterval(() => {
      const st = s.current;
      const today = dateKey();
      if (today !== st.day) {
        st.day = today;
        st.count = readToday();
      }
      setSteps((prev) => {
        if (prev === st.count) return prev;
        writeToday(st.count);
        return st.count;
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const stop = useCallback(() => {
    window.removeEventListener('devicemotion', onMotion);
    setActive(false);
    storage.setString(ON_KEY, '0');
  }, [onMotion]);

  const start = useCallback(async () => {
    setError('');
    if (!supported) {
      setError('Is device/browser me motion sensor nahi hai. Phone pe kholo.');
      return;
    }
    try {
      if (needsPermission) {
        const res = await window.DeviceMotionEvent.requestPermission();
        if (res !== 'granted') {
          setError('Motion permission nahi mili.');
          return;
        }
      }
    } catch {
      setError('Motion permission nahi mili.');
      return;
    }
    s.current.gotEvent = false;
    window.addEventListener('devicemotion', onMotion);
    setActive(true);
    storage.setString(ON_KEY, '1');
    // Laptops expose the API but never fire events; detect that.
    setTimeout(() => {
      if (!s.current.gotEvent) {
        window.removeEventListener('devicemotion', onMotion);
        setActive(false);
        storage.setString(ON_KEY, '0');
        setError('Sensor se data nahi aa raha. Ye phone pe hi chalega (laptop pe nahi).');
      }
    }, 3000);
  }, [supported, needsPermission, onMotion]);

  // Resume automatically where no permission prompt is needed (Android).
  useEffect(() => {
    if (storage.getString(ON_KEY, '0') === '1' && supported && !needsPermission) {
      window.addEventListener('devicemotion', onMotion);
      setActive(true); // eslint-disable-line react-hooks/set-state-in-effect
    }
    return () => window.removeEventListener('devicemotion', onMotion);
  }, [supported, needsPermission, onMotion]);

  const addManual = useCallback((delta) => {
    const st = s.current;
    st.count = Math.max(0, st.count + delta);
    writeToday(st.count);
    setSteps(st.count);
  }, []);

  return { steps, active, supported, error, start, stop, addManual };
}

export const getStepLog = readLog;
export const getTodaySteps = readToday;
