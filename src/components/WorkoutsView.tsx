import React, { useEffect, useState } from 'react';
import { Check, CheckCircle2, Pause, Play, RotateCcw, Trash2 } from 'lucide-react';
import { GOAL_LABELS, LEVEL_LABELS, getWeeklyPlans } from '../data/plans';
import { formatDisplayDate } from '../lib/fitnessUtils';
import {
  DailyPlanCheck,
  ExperienceLevel,
  GoalType,
  UserPreferences,
  WorkoutLog,
} from '../types';
import { SafeImage } from './SafeImage';

interface WorkoutsViewProps {
  preferences: UserPreferences;
  workouts: WorkoutLog[];
  dailyCheck: DailyPlanCheck;
  onUpdateGoal: (goal: GoalType, level: ExperienceLevel) => void;
  onToggleExercise: (exerciseId: string, planKey: string) => void;
  onCompletePlanWorkout: (entry: Omit<WorkoutLog, 'id' | 'ownerId'>, planKey: string) => void;
  onDeleteWorkout: (id: string) => void;
  onOpenLogModal: () => void;
}

export const WorkoutsView: React.FC<WorkoutsViewProps> = ({
  preferences,
  workouts,
  dailyCheck,
  onUpdateGoal,
  onToggleExercise,
  onCompletePlanWorkout,
  onDeleteWorkout,
  onOpenLogModal,
}) => {
  const todayIdx = new Date().getDay();
  const [selectedDay, setSelectedDay] = useState(todayIdx);
  const [timerRunning, setTimerRunning] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [restSecLeft, setRestSecLeft] = useState(0);

  const weeklyPlans = getWeeklyPlans(preferences.goalType, preferences.experienceLevel);
  const activePlan = weeklyPlans[selectedDay] || weeklyPlans[0];
  const isTodaySelected = selectedDay === todayIdx;

  useEffect(() => {
    if (!timerRunning && restSecLeft <= 0) return;
    const id = window.setInterval(() => {
      if (timerRunning) setElapsedSec((s) => s + 1);
      if (restSecLeft > 0) setRestSecLeft((r) => Math.max(0, r - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, restSecLeft]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const completedIds = isTodaySelected && dailyCheck.planKey === activePlan.planKey ? dailyCheck.completedIds : [];
  const checkedCalories = activePlan.exercises
    .filter((ex) => completedIds.includes(ex.id))
    .reduce((sum, ex) => sum + ex.estCalories, 0);

  const handleFinishSession = () => {
    const durationMin = Math.max(
      10,
      elapsedSec >= 60 ? Math.round(elapsedSec / 60) : activePlan.durationMin
    );
    const caloriesBurned = checkedCalories > 0 ? checkedCalories : activePlan.estCalories;
    const completedNames = activePlan.exercises
      .filter((ex) => (completedIds.length > 0 ? completedIds.includes(ex.id) : true))
      .map((ex) => ex.name);

    onCompletePlanWorkout(
      {
        title: activePlan.title,
        category: activePlan.category,
        date: dailyCheck.date,
        durationMin,
        caloriesBurned,
        intensity: activePlan.intensity,
        notes: `Completed ${completedNames.length} of ${activePlan.exercises.length} recommended exercises.`,
        exercisesCompleted: completedNames.slice(0, 20),
      },
      activePlan.planKey
    );
    setTimerRunning(false);
    setElapsedSec(0);
    setRestSecLeft(0);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900 tracking-tight">
            Today’s Workout Plan
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Tailored recommendations based on your goal and experience level. Check off exercises or start the session timer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Fitness goal"
            value={preferences.goalType}
            onChange={(e) => onUpdateGoal(e.target.value as GoalType, preferences.experienceLevel)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {(Object.keys(GOAL_LABELS) as GoalType[]).map((g) => (
              <option key={g} value={g}>
                Goal: {GOAL_LABELS[g]}
              </option>
            ))}
          </select>
          <select
            aria-label="Experience level"
            value={preferences.experienceLevel}
            onChange={(e) => onUpdateGoal(preferences.goalType, e.target.value as ExperienceLevel)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {(Object.keys(LEVEL_LABELS) as ExperienceLevel[]).map((l) => (
              <option key={l} value={l}>
                Level: {LEVEL_LABELS[l]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 7-day plan selector */}
      <div className="grid grid-cols-7 gap-2 overflow-x-auto pb-1">
        {weeklyPlans.map((plan) => {
          const isSelected = plan.dayIndex === selectedDay;
          const isToday = plan.dayIndex === todayIdx;
          return (
            <button
              key={plan.planKey}
              type="button"
              onClick={() => setSelectedDay(plan.dayIndex)}
              className={`min-w-[84px] text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
              }`}
            >
              <div className={`text-[11px] font-medium ${isSelected ? 'text-slate-300' : 'text-slate-500'}`}>
                {plan.shortDay}{isToday ? ' · Today' : ''}
              </div>
              <div className={`text-xs font-semibold mt-1 truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                {plan.category.charAt(0).toUpperCase() + plan.category.slice(1)}
              </div>
              <div className={`text-[11px] font-mono tabular-nums mt-0.5 ${isSelected ? 'text-emerald-300' : 'text-slate-500'}`}>
                {plan.estCalories} kcal
              </div>
            </button>
          );
        })}
      </div>

      {/* Featured Plan Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="relative h-52 lg:h-56 shrink-0">
            <SafeImage
              src={activePlan.imageUrl}
              alt={activePlan.title}
              fallbackIcon={activePlan.category === 'cardio' || activePlan.category === 'hiit' ? 'cardio' : activePlan.category === 'mobility' ? 'mobility' : 'strength'}
              fallbackLabel={activePlan.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs text-slate-200">
                {activePlan.dayName} · {activePlan.intensity.charAt(0).toUpperCase() + activePlan.intensity.slice(1)} intensity
              </p>
              <h2 className="text-xl font-semibold tracking-tight mt-0.5">{activePlan.title}</h2>
            </div>
          </div>

          <div className="p-6 flex flex-col flex-1 justify-between gap-5">
            <div>
              <p className="text-sm text-slate-600">{activePlan.focus}</p>
              <div className="grid grid-cols-3 gap-4 pt-4 mt-4 border-t border-slate-100">
                <div>
                  <p className="text-xs text-slate-500">Duration</p>
                  <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                    {activePlan.durationMin}m
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Est. Burn</p>
                  <p className="text-lg font-semibold text-emerald-700 font-mono tabular-nums mt-0.5">
                    {activePlan.estCalories} kcal
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Exercises</p>
                  <p className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5">
                    {activePlan.exercises.length}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Session Timer */}
            <div className="pt-4 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-500">Session Timer</p>
                  <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums">
                    {formatTimer(elapsedSec)}
                  </p>
                </div>
                {restSecLeft > 0 && (
                  <div className="text-right">
                    <p className="text-xs font-medium text-sky-700">Rest Countdown</p>
                    <p className="text-xl font-semibold text-sky-700 font-mono tabular-nums">
                      {formatTimer(restSecLeft)}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTimerRunning((r) => !r)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {timerRunning ? 'Pause' : elapsedSec > 0 ? 'Resume' : 'Start Timer'}
                </button>
                <button
                  type="button"
                  onClick={() => setRestSecLeft(60)}
                  className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  60s Rest
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTimerRunning(false);
                    setElapsedSec(0);
                    setRestSecLeft(0);
                  }}
                  aria-label="Reset timer"
                  className="p-2 text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Exercise Checklist */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Exercise Checklist</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {isTodaySelected
                  ? `${completedIds.length} of ${activePlan.exercises.length} completed · ${checkedCalories} kcal earned`
                  : `Preview of ${activePlan.dayName}'s recommended sequence`}
              </p>
            </div>
            <button
              type="button"
              onClick={handleFinishSession}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-emerald-700 rounded-lg hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Complete & Log Session
            </button>
          </div>

          <div className="divide-y divide-slate-100 flex-1">
            {activePlan.exercises.map((ex, idx) => {
              const checked = completedIds.includes(ex.id);
              return (
                <div
                  key={ex.id}
                  className={`py-4 flex items-start gap-4 transition-colors ${checked ? 'opacity-75' : ''}`}
                >
                  <button
                    type="button"
                    disabled={!isTodaySelected}
                    onClick={() => onToggleExercise(ex.id, activePlan.planKey)}
                    className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                      checked
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : isTodaySelected
                        ? 'border-slate-300 hover:border-emerald-600 cursor-pointer'
                        : 'border-slate-200 bg-slate-50 cursor-default'
                    }`}
                    aria-label={checked ? `Mark ${ex.name} incomplete` : `Mark ${ex.name} complete`}
                  >
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className={`text-sm font-semibold ${checked ? 'line-through text-slate-500' : 'text-slate-900'}`}>
                        {idx + 1}. {ex.name}
                      </h4>
                      <span className="text-xs font-mono tabular-nums text-emerald-700 font-medium">
                        {ex.estCalories} kcal
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {ex.target} · {ex.sets}
                      {ex.restSec > 0 ? ` · ${ex.restSec}s rest` : ''}
                    </p>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{ex.tip}</p>
                  </div>

                  {ex.restSec > 0 && (
                    <button
                      type="button"
                      onClick={() => setRestSecLeft(ex.restSec)}
                      className="px-2.5 py-1 text-[11px] font-medium text-slate-600 bg-slate-100 rounded-md hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Rest {ex.restSec}s
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Logged Workout History Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Workout History</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              All logged sessions contributing to your fitness graphs and calorie totals.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenLogModal}
            className="px-3.5 py-2 text-xs font-medium text-slate-900 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer whitespace-nowrap"
          >
            Add Custom Session
          </button>
        </div>

        {workouts.length === 0 ? (
          <div className="border border-dashed border-slate-200 rounded-lg p-8 text-center">
            <p className="text-sm font-medium text-slate-700">No workouts logged yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Complete today’s recommended plan above or add a custom session.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-2.5 pr-4 text-left">Date</th>
                  <th className="py-2.5 pr-4 text-left">Session</th>
                  <th className="py-2.5 pr-4 text-left">Category</th>
                  <th className="py-2.5 pr-4 text-right">Duration</th>
                  <th className="py-2.5 pr-4 text-right">Calories</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[...workouts]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 15)
                  .map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3 pr-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(w.date)}
                      </td>
                      <td className="py-3 pr-4 font-medium text-slate-900 whitespace-nowrap">
                        {w.title}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-600 capitalize whitespace-nowrap">
                        {w.category} · {w.intensity}
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {w.durationMin} min
                      </td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums text-xs font-medium text-emerald-700 whitespace-nowrap">
                        {w.caloriesBurned.toLocaleString()} kcal
                      </td>
                      <td className="py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onDeleteWorkout(w.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-md hover:bg-red-50 transition-colors cursor-pointer"
                          aria-label={`Delete ${w.title}`}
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
