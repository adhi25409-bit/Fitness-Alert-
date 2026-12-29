import React from 'react';
import { Bell, Check, Droplets, Volume2, X } from 'lucide-react';
import { AlertEvent, AlertStatus, UserPreferences } from '../types';

interface RemindersViewProps {
  preferences: UserPreferences;
  alerts: AlertEvent[];
  notificationPermission: string;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onRequestNotifications: () => void;
  onTestAlert: (type: 'workout' | 'hydration') => void;
  onUpdateAlertStatus: (id: string, status: AlertStatus) => void;
}

const DAY_BUTTONS = [
  { idx: 0, label: 'Sun' },
  { idx: 1, label: 'Mon' },
  { idx: 2, label: 'Tue' },
  { idx: 3, label: 'Wed' },
  { idx: 4, label: 'Thu' },
  { idx: 5, label: 'Fri' },
  { idx: 6, label: 'Sat' },
];

export const RemindersView: React.FC<RemindersViewProps> = ({
  preferences,
  alerts,
  notificationPermission,
  onUpdatePreferences,
  onRequestNotifications,
  onTestAlert,
  onUpdateAlertStatus,
}) => {
  const toggleDay = (idx: number) => {
    const exists = preferences.workoutReminderDays.includes(idx);
    const next = exists
      ? preferences.workoutReminderDays.filter((d) => d !== idx)
      : [...preferences.workoutReminderDays, idx].sort((a, b) => a - b);
    onUpdatePreferences({ workoutReminderDays: next });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Fitness Alerts & Reminders
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure daily workout alerts, hydration intervals, sound chimes, and browser notifications.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestNotifications}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Bell className="w-3.5 h-3.5" />
          {notificationPermission === 'granted'
            ? 'Browser Notifications On'
            : notificationPermission === 'denied'
            ? 'Notifications Blocked'
            : 'Enable Browser Notifications'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Workout Reminder Settings */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Workout Reminder</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Alerts you when it is time to train on your selected days.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={preferences.workoutReminderEnabled}
                onChange={(e) =>
                  onUpdatePreferences({ workoutReminderEnabled: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-emerald-600 rounded-full peer peer-checked:bg-emerald-600 transition-colors after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="r-time" className="block text-xs font-medium text-slate-700 mb-1.5">
                Scheduled Time
              </label>
              <input
                id="r-time"
                type="time"
                value={preferences.workoutReminderTime}
                onChange={(e) => {
                  if (e.target.value) onUpdatePreferences({ workoutReminderTime: e.target.value });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="r-label" className="block text-xs font-medium text-slate-700 mb-1.5">
                Reminder Message
              </label>
              <input
                id="r-label"
                type="text"
                maxLength={80}
                value={preferences.workoutReminderLabel}
                onChange={(e) =>
                  onUpdatePreferences({ workoutReminderLabel: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Active Days</span>
            <div className="flex flex-wrap gap-1.5">
              {DAY_BUTTONS.map((d) => {
                const active = preferences.workoutReminderDays.includes(d.idx);
                return (
                  <button
                    key={d.idx}
                    type="button"
                    onClick={() => toggleDay(d.idx)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'bg-slate-900 border-slate-900 text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onUpdatePreferences({ soundAlertsEnabled: !preferences.soundAlertsEnabled })}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Sound chime: {preferences.soundAlertsEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              onClick={() => onTestAlert('workout')}
              className="px-3.5 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Test Workout Alert
            </button>
          </div>
        </div>

        {/* Hydration Reminder Settings */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Hydration Alert</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Regular nudges to drink water so you stay ahead of dehydration.
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={preferences.hydrationReminderEnabled}
                onChange={(e) =>
                  onUpdatePreferences({ hydrationReminderEnabled: e.target.checked })
                }
                className="sr-only peer"
              />
              <div className="w-10 h-6 bg-slate-200 peer-focus:ring-2 peer-focus:ring-sky-600 rounded-full peer peer-checked:bg-sky-600 transition-colors after:content-[''] after:absolute after:top-1 after:left-1 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-transform peer-checked:after:translate-x-4" />
            </label>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-2">Reminder Frequency</span>
            <div className="flex flex-wrap gap-2">
              {[30, 45, 60, 90, 120].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => onUpdatePreferences({ hydrationIntervalMin: min })}
                  className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium rounded-lg border transition-colors cursor-pointer ${
                    preferences.hydrationIntervalMin === min
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Every {min}m
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="r-wake" className="block text-xs font-medium text-slate-700 mb-1.5">
                Active Window Start
              </label>
              <input
                id="r-wake"
                type="time"
                value={preferences.hydrationWakeTime}
                onChange={(e) => {
                  if (e.target.value) onUpdatePreferences({ hydrationWakeTime: e.target.value });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
            <div>
              <label htmlFor="r-sleep" className="block text-xs font-medium text-slate-700 mb-1.5">
                Quiet Hours Start
              </label>
              <input
                id="r-sleep"
                type="time"
                value={preferences.hydrationSleepTime}
                onChange={(e) => {
                  if (e.target.value) onUpdatePreferences({ hydrationSleepTime: e.target.value });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-600"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Droplets className="w-3.5 h-3.5 text-sky-600" />
              Goal: {preferences.dailyWaterGoalMl.toLocaleString()} ml/day
            </span>
            <button
              type="button"
              onClick={() => onTestAlert('hydration')}
              className="px-3.5 py-2 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              Test Hydration Alert
            </button>
          </div>
        </div>
      </div>

      {/* Alert History */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-1">Recent Alerts</h3>
        <p className="text-xs text-slate-500 mb-4">
          History of workout, hydration, and goal alerts.
        </p>

        {alerts.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-lg p-8 text-center text-sm text-slate-500">
            No alerts triggered yet. Use “Test Workout Alert” or “Test Hydration Alert” above to preview one.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {[...alerts]
              .sort((a, b) => b.createdAtMs - a.createdAtMs)
              .slice(0, 12)
              .map((alert) => {
                const isOpen = alert.status === 'active' || alert.status === 'snoozed';
                return (
                  <div key={alert.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className="capitalize font-medium text-slate-700">{alert.type}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {new Date(alert.createdAtMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{alert.status}</span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 mt-0.5">{alert.title}</p>
                      <p className="text-xs text-slate-600 mt-0.5">{alert.message}</p>
                    </div>

                    {isOpen && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onUpdateAlertStatus(alert.id, 'completed')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 rounded-md hover:bg-emerald-100 transition-colors cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          Done
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateAlertStatus(alert.id, 'dismissed')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>
            <div className="flex justify-end mt-4">
        <button
          type="button"
          onClick={() => {
  onUpdatePreferences({ ...preferences });
  alert('Reminder settings saved!');
}}
          className="px-5 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors"
        >
          Save Reminder Settings
        </button>
      </div>
    </div>
    
  );
};
