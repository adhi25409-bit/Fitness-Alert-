import { DailyWorkoutPlan, ExperienceLevel, GoalType } from '../types';

export const FITNESS_IMAGES = {
  strength: '/src/assets/images/hero_strength_workout_1798185274474.jpg',
  cardio: '/src/assets/images/workout_cardio_run_1798185274018.jpg',
  mobility: '/src/assets/images/workout_mobility_stretch_1798185274998.jpg',
  hydration: '/src/assets/images/hydration_water_glass_1798185275956.jpg',
};

const BASE_WEEKLY_PLAN: DailyWorkoutPlan[] = [
  {
    dayIndex: 0,
    dayName: 'Sunday',
    shortDay: 'Sun',
    planKey: 'sun_mobility',
    title: 'Active Recovery & Mobility',
    focus: 'Hips, spine decompression, light walk',
    category: 'mobility',
    intensity: 'low',
    durationMin: 25,
    estCalories: 130,
    imageUrl: FITNESS_IMAGES.mobility,
    exercises: [
      { id: 'sun_1', name: 'Brisk Outdoor Walk', target: 'Cardio Base', sets: '15 min', restSec: 0, estCalories: 75, tip: 'Keep shoulders relaxed and maintain a steady conversational pace.' },
      { id: 'sun_2', name: 'Cat-Cow Spinal Flow', target: 'Thoracic Spine', sets: '2 × 10 reps', restSec: 20, estCalories: 15, tip: 'Sync each extension and flexion slowly with your breath.' },
      { id: 'sun_3', name: '90/90 Hip Switch', target: 'Hip Mobility', sets: '2 × 8 / side', restSec: 30, estCalories: 20, tip: 'Sit tall through your torso as you transition knees smoothly.' },
      { id: 'sun_4', name: 'Child’s Pose & Side Reach', target: 'Lower Back & Lats', sets: '2 × 45 sec', restSec: 15, estCalories: 20, tip: 'Walk hands left then right to open each side of the ribcage.' },
    ],
  },
  {
    dayIndex: 1,
    dayName: 'Monday',
    shortDay: 'Mon',
    planKey: 'mon_upper_push',
    title: 'Upper Body Strength',
    focus: 'Chest, shoulders, triceps & posture',
    category: 'strength',
    intensity: 'moderate',
    durationMin: 40,
    estCalories: 320,
    imageUrl: FITNESS_IMAGES.strength,
    exercises: [
      { id: 'mon_1', name: 'Dumbbell Floor Press', target: 'Chest & Triceps', sets: '3 × 10 reps', restSec: 60, estCalories: 85, tip: 'Lower elbows at a 45° angle until triceps lightly kiss the floor.' },
      { id: 'mon_2', name: 'Standing Overhead Press', target: 'Shoulders & Core', sets: '3 × 10 reps', restSec: 60, estCalories: 75, tip: 'Brace glutes and ribs down so your lower back stays neutral.' },
      { id: 'mon_3', name: 'Incline Push-Ups', target: 'Chest & Stabilizers', sets: '3 × 12 reps', restSec: 45, estCalories: 60, tip: 'Control the lowering phase for two full seconds.' },
      { id: 'mon_4', name: 'Bent-Over Lateral Raises', target: 'Rear Delts', sets: '3 × 12 reps', restSec: 45, estCalories: 50, tip: 'Lead with elbows and pause briefly at shoulder height.' },
      { id: 'mon_5', name: 'Overhead Tricep Extension', target: 'Triceps', sets: '2 × 12 reps', restSec: 45, estCalories: 50, tip: 'Keep elbows tucked close beside your ears throughout.' },
    ],
  },
  {
    dayIndex: 2,
    dayName: 'Tuesday',
    shortDay: 'Tue',
    planKey: 'tue_cardio_core',
    title: 'Cardio Run & Core Circuit',
    focus: 'Aerobic pace & deep trunk stability',
    category: 'cardio',
    intensity: 'high',
    durationMin: 35,
    estCalories: 390,
    imageUrl: FITNESS_IMAGES.cardio,
    exercises: [
      { id: 'tue_1', name: 'Warm-Up Jog', target: 'Full Body', sets: '5 min', restSec: 0, estCalories: 50, tip: 'Start easy to raise heart rate and loosen ankles.' },
      { id: 'tue_2', name: 'Steady Tempo Run', target: 'Aerobic Endurance', sets: '20 min', restSec: 60, estCalories: 230, tip: 'Maintain crisp posture and rhythmic breathing.' },
      { id: 'tue_3', name: 'Forearm Plank', target: 'Core Bracing', sets: '3 × 45 sec', restSec: 30, estCalories: 40, tip: 'Pull elbows gently toward toes to engage the abs.' },
      { id: 'tue_4', name: 'Dead Bug Alternating', target: 'Lower Core', sets: '3 × 10 / side', restSec: 30, estCalories: 35, tip: 'Keep your lower back pressed evenly against the mat.' },
      { id: 'tue_5', name: 'Calf & Hamstring Cooldown', target: 'Recovery', sets: '4 min', restSec: 0, estCalories: 35, tip: 'Hold each gentle stretch for at least 30 seconds.' },
    ],
  },
  {
    dayIndex: 3,
    dayName: 'Wednesday',
    shortDay: 'Wed',
    planKey: 'wed_lower_strength',
    title: 'Lower Body Power',
    focus: 'Quads, glutes, hamstrings & calves',
    category: 'strength',
    intensity: 'moderate',
    durationMin: 42,
    estCalories: 360,
    imageUrl: FITNESS_IMAGES.strength,
    exercises: [
      { id: 'wed_1', name: 'Goblet Squats', target: 'Quads & Glutes', sets: '4 × 10 reps', restSec: 75, estCalories: 105, tip: 'Drive knees softly out over toes while keeping heels grounded.' },
      { id: 'wed_2', name: 'Romanian Deadlifts', target: 'Hamstrings & Glutes', sets: '3 × 10 reps', restSec: 60, estCalories: 90, tip: 'Push hips straight back until you feel a hamstring stretch.' },
      { id: 'wed_3', name: 'Reverse Lunges', target: 'Single-Leg Balance', sets: '3 × 8 / leg', restSec: 60, estCalories: 75, tip: 'Step lightly backward and drive up through the front heel.' },
      { id: 'wed_4', name: 'Glute Bridge Hold', target: 'Posterior Chain', sets: '3 × 12 reps', restSec: 45, estCalories: 50, tip: 'Pause one second at top contraction without arching.' },
      { id: 'wed_5', name: 'Standing Calf Raises', target: 'Calves', sets: '3 × 15 reps', restSec: 30, estCalories: 40, tip: 'Use full range from deep heel drop to peak squeeze.' },
    ],
  },
  {
    dayIndex: 4,
    dayName: 'Thursday',
    shortDay: 'Thu',
    planKey: 'thu_hiit_conditioning',
    title: 'Metabolic Conditioning',
    focus: 'Fat burn intervals & full-body stamina',
    category: 'hiit',
    intensity: 'high',
    durationMin: 30,
    estCalories: 375,
    imageUrl: FITNESS_IMAGES.cardio,
    exercises: [
      { id: 'thu_1', name: 'Jumping Jacks & Arm Circles', target: 'Warm-Up', sets: '4 min', restSec: 20, estCalories: 35, tip: 'Keep knees soft and gradually increase shoulder sweep.' },
      { id: 'thu_2', name: 'Kettlebell / Dumbbell Swings', target: 'Hips & Conditioning', sets: '4 × 35 sec', restSec: 30, estCalories: 100, tip: 'Snap hips forward; arms act purely as ropes.' },
      { id: 'thu_3', name: 'Mountain Climbers', target: 'Core & Cardio', sets: '4 × 30 sec', restSec: 30, estCalories: 85, tip: 'Keep wrists stacked directly beneath shoulders.' },
      { id: 'thu_4', name: 'Bodyweight Squat Jumps', target: 'Explosive Legs', sets: '3 × 10 reps', restSec: 45, estCalories: 80, tip: 'Land softly through midfoot into the next quarter squat.' },
      { id: 'thu_5', name: 'Step-Back Burpees', target: 'Full Body', sets: '3 × 8 reps', restSec: 45, estCalories: 75, tip: 'Focus on crisp tempo rather than rushing form.' },
    ],
  },
  {
    dayIndex: 5,
    dayName: 'Friday',
    shortDay: 'Fri',
    planKey: 'fri_upper_pull',
    title: 'Back, Pull & Posture',
    focus: 'Upper back, biceps & core alignment',
    category: 'strength',
    intensity: 'moderate',
    durationMin: 38,
    estCalories: 305,
    imageUrl: FITNESS_IMAGES.strength,
    exercises: [
      { id: 'fri_1', name: 'Single-Arm Dumbbell Row', target: 'Lats & Rhomboids', sets: '3 × 10 / side', restSec: 60, estCalories: 85, tip: 'Draw elbow back toward hip pocket and pause at the top.' },
      { id: 'fri_2', name: 'Chest-Supported Rows', target: 'Mid-Back', sets: '3 × 12 reps', restSec: 60, estCalories: 75, tip: 'Squeeze shoulder blades gently together every rep.' },
      { id: 'fri_3', name: 'Hammer Curls', target: 'Biceps & Forearms', sets: '3 × 12 reps', restSec: 45, estCalories: 50, tip: 'Avoid swinging the torso; keep upper arms pinned.' },
      { id: 'fri_4', name: 'Farmer Carry', target: 'Grip & Core', sets: '3 × 40 sec', restSec: 45, estCalories: 55, tip: 'Walk tall with even strides and braced ribs.' },
      { id: 'fri_5', name: 'Face Pulls / Band Pull-Aparts', target: 'Posture', sets: '3 × 15 reps', restSec: 30, estCalories: 40, tip: 'Keep thumbs angled back to encourage external rotation.' },
    ],
  },
  {
    dayIndex: 6,
    dayName: 'Saturday',
    shortDay: 'Sat',
    planKey: 'sat_endurance',
    title: 'Weekend Endurance & Walk',
    focus: 'Low-impact stamina & sunlight reset',
    category: 'cardio',
    intensity: 'moderate',
    durationMin: 45,
    estCalories: 410,
    imageUrl: FITNESS_IMAGES.cardio,
    exercises: [
      { id: 'sat_1', name: 'Easy Mobility Primer', target: 'Joints', sets: '5 min', restSec: 0, estCalories: 30, tip: 'Loosen hips, ankles, and thoracic spine before starting.' },
      { id: 'sat_2', name: 'Zone 2 Run / Cycling / Brisk Hike', target: 'Heart Health', sets: '30 min', restSec: 0, estCalories: 310, tip: 'Aim for an effort where you can speak in full sentences.' },
      { id: 'sat_3', name: 'Walking Lunges', target: 'Legs & Glutes', sets: '2 × 10 / leg', restSec: 45, estCalories: 45, tip: 'Keep torso upright and take smooth, balanced steps.' },
      { id: 'sat_4', name: 'Full-Body Stretch', target: 'Cooldown', sets: '6 min', restSec: 0, estCalories: 25, tip: 'Breathe slowly through your nose as heart rate drops.' },
    ],
  },
];

export function getWeeklyPlans(goal: GoalType, level: ExperienceLevel): DailyWorkoutPlan[] {
  const calMult = goal === 'lose_weight' ? 1.12 : goal === 'improve_endurance' ? 1.08 : goal === 'build_muscle' ? 0.98 : 0.92;
  const levelMult = level === 'beginner' ? 0.85 : level === 'advanced' ? 1.18 : 1;
  const totalMult = calMult * levelMult;

  return BASE_WEEKLY_PLAN.map((plan) => {
    const adjustedDuration = Math.max(20, Math.round((plan.durationMin * (level === 'beginner' ? 0.85 : level === 'advanced' ? 1.15 : 1)) / 5) * 5);
    const adjustedExercises = plan.exercises.map((ex) => ({
      ...ex,
      estCalories: Math.max(15, Math.round(ex.estCalories * totalMult)),
    }));
    const estCalories = adjustedExercises.reduce((acc, ex) => acc + ex.estCalories, 0);
    return {
      ...plan,
      durationMin: adjustedDuration,
      estCalories,
      exercises: adjustedExercises,
    };
  });
}

export function getTodayPlan(goal: GoalType, level: ExperienceLevel, dayOverride?: number): DailyWorkoutPlan {
  const plans = getWeeklyPlans(goal, level);
  const idx = dayOverride !== undefined ? dayOverride : new Date().getDay();
  return plans[idx] || plans[0];
}

export const GOAL_LABELS: Record<GoalType, string> = {
  lose_weight: 'Fat Loss',
  build_muscle: 'Build Muscle',
  improve_endurance: 'Endurance',
  stay_active: 'Stay Active',
};

export const LEVEL_LABELS: Record<ExperienceLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};
