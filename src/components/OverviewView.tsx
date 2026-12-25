import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Droplets,
  Flame,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { getTodayPlan } from '../data/plans';
import {
  HydrationAssessment,
  WorkoutAlertCountdown,
  formatDisplayDate,
  formatWater,
  formatWeight,
} from '../lib/fitnessUtils';
import {
  AppTab,
  BodyMetric,
  DailyPlanCheck,
  DrinkType,
  HydrationLog,
  UserPreferences,
  WorkoutLog,
} from '../types';
import { FitnessChart } from './FitnessChart';
import { SafeImage } from './SafeImage';

interface OverviewViewProps {
  preferences: UserPreferences;
  workouts: WorkoutLog[];
  hydration: HydrationLog[];
  metrics: BodyMetric[];
  dailyCheck: DailyPlanCheck;
  hydrationAssessment: HydrationAssessment;
  workoutCountdown: WorkoutAlertCountdown;
  todayCalories: number;
  todayIntakeMl: number;
  weekWorkoutsCount: number;
  isSignedIn: boolean;
  onNavigate: (tab: AppTab) => void;
  onAddDrink: (amountMl: number, drinkType: DrinkType) => void;
  onToggleExercise: (exerciseId: string, planKey: string) => void;
  onOpenLogModal: () => void;
  onLoadSampleData?: () => void;
  sampleLoading?: boolean;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  preferences,
  workouts,
  hydration,
  metrics,
  dailyCheck,
  hydrationAssessment,
  workoutCountdown,
  todayCalories,
  todayIntakeMl,
  weekWorkoutsCount,
  isSignedIn,
  onNavigate,
  onAddDrink,
  onToggleExercise,
  onOpenLogModal,
  onLoadSampleData,
  sampleLoading = false,
}) => {
  const todayPlan = getTodayPlan(preferences.goalType, preferences.experienceLevel);
  const completedIds = dailyCheck.planKey === todayPlan.planKey ? dailyCheck.completedIds : [];
  const calPercent = Math.min(100, Math.round((todayCalories / Math.max(1, preferences.dailyCalorieGoal)) * 100));

  const sortedMetrics = [...metrics].sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = sortedMetrics.length > 0 ? sortedMetrics[sortedMetrics.length - 1].weightKg : null;
  const firstWeight = sortedMetrics.length > 1 ? sortedMetrics[0].weightKg : latestWeight;
  const weightDelta = latestWeight !== null && firstWeight !== null ? latestWeight - firstWeight : 0;

  const showWorkoutAlert = workoutCountdown.status === 'due_now';
  const showDehydratedAlert = hydrationAssessment.level === 'dehydrated';

  const recentWorkouts = [...workouts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Contextual Alert Banners (shown strictly when action is warranted) */}
      {(showWorkoutAlert || showDehydratedAlert) && (
        <div className="space-y-3">
          {showWorkoutAlert && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200">
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-amber-950">{workoutCountdown.headline}</p>
                  <p className="text-xs text-amber-800 mt-0.5">
                    {workoutCountdown.subline} — Today’s plan: {todayPlan.title} ({todayPlan.durationMin} min).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('workouts')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                Start Workout
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showDehydratedAlert && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-red-50 border border-red-200">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-700 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-semibold text-red-900">{hydrationAssessment.label}</p>
                  <p className="text-xs text-red-700 mt-0.5">{hydrationAssessment.detail}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAddDrink(250, 'water')}
                className="px-4 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
              >
                Drink +250 ml
              </button>
            </div>
          )}
        </div>
      )}

      {/* Optional Empty Account Starter Banner (signed in with zero data) */}
      {isSignedIn && workouts.length === 0 && !preferences.sampleSeeded && onLoadSampleData && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-white border border-slate-200">
          <div>
            <p className="text-sm font-semibold text-slate-900">Your Fitness Alert account is ready</p>
            <p className="text-xs text-slate-600 mt-0.5">
              Start fresh by logging your first workout, or load a sample week of workouts and hydration logs to preview your graphs.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={sampleLoading}
              onClick={onLoadSampleData}
              className="px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {sampleLoading ? 'Loading...' : 'Load Sample Week'}
            </button>
            <button
              type="button"
              onClick={onOpenLogModal}
              className="px-3.5 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              Log First Workout
            </button>
          </div>
        </div>
      )}

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
        <div className="p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Calories Burned</span>
            <Flame className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {todayCalories.toLocaleString()}
              <span className="text-sm font-normal text-slate-500 ml-1">
                / {preferences.dailyCalorieGoal} kcal
              </span>
            </p>
            <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${calPercent}%` }}
              />
            </div>
            <p className="text-xs text-slate-500 mt-1.5 tabular-nums">{calPercent}% of daily goal</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('hydration')}
          className="p-5 flex flex-col justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 w-full">
            <span>Hydration Status</span>
            <Droplets
              className={`w-4 h-4 ${
                hydrationAssessment.level === 'dehydrated'
                  ? 'text-red-600'
                  : hydrationAssessment.level === 'behind'
                  ? 'text-amber-600'
                  : 'text-sky-600'
              }`}
            />
          </div>
          <div className="w-full">
            <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {formatWater(todayIntakeMl, preferences.waterUnit)}
              <span className="text-sm font-normal text-slate-500 ml-1">
                / {formatWater(preferences.dailyWaterGoalMl, preferences.waterUnit)}
              </span>
            </p>
            <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  hydrationAssessment.level === 'dehydrated'
                    ? 'bg-red-600'
                    : hydrationAssessment.level === 'behind'
                    ? 'bg-amber-500'
                    : 'bg-sky-600'
                }`}
                style={{ width: `${hydrationAssessment.percent}%` }}
              />
            </div>
            <p
              className={`text-xs font-medium mt-1.5 ${
                hydrationAssessment.level === 'dehydrated'
                  ? 'text-red-700'
                  : hydrationAssessment.level === 'behind'
                  ? 'text-amber-700'
                  : 'text-sky-700'
              }`}
            >
              {hydrationAssessment.label}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('reminders')}
          className="p-5 flex flex-col justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 w-full">
            <span>Workout Alert</span>
            <Clock className="w-4 h-4 text-slate-500" />
          </div>
          <div>
            <p className="text-2xl font-semibold text-slate-900 tracking-tight">
              {workoutCountdown.headline}
            </p>
            <p className="text-xs text-slate-500 mt-2">{workoutCountdown.subline}</p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('progress')}
          className="p-5 flex flex-col justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 w-full">
            <span>Weekly Progress</span>
            {weightDelta <= 0 ? (
              <TrendingDown className="w-4 h-4 text-emerald-600" />
            ) : (
              <TrendingUp className="w-4 h-4 text-amber-600" />
            )}
          </div>
          <div>
            <p className="text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {weekWorkoutsCount}
              <span className="text-sm font-normal text-slate-500 ml-1">
                / {preferences.weeklyWorkoutGoal} workouts
              </span>
            </p>
            <p className="text-xs text-slate-500 mt-2 tabular-nums">
              {latestWeight !== null
                ? `Current: ${formatWeight(latestWeight, preferences.weightUnit)}`
                : 'No weight check-in yet'}
            </p>
          </div>
        </button>
      </div>

      {/* Main Split Grid: Fitness Graph + Today's Exercise Plan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7">
          <FitnessChart
            workouts={workouts}
            hydration={hydration}
            metrics={metrics}
            preferences={preferences}
            defaultMetric="calories"
          />
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="relative h-44 shrink-0">
            <SafeImage
              src={todayPlan.imageUrl}
              alt={todayPlan.title}
              fallbackIcon={todayPlan.category === 'cardio' || todayPlan.category === 'hiit' ? 'cardio' : todayPlan.category === 'mobility' ? 'mobility' : 'strength'}
              fallbackLabel={todayPlan.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/25 to-transparent" />
            <div className="absolute bottom-4 left-5 right-5 text-white">
              <p className="text-xs text-slate-200">
                Recommended for {todayPlan.dayName} · {todayPlan.durationMin} min · {todayPlan.estCalories} kcal
              </p>
              <h2 className="text-lg font-semibold mt-0.5">{todayPlan.title}</h2>
            </div>
          </div>

          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="divide-y divide-slate-100">
              {todayPlan.exercises.slice(0, 4).map((ex) => {
                const checked = completedIds.includes(ex.id);
                return (
                  <div key={ex.id} className="py-2.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleExercise(ex.id, todayPlan.planKey)}
                      aria-label={checked ? `Uncheck ${ex.name}` : `Complete ${ex.name}`}
                      className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        checked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-slate-300 hover:border-emerald-600'
                      }`}
                    >
                      {checked && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-medium truncate ${checked ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                        {ex.name}
                      </p>
                      <p className="text-xs text-slate-500">{ex.sets}</p>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
                      {ex.estCalories} kcal
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="text-xs text-slate-500 tabular-nums">
                {completedIds.length} / {todayPlan.exercises.length} completed
              </span>
              <button
                type="button"
                onClick={() => onNavigate('workouts')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-emerald-700 transition-colors cursor-pointer"
              >
                Open Full Plan
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Hydration Bar + Recent Workouts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900">Quick Hydration</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Expected pace by now: {formatWater(hydrationAssessment.expectedMlByNow, preferences.waterUnit)}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {[250, 500, 750].map((ml) => (
              <button
                key={ml}
                type="button"
                onClick={() => onAddDrink(ml, 'water')}
                className="py-3 px-2 rounded-lg border border-slate-200 hover:border-sky-500 hover:bg-sky-50/50 transition-colors text-center cursor-pointer"
              >
                <span className="block text-sm font-semibold font-mono tabular-nums text-sky-700">
                  +{ml}
                </span>
                <span className="block text-[11px] text-slate-500 mt-0.5">ml</span>
              </button>
            ))}
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{hydrationAssessment.detail}</p>
        </div>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-slate-900">Recent Workouts</h3>
            <button
              type="button"
              onClick={() => onNavigate('workouts')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
            >
              View all
            </button>
          </div>

          {recentWorkouts.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-lg p-6 text-center">
              <p className="text-sm text-slate-600">No sessions logged yet.</p>
              <button
                type="button"
                onClick={onOpenLogModal}
                className="mt-3 px-4 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Log First Workout
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2 pr-4 text-left">Date</th>
                    <th className="py-2 pr-4 text-left">Workout</th>
                    <th className="py-2 pr-4 text-left">Type</th>
                    <th className="py-2 pr-4 text-right">Time</th>
                    <th className="py-2 text-right">Burned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentWorkouts.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50 transition-colors">
                      <td className="py-2.5 pr-4 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatDisplayDate(w.date)}
                      </td>
                      <td className="py-2.5 pr-4 font-medium text-slate-900 whitespace-nowrap">
                        {w.title}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-600 capitalize whitespace-nowrap">
                        {w.category}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {w.durationMin}m
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-xs font-semibold text-emerald-700 whitespace-nowrap">
                        {w.caloriesBurned} kcal
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
