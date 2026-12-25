import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  Activity,
  Bell,
  Droplets,
  Dumbbell,
  LayoutDashboard,
  LogIn,
  LogOut,
  Plus,
  TrendingUp,
  X,
} from 'lucide-react';
import { HydrationView } from './components/HydrationView';
import { LogWorkoutModal } from './components/LogWorkoutModal';
import { OverviewView } from './components/OverviewView';
import { ProgressView } from './components/ProgressView';
import { RemindersView } from './components/RemindersView';
import { WorkoutsView } from './components/WorkoutsView';
import { getTodayPlan } from './data/plans';
import {
  createDefaultPreferences,
  createSampleAlerts,
  createSampleDailyCheck,
  createSampleHydration,
  createSampleMetrics,
  createSampleWorkouts,
} from './data/sampleData';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testConnection,
} from './lib/firebase';
import {
  assessHydration,
  formatDateISO,
  formatTimeHHMM,
  generateId,
  getDaysAgoISO,
  getWorkoutCountdown,
  playAlertChime,
  sendBrowserNotification,
} from './lib/fitnessUtils';
import {
  AlertEvent,
  AlertStatus,
  AlertType,
  AppTab,
  BodyMetric,
  DailyPlanCheck,
  DrinkType,
  ExperienceLevel,
  GoalType,
  HydrationLog,
  UserPreferences,
  WorkoutLog,
} from './types';

const LOCAL_STORAGE_KEY = 'fitness_alert_guest_v1';

interface GuestSnapshot {
  preferences: UserPreferences;
  workouts: WorkoutLog[];
  hydration: HydrationLog[];
  metrics: BodyMetric[];
  dailyCheck: DailyPlanCheck;
  alerts: AlertEvent[];
}

function loadGuestData(): GuestSnapshot {
  const todayPlan = getTodayPlan('lose_weight', 'intermediate');
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GuestSnapshot>;
      if (parsed.preferences && Array.isArray(parsed.workouts)) {
        return {
          preferences: parsed.preferences,
          workouts: parsed.workouts,
          hydration: parsed.hydration || [],
          metrics: parsed.metrics || [],
          dailyCheck: parsed.dailyCheck || createSampleDailyCheck('guest', todayPlan.planKey),
          alerts: parsed.alerts || [],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    preferences: createDefaultPreferences('guest', 'Preview Mode'),
    workouts: createSampleWorkouts('guest'),
    hydration: createSampleHydration('guest'),
    metrics: createSampleMetrics('guest'),
    dailyCheck: createSampleDailyCheck('guest', todayPlan.planKey),
    alerts: createSampleAlerts('guest'),
  };
}

interface ToastBanner {
  id: string;
  type: AlertType;
  title: string;
  message: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('overview');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [dataLoading, setDataLoading] = useState(false);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [nowTick, setNowTick] = useState(() => new Date());
  const [toast, setToast] = useState<ToastBanner | null>(null);
  const [authError, setAuthError] = useState('');
  const [notificationPermission, setNotificationPermission] = useState<string>(() =>
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'unsupported'
  );

  const initialGuest = useMemo(() => loadGuestData(), []);
  const [preferences, setPreferences] = useState<UserPreferences>(initialGuest.preferences);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>(initialGuest.workouts);
  const [hydration, setHydration] = useState<HydrationLog[]>(initialGuest.hydration);
  const [metrics, setMetrics] = useState<BodyMetric[]>(initialGuest.metrics);
  const [dailyCheck, setDailyCheck] = useState<DailyPlanCheck>(initialGuest.dailyCheck);
  const [alerts, setAlerts] = useState<AlertEvent[]>(initialGuest.alerts);

  const lastAutoWorkoutAlertDateRef = useRef<string>('');
  const lastAutoHydrationAlertTsRef = useRef<number>(Date.now());

  // 1. Test Firestore connectivity once on boot
  useEffect(() => {
    void testConnection();
  }, []);

  // 2. Live 30s clock tick for countdowns & alerts
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // 3. Persist guest state to localStorage while signed out
  useEffect(() => {
    if (!authReady || user) return;
    try {
      const payload: GuestSnapshot = {
        preferences,
        workouts,
        hydration,
        metrics,
        dailyCheck,
        alerts,
      };
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota errors
    }
  }, [authReady, user, preferences, workouts, hydration, metrics, dailyCheck, alerts]);

  // 4. Listen to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // 5. Load user's Firestore data once authenticated (bounded getDocs, zero auto-seeding)
  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      const g = loadGuestData();
      setPreferences(g.preferences);
      setWorkouts(g.workouts);
      setHydration(g.hydration);
      setMetrics(g.metrics);
      setDailyCheck(g.dailyCheck);
      setAlerts(g.alerts);
      return;
    }

    let cancelled = false;
    const uid = user.uid;
    const today = formatDateISO(new Date());

    const loadUserData = async () => {
      setDataLoading(true);
      try {
        // Preferences doc
        const prefRef = doc(db, 'users', uid, 'settings', 'preferences');
        const prefSnap = await getDoc(prefRef).catch((err) => {
          handleFirestoreError(err, OperationType.GET, `users/${uid}/settings/preferences`);
        });

        let loadedPrefs: UserPreferences;
        if (prefSnap && prefSnap.exists()) {
          const data = prefSnap.data();
          loadedPrefs = {
            ownerId: uid,
            displayName: String(data.displayName || user.displayName || 'Athlete'),
            goalType: (data.goalType || 'lose_weight') as GoalType,
            experienceLevel: (data.experienceLevel || 'intermediate') as ExperienceLevel,
            dailyCalorieGoal: Number(data.dailyCalorieGoal || 500),
            dailyWaterGoalMl: Number(data.dailyWaterGoalMl || 2500),
            weeklyWorkoutGoal: Number(data.weeklyWorkoutGoal || 5),
            targetWeightKg: Number(data.targetWeightKg || 70),
            weightUnit: data.weightUnit === 'lbs' ? 'lbs' : 'kg',
            waterUnit: data.waterUnit === 'oz' ? 'oz' : 'ml',
            workoutReminderEnabled: Boolean(data.workoutReminderEnabled),
            workoutReminderTime: String(data.workoutReminderTime || '18:00'),
            workoutReminderDays: Array.isArray(data.workoutReminderDays) ? data.workoutReminderDays : [1, 2, 3, 4, 5],
            workoutReminderLabel: String(data.workoutReminderLabel || 'Evening training session'),
            hydrationReminderEnabled: Boolean(data.hydrationReminderEnabled),
            hydrationIntervalMin: Number(data.hydrationIntervalMin || 60),
            hydrationWakeTime: String(data.hydrationWakeTime || '07:30'),
            hydrationSleepTime: String(data.hydrationSleepTime || '22:30'),
            soundAlertsEnabled: Boolean(data.soundAlertsEnabled),
            browserNotificationsEnabled: Boolean(data.browserNotificationsEnabled),
            sampleSeeded: Boolean(data.sampleSeeded),
          };
        } else {
          loadedPrefs = createDefaultPreferences(uid, (user.displayName || 'Athlete').slice(0, 80));
          await setDoc(prefRef, {
            ...loadedPrefs,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}/settings/preferences`);
          });
        }

        // Bounded collection reads (always filtered by ownerId)
        const [wSnap, hSnap, mSnap, aSnap, dcSnap] = await Promise.all([
          getDocs(
            query(collection(db, 'users', uid, 'workouts'), where('ownerId', '==', uid), limit(100))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/workouts`)),
          getDocs(
            query(collection(db, 'users', uid, 'hydration'), where('ownerId', '==', uid), limit(150))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/hydration`)),
          getDocs(
            query(collection(db, 'users', uid, 'metrics'), where('ownerId', '==', uid), limit(60))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/metrics`)),
          getDocs(
            query(collection(db, 'users', uid, 'alerts'), where('ownerId', '==', uid), limit(40))
          ).catch((err) => handleFirestoreError(err, OperationType.LIST, `users/${uid}/alerts`)),
          getDoc(doc(db, 'users', uid, 'dailyChecks', today)).catch((err) =>
            handleFirestoreError(err, OperationType.GET, `users/${uid}/dailyChecks/${today}`)
          ),
        ]);

        if (cancelled) return;

        setPreferences(loadedPrefs);
        setWorkouts(
          wSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              ownerId: uid,
              title: String(x.title || ''),
              category: x.category || 'strength',
              date: String(x.date || today),
              durationMin: Number(x.durationMin || 0),
              caloriesBurned: Number(x.caloriesBurned || 0),
              intensity: x.intensity || 'moderate',
              notes: String(x.notes || ''),
              exercisesCompleted: Array.isArray(x.exercisesCompleted) ? x.exercisesCompleted : [],
            };
          })
        );
        setHydration(
          hSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              ownerId: uid,
              date: String(x.date || today),
              timeLabel: String(x.timeLabel || '08:00'),
              amountMl: Number(x.amountMl || 250),
              drinkType: x.drinkType || 'water',
            };
          })
        );
        setMetrics(
          mSnap.docs.map((d) => {
            const x = d.data();
            return {
              id: d.id,
              ownerId: uid,
              date: String(x.date || today),
              weightKg: Number(x.weightKg || 70),
              steps: Number(x.steps || 0),
              restingHr: Number(x.restingHr || 60),
              notes: String(x.notes || ''),
            };
          })
        );
        setAlerts(
          aSnap.docs.map((d) => {
            const x = d.data();
            const ts = x.createdAt?.toMillis ? x.createdAt.toMillis() : Date.now();
            return {
              id: d.id,
              ownerId: uid,
              type: x.type || 'workout',
              title: String(x.title || ''),
              message: String(x.message || ''),
              status: x.status || 'active',
              createdAtMs: ts,
            };
          })
        );

        const defaultPlan = getTodayPlan(loadedPrefs.goalType, loadedPrefs.experienceLevel);
        if (dcSnap.exists()) {
          const x = dcSnap.data();
          setDailyCheck({
            ownerId: uid,
            date: String(x.date || today),
            planKey: String(x.planKey || defaultPlan.planKey),
            completedIds: Array.isArray(x.completedIds) ? x.completedIds : [],
            loggedToWorkouts: Boolean(x.loggedToWorkouts),
          });
        } else {
          setDailyCheck(createSampleDailyCheck(uid, defaultPlan.planKey));
        }
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    };

    void loadUserData();
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Derived today metrics
  const todayISO = formatDateISO(nowTick);
  const todayCalories = useMemo(
    () =>
      workouts
        .filter((w) => w.date === todayISO)
        .reduce((sum, w) => sum + w.caloriesBurned, 0),
    [workouts, todayISO]
  );

  const todayIntakeMl = useMemo(
    () =>
      hydration
        .filter((h) => h.date === todayISO)
        .reduce((sum, h) => sum + h.amountMl, 0),
    [hydration, todayISO]
  );

  const weekWorkoutsCount = useMemo(() => {
    const cutoff = getDaysAgoISO(6);
    return workouts.filter((w) => w.date >= cutoff).length;
  }, [workouts]);

  const completedWorkoutToday = useMemo(
    () => workouts.some((w) => w.date === todayISO) || dailyCheck.loggedToWorkouts,
    [workouts, todayISO, dailyCheck.loggedToWorkouts]
  );

  const hydrationAssessment = useMemo(
    () =>
      assessHydration(
        todayIntakeMl,
        preferences.dailyWaterGoalMl,
        preferences.hydrationWakeTime,
        preferences.hydrationSleepTime,
        nowTick
      ),
    [todayIntakeMl, preferences.dailyWaterGoalMl, preferences.hydrationWakeTime, preferences.hydrationSleepTime, nowTick]
  );

  const workoutCountdown = useMemo(
    () =>
      getWorkoutCountdown(
        preferences.workoutReminderEnabled,
        preferences.workoutReminderTime,
        preferences.workoutReminderDays,
        completedWorkoutToday,
        nowTick
      ),
    [
      preferences.workoutReminderEnabled,
      preferences.workoutReminderTime,
      preferences.workoutReminderDays,
      completedWorkoutToday,
      nowTick,
    ]
  );

  const triggerToastAndPersist = useCallback(
    async (type: AlertType, title: string, message: string) => {
      const id = generateId('alert');
      const banner: ToastBanner = { id, type, title, message };
      setToast(banner);
      window.setTimeout(() => {
        setToast((cur) => (cur?.id === id ? null : cur));
      }, 6500);

      if (preferences.soundAlertsEnabled) {
        playAlertChime(type);
      }
      if (preferences.browserNotificationsEnabled) {
        sendBrowserNotification(title, message);
      }

      const ownerId = user?.uid || 'guest';
      const newAlert: AlertEvent = {
        id,
        ownerId,
        type,
        title: title.slice(0, 100),
        message: message.slice(0, 240),
        status: 'active',
        createdAtMs: Date.now(),
      };
      setAlerts((prev) => [newAlert, ...prev]);

      if (user) {
        try {
          await setDoc(doc(db, 'users', user.uid, 'alerts', id), {
            ownerId: user.uid,
            type,
            title: newAlert.title,
            message: newAlert.message,
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/alerts/${id}`);
        }
      }
    },
    [preferences.soundAlertsEnabled, preferences.browserNotificationsEnabled, user]
  );

  // Automatic workout & hydration interval checks (UI only, avoids Firestore spam)
  useEffect(() => {
    if (
      preferences.workoutReminderEnabled &&
      workoutCountdown.status === 'due_now' &&
      lastAutoWorkoutAlertDateRef.current !== todayISO
    ) {
      lastAutoWorkoutAlertDateRef.current = todayISO;
      const plan = getTodayPlan(preferences.goalType, preferences.experienceLevel);
      void triggerToastAndPersist(
        'workout',
        'Time to workout',
        `${preferences.workoutReminderLabel || 'Training reminder'} · Today’s plan: ${plan.title}.`
      );
    }

    if (
      preferences.hydrationReminderEnabled &&
      hydrationAssessment.level !== 'goal_met' &&
      Date.now() - lastAutoHydrationAlertTsRef.current >= preferences.hydrationIntervalMin * 60 * 1000
    ) {
      lastAutoHydrationAlertTsRef.current = Date.now();
      void triggerToastAndPersist(
        'hydration',
        'Hydration reminder',
        `Drink a glass of water (250 ml). ${hydrationAssessment.label}.`
      );
    }
  }, [
    nowTick,
    todayISO,
    preferences.workoutReminderEnabled,
    preferences.workoutReminderLabel,
    preferences.goalType,
    preferences.experienceLevel,
    preferences.hydrationReminderEnabled,
    preferences.hydrationIntervalMin,
    workoutCountdown.status,
    hydrationAssessment.level,
    hydrationAssessment.label,
    triggerToastAndPersist,
  ]);

  // Auth Handlers
  const handleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in was cancelled or failed.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  // Explicit user-triggered sample seeding (<= 10 docs total)
  const handleLoadSampleData = async () => {
    if (!user || sampleLoading) return;
    setSampleLoading(true);
    const uid = user.uid;
    try {
      const sampleW = createSampleWorkouts(uid).slice(0, 5);
      const sampleH = createSampleHydration(uid).slice(0, 3);
      const sampleM = createSampleMetrics(uid).slice(0, 2);

      const batch = writeBatch(db);
      sampleW.forEach(({ id, ...rest }) => {
        batch.set(doc(db, 'users', uid, 'workouts', id), {
          ...rest,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      });
      sampleH.forEach(({ id, ...rest }) => {
        batch.set(doc(db, 'users', uid, 'hydration', id), {
          ...rest,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      });
      sampleM.forEach(({ id, ...rest }) => {
        batch.set(doc(db, 'users', uid, 'metrics', id), {
          ...rest,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      });
      batch.update(doc(db, 'users', uid, 'settings', 'preferences'), {
        sampleSeeded: true,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();

      setWorkouts(sampleW);
      setHydration(sampleH);
      setMetrics(sampleM);
      setPreferences((prev) => ({ ...prev, sampleSeeded: true }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
    } finally {
      setSampleLoading(false);
    }
  };

  // CRUD Handlers
  const handleUpdatePreferences = async (patch: Partial<UserPreferences>) => {
    const next = { ...preferences, ...patch };
    setPreferences(next);
    if (!user) return;
    try {
      const ref = doc(db, 'users', user.uid, 'settings', 'preferences');
      await updateDoc(ref, {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/settings/preferences`);
    }
  };

  const handleAddWorkout = async (entry: Omit<WorkoutLog, 'id' | 'ownerId'>) => {
    const id = generateId('wk');
    const ownerId = user?.uid || 'guest';
    const nextItem: WorkoutLog = { id, ownerId, ...entry };
    setWorkouts((prev) => [nextItem, ...prev]);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'workouts', id), {
          ownerId: user.uid,
          title: nextItem.title,
          category: nextItem.category,
          date: nextItem.date,
          durationMin: nextItem.durationMin,
          caloriesBurned: nextItem.caloriesBurned,
          intensity: nextItem.intensity,
          notes: nextItem.notes,
          exercisesCompleted: nextItem.exercisesCompleted.slice(0, 20),
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/workouts/${id}`);
      }
    }

    const prevTodayCal = workouts
      .filter((w) => w.date === todayISO)
      .reduce((s, w) => s + w.caloriesBurned, 0);
    if (
      entry.date === todayISO &&
      prevTodayCal < preferences.dailyCalorieGoal &&
      prevTodayCal + entry.caloriesBurned >= preferences.dailyCalorieGoal
    ) {
      void triggerToastAndPersist(
        'goal',
        'Daily calorie goal reached',
        `You burned ${(prevTodayCal + entry.caloriesBurned).toLocaleString()} kcal today.`
      );
    }
  };

  const handleDeleteWorkout = async (id: string) => {
    setWorkouts((prev) => prev.filter((w) => w.id !== id));
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'workouts', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/workouts/${id}`);
    }
  };

  const handleAddDrink = async (amountMl: number, drinkType: DrinkType) => {
    const boundedMl = Math.min(3000, Math.max(10, Math.round(amountMl)));
    const id = generateId('hyd');
    const now = new Date();
    const date = formatDateISO(now);
    const timeLabel = formatTimeHHMM(now);
    const ownerId = user?.uid || 'guest';
    const nextItem: HydrationLog = { id, ownerId, date, timeLabel, amountMl: boundedMl, drinkType };

    lastAutoHydrationAlertTsRef.current = Date.now();
    setHydration((prev) => [nextItem, ...prev]);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'hydration', id), {
          ownerId: user.uid,
          date,
          timeLabel,
          amountMl: boundedMl,
          drinkType,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/hydration/${id}`);
      }
    }

    if (todayIntakeMl < preferences.dailyWaterGoalMl && todayIntakeMl + boundedMl >= preferences.dailyWaterGoalMl) {
      void triggerToastAndPersist(
        'goal',
        'Hydration goal met',
        `Great job! You reached ${preferences.dailyWaterGoalMl.toLocaleString()} ml today.`
      );
    }
  };

  const handleDeleteDrink = async (id: string) => {
    setHydration((prev) => prev.filter((h) => h.id !== id));
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'hydration', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/hydration/${id}`);
    }
  };

  const handleAddMetric = async (entry: Omit<BodyMetric, 'id' | 'ownerId'>) => {
    const id = generateId('met');
    const ownerId = user?.uid || 'guest';
    const nextItem: BodyMetric = { id, ownerId, ...entry };
    setMetrics((prev) => [nextItem, ...prev]);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'metrics', id), {
          ownerId: user.uid,
          date: nextItem.date,
          weightKg: nextItem.weightKg,
          steps: nextItem.steps,
          restingHr: nextItem.restingHr,
          notes: nextItem.notes,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/metrics/${id}`);
      }
    }
  };

  const handleDeleteMetric = async (id: string) => {
    setMetrics((prev) => prev.filter((m) => m.id !== id));
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'metrics', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${user.uid}/metrics/${id}`);
    }
  };

  const handleToggleExercise = async (exerciseId: string, planKey: string) => {
    const baseIds = dailyCheck.planKey === planKey && dailyCheck.date === todayISO ? dailyCheck.completedIds : [];
    const exists = baseIds.includes(exerciseId);
    const nextIds = exists ? baseIds.filter((x) => x !== exerciseId) : [...baseIds, exerciseId].slice(0, 25);

    const nextCheck: DailyPlanCheck = {
      ownerId: user?.uid || 'guest',
      date: todayISO,
      planKey,
      completedIds: nextIds,
      loggedToWorkouts: dailyCheck.planKey === planKey ? dailyCheck.loggedToWorkouts : false,
    };
    setDailyCheck(nextCheck);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'dailyChecks', todayISO), {
          ...nextCheck,
          ownerId: user.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/dailyChecks/${todayISO}`);
      }
    }
  };

  const handleCompletePlanWorkout = async (entry: Omit<WorkoutLog, 'id' | 'ownerId'>, planKey: string) => {
    await handleAddWorkout(entry);
    const nextCheck: DailyPlanCheck = {
      ownerId: user?.uid || 'guest',
      date: todayISO,
      planKey,
      completedIds: dailyCheck.completedIds,
      loggedToWorkouts: true,
    };
    setDailyCheck(nextCheck);

    if (user) {
      try {
        await setDoc(doc(db, 'users', user.uid, 'dailyChecks', todayISO), {
          ...nextCheck,
          ownerId: user.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}/dailyChecks/${todayISO}`);
      }
    }
  };

  const handleUpdateAlertStatus = async (id: string, status: AlertStatus) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, status } : a)));
    if (!user) return;
    try {
      await updateDoc(doc(db, 'users', user.uid, 'alerts', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}/alerts/${id}`);
    }
  };

  const handleRequestNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    const perm = await Notification.requestPermission();
    setNotificationPermission(perm);
    void handleUpdatePreferences({ browserNotificationsEnabled: perm === 'granted' });
  };

  const navItems: { id: AppTab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'workouts', label: 'Workouts', icon: Dumbbell },
    { id: 'hydration', label: 'Hydration', icon: Droplets },
    { id: 'progress', label: 'Progress', icon: TrendingUp },
    { id: 'reminders', label: 'Reminders', icon: Bell },
  ];

  const todayDisplay = nowTick.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const activeAlertsCount = alerts.filter((a) => a.status === 'active').length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-white border-r border-slate-200 sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-emerald-700 shrink-0" />
            <span className="font-display text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap">
              Fitness Alert
            </span>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1" aria-label="Primary navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.id === 'reminders' && activeAlertsCount > 0 && (
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      active ? 'text-emerald-300' : 'text-amber-700 font-semibold'
                    }`}
                  >
                    {activeAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100">
          {user ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-semibold text-slate-700 shrink-0">
                  {(user.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {user.displayName || 'Synced Account'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-slate-500 leading-snug">
                Viewing local preview. Sign in to sync workouts and alerts across devices.
              </p>
              <button
                type="button"
                onClick={handleSignIn}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign in with Google
              </button>
              {authError && <p className="text-[11px] text-red-600">{authError}</p>}
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Bar Contract: Single row, crisp spacing */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center gap-2 lg:hidden shrink-0">
              <Activity className="w-5 h-5 text-emerald-700" />
              <span className="font-display text-base font-semibold text-slate-900 whitespace-nowrap">
                Fitness Alert
              </span>
            </div>
            <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
              <span className="font-medium text-slate-900 capitalize whitespace-nowrap">{activeTab}</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="text-slate-500 whitespace-nowrap truncate">{todayDisplay}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {!user && (
              <button
                type="button"
                onClick={handleSignIn}
                className="lg:hidden px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setLogModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Workout
            </button>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-8 py-6 max-w-7xl w-full mx-auto">
          {dataLoading ? (
            <div className="space-y-6 animate-pulse">
              <div className="h-28 bg-white border border-slate-200 rounded-xl" />
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 h-80 bg-white border border-slate-200 rounded-xl" />
                <div className="lg:col-span-5 h-80 bg-white border border-slate-200 rounded-xl" />
              </div>
            </div>
          ) : activeTab === 'overview' ? (
            <OverviewView
              preferences={preferences}
              workouts={workouts}
              hydration={hydration}
              metrics={metrics}
              dailyCheck={dailyCheck}
              hydrationAssessment={hydrationAssessment}
              workoutCountdown={workoutCountdown}
              todayCalories={todayCalories}
              todayIntakeMl={todayIntakeMl}
              weekWorkoutsCount={weekWorkoutsCount}
              isSignedIn={Boolean(user)}
              onNavigate={setActiveTab}
              onAddDrink={(ml, type) => void handleAddDrink(ml, type)}
              onToggleExercise={(exId, pk) => void handleToggleExercise(exId, pk)}
              onOpenLogModal={() => setLogModalOpen(true)}
              onLoadSampleData={() => void handleLoadSampleData()}
              sampleLoading={sampleLoading}
            />
          ) : activeTab === 'workouts' ? (
            <WorkoutsView
              preferences={preferences}
              workouts={workouts}
              dailyCheck={dailyCheck}
              onUpdateGoal={(goalType, experienceLevel) =>
                void handleUpdatePreferences({ goalType, experienceLevel })
              }
              onToggleExercise={(exId, pk) => void handleToggleExercise(exId, pk)}
              onCompletePlanWorkout={(entry, pk) => void handleCompletePlanWorkout(entry, pk)}
              onDeleteWorkout={(id) => void handleDeleteWorkout(id)}
              onOpenLogModal={() => setLogModalOpen(true)}
            />
          ) : activeTab === 'hydration' ? (
            <HydrationView
              hydration={hydration}
              preferences={preferences}
              assessment={hydrationAssessment}
              todayIntakeMl={todayIntakeMl}
              onAddDrink={(ml, type) => void handleAddDrink(ml, type)}
              onDeleteDrink={(id) => void handleDeleteDrink(id)}
              onUpdateHydrationSettings={(patch) => void handleUpdatePreferences(patch)}
              onTestHydrationAlert={() =>
                void triggerToastAndPersist(
                  'hydration',
                  'Hydration alert',
                  `Time to drink water! Aim for ${preferences.dailyWaterGoalMl.toLocaleString()} ml today (${hydrationAssessment.label}).`
                )
              }
            />
          ) : activeTab === 'progress' ? (
            <ProgressView
              workouts={workouts}
              hydration={hydration}
              metrics={metrics}
              preferences={preferences}
              onAddMetric={(entry) => void handleAddMetric(entry)}
              onDeleteMetric={(id) => void handleDeleteMetric(id)}
              onUpdatePreferences={(patch) => void handleUpdatePreferences(patch)}
            />
          ) : (
            <RemindersView
              preferences={preferences}
              alerts={alerts}
              notificationPermission={notificationPermission}
              onUpdatePreferences={(patch) => void handleUpdatePreferences(patch)}
              onRequestNotifications={() => void handleRequestNotifications()}
              onTestAlert={(type) => {
                if (type === 'workout') {
                  const plan = getTodayPlan(preferences.goalType, preferences.experienceLevel);
                  void triggerToastAndPersist(
                    'workout',
                    'Time to workout',
                    `${preferences.workoutReminderLabel || 'Training reminder'} — Today: ${plan.title} (${plan.durationMin} min).`
                  );
                } else {
                  void triggerToastAndPersist(
                    'hydration',
                    'Hydration alert',
                    `Have 250 ml of water now to stay on track for your ${preferences.dailyWaterGoalMl.toLocaleString()} ml daily goal.`
                  );
                }
              }}
              onUpdateAlertStatus={(id, status) => void handleUpdateAlertStatus(id, status)}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (stays compact under 15% viewport height) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white border-t border-slate-200 grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors cursor-pointer ${
                active ? 'text-slate-900' : 'text-slate-500'
              }`}
            >
              <Icon className={`w-4 h-4 ${active ? 'text-emerald-700' : 'text-slate-400'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Log Workout Modal */}
      <LogWorkoutModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        onSave={(entry) => void handleAddWorkout(entry)}
      />

      {/* Active Toast Notification */}
      {toast && (
        <div
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 max-w-sm w-[calc(100vw-2rem)] bg-slate-900 text-white rounded-xl p-4 shadow-xl border border-slate-800 flex items-start gap-3"
          role="status"
          aria-live="polite"
        >
          <div
            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
              toast.type === 'hydration'
                ? 'bg-sky-500/20 text-sky-300'
                : toast.type === 'goal'
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'bg-amber-500/20 text-amber-300'
            }`}
          >
            {toast.type === 'hydration' ? (
              <Droplets className="w-4 h-4" />
            ) : (
              <Bell className="w-4 h-4" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold">{toast.title}</p>
            <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{toast.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
            aria-label="Close alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
