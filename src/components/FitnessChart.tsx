import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDisplayDate, getDaysAgoISO } from '../lib/fitnessUtils';
import { BodyMetric, HydrationLog, UserPreferences, WorkoutLog } from '../types';

export type ChartMetricKey = 'calories' | 'hydration' | 'duration' | 'weight';
type RangeKey = 7 | 14 | 30;

interface FitnessChartProps {
  workouts: WorkoutLog[];
  hydration: HydrationLog[];
  metrics: BodyMetric[];
  preferences: UserPreferences;
  defaultMetric?: ChartMetricKey;
  compact?: boolean;
}

export const FitnessChart: React.FC<FitnessChartProps> = ({
  workouts,
  hydration,
  metrics,
  preferences,
  defaultMetric = 'calories',
  compact = false,
}) => {
  const [activeMetric, setActiveMetric] = useState<ChartMetricKey>(defaultMetric);
  const [range, setRange] = useState<RangeKey>(7);

  const chartData = useMemo(() => {
    const days: {
      date: string;
      label: string;
      calories: number;
      hydration: number;
      duration: number;
      weight: number | null;
    }[] = [];

    const wMap = new Map<string, { cal: number; dur: number }>();
    workouts.forEach((w) => {
      const prev = wMap.get(w.date) || { cal: 0, dur: 0 };
      wMap.set(w.date, { cal: prev.cal + w.caloriesBurned, dur: prev.dur + w.durationMin });
    });

    const hMap = new Map<string, number>();
    hydration.forEach((h) => {
      hMap.set(h.date, (hMap.get(h.date) || 0) + h.amountMl);
    });

    const mMap = new Map<string, number>();
    [...metrics]
      .sort((a, b) => a.date.localeCompare(b.date))
      .forEach((m) => {
        mMap.set(m.date, m.weightKg);
      });

    for (let i = range - 1; i >= 0; i--) {
      const iso = getDaysAgoISO(i);
      const w = wMap.get(iso);
      const rawWeight = mMap.get(iso);
      const displayWeight =
        rawWeight !== undefined
          ? preferences.weightUnit === 'lbs'
            ? Number((rawWeight * 2.20462).toFixed(1))
            : Number(rawWeight.toFixed(1))
          : null;

      const rawHydration = hMap.get(iso) || 0;
      const displayHydration =
        preferences.waterUnit === 'oz' ? Math.round(rawHydration / 29.5735) : rawHydration;

      days.push({
        date: iso,
        label: range === 7 ? new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' }) : formatDisplayDate(iso),
        calories: Math.round(w?.cal || 0),
        hydration: Math.round(displayHydration),
        duration: Math.round(w?.dur || 0),
        weight: displayWeight,
      });
    }

    if (activeMetric === 'weight') {
      const withData = days.filter((d) => d.weight !== null);
      if (withData.length > 0) return withData;
    }
    return days;
  }, [workouts, hydration, metrics, range, activeMetric, preferences.waterUnit, preferences.weightUnit]);

  const metricConfig = {
    calories: {
      label: 'Calories',
      unit: 'kcal',
      color: '#059669',
      fill: '#10b981',
      goal: preferences.dailyCalorieGoal,
      goalLabel: `Goal ${preferences.dailyCalorieGoal}`,
    },
    hydration: {
      label: 'Hydration',
      unit: preferences.waterUnit,
      color: '#0284c7',
      fill: '#38bdf8',
      goal:
        preferences.waterUnit === 'oz'
          ? Math.round(preferences.dailyWaterGoalMl / 29.5735)
          : preferences.dailyWaterGoalMl,
      goalLabel: `Goal ${
        preferences.waterUnit === 'oz'
          ? `${Math.round(preferences.dailyWaterGoalMl / 29.5735)} oz`
          : `${preferences.dailyWaterGoalMl} ml`
      }`,
    },
    duration: {
      label: 'Active Time',
      unit: 'min',
      color: '#0f172a',
      fill: '#334155',
      goal: 40,
      goalLabel: 'Target 40m',
    },
    weight: {
      label: 'Weight',
      unit: preferences.weightUnit,
      color: '#d97706',
      fill: '#f59e0b',
      goal:
        preferences.weightUnit === 'lbs'
          ? Number((preferences.targetWeightKg * 2.20462).toFixed(1))
          : preferences.targetWeightKg,
      goalLabel: `Target`,
    },
  }[activeMetric];

  const summary = useMemo(() => {
    if (activeMetric === 'weight') {
      const vals = chartData.map((d) => d.weight).filter((v): v is number => v !== null);
      if (vals.length === 0) return { primary: '—', secondary: 'No weight logs yet' };
      const latest = vals[vals.length - 1];
      const delta = vals.length >= 2 ? latest - vals[0] : 0;
      const sign = delta > 0 ? '+' : '';
      return {
        primary: `${latest.toFixed(1)} ${metricConfig.unit}`,
        secondary: `${sign}${delta.toFixed(1)} ${metricConfig.unit} over ${range} days`,
      };
    }
    const vals = chartData.map((d) => d[activeMetric] as number);
    const total = vals.reduce((a, b) => a + b, 0);
    const avg = vals.length > 0 ? Math.round(total / vals.length) : 0;
    return {
      primary: `${avg.toLocaleString()} ${metricConfig.unit}/day`,
      secondary: `${total.toLocaleString()} ${metricConfig.unit} total across ${range} days`,
    };
  }, [chartData, activeMetric, metricConfig.unit, range]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col h-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Fitness Graph</h2>
          <div className="flex items-baseline gap-2.5 mt-1">
            <span className="text-2xl font-semibold text-slate-900 font-mono tabular-nums tracking-tight">
              {summary.primary}
            </span>
            <span className="text-xs text-slate-500">{summary.secondary}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-center">
          <div className="flex items-center gap-0.5 p-1 bg-slate-100 rounded-lg" role="tablist" aria-label="Time range">
            {([7, 14, 30] as RangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                role="tab"
                aria-selected={range === r}
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  range === r
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {r}D
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit mb-5 max-w-full overflow-x-auto" role="tablist" aria-label="Fitness metric">
        {(['calories', 'hydration', 'duration', 'weight'] as ChartMetricKey[]).map((key) => {
          const labels: Record<ChartMetricKey, string> = {
            calories: 'Calories',
            hydration: 'Hydration',
            duration: 'Active Time',
            weight: 'Weight',
          };
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={activeMetric === key}
              onClick={() => setActiveMetric(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeMetric === key
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {labels[key]}
            </button>
          );
        })}
      </div>

      <div className={`w-full ${compact ? 'h-56' : 'h-72'} min-h-[220px] flex-1`}>
        {activeMetric === 'weight' && chartData.every((d) => d.weight === null) ? (
          <div className="h-full flex flex-col items-center justify-center text-center border border-dashed border-slate-200 rounded-lg p-6">
            <p className="text-sm font-medium text-slate-700">No weight check-ins logged yet</p>
            <p className="text-xs text-slate-500 mt-1">Record a body weight entry in the Progress tab to plot your trend line.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            {activeMetric === 'duration' || activeMetric === 'hydration' ? (
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#f1f5f9' }}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                  formatter={(value: unknown) => [`${Number(value).toLocaleString()} ${metricConfig.unit}`, metricConfig.label]}
                />
                <ReferenceLine
                  y={metricConfig.goal}
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  label={{ value: metricConfig.goalLabel, position: 'insideTopRight', fill: '#64748b', fontSize: 11 }}
                />
                <Bar
                  dataKey={activeMetric}
                  fill={metricConfig.color}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={38}
                />
              </BarChart>
            ) : (
              <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                <defs>
                  <linearGradient id={`grad_${activeMetric}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={metricConfig.fill} stopOpacity={0.28} />
                    <stop offset="100%" stopColor={metricConfig.fill} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  domain={activeMetric === 'weight' ? ['dataMin - 1', 'dataMax + 1'] : [0, 'auto']}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    fontSize: '12px',
                    boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
                  }}
                  formatter={(value: unknown) => [`${Number(value).toLocaleString()} ${metricConfig.unit}`, metricConfig.label]}
                />
                <ReferenceLine
                  y={metricConfig.goal}
                  stroke="#94a3b8"
                  strokeDasharray="4 4"
                  label={{ value: metricConfig.goalLabel, position: 'insideTopRight', fill: '#64748b', fontSize: 11 }}
                />
                <Area
                  type="monotone"
                  dataKey={activeMetric}
                  stroke={metricConfig.color}
                  strokeWidth={2.5}
                  fill={`url(#grad_${activeMetric})`}
                  dot={{ r: 3, fill: metricConfig.color, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: metricConfig.color, stroke: '#ffffff', strokeWidth: 2 }}
                  connectNulls
                />
              </AreaChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
