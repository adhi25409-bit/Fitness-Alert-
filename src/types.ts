export type GoalType = 'lose_weight' | 'build_muscle' | 'improve_endurance' | 'stay_active';
export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type WorkoutCategory = 'strength' | 'cardio' | 'hiit' | 'mobility' | 'walk' | 'core';
export type IntensityLevel = 'low' | 'moderate' | 'high';
export type DrinkType = 'water' | 'electrolytes' | 'tea' | 'infused';
export type AlertType = 'workout' | 'hydration' | 'goal';
export type AlertStatus = 'active' | 'dismissed' | 'completed' | 'snoozed';
export type AppTab = 'overview' | 'workouts' | 'hydration' | 'progress' | 'reminders';

export interface UserPreferences {
  ownerId: string;
  displayName: string;
  goalType: GoalType;
  experienceLevel: ExperienceLevel;
  dailyCalorieGoal: number;
  dailyWaterGoalMl: number;
  weeklyWorkoutGoal: number;
  targetWeightKg: number;
  weightUnit: 'kg' | 'lbs';
  waterUnit: 'ml' | 'oz';
  workoutReminderEnabled: boolean;
  workoutReminderTime: string;
  workoutReminderDays: number[];
  workoutReminderLabel: string;
  hydrationReminderEnabled: boolean;
  hydrationIntervalMin: number;
  hydrationWakeTime: string;
  hydrationSleepTime: string;
  soundAlertsEnabled: boolean;
  browserNotificationsEnabled: boolean;
  sampleSeeded: boolean;
}

export interface WorkoutLog {
  id: string;
  ownerId: string;
  title: string;
  category: WorkoutCategory;
  date: string;
  durationMin: number;
  caloriesBurned: number;
  intensity: IntensityLevel;
  notes: string;
  exercisesCompleted: string[];
}

export interface HydrationLog {
  id: string;
  ownerId: string;
  date: string;
  timeLabel: string;
  amountMl: number;
  drinkType: DrinkType;
}

export interface BodyMetric {
  id: string;
  ownerId: string;
  date: string;
  weightKg: number;
  steps: number;
  restingHr: number;
  notes: string;
}

export interface DailyPlanCheck {
  ownerId: string;
  date: string;
  planKey: string;
  completedIds: string[];
  loggedToWorkouts: boolean;
}

export interface AlertEvent {
  id: string;
  ownerId: string;
  type: AlertType;
  title: string;
  message: string;
  status: AlertStatus;
  createdAtMs: number;
}

export interface ExerciseItem {
  id: string;
  name: string;
  target: string;
  sets: string;
  restSec: number;
  estCalories: number;
  tip: string;
}

export interface DailyWorkoutPlan {
  dayIndex: number;
  dayName: string;
  shortDay: string;
  planKey: string;
  title: string;
  focus: string;
  category: WorkoutCategory;
  intensity: IntensityLevel;
  durationMin: number;
  estCalories: number;
  imageUrl: string;
  exercises: ExerciseItem[];
}
