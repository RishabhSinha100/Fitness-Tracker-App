const KCAL_PER_KG = 7700;
const ACTIVITY_MULTIPLIER = 1.55;
const MIN_CALORIES_MALE = 1600;
const MIN_CALORIES_FEMALE = 1400;
/** Share of fat-loss deficit covered by exercise (rest from diet). */
const WORKOUT_DEFICIT_SHARE = 0.4;
const MAX_WORKOUT_BURN_GOAL = 350;
const MIN_LOSE_WORKOUT_BURN_GOAL = 100;

/** Used for macro targets on Home when profile weight is not set yet. */
export const DEFAULT_MACRO_WEIGHT_KG = 80;

/** Fat loss: protein = weight × 2 g (range 1.6–2.2). */
const PROTEIN_G_PER_KG = 2;
/** Fat = weight × 0.8 g (range 0.7–1). */
const FAT_G_PER_KG = 0.8;
/** Fiber (g) = target calories ÷ 1000 × 14. */
const FIBER_G_PER_1000_KCAL = 14;

function round10(n) {
  return Math.round(n / 10) * 10;
}

function roundHalf(n) {
  return Math.round(n * 2) / 2;
}

/** Whole numbers without ".0"; halves with one decimal (kg). */
export function formatDisplayKg(value) {
  if (value == null || !Number.isFinite(value)) {
    return '';
  }
  const v = roundHalf(value);
  const isWhole = Math.abs(v % 1) < 0.001;
  return isWhole ? `${Math.round(v)}` : v.toFixed(1);
}

export function formatWeightGoalSubtitle(goalWeightKg) {
  const formatted = formatDisplayKg(goalWeightKg);
  return formatted ? `Goal: ${formatted} Kg` : 'Set Goal';
}

export function formatWorkoutGoalSubtitle(burnedKcal, goalKcal) {
  const burned = Math.max(0, Math.round(Number(burnedKcal) || 0));
  if (goalKcal == null || !Number.isFinite(goalKcal) || goalKcal <= 0) {
    return burned > 0 ? `Goal: ${burned}/-- Cal` : 'Set Goal';
  }
  const goal = Math.round(goalKcal);
  return `Goal: ${burned}/${goal} Cal`;
}

/** 0–100 for IconProgressRing (same scale as calorieProgressPercent). */
export function workoutBurnProgressPercent(burnedKcal, goalKcal) {
  const burned = Math.max(0, Number(burnedKcal) || 0);
  const goal = Number(goalKcal);
  if (!Number.isFinite(goal) || goal <= 0 || burned <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((burned / goal) * 100));
}

/**
 * Suggested daily exercise burn from BMR → TDEE → goal deficit split.
 * Fat loss: ~40% of deficit via workouts; maintain/gain: light activity target.
 */
export function calculateSuggestedWorkoutBurnKcal({
  goalDirection,
  dailyDeficit,
  tdee,
}) {
  const maintenance = Math.round(Number(tdee) || 0);

  if (goalDirection === 'lose') {
    const deficit = Math.max(0, Math.round(Number(dailyDeficit) || 0));
    if (deficit <= 0) {
      return MIN_LOSE_WORKOUT_BURN_GOAL;
    }
    const fromDeficit = Math.round(deficit * WORKOUT_DEFICIT_SHARE);
    return Math.min(
      MAX_WORKOUT_BURN_GOAL,
      Math.max(MIN_LOSE_WORKOUT_BURN_GOAL, fromDeficit),
    );
  }

  if (goalDirection === 'gain') {
    return Math.min(200, Math.max(100, Math.round(maintenance * 0.06)));
  }

  return Math.min(250, Math.max(150, Math.round(maintenance * 0.08)));
}

/** userMedicalinfo fields → daily workout burn target (kcal). */
export function calculateWorkoutBurnGoalFromMedical(medical) {
  if (
    !medical?.weightKg ||
    !medical?.heightCm ||
    !medical?.age ||
    medical?.goalWeightKg == null ||
    !medical?.timelineMonths
  ) {
    return null;
  }

  const plan = calculateFitnessPlan({
    gender: medical.gender || 'Male',
    age: medical.age,
    weightKg: medical.weightKg,
    heightCm: medical.heightCm,
    goalWeightKg: medical.goalWeightKg,
    months: medical.timelineMonths,
  });

  return plan.suggestedWorkoutBurnKcal;
}

/** Mifflin–St Jeor BMR (kcal/day). */
export function calculateBmr({ gender, weightKg, heightCm, age }) {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age;
  return Math.round(base + (gender === 'Male' ? 5 : -161));
}

export function calculateTdee(bmr, multiplier = ACTIVITY_MULTIPLIER) {
  return Math.round(bmr * multiplier);
}

/**
 * Daily macro targets from target calories + body weight.
 * Protein & fat from weight; carbs fill remaining kcal; fiber from calories.
 */
export function calculateDailyMacros({ targetCalories, weightKg }) {
  const safeCalories = Math.max(1200, Math.round(targetCalories));
  const safeWeight = Math.max(30, weightKg);

  const proteinG = Math.round(safeWeight * PROTEIN_G_PER_KG);
  const fatG = Math.round(safeWeight * FAT_G_PER_KG);
  const proteinKcal = proteinG * 4;
  const fatKcal = fatG * 9;
  const carbsG = Math.max(
    50,
    Math.round((safeCalories - proteinKcal - fatKcal) / 4),
  );
  const fiberG = Math.round(
    (safeCalories / 1000) * FIBER_G_PER_1000_KCAL,
  );

  return { proteinG, fatG, carbsG, fiberG };
}

export function calculateBmi(weightKg, heightCm) {
  const heightM = heightCm / 100;
  return weightKg / (heightM * heightM);
}

export function getBmiCategory(bmi) {
  if (bmi < 18.5) {
    return {
      id: 'underweight',
      label: 'Underweight',
      tone: 'caution',
      summary: 'Your BMI is below the healthy range. Consider a gradual gain plan.',
    };
  }
  if (bmi < 25) {
    return {
      id: 'healthy',
      label: 'Healthy weight',
      tone: 'good',
      summary: 'Your BMI is in a healthy range. Fine-tune calories to match your goal.',
    };
  }
  if (bmi < 30) {
    return {
      id: 'overweight',
      label: 'Overweight',
      tone: 'caution',
      summary: 'Your BMI is above the healthy range. A steady deficit can help you reach your goal.',
    };
  }
  return {
    id: 'obese',
    label: 'Higher BMI',
    tone: 'caution',
    summary: 'Focus on sustainable calorie targets and regular activity for best results.',
  };
}

/**
 * Full onboarding plan from profile + goal + timeline (months).
 */
export function calculateFitnessPlan({
  gender,
  age,
  weightKg,
  heightCm,
  goalWeightKg,
  months,
}) {
  const safeMonths = Math.max(1, months);
  const bmr = calculateBmr({ gender, weightKg, heightCm, age });
  const tdee = calculateTdee(bmr);
  const bmi = calculateBmi(weightKg, heightCm);
  const bmiInfo = getBmiCategory(bmi);

  const deltaKg = Math.round((goalWeightKg - weightKg) * 10) / 10;
  const days = safeMonths * 30;
  const totalKcalChange = Math.abs(deltaKg) * KCAL_PER_KG;
  const dailyAdjustment = Math.round(totalKcalChange / days);

  let targetCalories = tdee;
  let goalDirection = 'maintain';

  if (deltaKg < -0.1) {
    goalDirection = 'lose';
    targetCalories = tdee - dailyAdjustment;
  } else if (deltaKg > 0.1) {
    goalDirection = 'gain';
    targetCalories = tdee + dailyAdjustment;
  }

  const minCal =
    gender === 'Male' ? MIN_CALORIES_MALE : MIN_CALORIES_FEMALE;
  targetCalories = Math.min(
    Math.max(targetCalories, minCal),
    tdee + 800,
  );

  const macros = calculateDailyMacros({
    targetCalories,
    weightKg,
  });

  const dailyDeficit =
    goalDirection === 'lose' ? tdee - targetCalories : 0;
  const dailySurplus =
    goalDirection === 'gain' ? targetCalories - tdee : 0;

  let paceNote = 'Maintain your current weight with steady nutrition.';
  if (goalDirection === 'lose') {
    paceNote = `Aim for about ${dailyDeficit} kcal below maintenance (~${targetCalories} kcal/day).`;
  } else if (goalDirection === 'gain') {
    paceNote = `Aim for about ${dailySurplus} kcal above maintenance (~${targetCalories} kcal/day).`;
  }

  const goalLabel =
    goalDirection === 'lose'
      ? `Lose ${Math.abs(deltaKg)} kg in ${safeMonths} month${safeMonths > 1 ? 's' : ''}`
      : goalDirection === 'gain'
        ? `Gain ${Math.abs(deltaKg)} kg in ${safeMonths} month${safeMonths > 1 ? 's' : ''}`
        : 'Maintain your current weight';

  const realistic =
    goalDirection === 'lose'
      ? dailyDeficit <= 600
      : goalDirection === 'gain'
        ? dailySurplus <= 400
        : true;

  const suggestedWorkoutBurnKcal = calculateSuggestedWorkoutBurnKcal({
    goalDirection,
    dailyDeficit,
    tdee,
  });

  return {
    bmr,
    tdee,
    bmi: Math.round(bmi * 10) / 10,
    bmiInfo,
    targetCalories,
    goalDirection,
    goalLabel,
    deltaKg,
    months: safeMonths,
    dailyAdjustment,
    dailyDeficit,
    suggestedWorkoutBurnKcal,
    paceNote,
    realistic,
    macros,
  };
}

/** Daily kcal split: breakfast 25%, morning snack 10%, lunch 30%, evening snack 10%, dinner 25%. */
export function calculateMealCalorieTargets(dailyCalories) {
  const total = Math.round(Number(dailyCalories));
  if (!Number.isFinite(total) || total <= 0) {
    return null;
  }

  const breakfast = Math.round(total * 0.25);
  const morningSnack = Math.round(total * 0.1);
  const lunch = Math.round(total * 0.3);
  const eveningSnack = Math.round(total * 0.1);
  let dinner = Math.round(total * 0.25);

  const sum = breakfast + morningSnack + lunch + eveningSnack + dinner;
  dinner += total - sum;

  return { breakfast, morningSnack, lunch, eveningSnack, dinner };
}
