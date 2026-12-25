import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Plus, Trash2 } from 'lucide-react';
import { formatDateISO, formatDisplayDate, formatWeight } from '../lib/fitnessUtils';
import { BodyMetric, UserPreferences, WorkoutLog } from '../types';
import { FitnessChart } from './FitnessChart';

interface ProgressViewProps {
  workouts: WorkoutLog[];
  hydration: { id: string; ownerId: string; date: string; timeLabel: string; amountMl: number; drinkType: 'water' | 'electrolytes' | 'tea' | 'infused' }[];
  metrics: BodyMetric[];
  preferences: UserPreferences;
  onAddMetric: (entry: Omit<BodyMetric, 'id' | 'ownerId'>) => void;
  onDeleteMetric: (id: string) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  workouts,
  hydration,
  metrics,
  preferences,
  onAddMetric,
  onDeleteMetric,
  onUpdatePreferences,
}) => {
  const latestMetric = useMemo(() => {
    return [...metrics].sort((a, b) => b.date.localeCompare(a.date))[0];
  }, [metrics]);

  const [date, setDate] = useState(formatDateISO(new Date()));
  const [weightInput, setWeightInput] = useState(
    latestMetric
      ? preferences.weightUnit === 'lbs'
        ? (latestMetric.weightKg * 2.20462).toFixed(1)
        : latestMetric.weightKg.toFixed(1)
      : '72.0'
  );
  const [stepsInput, setStepsInput] = useState('8500');
  const [hrInput, setHrInput] = useState('60');
  const [notesInput, setNotesInput] = useState('');

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    workouts.forEach((w) => {
      const label = w.category.charAt(0).toUpperCase() + w.category.slice(1);
      map.set(label, (map.get(label) || 0) + w.caloriesBurned);
    });
    return Array.from(map.entries())
      .map(([name, calories]) => ({ name, calories }))
      .sort((a, b) => b.calories - a.calories);
  }, [workouts]);

  const totalCaloriesAll = useMemo(
    () => workouts.reduce((sum, w) => sum + w.caloriesBurned, 0),
    [workouts]
  );

  const handleSaveMetric = (e: React.FormEvent) => {
    e.preventDefault();
    const rawW = Number(weightInput) || 70;
    const weightKg = preferences.weightUnit === 'lbs' ? Number((rawW / 2.20462).toFixed(1)) : Number(rawW.toFixed(1));
    const boundedWeight = Math.min(300, Math.max(25, weightKg));
    onAddMetric({
      date,
      weightKg: boundedWeight,
      steps: Math.min(100000, Math.max(0, Math.round(Number(stepsInput) || 0))),
      restingHr: Math.min(220, Math.max(30, Math.round(Number(hrInput) || 60))),
      notes: notesInput.trim().slice(0, 200),
    });
    setNotesInput('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
          Progress & Body Trends
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Track weight trajectory, calorie distribution by workout type, and daily fitness targets.
        </p>
      </div>

      {/* Main Graphs Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7">
          <FitnessChart
            workouts={workouts}
            hydration={hydration}
            metrics={metrics}
            preferences={preferences}
            defaultMetric="weight"
          />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <h2 className="text-base font-semibold text-slate-900">Calories by Category</h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-5">
            {totalCaloriesAll.toLocaleString()} kcal cumulative across {workouts.length} sessions
          </p>

          <div className="flex-1 min-h-[240px]">
            {categoryBreakdown.length === 0 ? (
              <div className="h-full flex items-center justify-center border border-dashed border-slate-200 rounded-lg p-6 text-xs text-slate-500">
                Log workouts to break down calories burned by category.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryBreakdown} layout="vertical" margin={{ top: 4, right: 20, left: 10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                  <XAxis type="number" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis dataKey="name" type="category" width={72} tick={{ fill: '#334155', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    cursor={{ fill: '#f1f5f9' }}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: unknown) => [`${Number(value).toLocaleString()} kcal`, 'Burned']}
                  />
                  <Bar dataKey="calories" fill="#059669" radius={[0, 5, 5, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Forms Row: Log Check-In & Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveMetric} className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Log Body Check-In</h3>
            <p className="text-xs text-slate-500 mt-0.5">Record your latest weight, daily steps, and resting heart rate.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="m-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                Date
              </label>
              <input
                id="m-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="m-weight" className="block text-xs font-medium text-slate-700 mb-1.5">
                Weight ({preferences.weightUnit})
              </label>
              <input
                id="m-weight"
                type="number"
                step="0.1"
                min={25}
                max={660}
                value={weightInput}
                onChange={(e) => setWeightInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="m-steps" className="block text-xs font-medium text-slate-700 mb-1.5">
                Steps
              </label>
              <input
                id="m-steps"
                type="number"
                min={0}
                max={100000}
                value={stepsInput}
                onChange={(e) => setStepsInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="m-hr" className="block text-xs font-medium text-slate-700 mb-1.5">
                Resting HR (bpm)
              </label>
              <input
                id="m-hr"
                type="number"
                min={30}
                max={220}
                value={hrInput}
                onChange={(e) => setHrInput(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="m-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
              Notes (optional)
            </label>
            <input
              id="m-notes"
              type="text"
              maxLength={200}
              value={notesInput}
              onChange={(e) => setNotesInput(e.target.value)}
              placeholder="Energy, sleep, soreness..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Save Check-In
          </button>
        </form>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Daily Targets & Units</h3>
            <p className="text-xs text-slate-500 mt-0.5">Adjust the goals used for charts, progress bars, and alerts.</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="g-cal" className="block text-xs font-medium text-slate-700 mb-1.5">
                Daily Calorie Burn (kcal)
              </label>
              <input
                id="g-cal"
                type="number"
                min={100}
                max={5000}
                step={50}
                value={preferences.dailyCalorieGoal}
                onChange={(e) =>
                  onUpdatePreferences({
                    dailyCalorieGoal: Math.min(5000, Math.max(100, Number(e.target.value) || 500)),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="g-water" className="block text-xs font-medium text-slate-700 mb-1.5">
                Daily Hydration (ml)
              </label>
              <input
                id="g-water"
                type="number"
                min={500}
                max={8000}
                step={100}
                value={preferences.dailyWaterGoalMl}
                onChange={(e) =>
                  onUpdatePreferences({
                    dailyWaterGoalMl: Math.min(8000, Math.max(500, Number(e.target.value) || 2500)),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="g-wk" className="block text-xs font-medium text-slate-700 mb-1.5">
                Workouts / Week
              </label>
              <input
                id="g-wk"
                type="number"
                min={1}
                max={14}
                value={preferences.weeklyWorkoutGoal}
                onChange={(e) =>
                  onUpdatePreferences({
                    weeklyWorkoutGoal: Math.min(14, Math.max(1, Number(e.target.value) || 5)),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="g-tw" className="block text-xs font-medium text-slate-700 mb-1.5">
                Target Weight (kg)
              </label>
              <input
                id="g-tw"
                type="number"
                step="0.5"
                min={25}
                max={300}
                value={preferences.targetWeightKg}
                onChange={(e) =>
                  onUpdatePreferences({
                    targetWeightKg: Math.min(300, Math.max(25, Number(e.target.value) || 70)),
                  })
                }
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Weight Unit</span>
              <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                {(['kg', 'lbs'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdatePreferences({ weightUnit: u })}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      preferences.weightUnit === u ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">Hydration Unit</span>
              <div className="flex gap-1 p-1 bg-slate-100 rounded-lg w-fit">
                {(['ml', 'oz'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => onUpdatePreferences({ waterUnit: u })}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      preferences.waterUnit === u ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h3 className="text-base font-semibold text-slate-900 mb-4">Check-In History</h3>
        {metrics.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">No body check-ins recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4 text-left">Date</th>
                  <th className="py-2.5 pr-4 text-right">Weight</th>
                  <th className="py-2.5 pr-4 text-right">Steps</th>
                  <th className="py-2.5 pr-4 text-right">Resting HR</th>
                  <th className="py-2.5 pr-4 text-left">Notes</th>
                  <th className="py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...metrics]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 12)
                  .map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 pr-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(m.date)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs font-medium text-slate-900 whitespace-nowrap">
                        {formatWeight(m.weightKg, preferences.weightUnit)}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {m.steps.toLocaleString()}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {m.restingHr} bpm
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-500 max-w-xs truncate">
                        {m.notes || '—'}
                      </td>
                      <td className="py-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteMetric(m.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                          aria-label={`Delete check-in ${m.date}`}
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
