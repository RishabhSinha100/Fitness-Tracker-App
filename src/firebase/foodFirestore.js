import firestore from '@react-native-firebase/firestore';

import { FOOD_SERVING_SIZES } from '../data/foodServingSizes';
import { getCurrentUser } from './auth';
import { getFirestoreErrorMessage } from './profileFirestore';

export const FOODS_COLLECTION = 'foods';

/** Internal meta doc — not a food item. */
const FOOD_META_DOC_PREFIX = '_';

let searchableFoodsCache = null;
let servingBackfillAttempted = false;

function requireSignedInUser() {
  const user = getCurrentUser();
  if (!user?.uid) {
    throw new Error('Sign in to view nutrition foods.');
  }
  return user;
}

function toNutrientNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

function isFoodDocId(docId) {
  return docId && !String(docId).startsWith(FOOD_META_DOC_PREFIX);
}

export function normalizeFoodName(name) {
  return String(name ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function resolveServingSize(docId, data) {
  const fromDoc = String(
    data?.servingSize ?? data?.serving_size ?? data?.serving ?? '',
  ).trim();
  if (fromDoc) {
    return fromDoc;
  }
  return FOOD_SERVING_SIZES[docId] ?? '';
}

/** Human-readable serving for UI (nutrients are per this amount). */
export function formatServingLabel(food) {
  const serving = String(food?.servingSize ?? '').trim();
  if (serving) {
    return serving;
  }
  return 'Per serving';
}

/** Supports current and legacy Firestore field names. */
export function mapFoodDocument(doc) {
  const data = doc.data() ?? {};
  return {
    id: doc.id,
    name: data.name ?? '',
    servingSize: resolveServingSize(doc.id, data),
    foodType: data.foodType ?? data.type ?? '',
    mealCategory: data.mealCategory ?? data.meal ?? '',
    mealId: data.mealId ?? data.meal_id ?? '',
    imageName: data.imageName ?? data.image ?? '',
    calories: toNutrientNumber(data.calories ?? data.calorie ?? data.kcal),
    protein: toNutrientNumber(
      data.protein ?? data.proteinG ?? data.proteins,
    ),
    carbs: toNutrientNumber(
      data.carbs ?? data.carbsG ?? data.carbohydrates ?? data.carb,
    ),
    fats: toNutrientNumber(data.fats ?? data.fat ?? data.fatG),
    fiber: toNutrientNumber(data.fiber ?? data.fiberG),
    proteinLevel: data.proteinLevel ?? data.protein_level ?? null,
  };
}

/**
 * Writes `servingSize` to Firestore for docs that do not have it yet.
 */
async function backfillMissingServingSizes() {
  if (servingBackfillAttempted) {
    return;
  }
  servingBackfillAttempted = true;

  try {
    const snap = await firestore().collection(FOODS_COLLECTION).get();
    const batch = firestore().batch();
    let ops = 0;

    for (const doc of snap.docs) {
      if (!isFoodDocId(doc.id)) {
        continue;
      }

      const data = doc.data() ?? {};
      const existing = String(
        data.servingSize ?? data.serving_size ?? '',
      ).trim();
      if (existing) {
        continue;
      }

      const servingSize = FOOD_SERVING_SIZES[doc.id];
      if (!servingSize) {
        continue;
      }

      batch.set(doc.ref, { servingSize }, { merge: true });
      ops += 1;
    }

    if (ops > 0) {
      await batch.commit();
      clearSearchableFoodsCache();
    }
  } catch (error) {
    console.warn('[Foods] servingSize backfill:', error?.message);
  }
}

/** Loads all food documents from Firestore (no bundled fallback). */
export async function loadAllFoods() {
  requireSignedInUser();

  try {
    await backfillMissingServingSizes();

    const snap = await firestore()
      .collection(FOODS_COLLECTION)
      .orderBy('name')
      .get();

    return snap.docs.filter((doc) => isFoodDocId(doc.id)).map(mapFoodDocument);
  } catch (error) {
    throw new Error(getFirestoreErrorMessage(error));
  }
}

/** @deprecated Use loadAllFoods — kept for NutritionScreen import name. */
export async function loadFoodsForNutrition() {
  return loadAllFoods();
}

export function foodsArrayToMap(foods) {
  return foods.reduce((map, food) => {
    if (food?.id) {
      map[food.id] = food;
    }
    return map;
  }, /** @type {Record<string, object>} */ ({}));
}

export function clearSearchableFoodsCache() {
  searchableFoodsCache = null;
}

/** Foods for meal search — Firestore only. */
export async function loadSearchableFoods() {
  if (searchableFoodsCache?.length) {
    return searchableFoodsCache;
  }

  requireSignedInUser();
  const foods = await loadAllFoods();
  searchableFoodsCache = foods;
  return searchableFoodsCache;
}

/**
 * Case-insensitive client-side filter (works with Firestore-loaded list).
 */
export function filterFoodsByQuery(foods, query, limit = 8) {
  const list = Array.isArray(foods) ? foods : [];
  const needle = normalizeFoodName(query);

  if (!needle) {
    return [...list]
      .sort((a, b) => (Number(b.calories) || 0) - (Number(a.calories) || 0))
      .slice(0, limit);
  }

  return list
    .filter((food) => normalizeFoodName(food.name).includes(needle))
    .sort((a, b) => {
      const aName = normalizeFoodName(a.name);
      const bName = normalizeFoodName(b.name);
      const aStarts = aName.startsWith(needle) ? 0 : 1;
      const bStarts = bName.startsWith(needle) ? 0 : 1;
      if (aStarts !== bStarts) {
        return aStarts - bStarts;
      }
      return aName.localeCompare(bName);
    })
    .slice(0, limit);
}
