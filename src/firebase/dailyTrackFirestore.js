import firestore from '@react-native-firebase/firestore';
import { getFirestoreErrorMessage } from './profileFirestore';
import { getCurrentUser } from './auth';

export const DAILY_TRACK_COLLECTION = 'dailytrack';
export const FOOD_LOG_COLLECTION = 'foodlog';

/** Firestore field names on each dailytrack doc (match your schema). */
export const MEAL_EATEN_FIELD_BY_MEAL_ID = {
  breakfast: 'breakfastEaten',
  morning_snack: 'moringSnackEaten',
  lunch: 'lunchEaten',
  evening_snack: 'eveningsnackEaten',
  dinner: 'dinnerEaten',
};

export const EMPTY_MEAL_CALORIES_EATEN = {
  breakfast: 0,
  morningSnack: 0,
  lunch: 0,
  eveningSnack: 0,
  dinner: 0,
};

/** Daily water goal (glasses) — shown on Home tracker. */
export const DEFAULT_WATER_GLASS_GOAL = 10;

export function getTodayDateKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Local midnight for today — stored on foodlog.dateKey (Firestore timestamp). */
export function getTodayDateTimestamp() {
  const now = new Date();
  const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return firestore.Timestamp.fromDate(localMidnight);
}

/** One document per user per calendar day: dailytrack/{uid}_{YYYY-MM-DD} */
export function buildDailyTrackDocId(uid, dateKey = getTodayDateKey()) {
  return `${uid}_${dateKey}`;
}

function dailyTrackDocRef(uid, dateKey = getTodayDateKey()) {
  return firestore()
    .collection(DAILY_TRACK_COLLECTION)
    .doc(buildDailyTrackDocId(uid, dateKey));
}

function toNutrientNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function toGlassCount(value) {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

/** Glasses drunk today on dailytrack (field: waterdrink). */
export function parseWaterDrink(data) {
  if (!data) {
    return 0;
  }
  const raw = data.waterdrink ?? data.waterDrink ?? data.water_drink;
  return toGlassCount(raw);
}

export function formatWaterTrackerSubtitle(
  waterDrink,
  goal = DEFAULT_WATER_GLASS_GOAL,
) {
  const drunk = toGlassCount(waterDrink);
  const target = Math.max(1, Math.round(Number(goal) || DEFAULT_WATER_GLASS_GOAL));
  return `${drunk} of ${target} Glasses`;
}

/** 0–100 for IconProgressRing. */
export function waterDrinkProgressPercent(
  waterDrink,
  goal = DEFAULT_WATER_GLASS_GOAL,
) {
  const drunk = toGlassCount(waterDrink);
  const target = Number(goal) || DEFAULT_WATER_GLASS_GOAL;
  if (target <= 0 || drunk <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((drunk / target) * 100));
}

/** Map a foods/{id} document to numbers we increment on dailytrack. */
export function extractFoodNutrients(food) {
  if (!food) {
    return {
      calories: 0,
      protein: 0,
      carbs: 0,
      fats: 0,
      fiber: 0,
    };
  }

  return {
    calories: toNutrientNumber(food.calories),
    protein: toNutrientNumber(food.protein ?? food.proteinG),
    carbs: toNutrientNumber(food.carbs ?? food.carbsG ?? food.carbohydrates),
    fats: toNutrientNumber(food.fats ?? food.fat ?? food.fatG),
    fiber: toNutrientNumber(food.fiber ?? food.fiberG),
  };
}

function readMealCalories(data, fieldNames) {
  const source = data ?? {};
  for (const key of fieldNames) {
    if (source[key] != null) {
      return toNutrientNumber(source[key]);
    }
  }
  return 0;
}

function snapshotExists(snap) {
  if (snap == null) {
    return false;
  }
  if (typeof snap.exists === 'function') {
    return snap.exists();
  }
  return Boolean(snap.exists);
}

function parseMealCaloriesEaten(data) {
  const source = data ?? {};
  return {
    breakfast: readMealCalories(source, ['breakfastEaten']),
    morningSnack: readMealCalories(source, [
      'moringSnackEaten',
      'morningSnackEaten',
      'morning_snackEaten',
    ]),
    lunch: readMealCalories(source, ['lunchEaten']),
    eveningSnack: readMealCalories(source, [
      'eveningsnackEaten',
      'eveningSnackEaten',
      'evening_snackEaten',
    ]),
    dinner: readMealCalories(source, ['dinnerEaten']),
  };
}

export function getMealEatenFieldName(mealId) {
  if (!mealId) {
    return null;
  }
  return MEAL_EATEN_FIELD_BY_MEAL_ID[mealId] ?? null;
}

function resolveMealType(mealId) {
  if (!mealId) {
    return '';
  }
  return String(mealId);
}

function extractFoodQuantity(food) {
  const q = Number(food?.quantity ?? food?.servingQuantity ?? food?.qty ?? 1);
  return Number.isFinite(q) && q > 0 ? q : 1;
}

function buildFoodLogPayload(food, { userId, mealId, dateKey, dateTimestamp }) {
  const nutrients = extractFoodNutrients(food);
  return {
    userId,
    foodId: food?.id != null ? String(food.id) : '',
    foodName: String(food?.name ?? 'Food').trim() || 'Food',
    servingSize: String(food?.servingSize ?? food?.serving_size ?? '').trim(),
    mealType: resolveMealType(mealId),
    dateKey: dateTimestamp,
    date: dateKey,
    calories: Math.round(nutrients.calories),
    protein: nutrients.protein,
    carbs: nutrients.carbs,
    fat: nutrients.fats,
    fiber: nutrients.fiber,
    quantity: extractFoodQuantity(food),
    createdAt: firestore.FieldValue.serverTimestamp(),
  };
}

function parseFoodLogDoc(id, data) {
  return {
    id,
    userId: data.userId ?? '',
    foodId: data.foodId ?? '',
    foodName: String(data.foodName ?? 'Food'),
    servingSize: String(data.servingSize ?? data.serving_size ?? '').trim(),
    mealType: data.mealType ?? '',
    date: data.date ?? null,
    calories: toNutrientNumber(data.calories),
    protein: toNutrientNumber(data.protein),
    carbs: toNutrientNumber(data.carbs),
    fat: toNutrientNumber(data.fat ?? data.fats),
    fiber: toNutrientNumber(data.fiber),
    quantity: toNutrientNumber(data.quantity),
    createdAt: data.createdAt ?? null,
  };
}

export function groupFoodLogsByMealType(logs) {
  const grouped = {};
  for (const entry of logs ?? []) {
    const key = entry.mealType || 'other';
    if (!grouped[key]) {
      grouped[key] = [];
    }
    grouped[key].push(entry);
  }
  return grouped;
}

function resolveDateKey(data) {
  if (!data) {
    return null;
  }
  return data.date ?? data.dateKey ?? null;
}

function emptyDailyTrack(dateKey) {
  return {
    dateKey,
    caloriesEaten: 0,
    proteinEaten: 0,
    carbsEaten: 0,
    fatsEaten: 0,
    fiberEaten: 0,
    waterDrink: 0,
    mealCaloriesEaten: { ...EMPTY_MEAL_CALORIES_EATEN },
    consumedMacros: {
      proteinG: 0,
      fatG: 0,
      carbsG: 0,
      fiberG: 0,
    },
  };
}

function parseDailyTrackData(data) {
  const source =
    data != null && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const dateKey = resolveDateKey(source) ?? getTodayDateKey();
  const caloriesEaten = toNutrientNumber(source.caloriesEaten);
  const proteinEaten = toNutrientNumber(source.proteinEaten);
  const carbsEaten = toNutrientNumber(source.carbsEaten);
  const fatsEaten = toNutrientNumber(source.fatsEaten);
  const fiberEaten = toNutrientNumber(source.fiberEaten);

  return {
    dateKey,
    caloriesEaten,
    proteinEaten,
    carbsEaten,
    fatsEaten,
    fiberEaten,
    waterDrink: parseWaterDrink(source),
    mealCaloriesEaten: parseMealCaloriesEaten(source),
    consumedMacros: {
      proteinG: proteinEaten,
      fatG: fatsEaten,
      carbsG: carbsEaten,
      fiberG: fiberEaten,
    },
  };
}

function buildDailyTrackBaseFields(uid, dateKey) {
  return {
    userId: uid,
    date: dateKey,
    dateKey,
    updatedAt: firestore.FieldValue.serverTimestamp(),
  };
}

/** +1 glass on today's dailytrack doc (creates doc if needed). */
export async function addWaterDrinkGlass(dateKey = getTodayDateKey()) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to track water.');
  }

  const ref = dailyTrackDocRef(user.uid, dateKey);

  try {
    await ref.set(
      {
        ...buildDailyTrackBaseFields(user.uid, dateKey),
        waterdrink: firestore.FieldValue.increment(1),
      },
      { merge: true },
    );
    const snap = await ref.get();
    return parseWaterDrink(snap.data());
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/** −1 glass (not below 0). */
export async function removeWaterDrinkGlass(dateKey = getTodayDateKey()) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to track water.');
  }

  const ref = dailyTrackDocRef(user.uid, dateKey);

  try {
    await firestore().runTransaction(async (transaction) => {
      const snap = await transaction.get(ref);
      const current = snapshotExists(snap) ? parseWaterDrink(snap.data()) : 0;
      if (current <= 0) {
        return;
      }
      transaction.set(
        ref,
        {
          ...buildDailyTrackBaseFields(user.uid, dateKey),
          waterdrink: current - 1,
        },
        { merge: true },
      );
    });
    const snap = await ref.get();
    return snapshotExists(snap) ? parseWaterDrink(snap.data()) : 0;
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

function sumFoodNutrients(foods) {
  return foods.reduce(
    (totals, food) => {
      const n = extractFoodNutrients(food);
      return {
        calories: totals.calories + n.calories,
        protein: totals.protein + n.protein,
        carbs: totals.carbs + n.carbs,
        fats: totals.fats + n.fats,
        fiber: totals.fiber + n.fiber,
      };
    },
    { calories: 0, protein: 0, carbs: 0, fats: 0, fiber: 0 },
  );
}

/**
 * Adds foods to today's dailytrack doc. Creates a new document on the first
 * track of each calendar day (doc id: {uid}_{YYYY-MM-DD}).
 */
export async function addFoodsToDailyTrack(foods, { mealId } = {}) {
  const list = Array.isArray(foods) ? foods.filter(Boolean) : [];
  if (list.length === 0) {
    throw new Error('Select at least one food to track.');
  }

  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to track food.');
  }

  const nutrients = sumFoodNutrients(list);
  const lastFood = list[list.length - 1];
  const mealEatenField = getMealEatenFieldName(mealId);
  const dateKey = getTodayDateKey();
  const dateTimestamp = getTodayDateTimestamp();
  const ref = dailyTrackDocRef(user.uid, dateKey);

  const payload = {
    userId: user.uid,
    date: dateKey,
    dateKey,
    updatedAt: firestore.FieldValue.serverTimestamp(),
    caloriesEaten: firestore.FieldValue.increment(nutrients.calories),
    proteinEaten: firestore.FieldValue.increment(nutrients.protein),
    carbsEaten: firestore.FieldValue.increment(nutrients.carbs),
    fatsEaten: firestore.FieldValue.increment(nutrients.fats),
    fiberEaten: firestore.FieldValue.increment(nutrients.fiber),
  };

  if (mealId) {
    payload.lastMealId = mealId;
  }
  if (lastFood?.id) {
    payload.lastFoodId = lastFood.id;
  }
  if (lastFood?.name) {
    payload.lastFoodName = String(lastFood.name);
  }
  if (mealEatenField) {
    payload[mealEatenField] = firestore.FieldValue.increment(nutrients.calories);
  }

  try {
    const batch = firestore().batch();
    batch.set(ref, payload, { merge: true });

    const foodLogRef = firestore().collection(FOOD_LOG_COLLECTION);
    for (const food of list) {
      const logDoc = foodLogRef.doc();
      batch.set(
        logDoc,
        buildFoodLogPayload(food, {
          userId: user.uid,
          mealId,
          dateKey,
          dateTimestamp,
        }),
      );
    }

    await batch.commit();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/** @deprecated Prefer addFoodsToDailyTrack — kept for single-food callers. */
export async function addFoodToDailyTrack(food, options) {
  return addFoodsToDailyTrack([food], options);
}

/** Today's glass count only — safe for the water tracker screen. */
export async function loadWaterDrinkToday() {
  const user = getCurrentUser();
  if (!user?.uid) {
    return 0;
  }

  const dateKey = getTodayDateKey();

  try {
    const snap = await dailyTrackDocRef(user.uid, dateKey).get();
    if (!snapshotExists(snap)) {
      return 0;
    }
    return parseWaterDrink(snap.data());
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

export async function loadDailyTrackToday() {
  const user = getCurrentUser();
  if (!user?.uid) {
    return null;
  }

  const dateKey = getTodayDateKey();
  let snap;

  try {
    snap = await dailyTrackDocRef(user.uid, dateKey).get();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  if (!snapshotExists(snap)) {
    return emptyDailyTrack(dateKey);
  }

  try {
    return parseDailyTrackData(snap.data());
  } catch (error) {
    return emptyDailyTrack(dateKey);
  }
}

/** Today's rows from foodlog — one doc per tracked food. */
export async function loadTodayFoodLogs() {
  const user = getCurrentUser();
  if (!user?.uid) {
    return [];
  }

  const dateKey = getTodayDateKey();

  try {
    const snap = await firestore()
      .collection(FOOD_LOG_COLLECTION)
      .where('userId', '==', user.uid)
      .where('date', '==', dateKey)
      .get();

    return snap.docs
      .map((doc) => parseFoodLogDoc(doc.id, doc.data()))
      .sort((a, b) => {
        const aTime =
          a.createdAt && typeof a.createdAt.toMillis === 'function'
            ? a.createdAt.toMillis()
            : 0;
        const bTime =
          b.createdAt && typeof b.createdAt.toMillis === 'function'
            ? b.createdAt.toMillis()
            : 0;
        return bTime - aTime;
      });
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/** Removes one foodlog row and subtracts its nutrients from today's dailytrack. */
export async function deleteFoodLogEntry(logId) {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to delete food.');
  }
  if (!logId) {
    throw new Error('Could not delete this food entry.');
  }

  const logRef = firestore().collection(FOOD_LOG_COLLECTION).doc(String(logId));
  let logSnap;

  try {
    logSnap = await logRef.get();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }

  if (!logSnap.exists) {
    throw new Error('Food entry not found.');
  }

  const entry = parseFoodLogDoc(logSnap.id, logSnap.data());
  if (entry.userId !== user.uid) {
    throw new Error('You can only delete your own food entries.');
  }

  const dateKey = entry.date || getTodayDateKey();
  const trackRef = dailyTrackDocRef(user.uid, dateKey);
  const mealEatenField = getMealEatenFieldName(entry.mealType);

  const trackPayload = {
    updatedAt: firestore.FieldValue.serverTimestamp(),
    caloriesEaten: firestore.FieldValue.increment(-entry.calories),
    proteinEaten: firestore.FieldValue.increment(-entry.protein),
    carbsEaten: firestore.FieldValue.increment(-entry.carbs),
    fatsEaten: firestore.FieldValue.increment(-entry.fat),
    fiberEaten: firestore.FieldValue.increment(-entry.fiber),
  };

  if (mealEatenField) {
    trackPayload[mealEatenField] = firestore.FieldValue.increment(-entry.calories);
  }

  try {
    const batch = firestore().batch();
    batch.delete(logRef);
    batch.set(trackRef, trackPayload, { merge: true });
    await batch.commit();
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}
