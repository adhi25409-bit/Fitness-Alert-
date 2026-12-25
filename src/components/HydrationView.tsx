import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Droplets, Plus, Trash2 } from 'lucide-react';
import { FITNESS_IMAGES } from '../data/plans';
import {
  HydrationAssessment,
  formatDateISO,
  formatWater,
} from '../lib/fitnessUtils';
import { DrinkType, HydrationLog, UserPreferences } from '../types';
import { SafeImage } from './SafeImage';

interface HydrationViewProps {
  hydration: HydrationLog[];
  preferences: UserPreferences;
  assessment: HydrationAssessment;
  todayIntakeMl: number;
  onAddDrink: (amountMl: number, drinkType: DrinkType) => void;
  onDeleteDrink: (id: string) => void;
  onUpdateHydrationSettings: (patch: Partial<UserPreferences>) => void;
  onTestHydrationAlert: () => void;
}

export const HydrationView: React.FC<HydrationViewProps> = ({
  hydration,
  preferences,
  assessment,
  todayIntakeMl,
  onAddDrink,
  onDeleteDrink,
  onUpdateHydrationSettings,
  onTestHydrationAlert,
}) => {
  const [customMl, setCustomMl] = useState(300);
  const [drinkType, setDrinkType] = useState<DrinkType>('water');

  const today = formatDateISO(new Date());
  const todayLogs = hydration
    .filter((h) => h.date === today)
    .sort((a, b) => b.timeLabel.localeCompare(a.timeLabel));

  const remainingMl = Math.max(0, preferences.dailyWaterGoalMl - todayIntakeMl);

  const tone =
    assessment.level === 'dehydrated'
      ? {
          bg: 'bg-red-50',
          border: 'border-red-200',
          text: 'text-red-800',
          sub: 'text-red-700',
          bar: '#dc2626',
          icon: AlertTriangle,
        }
      : assessment.level === 'behind'
      ? {
          bg: 'bg-amber-50',
          border: 'border-amber-200',
          text: 'text-amber-900',
          sub: 'text-amber-700',
          bar: '#d97706',
          icon: AlertTriangle,
        }
      : {
          bg: 'bg-sky-50',
          border: 'border-sky-200',
          text: 'text-sky-900',
          sub: 'text-sky-700',
          bar: '#0284c7',
          icon: CheckCircle2,
        };

  const StatusIcon = tone.icon;

  // Radial gauge math
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (assessment.percent / 100) * circumference;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Hydration Tracker & Alerts
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitors your fluid intake against your hourly wake-to-sleep pace and alerts you before you fall behind.
          </p>
        </div>
        <button
          type="button"
          onClick={onTestHydrationAlert}
          className="px-4 py-2 text-xs font-medium text-sky-900 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          Preview Hydration Alert
        </button>
      </div>

      {/* Explicit Status Alert Strip */}
      <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border ${tone.bg} ${tone.border}`}>
        <div className="flex items-start gap-3">
          <StatusIcon className={`w-5 h-5 mt-0.5 shrink-0 ${tone.text}`} />
          <div>
            <p className={`text-sm font-semibold ${tone.text}`}>{assessment.label}</p>
            <p className={`text-xs mt-0.5 ${tone.sub}`}>{assessment.detail}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onAddDrink(250, 'water')}
          className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          Log +250 ml now
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Progress Ring Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-between gap-6">
          <div className="relative w-52 h-52 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90" viewBox="0 0 180 180">
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="12"
              />
              <circle
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={tone.bar}
                strokeWidth="12"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <Droplets className="w-5 h-5 text-sky-600 mb-1" />
              <span className="text-3xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
                {assessment.percent}%
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                {formatWater(todayIntakeMl, preferences.waterUnit)} /{' '}
                {formatWater(preferences.dailyWaterGoalMl, preferences.waterUnit)}
              </span>
            </div>
          </div>

          <div className="w-full grid grid-cols-2 gap-4 pt-4 border-t border-slate-100 text-center">
            <div>
              <p className="text-xs text-slate-500">Expected by now</p>
              <p className="text-base font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                {formatWater(assessment.expectedMlByNow, preferences.waterUnit)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Remaining today</p>
              <p className="text-base font-semibold text-sky-700 font-mono tabular-nums mt-0.5">
                {formatWater(remainingMl, preferences.waterUnit)}
              </p>
            </div>
          </div>
        </div>

        {/* Quick Log & Editorial Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="relative h-40 shrink-0">
            <SafeImage
              src={FITNESS_IMAGES.hydration}
              alt="Glass carafe and tumbler of chilled water in daylight"
              fallbackIcon="hydration"
              fallbackLabel="Daily Hydration"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs text-slate-200">
                Reminder interval · Every {preferences.hydrationIntervalMin} min ({preferences.hydrationWakeTime}–{preferences.hydrationSleepTime})
              </p>
              <h2 className="text-lg font-semibold mt-0.5">Quick Add Intake</h2>
            </div>
          </div>

          <div className="p-6 space-y-5 flex-1">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { label: 'Glass', ml: 250 },
                { label: 'Mug / Tea', ml: 350 },
                { label: 'Bottle', ml: 500 },
                { label: 'Sports', ml: 750 },
              ].map((preset) => (
                <button
                  key={preset.ml}
                  type="button"
                  onClick={() => onAddDrink(preset.ml, drinkType)}
                  className="flex flex-col items-center justify-center p-3 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 transition-colors cursor-pointer"
                >
                  <span className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                    +{formatWater(preset.ml, preferences.waterUnit)}
                  </span>
                  <span className="text-xs text-slate-500 mt-0.5">{preset.label}</span>
                </button>
              ))}
            </div>

            <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
              <div>
                <label htmlFor="h-type" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Drink Type
                </label>
                <select
                  id="h-type"
                  value={drinkType}
                  onChange={(e) => setDrinkType(e.target.value as DrinkType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  <option value="water">Water</option>
                  <option value="electrolytes">Electrolytes</option>
                  <option value="tea">Herbal Tea</option>
                  <option value="infused">Infused Water</option>
                </select>
              </div>
              <div>
                <label htmlFor="h-ml" className="block text-xs font-medium text-slate-700 mb-1.5">
                  Custom Amount (ml)
                </label>
                <input
                  id="h-ml"
                  type="number"
                  min={10}
                  max={3000}
                  step={50}
                  value={customMl}
                  onChange={(e) => setCustomMl(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <button
                type="button"
                onClick={() => onAddDrink(Math.min(3000, Math.max(10, customMl || 250)), drinkType)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Add Drink
              </button>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <label htmlFor="h-goal" className="text-xs font-medium text-slate-600">
                  Daily Goal (ml)
                </label>
                <input
                  id="h-goal"
                  type="number"
                  min={500}
                  max={8000}
                  step={100}
                  value={preferences.dailyWaterGoalMl}
                  onChange={(e) =>
                    onUpdateHydrationSettings({
                      dailyWaterGoalMl: Math.min(8000, Math.max(500, Number(e.target.value) || 2500)),
                    })
                  }
                  className="w-24 px-2.5 py-1.5 text-xs font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <span>Interval:</span>
                {[45, 60, 90, 120].map((min) => (
                  <button
                    key={min}
                    type="button"
                    onClick={() => onUpdateHydrationSettings({ hydrationIntervalMin: min })}
                    className={`px-2.5 py-1 rounded-md font-mono tabular-nums transition-colors cursor-pointer ${
                      preferences.hydrationIntervalMin === min
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {min}m
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Today's Intake Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-1">Today’s Intake Log</h3>
        <p className="text-xs text-slate-500 mb-4">
          {todayLogs.length} {todayLogs.length === 1 ? 'entry' : 'entries'} recorded today
        </p>

        {todayLogs.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-lg p-8 text-center">
            <p className="text-sm font-medium text-slate-700">No drinks logged today yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Tap one of the quick-add presets above to start tracking your hydration.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4 text-left">Time</th>
                  <th className="py-2.5 pr-4 text-left">Drink</th>
                  <th className="py-2.5 pr-4 text-right">Volume</th>
                  <th className="py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {todayLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 pr-4 font-mono tabular-nums text-xs text-slate-600">
                      {log.timeLabel}
                    </td>
                    <td className="py-3 pr-4 capitalize text-slate-900 font-medium">
                      {log.drinkType}
                    </td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs font-semibold text-sky-700">
                      +{formatWater(log.amountMl, preferences.waterUnit)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteDrink(log.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                        aria-label={`Remove ${log.amountMl} ml entry`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
