import { useState } from 'react';
import {
  Bell,
  BellRing,
  Brain,
  Check,
  Coffee,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  Timer,
  X,
} from 'lucide-react';

import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';

import { usePomodoro } from '../model/usePomodoro';
import type { TimerSettings } from '../model/usePomodoro';

const PRESETS: { name: string; settings: TimerSettings }[] = [
  { name: 'Классика', settings: { focus: 25, rest: 5, longRest: 15 } },
  { name: 'Глубокий фокус', settings: { focus: 50, rest: 10, longRest: 20 } },
  { name: 'Спринт', settings: { focus: 15, rest: 3, longRest: 10 } },
];

export function PomodoroPanel() {
  const timer = usePomodoro();
  const [showSettings, setShowSettings] = useState(false);
  const [showResetConfirmation, setShowResetConfirmation] = useState(false);
  const [settings, setSettings] = useState(timer.settings);

  const minutes = Math.floor(timer.remaining / 60);
  const seconds = timer.remaining % 60;
  const progress = timer.duration
    ? Math.max(0, Math.min(1, (timer.duration - timer.remaining) / timer.duration))
    : 0;
  const circumference = 2 * Math.PI * 92;
  const isBreak = timer.mode !== 'focus';
  const activePreset = PRESETS.find(
    ({ settings: preset }) =>
      preset.focus === timer.settings.focus &&
      preset.rest === timer.settings.rest &&
      preset.longRest === timer.settings.longRest,
  );

  const applySettings = (nextSettings: TimerSettings) => {
    setSettings(nextSettings);
    timer.applySettings(nextSettings);
  };

  return (
    <>
      <aside className={`pomodoro ${isBreak ? 'pomodoro--break' : ''}`}>
        <div className="pomodoro__header">
          <div>
            <span className="pomodoro__header-icon">
              <Timer size={19} />
            </span>
            <h2>Pomodoro</h2>
          </div>
          <button
            className={`icon-button ${showSettings ? 'is-active' : ''}`}
            type="button"
            onClick={() => setShowSettings((current) => !current)}
            aria-label="Настроить таймер"
            aria-expanded={showSettings}
          >
            <Settings2 size={18} />
          </button>
        </div>

        <div className="timer-modes" role="tablist" aria-label="Режим таймера">
          <button
            className={!isBreak ? 'is-active' : ''}
            type="button"
            role="tab"
            aria-selected={!isBreak}
            onClick={() => timer.selectMode('focus')}
          >
            <Brain size={15} />
            Фокус
          </button>
          <button
            className={isBreak ? 'is-active' : ''}
            type="button"
            role="tab"
            aria-selected={isBreak}
            onClick={() => timer.selectMode('shortBreak')}
          >
            <Coffee size={15} />
            Перерыв
          </button>
        </div>

        <div className="timer-dial">
          <svg viewBox="0 0 208 208" aria-hidden="true">
            <circle className="timer-dial__track" cx="104" cy="104" r="92" />
            <circle
              className="timer-dial__progress"
              cx="104"
              cy="104"
              r="92"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
            />
          </svg>
          <div className="timer-dial__content">
            <span className="timer-dial__label">
              {timer.mode === 'longBreak'
                ? 'Длинный перерыв'
                : isBreak
                  ? 'Перерыв'
                  : timer.status === 'running'
                    ? 'Идёт фокус-сессия'
                    : 'Фокус'}
            </span>
            <strong>
              {String(minutes).padStart(2, '0')}
              <span>:</span>
              {String(seconds).padStart(2, '0')}
            </strong>
            <span className="timer-dial__status">
              <i className={timer.status === 'running' ? 'is-running' : ''} />
              {timer.status === 'running'
                ? 'Таймер запущен'
                : timer.status === 'paused'
                  ? 'На паузе'
                  : activePreset?.name || 'Свой режим'}
            </span>
          </div>
        </div>

        <div className="timer-controls">
          <button
            className="timer-controls__secondary"
            type="button"
            onClick={() => setShowResetConfirmation(true)}
            aria-label="Начать Pomodoro сначала"
            title="Начать Pomodoro сначала"
          >
            <RotateCcw size={19} />
          </button>
          <button
            className="timer-controls__main"
            type="button"
            onClick={timer.status === 'running' ? timer.pause : timer.start}
          >
            {timer.status === 'running' ? (
              <Pause size={20} fill="currentColor" />
            ) : (
              <Play size={20} fill="currentColor" />
            )}
            {timer.status === 'running'
              ? 'Пауза'
              : timer.status === 'paused'
                ? 'Продолжить'
                : isBreak
                  ? 'Начать перерыв'
                  : 'Начать фокус'}
          </button>
          <span className="timer-controls__spacer" />
        </div>

        <div className="session-counter">
          <span>Фокус-сессии</span>
          <div className="session-counter__value">
            <div aria-label={`${timer.completedSessions % 4} из 4 до длинного перерыва`}>
              {[0, 1, 2, 3].map((index) => (
                <i
                  key={index}
                  className={index < timer.completedSessions % 4 ? 'is-complete' : ''}
                />
              ))}
            </div>
            <strong>{timer.completedSessions}</strong>
          </div>
        </div>

        <button
          className={`notification-toggle ${timer.notificationPermission === 'granted' ? 'is-enabled' : ''}`}
          type="button"
          onClick={timer.requestNotificationPermission}
          disabled={
            timer.notificationPermission === 'granted' ||
            timer.notificationPermission === 'unsupported'
          }
        >
          {timer.notificationPermission === 'granted' ? (
            <BellRing size={15} />
          ) : (
            <Bell size={15} />
          )}
          {timer.notificationPermission === 'granted'
            ? 'Уведомления включены'
            : timer.notificationPermission === 'denied'
              ? 'Уведомления заблокированы в браузере'
              : timer.notificationPermission === 'unsupported'
                ? 'Уведомления не поддерживаются'
                : 'Включить уведомления'}
        </button>

        {showSettings && (
          <div className="timer-settings">
            <div className="timer-settings__heading">
              <h3>Режим таймера</h3>
              <button
                className="icon-button icon-button--small"
                type="button"
                onClick={() => setShowSettings(false)}
                aria-label="Закрыть настройки"
              >
                <X size={16} />
              </button>
            </div>
            <div className="timer-presets">
              {PRESETS.map((preset) => (
                <button
                  key={preset.name}
                  className={activePreset?.name === preset.name ? 'is-active' : ''}
                  type="button"
                  onClick={() => applySettings(preset.settings)}
                >
                  <strong>{preset.name}</strong>
                  <span>
                    {preset.settings.focus} / {preset.settings.rest} мин
                  </span>
                </button>
              ))}
            </div>
            <div className="duration-fields">
              <label>
                <span>Фокус</span>
                <div>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    value={settings.focus}
                    onChange={(event) =>
                      setSettings((current) => ({
                        ...current,
                        focus: Number(event.target.value),
                      }))
                    }
                  />
                  <span>мин</span>
                </div>
              </label>
              <label>
                <span>Перерыв</span>
                <div>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={settings.rest}
                    onChange={(event) =>
                      setSettings((current) => ({
                        ...current,
                        rest: Number(event.target.value),
                      }))
                    }
                  />
                  <span>мин</span>
                </div>
              </label>
              <label>
                <span>Длинный</span>
                <div>
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={settings.longRest}
                    onChange={(event) =>
                      setSettings((current) => ({
                        ...current,
                        longRest: Number(event.target.value),
                      }))
                    }
                  />
                  <span>мин</span>
                </div>
              </label>
            </div>
            <button
              className="button button--primary button--full"
              type="button"
              disabled={
                !Number.isFinite(settings.focus) ||
                !Number.isFinite(settings.rest) ||
                !Number.isFinite(settings.longRest) ||
                settings.focus < 1 ||
                settings.focus > 120 ||
                settings.rest < 1 ||
                settings.rest > 60 ||
                settings.longRest < 1 ||
                settings.longRest > 90
              }
              onClick={() => applySettings(settings)}
            >
              Применить настройки
            </button>
          </div>
        )}
      </aside>

      {showResetConfirmation && (
        <ConfirmDialog
          title="Начать Pomodoro сначала?"
          description="Текущий таймер остановится и вернётся к началу фокус-сессии, а счётчик завершённых сессий обнулится."
          confirmLabel="Начать сначала"
          onClose={() => setShowResetConfirmation(false)}
          onConfirm={() => {
            timer.reset();
            setShowResetConfirmation(false);
          }}
        />
      )}

      {timer.toast && (
        <div className="toast" role="status">
          <span>
            <Check size={18} />
          </span>
          <p>{timer.toast}</p>
          <button
            type="button"
            onClick={timer.clearToast}
            aria-label="Закрыть уведомление"
          >
            <X size={17} />
          </button>
        </div>
      )}
    </>
  );
}
