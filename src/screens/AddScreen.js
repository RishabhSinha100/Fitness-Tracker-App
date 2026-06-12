import React, {
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Alert,
  InteractionManager,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { fontFamily, fontSize, Fonts } from '../theme/typography';
import { Radius, Spacing } from '../theme/spacing';
import { useLayoutInsets } from '../hooks/useLayoutInsets';
import { getCurrentUser } from '../firebase/auth';
import {
  loadUserProfileFromFirestore,
  saveUserProfileToFirestore,
} from '../firebase/profileFirestore';
import { useHomeBootstrap } from '../context/HomeBootstrapContext';
import { saveUserProfile } from '../storage/profileStore';
import {
  calculateFitnessPlan,
  calculateMealCalorieTargets,
} from '../utils/fitnessCalculations';
import { Colors, PrimarySurface } from '../theme/colors';
import { moderateScale } from '../utils/scaling';

const GENDER_ICON_SIZE = moderateScale(12);
const INPUT_MIN_HEIGHT = moderateScale(46);

const MIN_KG = 30;
const MAX_KG = 130;
const MIN_AGE = 13;
const MAX_AGE = 100;
const MIN_HEIGHT_CM = 120;
const MAX_HEIGHT_CM = 220;
const MIN_GOAL_KG = 40;
const MAX_GOAL_KG = 130;
const MIN_MONTHS = 1;
const MAX_MONTHS = 12;

const ACCENT_ORANGE = Colors.primary;
const FIELD_PLACEHOLDER = '00';

function roundHalf(n) {
  return Math.round(n * 2) / 2;
}

/** Whole numbers without “.0”; halves with one decimal (kg, cm). */
function formatHalfStepNumber(n) {
  const v = roundHalf(n);
  const isWhole = Math.abs(v % 1) < 0.001;
  if (isWhole) {
    return `${Math.round(v)}`;
  }
  return v.toFixed(1);
}

function clampWeightKg(value) {
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(MAX_KG, Math.max(MIN_KG, roundHalf(value)));
}

function clampAge(value) {
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(MAX_AGE, Math.max(MIN_AGE, Math.round(value)));
}

function clampHeightCm(value) {
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(MAX_HEIGHT_CM, Math.max(MIN_HEIGHT_CM, roundHalf(value)));
}

function clampGoalWeightKg(value) {
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(MAX_GOAL_KG, Math.max(MIN_GOAL_KG, roundHalf(value)));
}

function clampTimelineMonths(value) {
  if (!Number.isFinite(value)) {
    return null;
  }
  return Math.min(MAX_MONTHS, Math.max(MIN_MONTHS, Math.round(value)));
}

function parseDecimalInput(text, clampFn) {
  const trimmed = String(text).replace(',', '.').trim();
  if (!trimmed) {
    return null;
  }
  return clampFn(parseFloat(trimmed));
}

function parseIntegerInput(text, clampFn) {
  const trimmed = String(text).replace(/[^\d]/g, '').trim();
  if (!trimmed) {
    return null;
  }
  return clampFn(parseInt(trimmed, 10));
}

function isFormValuesComplete(values) {
  return (
    values.weightKg != null &&
    values.age != null &&
    values.heightCm != null &&
    values.goalWeightKg != null &&
    values.timelineMonths != null
  );
}

const ManualMetricField = React.memo(
  React.forwardRef(function ManualMetricField(
    {
      label,
      value,
      formatValue,
      parseValue,
      onCommit,
      keyboardType,
      placeholder,
      maxLength,
    },
    ref,
  ) {
    const [text, setText] = useState(() => formatValue(value));

    useEffect(() => {
      setText(formatValue(value));
    }, [value, formatValue]);

    const readValue = useCallback(() => {
      const trimmed = text.trim();
      if (!trimmed) {
        return null;
      }
      const parsed = parseValue(text);
      if (parsed != null) {
        return parsed;
      }
      return value ?? null;
    }, [text, value, parseValue]);

    const commit = useCallback(() => {
      const trimmed = text.trim();
      if (!trimmed) {
        onCommit(null);
        setText('');
        return null;
      }
      const parsed = parseValue(text);
      if (parsed == null) {
        setText(formatValue(value));
        return value ?? null;
      }
      onCommit(parsed);
      setText(formatValue(parsed));
      return parsed;
    }, [text, value, parseValue, onCommit, formatValue]);

    useImperativeHandle(ref, () => ({ readValue, commit }), [
      readValue,
      commit,
    ]);

    return (
      <View style={styles.manualFieldCol}>
        <Text style={styles.fieldLabel}>{label}</Text>
        <View style={styles.manualInputWrap}>
          <TextInput
            style={styles.manualInput}
            value={text}
            onChangeText={setText}
            onEndEditing={commit}
            onSubmitEditing={commit}
            keyboardType={keyboardType}
            returnKeyType="done"
            placeholder={placeholder}
            placeholderTextColor="#4b5563"
            maxLength={maxLength}
            allowFontScaling={false}
          />
        </View>
      </View>
    );
  }),
);

const GenderPicker = React.memo(function GenderPicker({
  gender,
  onGenderChange,
}) {
  return (
    <View style={styles.manualFieldCol}>
      <Text style={styles.fieldLabel}>Gender</Text>
      <View style={styles.genderInputWrap}>
        <Pressable
          onPress={() => onGenderChange('Male')}
          style={[
            styles.genderChip,
            gender === 'Male' && styles.genderChipActive,
          ]}
        >
          <Ionicons
            name="male"
            size={GENDER_ICON_SIZE}
            color={gender === 'Male' ? '#fff' : '#9ca3af'}
          />
          <Text
            style={[
              styles.genderChipText,
              gender === 'Male' && styles.genderChipTextActive,
            ]}
          >
            Male
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onGenderChange('Female')}
          style={[
            styles.genderChip,
            gender === 'Female' && styles.genderChipActive,
          ]}
        >
          <Ionicons
            name="female"
            size={GENDER_ICON_SIZE}
            color={gender === 'Female' ? '#fff' : '#9ca3af'}
          />
          <Text
            style={[
              styles.genderChipText,
              gender === 'Female' && styles.genderChipTextActive,
            ]}
          >
            Female
          </Text>
        </Pressable>
      </View>
    </View>
  );
});

const ProfileManualForm = React.memo(
  React.forwardRef(function ProfileManualForm(
    {
      userEmail,
      weightKg,
      age,
      heightCm,
      goalWeightKg,
      timelineMonths,
      gender,
      onWeightChange,
      onAgeChange,
      onHeightChange,
      onGoalWeightChange,
      onTimelineChange,
      onGenderChange,
    },
    ref,
  ) {
  const weightRef = useRef(null);
  const ageRef = useRef(null);
  const heightRef = useRef(null);
  const goalRef = useRef(null);
  const timelineRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      getValuesForSave() {
        return {
          weightKg: weightRef.current?.readValue() ?? null,
          age: ageRef.current?.readValue() ?? null,
          heightCm: heightRef.current?.readValue() ?? null,
          goalWeightKg: goalRef.current?.readValue() ?? null,
          timelineMonths: timelineRef.current?.readValue() ?? null,
        };
      },
      commitAll() {
        weightRef.current?.commit();
        ageRef.current?.commit();
        heightRef.current?.commit();
        goalRef.current?.commit();
        timelineRef.current?.commit();
      },
    }),
    [],
  );
  const formatWeight = useCallback(
    (v) => (v == null ? '' : formatHalfStepNumber(v)),
    [],
  );
  const formatHeight = useCallback(
    (v) => (v == null ? '' : formatHalfStepNumber(v)),
    [],
  );
  const formatAge = useCallback((v) => (v == null ? '' : String(v)), []);
  const formatMonths = useCallback((v) => (v == null ? '' : String(v)), []);

  const parseWeight = useCallback(
    (text) => parseDecimalInput(text, clampWeightKg),
    [],
  );
  const parseHeight = useCallback(
    (text) => parseDecimalInput(text, clampHeightCm),
    [],
  );
  const parseGoal = useCallback(
    (text) => parseDecimalInput(text, clampGoalWeightKg),
    [],
  );
  const parseAge = useCallback(
    (text) => parseIntegerInput(text, clampAge),
    [],
  );
  const parseMonths = useCallback(
    (text) => parseIntegerInput(text, clampTimelineMonths),
    [],
  );

  return (
    <View style={styles.manualFormSection}>
      {userEmail ? (
        <Text style={styles.emailHint}>Email: {userEmail}</Text>
      ) : null}

      <View style={styles.manualFormRow}>
        <ManualMetricField
          ref={weightRef}
          label="Weight (Kg)"
          value={weightKg}
          formatValue={formatWeight}
          parseValue={parseWeight}
          onCommit={onWeightChange}
          keyboardType="decimal-pad"
          placeholder={FIELD_PLACEHOLDER}
          maxLength={6}
        />
        <ManualMetricField
          ref={ageRef}
          label="Age"
          value={age}
          formatValue={formatAge}
          parseValue={parseAge}
          onCommit={onAgeChange}
          keyboardType="number-pad"
          placeholder={FIELD_PLACEHOLDER}
          maxLength={3}
        />
      </View>

      <View style={styles.manualFormRow}>
        <ManualMetricField
          ref={heightRef}
          label="Height (Cm)"
          value={heightCm}
          formatValue={formatHeight}
          parseValue={parseHeight}
          onCommit={onHeightChange}
          keyboardType="decimal-pad"
          placeholder={FIELD_PLACEHOLDER}
          maxLength={6}
        />
        <ManualMetricField
          ref={goalRef}
          label="Goal Weight (Kg)"
          value={goalWeightKg}
          formatValue={formatWeight}
          parseValue={parseGoal}
          onCommit={onGoalWeightChange}
          keyboardType="decimal-pad"
          placeholder={FIELD_PLACEHOLDER}
          maxLength={6}
        />
      </View>

      <View style={styles.manualFormRow}>
        <ManualMetricField
          ref={timelineRef}
          label="Timeline (Months)"
          value={timelineMonths}
          formatValue={formatMonths}
          parseValue={parseMonths}
          onCommit={onTimelineChange}
          keyboardType="number-pad"
          placeholder={FIELD_PLACEHOLDER}
          maxLength={2}
        />
        <GenderPicker gender={gender} onGenderChange={onGenderChange} />
      </View>
    </View>
  );
  }),
);

const YourCurrentReportCard = React.memo(function YourCurrentReportCard({
  plan,
}) {
  const statusStyle =
    plan.bmiInfo.tone === 'good'
      ? styles.statusBadgeGood
      : styles.statusBadgeCaution;

  return (
    <View style={styles.planSection}>
      <Text style={styles.planHeading}>Your Current</Text>

      <View style={styles.planCard}>
        <View style={[styles.statusBadge, statusStyle]}>
          <Text style={styles.statusBadgeText}>{plan.bmiInfo.label}</Text>
        </View>

        <Text style={styles.planGoalLine}>{plan.goalLabel}</Text>
        <Text style={styles.planCalorieTarget}>
          Eat about{' '}
          <Text style={styles.planCalorieHighlight}>
            {plan.targetCalories}
          </Text>
          /kcal/day
        </Text>
      </View>
    </View>
  );
});

function AddScreen() {
  const { contentTop, contentBottom } = useLayoutInsets();
  const [weightKg, setWeightKg] = useState(null);
  const [age, setAge] = useState(null);
  const [heightCm, setHeightCm] = useState(null);
  const [goalWeightKg, setGoalWeightKg] = useState(null);
  const [timelineMonths, setTimelineMonths] = useState(null);
  const [gender, setGender] = useState('Male');
  const [mountForm, setMountForm] = useState(false);
  const [showPlanCard, setShowPlanCard] = useState(false);
  const [savedPlanSnapshot, setSavedPlanSnapshot] = useState(null);
  const [savedFlash, setSavedFlash] = useState(false);
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);
  const { setNutritionTargets } = useHomeBootstrap();

  const userEmail = getCurrentUser()?.email ?? '';

  const isProfileComplete =
    weightKg != null &&
    age != null &&
    heightCm != null &&
    goalWeightKg != null &&
    timelineMonths != null;

  const fitnessPlan = useMemo(() => {
    if (!isProfileComplete) {
      return null;
    }
    return calculateFitnessPlan({
      gender,
      age,
      weightKg,
      heightCm,
      goalWeightKg,
      months: timelineMonths,
    });
  }, [
    gender,
    age,
    weightKg,
    heightCm,
    goalWeightKg,
    timelineMonths,
    isProfileComplete,
  ]);

  useEffect(() => {
    let cancelled = false;
    const timers = [];

    const task = InteractionManager.runAfterInteractions(() => {
      if (cancelled) {
        return;
      }
      setMountForm(true);
    });

    return () => {
      cancelled = true;
      if (typeof task.cancel === 'function') {
        task.cancel();
      }
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (!mountForm) {
      return;
    }

    let cancelled = false;

    loadUserProfileFromFirestore()
      .then((medical) => {
        if (cancelled || !medical) {
          return;
        }

        setGender(medical.gender);
        setWeightKg(medical.weightKg);
        setAge(medical.age);
        setHeightCm(medical.heightCm);
        setGoalWeightKg(medical.goalWeightKg);
        setTimelineMonths(medical.timelineMonths);

        const loadedComplete =
          medical.age != null &&
          medical.weightKg != null &&
          medical.heightCm != null &&
          medical.goalWeightKg != null &&
          medical.timelineMonths != null;

        if (medical.hasSavedPlan && loadedComplete) {
          const plan = calculateFitnessPlan({
            gender: medical.gender,
            age: medical.age,
            weightKg: medical.weightKg,
            heightCm: medical.heightCm,
            goalWeightKg: medical.goalWeightKg,
            months: medical.timelineMonths,
          });
          setSavedPlanSnapshot(plan);
          setShowPlanCard(true);
          setNutritionTargets({
            dailyCalories: plan.targetCalories,
            weightKg: medical.weightKg,
            macroTargets: medical.macroTargets ?? plan.macros,
            mealCalorieTargets: medical.mealCalorieTargets,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [mountForm, setNutritionTargets]);

  const handleSave = useCallback(async () => {
    Keyboard.dismiss();
    if (saving) {
      return;
    }

    const values = formRef.current?.getValuesForSave();
    if (!values || !isFormValuesComplete(values)) {
      Alert.alert(
        'Incomplete profile',
        'Please fill in all fields before saving.',
      );
      return;
    }

    const plan = calculateFitnessPlan({
      gender,
      age: values.age,
      weightKg: values.weightKg,
      heightCm: values.heightCm,
      goalWeightKg: values.goalWeightKg,
      months: values.timelineMonths,
    });

    setSaving(true);
    try {
      formRef.current?.commitAll();

      await saveUserProfileToFirestore({
        gender,
        age: values.age,
        weightKg: values.weightKg,
        heightCm: values.heightCm,
        goalWeightKg: values.goalWeightKg,
        timelineMonths: values.timelineMonths,
        plan,
      });

      saveUserProfile({
        gender,
        age: values.age,
        weightKg: values.weightKg,
        heightCm: values.heightCm,
        goalWeightKg: values.goalWeightKg,
        timelineMonths: values.timelineMonths,
        plan,
      });

      setSavedPlanSnapshot(plan);
      setShowPlanCard(true);
      setNutritionTargets({
        dailyCalories: plan.targetCalories,
        weightKg: values.weightKg,
        macroTargets: plan.macros,
        mealCalorieTargets: calculateMealCalorieTargets(plan.targetCalories),
      });
      setSavedFlash(true);
      setTimeout(() => setSavedFlash(false), 1600);
    } catch (error) {
      Alert.alert(
        'Could not save',
        error?.message || 'Something went wrong. Try again.',
      );
    } finally {
      setSaving(false);
    }
  }, [gender, saving, setNutritionTargets]);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.pageScroll}
        contentContainerStyle={[
          styles.pageScrollContent,
          { paddingBottom: contentBottom },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.topSection, { paddingTop: contentTop }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <Text style={styles.title}>X Fitness</Text>
              <Text style={styles.subTitle} numberOfLines={1}>
                TRAIN-POWER-TRANSFORM
              </Text>
            </View>

            <Pressable
              onPress={handleSave}
              disabled={saving}
              style={({ pressed }) => [
                styles.saveButton,
                saving && styles.saveButtonDisabled,
                savedFlash && styles.saveButtonSaved,
                pressed && !saving && styles.saveButtonPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Save profile"
            >
              {saving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text
                  style={[
                    styles.saveButtonText,
                    savedFlash && styles.saveButtonTextSaved,
                  ]}
                >
                  {savedFlash ? 'Saved' : 'Save'}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
        {!mountForm ? (
          <View style={styles.formPlaceholder}>
            <ActivityIndicator color={ACCENT_ORANGE} size="small" />
          </View>
        ) : (
          <>
            <ProfileManualForm
              ref={formRef}
              userEmail={userEmail}
              weightKg={weightKg}
              age={age}
              heightCm={heightCm}
              goalWeightKg={goalWeightKg}
              timelineMonths={timelineMonths}
              gender={gender}
              onWeightChange={setWeightKg}
              onAgeChange={setAge}
              onHeightChange={setHeightCm}
              onGoalWeightChange={setGoalWeightKg}
              onTimelineChange={setTimelineMonths}
              onGenderChange={setGender}
            />

            {showPlanCard && savedPlanSnapshot ? (
              <YourCurrentReportCard plan={savedPlanSnapshot} />
            ) : null}
          </>
        )}

        <View style={styles.bottomSpacer} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },

  pageScroll: {
    flex: 1,
  },

  pageScrollContent: {},

  formPlaceholder: {
    minHeight: moderateScale(280),
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: moderateScale(48),
  },

  topSection: {
    paddingHorizontal: Spacing.content,
    backgroundColor: '#000',
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },

  headerLeft: {
    flex: 1,
    minWidth: 0,
  },

  saveButton: {
    marginTop: Spacing.xxs,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    minHeight: moderateScale(34),
    justifyContent: 'center',
    borderRadius: Radius.md,
    backgroundColor: ACCENT_ORANGE,
  },

  saveButtonSaved: {
    backgroundColor: 'rgba(34, 197, 94, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.45)',
  },

  saveButtonPressed: {
    opacity: 0.85,
  },

  saveButtonDisabled: {
    opacity: 0.45,
  },

  saveButtonText: {
    color: '#fff',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.medium,
    includeFontPadding: false,
  },

  saveButtonTextSaved: {
    color: '#86efac',
  },

  title: {
    color: '#fff',
    fontSize: fontSize['3xl'],
    fontFamily: Fonts.semiBold,
    lineHeight: moderateScale(28),
    includeFontPadding: false,
  },

  subTitle: {
    color: '#9ca3af',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(14),
    marginTop: Spacing.xs,
    includeFontPadding: false,
  },

  fieldLabel: {
    color: '#9ca3af',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(14),
    marginBottom: Spacing.xs,
    includeFontPadding: false,
  },

  bottomSpacer: {
    height: Spacing['2xl'],
  },

  manualFormSection: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.content,
    gap: Spacing.md,
  },

  emailHint: {
    color: '#9ca3af',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    marginBottom: Spacing.xs,
    includeFontPadding: false,
  },

  manualFormRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    alignItems: 'flex-end',
  },

  manualFieldCol: {
    flex: 1,
    minWidth: 0,
  },

  manualInputWrap: {
    minHeight: INPUT_MIN_HEIGHT,
    justifyContent: 'center',
    backgroundColor: '#101010',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#252525',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
  },

  manualInput: {
    color: '#fff',
    fontSize: fontSize.lg,
    fontFamily: Fonts.semiBold,
    lineHeight: moderateScale(20),
    paddingVertical: 0,
    includeFontPadding: false,
  },

  genderInputWrap: {
    minHeight: INPUT_MIN_HEIGHT,
    flexDirection: 'row',
    backgroundColor: '#101010',
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: '#252525',
    padding: Spacing.xxs,
    gap: Spacing.xxs,
  },

  genderChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    paddingVertical: Spacing.xs,
    gap: Spacing.xxs,
  },

  genderChipActive: {
    backgroundColor: ACCENT_ORANGE,
  },

  genderChipText: {
    color: '#9ca3af',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.medium,
    includeFontPadding: false,
  },

  genderChipTextActive: {
    color: '#fff',
  },

  planSection: {
    marginTop: Spacing.xl,
    paddingHorizontal: Spacing.content,
  },

  planHeading: {
    color: '#fff',
    fontSize: fontSize.lg,
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(20),
    marginBottom: Spacing.sm,
    includeFontPadding: false,
  },

  planCard: {
    backgroundColor: '#101010',
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: '#252525',
    padding: Spacing.md,
  },

  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xxs,
    borderRadius: Radius.full,
    marginBottom: Spacing.sm,
  },

  statusBadgeGood: {
    backgroundColor: 'rgba(34, 197, 94, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(34, 197, 94, 0.35)',
  },

  statusBadgeCaution: {
    backgroundColor: PrimarySurface.fill12,
    borderWidth: 1,
    borderColor: PrimarySurface.border35,
  },

  statusBadgeText: {
    color: '#fff',
    fontSize: fontSize.xs,
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(14),
    includeFontPadding: false,
  },

  planGoalLine: {
    color: '#fff',
    fontSize: fontSize.md,
    fontFamily: fontFamily.medium,
    lineHeight: moderateScale(18),
    marginBottom: Spacing.xs,
    includeFontPadding: false,
  },

  planCalorieTarget: {
    color: '#9ca3af',
    fontSize: fontSize.sm,
    fontFamily: fontFamily.regular,
    lineHeight: moderateScale(16),
    includeFontPadding: false,
  },

  planCalorieHighlight: {
    color: ACCENT_ORANGE,
    fontFamily: Fonts.semiBold,
    fontSize: fontSize.md,
    lineHeight: moderateScale(18),
    includeFontPadding: false,
  },
});

export default React.memo(AddScreen);
