import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { formatDateISO } from '../lib/fitnessUtils';
import { IntensityLevel, WorkoutCategory, WorkoutLog } from '../types';

interface LogWorkoutModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (entry: Omit<WorkoutLog, 'id' | 'ownerId'>) => void;
}

const CAL_PER_MIN: Record<WorkoutCategory, Record<IntensityLevel, number>> = {
  strength: { low: 5, moderate: 7.5, high: 10 },
  cardio: { low: 7, moderate: 10.5, high: 13.5 },
  hiit: { low: 8, moderate: 12, high: 15 },
  mobility: { low: 3, moderate: 4.5, high: 6 },
  walk: { low: 3.5, moderate: 5, high: 6.5 },
  core: { low: 4, moderate: 6, high: 8 },
};

export const LogWorkoutModal: React.FC<LogWorkoutModalProps> = ({ open, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkoutCategory>('strength');
  const [intensity, setIntensity] = useState<IntensityLevel>('moderate');
  const [durationMin, setDurationMin] = useState(35);
  const [manualCalories, setManualCalories] = useState<string>('');
  const [date, setDate] = useState(formatDateISO(new Date()));
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const estimatedCalories = useMemo(() => {
    const rate = CAL_PER_MIN[category][intensity];
    return Math.max(10, Math.round(durationMin * rate));
  }, [category, intensity, durationMin]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Enter a workout title to save this session.');
      return;
    }
    const dur = Math.min(480, Math.max(1, Math.round(Number(durationMin) || 0)));
    const cal = Math.min(
      5000,
      Math.max(1, Math.round(manualCalories.trim() ? Number(manualCalories) : estimatedCalories))
    );
    onSave({
      title: cleanTitle.slice(0, 100),
      category,
      intensity,
      durationMin: dur,
      caloriesBurned: cal,
      date,
      notes: notes.trim().slice(0, 300),
      exercisesCompleted: [],
    });
    setTitle('');
    setManualCalories('');
    setNotes('');
    setError('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-workout-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 shadow-xl">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 id="log-workout-title" className="text-lg font-semibold text-slate-900">
              Log Workout
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Save your session and update daily calories burned.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="w-title" className="block text-xs font-medium text-slate-700 mb-1.5">
              Session Name
            </label>
            <input
              id="w-title"
              type="text"
              maxLength={100}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Evening Run, Dumbbell Push Day"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="w-cat" className="block text-xs font-medium text-slate-700 mb-1.5">
                Category
              </label>
              <select
                id="w-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as WorkoutCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="strength">Strength</option>
                <option value="cardio">Cardio</option>
                <option value="hiit">HIIT</option>
                <option value="mobility">Mobility</option>
                <option value="walk">Walk</option>
                <option value="core">Core</option>
              </select>
            </div>
            <div>
              <label htmlFor="w-date" className="block text-xs font-medium text-slate-700 mb-1.5">
                Date
              </label>
              <input
                id="w-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="w-dur" className="block text-xs font-medium text-slate-700 mb-1.5">
                Duration (min)
              </label>
              <input
                id="w-dur"
                type="number"
                min={1}
                max={480}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="w-int" className="block text-xs font-medium text-slate-700 mb-1.5">
                Intensity
              </label>
              <select
                id="w-int"
                value={intensity}
                onChange={(e) => setIntensity(e.target.value as IntensityLevel)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="low">Low</option>
                <option value="moderate">Moderate</option>
                <option value="high">High</option>
              </select>
            </div>
            <div>
              <label htmlFor="w-cal" className="block text-xs font-medium text-slate-700 mb-1.5">
                Calories (kcal)
              </label>
              <input
                id="w-cal"
                type="number"
                min={1}
                max={5000}
                value={manualCalories}
                onChange={(e) => setManualCalories(e.target.value)}
                placeholder={String(estimatedCalories)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 font-mono tabular-nums"
              />
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Estimated burn based on category, duration, and intensity:{' '}
            <span className="font-mono tabular-nums font-medium text-slate-700">{estimatedCalories} kcal</span>. Leave Calories blank to use the estimate.
          </p>

          <div>
            <label htmlFor="w-notes" className="block text-xs font-medium text-slate-700 mb-1.5">
              Notes (optional)
            </label>
            <textarea
              id="w-notes"
              rows={2}
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="How did the session feel?"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
            />
          </div>

          {error && <p className="text-xs text-red-600 font-medium">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Save Workout
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
