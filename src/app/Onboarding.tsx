import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  TextInput,
} from "react-native";
import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "@/lib/supabase";
import { usePreferences } from "@/lib/preferences";
import { logBodyWeight } from "@/lib/bodyWeight";
import {
  MEASUREMENT_KEYS,
  MeasurementKey,
  MeasurementValues,
  logBodyMeasurements,
} from "@/lib/bodyMeasurements";
import { cleanDecimal } from "@/components/progress/BodyWeightCard";
import SetStepper from "@/components/execute/SetStepper";
import ChoiceCard from "@/components/ChoiceCard";
import LanguageToggle from "@/components/LanguageToggle";
import TrainingProfileFields, {
  TrainingProfile,
} from "@/components/profile/TrainingProfileFields";
import {
  CM_PER_INCH,
  KG_PER_LB,
  UnitSystem,
  cmToFeetInches,
  kgToLbs,
} from "@/utils/units";
import { LANGUAGES, useI18n } from "@/i18n";

import { getCurrentUser } from "@/lib/currentUser";
import { isValidUsername, setUsername } from "@/lib/social";
type Sex = "male" | "female";

const AGE_RANGE = { min: 13, max: 100 };
const HEIGHT_CM_RANGE = { min: 120, max: 230 };
const WEIGHT_KG_RANGE = { min: 30, max: 250 };
const MEASURE_CM_RANGE = { min: 5, max: 300 };

const round1 = (value: number) => Math.round(value * 10) / 10;

const clamp = (value: number, range: { min: number; max: number }) =>
  Math.min(range.max, Math.max(range.min, value));


function SectionLabel({ children }: { children: string }) {
  return (
    <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
      {children}
    </Text>
  );
}

function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly (readonly [T, string])[];
  value: T | null;
  onChange: (value: T) => void;
}) {
  return (
    <View className="flex-row rounded-xl bg-[#151515] p-1">
      {options.map(([optionValue, label]) => (
        <Pressable
          key={optionValue}
          onPress={() => onChange(optionValue)}
          className={
            value === optionValue ?
              "flex-1 rounded-lg bg-neutral-800 py-3"
            : "flex-1 rounded-lg py-3"
          }
        >
          <Text
            className={
              value === optionValue ?
                "text-center text-base font-semibold text-white"
              : "text-center text-base font-semibold text-neutral-500"
            }
          >
            {label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function OnboardingScreen() {
  const { t, language, setLanguage } = useI18n();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const isEdit = mode === "edit";
  const { profile, refresh } = usePreferences();

  const [name, setName] = useState("");
  const [unitSystem, setUnitSystem] = useState<UnitSystem>("metric");
  const [sex, setSex] = useState<Sex | null>(null);
  const [age, setAge] = useState(25);
  const [heightCm, setHeightCm] = useState(175);
  const [weightKg, setWeightKg] = useState(75);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [step, setStep] = useState(0);
  const [username, setUsernameText] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [measureText, setMeasureText] = useState<
    Partial<Record<MeasurementKey, string>>
  >({});
  const [training, setTraining] = useState<TrainingProfile>({
    goals: [],
    experience: null,
    equipment: null,
    injuries: "",
  });

  // Edição: preenche uma vez quando o perfil chega (ajuste de estado durante o render, sem efeito)
  if (isEdit && profile && !prefilled) {
    setTraining({
      goals: profile.trainingGoals,
      experience: profile.experience,
      equipment: profile.equipment,
      injuries: profile.injuries,
    });
    setName(profile.name);
    setUnitSystem(profile.unitSystem);
    setSex(profile.sex);
    if (profile.birthYear) setAge(new Date().getFullYear() - profile.birthYear);
    if (profile.heightCm) setHeightCm(profile.heightCm);
    if (profile.weightKg) setWeightKg(profile.weightKg);
    setPrefilled(true);
  }

  const imperialHeight = cmToFeetInches(heightCm);

  const adjustHeight = (deltaCm: number) =>
    setHeightCm((prev) => clamp(prev + deltaCm, HEIGHT_CM_RANGE));
  const adjustWeight = (deltaKg: number) =>
    setWeightKg((prev) => clamp(prev + deltaKg, WEIGHT_KG_RANGE));

  const weightStep = unitSystem === "imperial" ? KG_PER_LB : 1;

  // Medidas opcionais: só os campos preenchidos, já em cm
  const measures: MeasurementValues = {};
  let measuresInvalid = false;
  for (const key of MEASUREMENT_KEYS) {
    const text = measureText[key];
    if (!text) continue;
    const n = Number(text);
    const cm = round1(unitSystem === "imperial" ? n * CM_PER_INCH : n);
    if (!Number.isFinite(n) || cm < MEASURE_CM_RANGE.min || cm > MEASURE_CM_RANGE.max)
      measuresInvalid = true;
    else measures[key] = cm;
  }
  const measureRange =
    unitSystem === "imperial" ?
      `${Math.ceil(MEASURE_CM_RANGE.min / CM_PER_INCH)}–${Math.floor(MEASURE_CM_RANGE.max / CM_PER_INCH)} in`
    : `${MEASURE_CM_RANGE.min}–${MEASURE_CM_RANGE.max} cm`;

  const saveProfile = async (skip: boolean) => {
    if (saving) return;

    setSaving(true);
    setErrorMessage(null);
    setUsernameError(null);

    const user = await getCurrentUser();

    if (!user) {
      setSaving(false);
      router.replace("/Login");
      return;
    }

    if (isEdit && name.trim() !== profile?.name) {
      const { error: nameError } = await supabase.auth.updateUser({
        data: { name: name.trim() },
      });

      if (nameError) {
        console.log("Erro ao salvar nome:", nameError);
        setSaving(false);
        setErrorMessage(t.onboarding.saveFailed);
        return;
      }
    }

    const { error } = await supabase.from("profiles").upsert({
      user_id: user.id,
      unit_system: unitSystem,
      sex: skip ? null : sex,
      birth_year: skip ? null : new Date().getFullYear() - age,
      height_cm: skip ? null : heightCm,
      weight_kg: skip ? null : weightKg,
      training_goals: skip || training.goals.length === 0 ? null : training.goals,
      experience: skip ? null : training.experience,
      equipment: skip ? null : training.equipment,
      injuries: skip ? null : training.injuries.trim() || null,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      console.log("Erro ao salvar perfil:", error);
      setSaving(false);
      setErrorMessage(t.onboarding.saveFailed);
      return;
    }

    // Username é obrigatório no fluxo completo (não no pular). Vem antes do
    // peso/medidas para que um retry não duplique esses registros
    if (!skip && !isEdit) {
      const result = await setUsername(username);
      if (!result.ok) {
        setSaving(false);
        setUsernameError(t.social.errors[result.error]);
        return;
      }
    }

    // O peso informado vira um registro do Body weight (conta nova, ou peso
    // mudado no perfil). Se falhar, o perfil já está salvo; não bloqueia
    if (!skip && (!isEdit || weightKg !== profile?.weightKg)) {
      await logBodyWeight(weightKg);
    }

    // Medidas são opcionais e também não bloqueiam se falharem
    if (!skip && !isEdit && Object.keys(measures).length > 0) {
      await logBodyMeasurements(measures);
    }

    await refresh();
    setSaving(false);

    if (isEdit) {
      router.back();
    } else {
      // Conta nova: oferece um plano pronto antes de ir para o app
      router.replace({ pathname: "/PlanSetup", params: { from: "onboarding" } });
    }
  };

  const canContinue = sex !== null && (!isEdit || name.trim() !== "");

  if (!isEdit) {
    const wizardSteps = t.onboarding.steps;
    const isLastStep = step === wizardSteps.length - 1;
    const canGoNext = (step !== 2 || sex !== null) && (step !== 6 || !measuresInvalid) &&
      (step !== 8 || isValidUsername(username));

    const heightControl =
      unitSystem === "metric" ?
        <SetStepper
          label=""
          value={Math.round(heightCm)}
          unit="cm"
          onIncrease={() => adjustHeight(1)}
          onDecrease={() => adjustHeight(-1)}
        />
      : <View className="gap-6">
          <SetStepper
            label=""
            value={imperialHeight.feet}
            unit="ft"
            onIncrease={() => adjustHeight(12 * CM_PER_INCH)}
            onDecrease={() => adjustHeight(-12 * CM_PER_INCH)}
          />
          <SetStepper
            label=""
            value={imperialHeight.inches}
            unit="in"
            onIncrease={() => adjustHeight(CM_PER_INCH)}
            onDecrease={() => adjustHeight(-CM_PER_INCH)}
          />
        </View>;

    return (
      <View className="flex-1 bg-[#0A0A0A] px-5 pt-16">
        <View className="mb-4 flex-row justify-end">
          <LanguageToggle />
        </View>
        <View className="flex-row items-center justify-between">
          <View className="flex-1 flex-row gap-1.5 pr-6">
            {wizardSteps.map((item, index) => (
              <View
                key={item.title}
                className={
                  index <= step ?
                    "h-1.5 flex-1 rounded-full bg-green-500"
                  : "h-1.5 flex-1 rounded-full bg-neutral-800"
                }
              />
            ))}
          </View>
          <Pressable
            onPress={() => saveProfile(true)}
            disabled={saving}
            className="py-2 active:opacity-70"
          >
            <Text className="text-base font-semibold text-neutral-500">
              {t.common.skip}
            </Text>
          </Pressable>
        </View>

        <Text className="mt-10 text-sm text-neutral-500">
          {t.onboarding.stepOf(step + 1, wizardSteps.length)}
        </Text>
        <Text className="mt-2 text-3xl font-bold text-white">
          {wizardSteps[step].title}
        </Text>
        <Text className="mt-2 text-base text-neutral-400">
          {wizardSteps[step].helper}
        </Text>

        <View className="mt-10 flex-1">
          {step === 0 &&
            LANGUAGES.map((option) => (
              <ChoiceCard
                key={option.value}
                icon={option.flag}
                title={option.label}
                selected={language === option.value}
                onPress={() => setLanguage(option.value)}
              />
            ))}

          {step === 1 && (
            <>
              <ChoiceCard
                icon="🌍"
                title={t.onboarding.metric}
                subtitle="kg, cm"
                selected={unitSystem === "metric"}
                onPress={() => setUnitSystem("metric")}
              />
              <ChoiceCard
                icon="🇺🇸"
                title={t.onboarding.imperial}
                subtitle="lbs, ft, in"
                selected={unitSystem === "imperial"}
                onPress={() => setUnitSystem("imperial")}
              />
            </>
          )}

          {step === 2 && (
            <>
              <ChoiceCard
                icon="♂️"
                title={t.onboarding.male}
                selected={sex === "male"}
                onPress={() => setSex("male")}
              />
              <ChoiceCard
                icon="♀️"
                title={t.onboarding.female}
                selected={sex === "female"}
                onPress={() => setSex("female")}
              />
            </>
          )}

          {step === 3 && (
            <SetStepper
              label=""
              value={age}
              unit={t.onboarding.years}
              onIncrease={() => setAge((prev) => clamp(prev + 1, AGE_RANGE))}
              onDecrease={() => setAge((prev) => clamp(prev - 1, AGE_RANGE))}
            />
          )}

          {step === 4 && heightControl}

          {step === 5 && (
            <SetStepper
              label=""
              value={
                unitSystem === "imperial" ?
                  Math.round(kgToLbs(weightKg))
                : Math.round(weightKg)
              }
              unit={unitSystem === "imperial" ? "lbs" : "kg"}
              onIncrease={() => adjustWeight(weightStep)}
              onDecrease={() => adjustWeight(-weightStep)}
            />
          )}

          {step === 6 && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {MEASUREMENT_KEYS.map((key) => (
                <View
                  key={key}
                  className="mb-3 flex-row items-center justify-between"
                >
                  <Text className="text-base text-neutral-300">
                    {t.progress.bodyMeasurements.keys[key]}
                  </Text>
                  <View className="w-36 flex-row items-center rounded-xl border border-neutral-800 bg-[#151515] px-3">
                    <TextInput
                      value={measureText[key] ?? ""}
                      onChangeText={(text) =>
                        setMeasureText((prev) => ({
                          ...prev,
                          [key]: cleanDecimal(text),
                        }))
                      }
                      keyboardType="decimal-pad"
                      placeholder="–"
                      placeholderTextColor="#52525b"
                      accessibilityLabel={`${t.progress.bodyMeasurements.keys[key]} (${unitSystem === "imperial" ? "in" : "cm"})`}
                      className="flex-1 py-3 text-right text-base font-semibold text-white"
                      style={{ minWidth: 0 }}
                      maxLength={6}
                    />
                    <Text className="ml-2 text-sm font-semibold text-neutral-500">
                      {unitSystem === "imperial" ? "in" : "cm"}
                    </Text>
                  </View>
                </View>
              ))}
              {measuresInvalid && (
                <Text className="text-sm text-red-400">
                  {t.progress.bodyMeasurements.rangeInvalid(measureRange)}
                </Text>
              )}
            </ScrollView>
          )}

          {step === 7 && (
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              automaticallyAdjustKeyboardInsets
            >
              <TrainingProfileFields value={training} onChange={setTraining} />
            </ScrollView>
          )}

          {step === 8 && (
            <>
              <TextInput
                value={username}
                onChangeText={(text) => {
                  setUsernameText(text);
                  setUsernameError(null);
                }}
                placeholder={t.social.placeholder}
                placeholderTextColor="#71717A"
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={20}
                className="rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
              />
              {usernameError && (
                <Text className="mt-3 text-sm text-red-400">{usernameError}</Text>
              )}
            </>
          )}

          {step >= 3 && step <= 5 && (
            <Text className="mt-6 text-center text-sm text-neutral-500">
              {t.common.holdToChangeFaster}
            </Text>
          )}
        </View>

        <View className="gap-3 pb-10 pt-4">
          {errorMessage && (
            <Text className="text-center text-sm font-semibold text-red-500">
              {errorMessage}
            </Text>
          )}

          <View className="flex-row gap-3">
            {step > 0 && (
              <Pressable
                onPress={() => setStep((prev) => prev - 1)}
                disabled={saving}
                className="flex-1 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t.common.back}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() =>
                isLastStep ? saveProfile(false) : setStep((prev) => prev + 1)
              }
              disabled={!canGoNext || saving}
              className={
                canGoNext ?
                  "flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-green-500 py-4 active:opacity-80"
                : "flex-1 rounded-2xl bg-neutral-800 py-4"
              }
            >
              {saving && <ActivityIndicator size="small" color="#ffffff" />}
              <Text
                className={
                  canGoNext ?
                    "text-center text-lg font-bold text-white"
                  : "text-center text-lg font-bold text-neutral-500"
                }
              >
                {saving ?
                  t.common.saving
                : isLastStep ?
                  t.common.finish
                : t.common.next}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#0A0A0A]">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-20 pb-6"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        <Text className="text-3xl font-bold text-white">
          {isEdit ? t.onboarding.editTitle : t.onboarding.aboutYou}
        </Text>
        <Text className="mt-2 mb-8 text-base text-neutral-400">
          {isEdit ?
            t.onboarding.editHint
          : t.onboarding.aboutHint
          }
        </Text>

        {isEdit && (
          <View className="mb-8">
            <SectionLabel>{t.onboarding.name}</SectionLabel>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t.onboarding.namePlaceholder}
              placeholderTextColor="#71717A"
              maxLength={40}
              className="rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
            />
          </View>
        )}

        <SectionLabel>{t.onboarding.language}</SectionLabel>
        <View className="mb-8 flex-row gap-3">
          {LANGUAGES.map((option) => (
            <Pressable
              key={option.value}
              onPress={() => setLanguage(option.value)}
              className={
                language === option.value ?
                  "flex-1 items-center rounded-2xl border-2 border-green-500 bg-green-500/10 py-3"
                : "flex-1 items-center rounded-2xl border-2 border-neutral-800 bg-[#151515] py-3"
              }
            >
              <Text className="text-3xl">{option.flag}</Text>
              <Text
                className={
                  language === option.value ?
                    "mt-1 text-sm font-semibold text-white"
                  : "mt-1 text-sm font-semibold text-neutral-400"
                }
              >
                {option.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <SectionLabel>{t.onboarding.units}</SectionLabel>
        <SegmentedControl
          options={[
            ["metric", "kg / cm"],
            ["imperial", "lbs / ft"],
          ] as const}
          value={unitSystem}
          onChange={setUnitSystem}
        />

        <View className="mt-8">
          <SectionLabel>{t.onboarding.sex}</SectionLabel>
          <SegmentedControl
            options={[
              ["male", t.onboarding.male],
              ["female", t.onboarding.female],
            ] as const}
            value={sex}
            onChange={setSex}
          />
        </View>

        <View className="mt-8 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <SetStepper
            label={t.onboarding.age}
            value={age}
            unit={t.onboarding.years}
            onIncrease={() => setAge((prev) => clamp(prev + 1, AGE_RANGE))}
            onDecrease={() => setAge((prev) => clamp(prev - 1, AGE_RANGE))}
          />

          <View className="my-5 h-px bg-neutral-800" />

          {unitSystem === "metric" ?
            <SetStepper
              label={t.onboarding.height}
              value={Math.round(heightCm)}
              unit="cm"
              onIncrease={() => adjustHeight(1)}
              onDecrease={() => adjustHeight(-1)}
            />
          : <>
              <SetStepper
                label={t.onboarding.height}
                value={imperialHeight.feet}
                unit="ft"
                onIncrease={() => adjustHeight(12 * CM_PER_INCH)}
                onDecrease={() => adjustHeight(-12 * CM_PER_INCH)}
              />
              <View className="h-4" />
              <SetStepper
                label=""
                value={imperialHeight.inches}
                unit="in"
                onIncrease={() => adjustHeight(CM_PER_INCH)}
                onDecrease={() => adjustHeight(-CM_PER_INCH)}
              />
            </>
          }

          <View className="my-5 h-px bg-neutral-800" />

          <SetStepper
            label={t.onboarding.weight}
            value={
              unitSystem === "imperial" ?
                Math.round(kgToLbs(weightKg))
              : Math.round(weightKg)
            }
            unit={unitSystem === "imperial" ? "lbs" : "kg"}
            onIncrease={() => adjustWeight(weightStep)}
            onDecrease={() => adjustWeight(-weightStep)}
          />
        </View>

        <View className="mt-8">
          <TrainingProfileFields value={training} onChange={setTraining} />
        </View>
      </ScrollView>

      <View className="gap-3 px-5 pb-10 pt-4">
        {errorMessage && (
          <Text className="text-center text-sm font-semibold text-red-500">
            {errorMessage}
          </Text>
        )}
        {!canContinue && !errorMessage && (
          <Text className="text-center text-sm text-neutral-400">
            {sex === null ?
              t.onboarding.pickSex
            : t.onboarding.enterName}
          </Text>
        )}

        <Pressable
          onPress={() => saveProfile(false)}
          disabled={!canContinue || saving}
          className={
            canContinue ?
              "flex-row items-center justify-center gap-2 rounded-2xl bg-green-500 py-4 active:opacity-80"
            : "rounded-2xl bg-neutral-800 py-4"
          }
        >
          {saving && <ActivityIndicator size="small" color="#ffffff" />}
          <Text
            className={
              canContinue ?
                "text-center text-lg font-bold text-white"
              : "text-center text-lg font-bold text-neutral-500"
            }
          >
            {saving ?
              t.common.saving
            : isEdit ?
              t.common.save
            : t.onboarding.continue}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => (isEdit ? router.back() : saveProfile(true))}
          disabled={saving}
          className="py-2 active:opacity-70"
        >
          <Text className="text-center text-base font-semibold text-neutral-500">
            {isEdit ? t.common.cancel : t.onboarding.skipForNow}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
