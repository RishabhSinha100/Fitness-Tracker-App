import firestore from '@react-native-firebase/firestore';
import { calculateMealCalorieTargets } from '../utils/fitnessCalculations';
import { getCurrentUser } from './auth';

/** Medical / fitness fields */
export const PROFILES_COLLECTION = 'userMedicalinfo';

/** Account fields: name, email, number */
export const USERS_COLLECTION = 'users';

function profileDocRef(uid) {
  return firestore().collection(PROFILES_COLLECTION).doc(uid);
}

function userAccountDocRef(uid) {
  return firestore().collection(USERS_COLLECTION).doc(uid);
}

export function buildUserAccountPayload({ name, email, number }) {
  const payload = {
    name: String(name ?? '').trim(),
    email: String(email ?? '').trim(),
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };

  const phone = String(number ?? '').trim();
  if (phone) {
    payload.number = phone;
  }

  return payload;
}

/**
 * Maps form + calculated plan to Firestore fields (matches your console schema).
 */
export function buildProfileFirestorePayload({
  gender,
  age,
  weightKg,
  heightCm,
  goalWeightKg,
  timelineMonths,
  plan,
}) {
  const meals = calculateMealCalorieTargets(plan.targetCalories);

  return {
    age,
    weightKg,
    heightCm,
    goalweightKg: goalWeightKg,
    timelineMonths,
    gender,
    bmi: plan.bmi,
    bmiStatus: plan.bmiInfo.label,
    dailyCalories: String(plan.targetCalories),
    protein: plan.macros.proteinG,
    fats: plan.macros.fatG,
    carbs: plan.macros.carbsG,
    fiber: plan.macros.fiberG,
    Breakfast: meals.breakfast,
    morning_snacks: meals.morningSnack,
    lunch: meals.lunch,
    evening_snack: meals.eveningSnack,
    Dinner: meals.dinner,
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };
}

export function getFirestoreErrorMessage(error) {
  const code = error?.code ?? '';

  if (code === 'firestore/permission-denied') {
    return (
      'Firestore permission denied. Sign in, then publish firestore.rules in ' +
      'Firebase Console (Firestore → Rules → Publish). Exercise data needs rules ' +
      'for Exercise/{category}/items. Or run: firebase deploy --only firestore:rules'
    );
  }
  if (code === 'firestore/unavailable') {
    return 'Firestore is unavailable. Check your internet connection.';
  }

  return error?.message || 'Could not save to Firestore.';
}

export async function saveUserAccountToFirestore({ name, number }) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to save your profile.');
  }

  const payload = buildUserAccountPayload({
    name,
    email: user.email || '',
    number,
  });

  try {
    await userAccountDocRef(user.uid).set(payload, { merge: true });
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  return payload;
}

/** Upsert users/{uid} on login (email from Auth; name/phone if set on Auth). */
export async function saveUserAccountOnLogin(authUser) {
  if (!authUser?.uid) {
    return null;
  }

  const payload = buildUserAccountPayload({
    name: authUser.displayName || '',
    email: authUser.email || '',
    number: authUser.phoneNumber || '',
  });

  try {
    await userAccountDocRef(authUser.uid).set(payload, { merge: true });
    return payload;
  } catch (error) {
    console.log('users collection save on login:', error?.code, error?.message);
    return null;
  }
}

export async function loadUserAccountFromFirestore() {
  const user = getCurrentUser();
  if (!user?.uid) {
    return null;
  }

  let snap;
  try {
    snap = await userAccountDocRef(user.uid).get();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  if (!snap.exists) {
    return {
      name: user.displayName || '',
      email: user.email || '',
      number: user.phoneNumber || '',
    };
  }

  const data = snap.data();
  return {
    name: data.name || user.displayName || '',
    email: data.email || user.email || '',
    number: data.number || user.phoneNumber || '',
  };
}

export async function saveUserProfileToFirestore(profile) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to save your profile.');
  }

  const medicalPayload = buildProfileFirestorePayload(profile);
  const accountPayload = buildUserAccountPayload({
    name: user.displayName || '',
    email: user.email || '',
  });

  try {
    await Promise.all([
      profileDocRef(user.uid).set(medicalPayload, { merge: true }),
      userAccountDocRef(user.uid).set(accountPayload, { merge: true }),
    ]);
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  return {
    uid: user.uid,
    ...medicalPayload,
    ...accountPayload,
  };
}

export async function loadUserProfileFromFirestore() {
  const user = getCurrentUser();
  if (!user?.uid) {
    return null;
  }

  let snap;
  try {
    snap = await profileDocRef(user.uid).get();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  if (!snap.exists) {
    return null;
  }

  const data = snap.data();
  const dailyCalories = toNumberOrNull(data.dailyCalories);

  return {
    gender: data.gender || 'Male',
    age: toNumberOrNull(data.age),
    weightKg: toNumberOrNull(data.weightKg),
    heightCm: toNumberOrNull(data.heightCm),
    goalWeightKg: parseGoalWeightKgFromMedicalData(data),
    timelineMonths: toNumberOrNull(data.timelineMonths),
    dailyCalories,
    macroTargets: parseMacroTargetsFromFirestore(data),
    mealCalorieTargets: parseMealCalorieTargetsFromFirestore(
      data,
      dailyCalories,
    ),
    hasSavedPlan: hasCalculatedFields(data),
  };
}

function parseMealCalorieTargetsFromFirestore(data, dailyCalories) {
  const breakfast = toNumberOrNull(data.Breakfast ?? data.breakfast);
  const morningSnack = toNumberOrNull(
    data.morning_snacks ?? data.morning_snack ?? data.morningSnack,
  );
  const lunch = toNumberOrNull(data.lunch ?? data.Lunch);
  const eveningSnack = toNumberOrNull(
    data.evening_snack ?? data.evening_snacks ?? data.eveningSnack,
  );
  const dinner = toNumberOrNull(data.Dinner ?? data.dinner);

  if (
    breakfast != null &&
    morningSnack != null &&
    lunch != null &&
    eveningSnack != null &&
    dinner != null
  ) {
    return { breakfast, morningSnack, lunch, eveningSnack, dinner };
  }

  if (dailyCalories != null) {
    return calculateMealCalorieTargets(dailyCalories);
  }

  return null;
}

function parseMacroTargetsFromFirestore(data) {
  const proteinG = toNumberOrNull(data.protein ?? data.proteinG);
  const fatG = toNumberOrNull(data.fats ?? data.fatG ?? data.fat);
  const carbsG = toNumberOrNull(data.carbs ?? data.carbsG);
  const fiberG = toNumberOrNull(data.fiber ?? data.fiberG);

  if (proteinG == null || fatG == null || carbsG == null || fiberG == null) {
    return null;
  }

  return { proteinG, fatG, carbsG, fiberG };
}

function toNumberOrNull(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) {
    return null;
  }
  return n;
}

/** goalweightKg field on userMedicalinfo/{uid} (and common variants). */
export function parseGoalWeightKgFromMedicalData(data) {
  if (!data) {
    return null;
  }
  const raw =
    data.goalweightKg ??
    data.goalWeightKg ??
    data.GoalWeightKg ??
    data.goal_weight_kg;
  return toNumberOrNull(raw);
}

/** Reads goal weight from userMedicalinfo/{signedInUid}. */
export async function loadGoalWeightKgFromFirestore() {
  const user = getCurrentUser();
  if (!user?.uid) {
    return null;
  }

  let snap;
  try {
    snap = await profileDocRef(user.uid).get();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  if (!snap.exists) {
    return null;
  }

  return parseGoalWeightKgFromMedicalData(snap.data());
}

function hasCalculatedFields(data) {
  return (
    Number(data.bmi) > 0 &&
    Boolean(data.bmiStatus) &&
    Boolean(data.dailyCalories)
  );
}
