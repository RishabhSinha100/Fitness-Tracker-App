import firestore from '@react-native-firebase/firestore';

import { getTodayDateKey } from './dailyTrackFirestore';
import { getCurrentUser } from './auth';
import { getFirestoreErrorMessage } from './profileFirestore';

/** Per-user, per-day exercise completion logs. */
export const COMPLETED_EXERCISE_COLLECTION = 'CompletedExercise';

export const DEFAULT_EXERCISE_COUNT = 1;

/**
 * One doc per user + day + exercise: {uid}_{date}_{category}_{exerciseId}
 */
export function buildCompletedExerciseDocId(
  uid,
  dateKey,
  category,
  exerciseId,
) {
  return `${uid}_${dateKey}_${category}_${exerciseId}`;
}

function completedExerciseDocRef(uid, dateKey, category, exerciseId) {
  return firestore()
    .collection(COMPLETED_EXERCISE_COLLECTION)
    .doc(buildCompletedExerciseDocId(uid, dateKey, category, exerciseId));
}

export function buildCompletionKey(category, exerciseId) {
  return `${category}_${exerciseId}`;
}

function normalizeCount(value) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 1 ? n : DEFAULT_EXERCISE_COUNT;
}

/** kcal per 10‑min session × completion count (uses stored min/max from Firestore). */
export function estimateExerciseCaloriesBurned({
  caloriesMin = 0,
  caloriesMax = 0,
  count = DEFAULT_EXERCISE_COUNT,
}) {
  const min = Number(caloriesMin) || 0;
  const max = Number(caloriesMax) || 0;
  const avg =
    min > 0 && max > 0 ? (min + max) / 2 : Math.max(min, max);
  return Math.round(avg * normalizeCount(count));
}

/** Sum kcal burned today from CompletedExercise docs for the signed-in user. */
export async function loadTodayWorkoutCaloriesBurned(
  dateKey = getTodayDateKey(),
) {
  const user = getCurrentUser();
  if (!user?.uid) {
    return 0;
  }

  try {
    const snap = await firestore()
      .collection(COMPLETED_EXERCISE_COLLECTION)
      .where('userId', '==', user.uid)
      .where('dateKey', '==', dateKey)
      .get();

    let total = 0;
    snap.docs.forEach((doc) => {
      total += estimateExerciseCaloriesBurned(doc.data() ?? {});
    });
    return total;
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/**
 * @returns {{ completedKeys: Set<string>, countsByKey: Record<string, number> }}
 */
export async function loadTodayCompletedExercises(
  dateKey = getTodayDateKey(),
) {
  const user = getCurrentUser();
  if (!user?.uid) {
    return { completedKeys: new Set(), countsByKey: {} };
  }

  try {
    const snap = await firestore()
      .collection(COMPLETED_EXERCISE_COLLECTION)
      .where('userId', '==', user.uid)
      .where('dateKey', '==', dateKey)
      .get();

    const completedKeys = new Set();
    const countsByKey = {};

    snap.docs.forEach((doc) => {
      const data = doc.data() ?? {};
      const category = data.category ?? '';
      const exerciseId = data.exerciseId ?? '';
      if (!category || !exerciseId) {
        return;
      }

      const key = buildCompletionKey(category, exerciseId);
      completedKeys.add(key);
      countsByKey[key] = normalizeCount(data.count);
    });

    return { completedKeys, countsByKey };
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/** @deprecated Use loadTodayCompletedExercises */
export async function loadTodayCompletedExerciseKeys(dateKey) {
  const { completedKeys } = await loadTodayCompletedExercises(dateKey);
  return completedKeys;
}

function buildCompletionPayload(exercise, dateKey, count) {
  const user = getCurrentUser();
  const {
    category,
    id: exerciseId,
    name,
    target,
    difficulty,
    caloriesMin,
    caloriesMax,
  } = exercise;

  return {
    userId: user.uid,
    dateKey,
    exerciseId,
    exerciseName: name ?? '',
    category,
    target: target ?? '',
    difficulty: difficulty ?? '',
    caloriesMin: caloriesMin ?? 0,
    caloriesMax: caloriesMax ?? 0,
    count: normalizeCount(count),
    completedAt: firestore.FieldValue.serverTimestamp(),
  };
}

/**
 * Mark exercise completed for today (creates Firestore doc).
 */
export async function markExerciseCompletedToday(
  exercise,
  count = DEFAULT_EXERCISE_COUNT,
  dateKey = getTodayDateKey(),
) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to track completed exercises.');
  }

  const { category, id: exerciseId } = exercise;
  if (!category || !exerciseId) {
    throw new Error('Invalid exercise.');
  }

  const payload = buildCompletionPayload(exercise, dateKey, count);

  try {
    await completedExerciseDocRef(
      user.uid,
      dateKey,
      category,
      exerciseId,
    ).set(payload);
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  return payload;
}

/**
 * Update sets/reps count for an already completed exercise today.
 */
export async function updateCompletedExerciseCount(
  exercise,
  count,
  dateKey = getTodayDateKey(),
) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to track completed exercises.');
  }

  const { category, id: exerciseId } = exercise;
  if (!category || !exerciseId) {
    throw new Error('Invalid exercise.');
  }

  const nextCount = normalizeCount(count);

  try {
    await completedExerciseDocRef(
      user.uid,
      dateKey,
      category,
      exerciseId,
    ).update({
      count: nextCount,
      updatedAt: firestore.FieldValue.serverTimestamp(),
    });
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  return nextCount;
}

/**
 * Remove today's completion for this exercise.
 */
export async function unmarkExerciseCompletedToday(
  exercise,
  dateKey = getTodayDateKey(),
) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to track completed exercises.');
  }

  const { category, id: exerciseId } = exercise;
  if (!category || !exerciseId) {
    throw new Error('Invalid exercise.');
  }

  try {
    await completedExerciseDocRef(
      user.uid,
      dateKey,
      category,
      exerciseId,
    ).delete();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/**
 * Toggle completed state for today. Returns new completed flag.
 */
export async function toggleExerciseCompletedToday(
  exercise,
  isCurrentlyCompleted,
  count = DEFAULT_EXERCISE_COUNT,
  dateKey = getTodayDateKey(),
) {
  if (isCurrentlyCompleted) {
    await unmarkExerciseCompletedToday(exercise, dateKey);
    return false;
  }

  await markExerciseCompletedToday(exercise, count, dateKey);
  return true;
}
