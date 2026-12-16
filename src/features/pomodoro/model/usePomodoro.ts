import { useCallback, useEffect, useRef, useState } from 'react';

export type TimerMode = 'focus' | 'shortBreak' | 'longBreak';
export type TimerStatus = 'idle' | 'running' | 'paused';

export interface TimerSettings {
  focus: number;
  rest: number;
  longRest: number;
}

interface TimerState {
  mode: TimerMode;
  status: TimerStatus;
  remaining: number;
  duration: number;
  endTime: number | null;
  completedSessions: number;
  settings: TimerSettings;
}

const STORAGE_KEY = 'takt-pomodoro';
const DEFAULT_SETTINGS: TimerSettings = { focus: 25, rest: 5, longRest: 15 };

const getDuration = (mode: TimerMode, settings: TimerSettings) => {
  if (mode === 'focus') return settings.focus * 60;
  if (mode === 'longBreak') return settings.longRest * 60;
  return settings.rest * 60;
};

const getInitialState = (): TimerState => {
  const fallback: TimerState = {
    mode: 'focus',
    status: 'idle',
    remaining: DEFAULT_SETTINGS.focus * 60,
    duration: DEFAULT_SETTINGS.focus * 60,
    endTime: null,
    completedSessions: 0,
    settings: DEFAULT_SETTINGS,
  };

  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return fallback;
    const parsed = JSON.parse(stored) as Partial<TimerState> & {
      focusTaskId?: string | null;
    };
    delete parsed.focusTaskId;
    const settings = parsed.settings || DEFAULT_SETTINGS;
    const mode = parsed.mode || 'focus';
    const duration = getDuration(mode, settings);
    const status = parsed.status || 'idle';
    const remaining =
      status === 'running' && parsed.endTime
        ? Math.max(0, Math.ceil((parsed.endTime - Date.now()) / 1000))
        : Math.min(parsed.remaining ?? duration, duration);

    return {
      ...fallback,
      ...parsed,
      settings,
      mode,
      status,
      duration,
      remaining,
      endTime: status === 'running' ? parsed.endTime || null : null,
    };
  } catch {
    return fallback;
  }
};

export const usePomodoro = () => {
  const [timer, setTimer] = useState<TimerState>(getInitialState);
  const [toast, setToast] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<
    NotificationPermission | 'unsupported'
  >('Notification' in window ? Notification.permission : 'unsupported');
  const isFinishing = useRef(false);

  const requestNotificationPermission = useCallback(async () => {
    if (!('Notification' in window)) return;
    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
  }, []);

  const finishTimer = useCallback(() => {
    if (isFinishing.current) return;
    isFinishing.current = true;

    const wasFocus = timer.mode === 'focus';
    const completedSessions = timer.completedSessions + (wasFocus ? 1 : 0);
    const nextMode: TimerMode = wasFocus
      ? completedSessions % 4 === 0
        ? 'longBreak'
        : 'shortBreak'
      : 'focus';
    const message = wasFocus
      ? 'Фокус-сессия завершена. Время сделать перерыв!'
      : 'Перерыв закончился. Можно возвращаться к задачам.';

    setTimer((current) => ({
      ...current,
      mode: nextMode,
      status: 'idle',
      remaining: getDuration(nextMode, current.settings),
      duration: getDuration(nextMode, current.settings),
      endTime: null,
      completedSessions,
    }));
    setToast(message);

    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification(wasFocus ? 'Фокус завершён' : 'Перерыв завершён', {
          body: message,
          icon: '/favicon.svg',
          tag: 'takt-pomodoro',
        });
      } catch {
        setToast(message);
      }
    }

    window.setTimeout(() => {
      isFinishing.current = false;
    }, 0);
  }, [timer.completedSessions, timer.mode]);

  useEffect(() => {
    if (timer.status !== 'running' || !timer.endTime) return;

    const tick = () => {
      const remaining = Math.max(0, Math.ceil((timer.endTime! - Date.now()) / 1000));
      if (remaining === 0) finishTimer();
      else setTimer((current) => ({ ...current, remaining }));
    };

    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [timer.status, timer.endTime, finishTimer]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(timer));
  }, [timer]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    const minutes = Math.floor(timer.remaining / 60);
    const seconds = timer.remaining % 60;
    const time = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    document.title =
      timer.status === 'running'
        ? `${time} · ${timer.mode === 'focus' ? 'Фокус' : 'Перерыв'}`
        : 'Такт — задачи и фокус';

    return () => {
      document.title = 'Такт — задачи и фокус';
    };
  }, [timer.remaining, timer.status, timer.mode]);

  const start = () => {
    if (notificationPermission === 'default') void requestNotificationPermission();
    const remaining = timer.remaining || timer.duration;
    setTimer((current) => ({
      ...current,
      remaining,
      status: 'running',
      endTime: Date.now() + remaining * 1000,
    }));
  };

  const pause = () => {
    setTimer((current) => ({
      ...current,
      status: 'paused',
      remaining: current.endTime
        ? Math.max(0, Math.ceil((current.endTime - Date.now()) / 1000))
        : current.remaining,
      endTime: null,
    }));
  };

  const reset = () => {
    setTimer((current) => ({
      ...current,
      mode: 'focus',
      status: 'idle',
      remaining: getDuration('focus', current.settings),
      duration: getDuration('focus', current.settings),
      endTime: null,
      completedSessions: 0,
    }));
  };

  const selectMode = (mode: TimerMode) => {
    setTimer((current) => ({
      ...current,
      mode,
      status: 'idle',
      remaining: getDuration(mode, current.settings),
      duration: getDuration(mode, current.settings),
      endTime: null,
    }));
  };

  const applySettings = (settings: TimerSettings) => {
    setTimer((current) => ({
      ...current,
      settings,
      status: 'idle',
      remaining: getDuration(current.mode, settings),
      duration: getDuration(current.mode, settings),
      endTime: null,
    }));
  };

  return {
    ...timer,
    toast,
    notificationPermission,
    start,
    pause,
    reset,
    selectMode,
    applySettings,
    requestNotificationPermission,
    clearToast: () => setToast(null),
  };
};
