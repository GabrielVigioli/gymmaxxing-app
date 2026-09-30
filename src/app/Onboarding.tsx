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
import SetStepper from "@/components/execute/SetStepper";
import {
  CM_PER_INCH,
  KG_PER_LB,
  UnitSystem,
  cmToFeetInches,
  kgToLbs,
} from "@/utils/units";

type Sex = "male" | "female";

const AGE_RANGE = { min: 13, max: 100 };
const HEIGHT_CM_RANGE = { min: 120, max: 230 };
const WEIGHT_KG_RANGE = { min: 30, max: 250 };

const clamp = (value: number, range: { min: number; max: number }) =>
  Math.min(range.max, Math.max(range.min, value));

const wizardSteps = [
  {
    title: "Which units do you use?",
    helper: "You can switch anytime in your profile.",
  },
  {
    title: "What's your sex?",
    helper: "Strength standards differ, so this keeps comparisons fair.",
  },
  {
    title: "How old are you?",
    helper: "Age changes how fast you recover and progress.",
  },
  {
    title: "How tall are you?",
    helper: "Used together with your weight for strength levels.",
  },
  {
    title: "How much do you weigh?",
    helper: "Strength levels compare what you lift to your bodyweight.",
  },
];

function ChoiceCard({
  icon,
  title,
  subtitle,
  selected,
  onPress,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={
        selected ?
          "mb-3 flex-row items-center rounded-3xl border-2 border-green-500 bg-green-500/10 p-5 active:opacity-80"
        : "mb-3 flex-row items-center rounded-3xl border-2 border-neutral-800 bg-[#151515] p-5 active:opacity-80"
      }
    >
      <View className="mr-4 h-12 w-12 items-center justify-center rounded-full bg-[#0A0A0A]">
        <Text className="text-2xl">{icon}</Text>
      </View>
      <View className="flex-1">
        <Text className="text-lg font-bold text-white">{title}</Text>
        {subtitle && (
          <Text className="mt-0.5 text-sm text-neutral-400">{subtitle}</Text>
        )}
      </View>
      {selected && (
        <View className="h-7 w-7 items-center justify-center rounded-full bg-green-500">
          <Text className="font-bold text-white">✓</Text>
        </View>
      )}
    </Pressable>
  );
}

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

  useEffect(() => {
    if (!isEdit || !profile || prefilled) return;

    setName(profile.name);
    setUnitSystem(profile.unitSystem);
    setSex(profile.sex);
    if (profile.birthYear) setAge(new Date().getFullYear() - profile.birthYear);
    if (profile.heightCm) setHeightCm(profile.heightCm);
    if (profile.weightKg) setWeightKg(profile.weightKg);
    setPrefilled(true);
  }, [isEdit, profile, prefilled]);

  const imperialHeight = cmToFeetInches(heightCm);

  const adjustHeight = (deltaCm: number) =>
    setHeightCm((prev) => clamp(prev + deltaCm, HEIGHT_CM_RANGE));
  const adjustWeight = (deltaKg: number) =>
    setWeightKg((prev) => clamp(prev + deltaKg, WEIGHT_KG_RANGE));

  const weightStep = unitSystem === "imperial" ? KG_PER_LB : 1;

  const saveProfile = async (skip: boolean) => {
    if (saving) return;

    setSaving(true);
    setErrorMessage(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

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
        setErrorMessage("Couldn't save your profile. Check your connection.");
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
      updated_at: new Date().toISOString(),
    });

    if (error) {
      console.log("Erro ao salvar perfil:", error);
      setSaving(false);
      setErrorMessage("Couldn't save your profile. Check your connection.");
      return;
    }

    await refresh();
    setSaving(false);

    if (isEdit) {
      router.back();
    } else {
      router.replace("/(tabs)/Home");
    }
  };

  const canContinue = sex !== null && (!isEdit || name.trim() !== "");

  if (!isEdit) {
    const isLastStep = step === wizardSteps.length - 1;
    const canGoNext = step !== 1 || sex !== null;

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
              Skip
            </Text>
          </Pressable>
        </View>

        <Text className="mt-10 text-sm text-neutral-500">
          Step {step + 1} of {wizardSteps.length}
        </Text>
        <Text className="mt-2 text-3xl font-bold text-white">
          {wizardSteps[step].title}
        </Text>
        <Text className="mt-2 text-base text-neutral-400">
          {wizardSteps[step].helper}
        </Text>

        <View className="mt-10 flex-1">
          {step === 0 && (
            <>
              <ChoiceCard
                icon="🌍"
                title="Kilograms & centimeters"
                subtitle="kg, cm"
                selected={unitSystem === "metric"}
                onPress={() => setUnitSystem("metric")}
              />
              <ChoiceCard
                icon="🇺🇸"
                title="Pounds & feet"
                subtitle="lbs, ft, in"
                selected={unitSystem === "imperial"}
                onPress={() => setUnitSystem("imperial")}
              />
            </>
          )}

          {step === 1 && (
            <>
              <ChoiceCard
                icon="♂️"
                title="Male"
                selected={sex === "male"}
                onPress={() => setSex("male")}
              />
              <ChoiceCard
                icon="♀️"
                title="Female"
                selected={sex === "female"}
                onPress={() => setSex("female")}
              />
            </>
          )}

          {step === 2 && (
            <SetStepper
              label=""
              value={age}
              unit="years"
              onIncrease={() => setAge((prev) => clamp(prev + 1, AGE_RANGE))}
              onDecrease={() => setAge((prev) => clamp(prev - 1, AGE_RANGE))}
            />
          )}

          {step === 3 && heightControl}

          {step === 4 && (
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

          {step >= 2 && (
            <Text className="mt-6 text-center text-sm text-neutral-500">
              Hold − or + to change faster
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
                  Back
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
                  "Saving..."
                : isLastStep ?
                  "Finish"
                : "Next"}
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
      >
        <Text className="text-3xl font-bold text-white">
          {isEdit ? "Edit profile" : "Tell us about you"}
        </Text>
        <Text className="mt-2 mb-8 text-base text-neutral-400">
          {isEdit ?
            "Changes to units apply to the whole app."
          : "We use this to estimate your strength level and track your progress. You can change it later in your profile."
          }
        </Text>

        {isEdit && (
          <View className="mb-8">
            <SectionLabel>Name</SectionLabel>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Your name"
              placeholderTextColor="#71717A"
              maxLength={40}
              className="rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
            />
          </View>
        )}

        <SectionLabel>Units</SectionLabel>
        <SegmentedControl
          options={[
            ["metric", "kg / cm"],
            ["imperial", "lbs / ft"],
          ] as const}
          value={unitSystem}
          onChange={setUnitSystem}
        />

        <View className="mt-8">
          <SectionLabel>Sex</SectionLabel>
          <SegmentedControl
            options={[
              ["male", "Male"],
              ["female", "Female"],
            ] as const}
            value={sex}
            onChange={setSex}
          />
        </View>

        <View className="mt-8 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <SetStepper
            label="Age"
            value={age}
            unit="years"
            onIncrease={() => setAge((prev) => clamp(prev + 1, AGE_RANGE))}
            onDecrease={() => setAge((prev) => clamp(prev - 1, AGE_RANGE))}
          />

          <View className="my-5 h-px bg-neutral-800" />

          {unitSystem === "metric" ?
            <SetStepper
              label="Height"
              value={Math.round(heightCm)}
              unit="cm"
              onIncrease={() => adjustHeight(1)}
              onDecrease={() => adjustHeight(-1)}
            />
          : <>
              <SetStepper
                label="Height"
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
            label="Weight"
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
              "Pick your sex to continue."
            : "Enter your name to continue."}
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
              "Saving..."
            : isEdit ?
              "Save"
            : "Continue"}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => (isEdit ? router.back() : saveProfile(true))}
          disabled={saving}
          className="py-2 active:opacity-70"
        >
          <Text className="text-center text-base font-semibold text-neutral-500">
            {isEdit ? "Cancel" : "Skip for now"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
