import firestore from '@react-native-firebase/firestore';

import { getCurrentUser } from './auth';
import { getFirestoreErrorMessage } from './profileFirestore';

/** Top-level collection (matches Firebase console name). */
export const EXERCISE_COLLECTION = 'Exercise';

export const EXERCISE_ITEMS_SUBCOLLECTION = 'items';

/** Category tabs in Training — must match Firestore `Exercise/{category}` doc ids. */
export const EXERCISE_CATEGORIES = ['Strength', 'Cardio', 'Yoga', 'HIIT'];

const CATEGORY_DOC_IDS = EXERCISE_CATEGORIES;

function categoryItemsRef(category) {
  return firestore()
    .collection(EXERCISE_COLLECTION)
    .doc(category)
    .collection(EXERCISE_ITEMS_SUBCOLLECTION);
}

function mapDocToExercise(category, doc) {
  const data = doc.data() ?? {};
  return {
    id: doc.id,
    category: data.category ?? category,
    name: data.name ?? '',
    target: data.target ?? '',
    difficulty: data.difficulty ?? '',
    caloriesMin: data.caloriesMin ?? 0,
    caloriesMax: data.caloriesMax ?? 0,
    order: data.order ?? 0,
  };
}

function requireSignedInUser() {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to view exercises.');
  }
  return user;
}

/**
 * @param {string} category Strength | Cardio | Yoga | HIIT
 */
export async function loadExercisesByCategory(category) {
  requireSignedInUser();

  try {
    const snap = await categoryItemsRef(category)
      .orderBy('order', 'asc')
      .get();

    return snap.docs.map((doc) => mapDocToExercise(category, doc));
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

export async function loadAllExercises() {
  requireSignedInUser();

  try {
    const results = await Promise.all(
      CATEGORY_DOC_IDS.map(async (category) =>
        loadExercisesByCategory(category),
      ),
    );
    return results.flat();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/** Loads exercises for the Training tab from Firestore only. */
export async function loadExercisesForTraining() {
  return loadAllExercises();
}
