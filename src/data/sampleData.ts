import { formatDateISO, getDaysAgoISO } from '../lib/fitnessUtils';
import {
  AlertEvent,
  BodyMetric,
  DailyPlanCheck,
  HydrationLog,
  UserPreferences,
  WorkoutLog,
} from '../types';

export function createDefaultPreferences(ownerId: string, displayName = 'Athlete'): UserPreferences {
  return {
    ownerId,
    displayName,
    goalType: 'lose_weight',
    experienceLevel: 'intermediate',
    dailyCalorieGoal: 500,
    dailyWaterGoalMl: 2500,
    weeklyWorkoutGoal: 5,
    targetWeightKg: 70,
    weightUnit: 'kg',
    waterUnit: 'ml',
    workoutReminderEnabled: true,
    workoutReminderTime: '18:00',
    workoutReminderDays: [1, 2, 3, 4, 5, 6],
    workoutReminderLabel: 'Evening training session',
    hydrationReminderEnabled: true,
    hydrationIntervalMin: 60,
    hydrationWakeTime: '07:30',
    hydrationSleepTime: '22:30',
    soundAlertsEnabled: true,
    browserNotificationsEnabled: false,
    sampleSeeded: false,
  };
}

export function createSampleWorkouts(ownerId: string): WorkoutLog[] {
  return [
    {
      id: 'sample_w1',
      ownerId,
      title: 'Upper Body Strength',
      category: 'strength',
      date: getDaysAgoISO(0),
      durationMin: 28,
      caloriesBurned: 245,
      intensity: 'moderate',
      notes: 'Focused on clean tempo during floor press and overhead presses.',
      exercisesCompleted: ['Dumbbell Floor Press', 'Standing Overhead Press', 'Incline Push-Ups'],
    },
    {
      id: 'sample_w2',
      ownerId,
      title: 'Morning Waterfront Run',
      category: 'cardio',
      date: getDaysAgoISO(1),
      durationMin: 36,
      caloriesBurned: 420,
      intensity: 'high',
      notes: 'Even splits through 5 km, felt energetic.',
      exercisesCompleted: ['Warm-Up Jog', 'Steady Tempo Run', 'Cooldown'],
    },
    {
      id: 'sample_w3',
      ownerId,
      title: 'Lower Body Power',
      category: 'strength',
      date: getDaysAgoISO(2),
      durationMin: 42,
      caloriesBurned: 365,
      intensity: 'moderate',
      notes: 'Increased goblet squat volume cleanly.',
      exercisesCompleted: ['Goblet Squats', 'Romanian Deadlifts', 'Reverse Lunges', 'Glute Bridge Hold'],
    },
    {
      id: 'sample_w4',
      ownerId,
      title: 'Core & Brisk Walk',
      category: 'walk',
      date: getDaysAgoISO(3),
      durationMin: 45,
      caloriesBurned: 280,
      intensity: 'low',
      notes: 'Active recovery lunch walk plus plank work.',
      exercisesCompleted: ['Brisk Outdoor Walk', 'Forearm Plank', 'Dead Bug'],
    },
    {
      id: 'sample_w5',
      ownerId,
      title: 'Metabolic HIIT Intervals',
      category: 'hiit',
      date: getDaysAgoISO(4),
      durationMin: 32,
      caloriesBurned: 460,
      intensity: 'high',
      notes: 'Strong output across all four conditioning rounds.',
      exercisesCompleted: ['Swings', 'Mountain Climbers', 'Squat Jumps', 'Step-Back Burpees'],
    },
    {
      id: 'sample_w6',
      ownerId,
      title: 'Back & Posture Strength',
      category: 'strength',
      date: getDaysAgoISO(5),
      durationMin: 40,
      caloriesBurned: 340,
      intensity: 'moderate',
      notes: 'Solid grip during farmer carries.',
      exercisesCompleted: ['Single-Arm Row', 'Chest-Supported Row', 'Farmer Carry'],
    },
    {
      id: 'sample_w7',
      ownerId,
      title: 'Weekend Endurance Run',
      category: 'cardio',
      date: getDaysAgoISO(6),
      durationMin: 50,
      caloriesBurned: 515,
      intensity: 'moderate',
      notes: 'Relaxed zone 2 pacing in cool weather.',
      exercisesCompleted: ['Zone 2 Run', 'Walking Lunges', 'Full-Body Stretch'],
    },
  ];
}

export function createSampleHydration(ownerId: string): HydrationLog[] {
  const today = formatDateISO(new Date());
  return [
    { id: 'sample_h1', ownerId, date: today, timeLabel: '08:00', amountMl: 350, drinkType: 'water' },
    { id: 'sample_h2', ownerId, date: today, timeLabel: '10:15', amountMl: 300, drinkType: 'water' },
    { id: 'sample_h3', ownerId, date: today, timeLabel: '12:45', amountMl: 250, drinkType: 'infused' },
    { id: 'sample_h4', ownerId, date: today, timeLabel: '15:10', amountMl: 300, drinkType: 'electrolytes' },
    { id: 'sample_h5', ownerId, date: getDaysAgoISO(1), timeLabel: '20:00', amountMl: 2350, drinkType: 'water' },
    { id: 'sample_h6', ownerId, date: getDaysAgoISO(2), timeLabel: '20:00', amountMl: 2100, drinkType: 'water' },
    { id: 'sample_h7', ownerId, date: getDaysAgoISO(3), timeLabel: '20:00', amountMl: 2600, drinkType: 'water' },
    { id: 'sample_h8', ownerId, date: getDaysAgoISO(4), timeLabel: '20:00', amountMl: 1950, drinkType: 'water' },
    { id: 'sample_h9', ownerId, date: getDaysAgoISO(5), timeLabel: '20:00', amountMl: 2450, drinkType: 'water' },
    { id: 'sample_h10', ownerId, date: getDaysAgoISO(6), timeLabel: '20:00', amountMl: 2250, drinkType: 'water' },
  ];
}

export function createSampleMetrics(ownerId: string): BodyMetric[] {
  const entries = [
    { daysAgo: 0, weightKg: 72.4, steps: 7820, restingHr: 59, notes: 'Feeling rested and ready.' },
    { daysAgo: 1, weightKg: 72.6, steps: 10450, restingHr: 60, notes: 'Hit step goal after evening run.' },
    { daysAgo: 2, weightKg: 72.8, steps: 8190, restingHr: 61, notes: '' },
    { daysAgo: 3, weightKg: 72.9, steps: 9320, restingHr: 60, notes: '' },
    { daysAgo: 4, weightKg: 73.1, steps: 11200, restingHr: 62, notes: 'High intensity HIIT day.' },
    { daysAgo: 5, weightKg: 73.3, steps: 7640, restingHr: 60, notes: '' },
    { daysAgo: 6, weightKg: 73.5, steps: 12180, restingHr: 58, notes: 'Long Saturday walk.' },
    { daysAgo: 9, weightKg: 73.8, steps: 8400, restingHr: 61, notes: '' },
    { daysAgo: 12, weightKg: 74.1, steps: 7900, restingHr: 62, notes: '' },
    { daysAgo: 14, weightKg: 74.4, steps: 8800, restingHr: 62, notes: 'Baseline check-in.' },
  ];
  return entries.map((e, idx) => ({
    id: `sample_m${idx + 1}`,
    ownerId,
    date: getDaysAgoISO(e.daysAgo),
    weightKg: e.weightKg,
    steps: e.steps,
    restingHr: e.restingHr,
    notes: e.notes,
  }));
}

export function createSampleDailyCheck(ownerId: string, planKey: string): DailyPlanCheck {
  return {
    ownerId,
    date: formatDateISO(new Date()),
    planKey,
    completedIds: [],
    loggedToWorkouts: false,
  };
}

export function createSampleAlerts(ownerId: string): AlertEvent[] {
  const now = Date.now();
  return [
    {
      id: 'sample_a1',
      ownerId,
      type: 'hydration',
      title: 'Hydration check-in',
      message: 'Remember to drink 250 ml of water to stay on pace for your daily goal.',
      status: 'active',
      createdAtMs: now - 1000 * 60 * 35,
    },
    {
      id: 'sample_a2',
      ownerId,
      type: 'workout',
      title: 'Workout reminder scheduled',
      message: 'Evening training session alert set for 18:00.',
      status: 'completed',
      createdAtMs: now - 1000 * 60 * 60 * 24,
    },
  ];
}
