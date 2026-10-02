import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Switch,
} from "react-native";
import { useEffect, useState } from "react";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "@/lib/supabase";
import { createWorkout } from "@/lib/workouts";
import ChoiceCard from "@/components/ChoiceCard";
import {
  DAYS_RANGE,
  PROGRAMS,
  ProgramId,
  PlanEquipment,
  PlanExperience,
  PlanGoal,
  SESSION_MINUTES,
  generatePlan,
} from "@/utils/workoutPlan";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

import { getCurrentUser } from "@/lib/currentUser";
import {
  loadWeeklyGoal,
  refreshReminders,
  saveWeeklyGoal,
} from "@/lib/weeklyGoal";
type Step =
  | "choice"
  | "program"
  | "goal"
  | "experience"
  | "days"
  | "minutes"
  | "equipment"
  | "preview";


// Pausa curta para o usuário ver que o plano está sendo montado
const GENERATING_MS = 1200;

const days = Array.from(
  { length: DAYS_RANGE.max - DAYS_RANGE.min + 1 },
  (_, index) => DAYS_RANGE.min + index,
);

export default function PlanSetupScreen() {
  const { t } = useI18n();
  const { from } = useLocalSearchParams<{ from?: string }>();
  const fromOnboarding = from === "onboarding";
  // Programa pronto pula o questionário: escolhe e vai direto para a prévia
  const [program, setProgram] = useState<ProgramId | null>(null);
  const [usingPrograms, setUsingPrograms] = useState(false);
  const steps: Step[] =
    usingPrograms ?
      ["choice", "program", "preview"]
    : ["choice", "goal", "experience", "days", "minutes", "equipment", "preview"];

  const [stepIndex, setStepIndex] = useState(0);
  const [goal, setGoal] = useState<PlanGoal | null>(null);
  const [experience, setExperience] = useState<PlanExperience | null>(null);
  const [daysPerWeek, setDaysPerWeek] = useState(3);
  // Os dias por semana viram a meta semanal; o lembrete já vem ligado, mas à vista
  const [remind, setRemind] = useState(true);
  useEffect(() => {
    loadWeeklyGoal().then((goal) => {
      if (goal.perWeek > 0) setRemind(goal.reminder);
    });
  }, []);
  const [minutesPerSession, setMinutesPerSession] = useState(60);
  const [equipment, setEquipment] = useState<PlanEquipment | null>(null);
  const [saving, setSaving] = useState(false);
  // Treinos do plano já salvos: tentar de novo continua daqui, sem duplicar
  const [savedCount, setSavedCount] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [generating, setGenerating] = useState(false);

  const step = steps[stepIndex];

  useEffect(() => {
    if (!generating) return;

    const timer = setTimeout(() => {
      setGenerating(false);
      setStepIndex((prev) => prev + 1);
    }, GENERATING_MS);
    return () => clearTimeout(timer);
  }, [generating]);

  const goNext = () => {
    if (step === "preview") {
      savePlan();
    } else if (step === "equipment") {
      setGenerating(true);
    } else {
      setStepIndex((prev) => prev + 1);
    }
  };
  const plan =
    goal && experience && equipment ?
      generatePlan({
        goal,
        experience,
        daysPerWeek,
        minutesPerSession,
        equipment,
      })
    : [];

  const leave = () => {
    if (fromOnboarding) {
      router.replace("/(tabs)/Home");
    } else {
      router.back();
    }
  };

  const buildOwn = () => router.replace("/(tabs)/Workout");

  const chooseMode = (programs: boolean) => {
    setUsingPrograms(programs);
    setStepIndex(1);
  };

  const pickProgram = (id: ProgramId) => {
    const answers = PROGRAMS.find((item) => item.id === id)!.answers;
    setProgram(id);
    setGoal(answers.goal);
    setExperience(answers.experience);
    setDaysPerWeek(answers.daysPerWeek);
    setMinutesPerSession(answers.minutesPerSession);
    setEquipment(answers.equipment);
  };

  const savePlan = async () => {
    if (saving) return;

    setSaving(true);
    setErrorMessage(null);

    const user = await getCurrentUser();

    if (!user) {
      setSaving(false);
      router.replace("/Login");
      return;
    }

    // Entra depois dos treinos que já existem, incluindo os deste plano
    const { count } = await supabase
      .from("workouts")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id);

    for (let index = savedCount; index < plan.length; index++) {
      const id = await createWorkout(
        user.id,
        plan[index],
        (count ?? 0) + index - savedCount,
      );
      if (!id) {
        setSaving(false);
        setErrorMessage(
          t.plan.saveFailed,
        );
        return;
      }
      setSavedCount(index + 1);
    }

    const goal = await loadWeeklyGoal();
    await saveWeeklyGoal({ ...goal, perWeek: daysPerWeek, reminder: remind });
    refreshReminders();

    setSaving(false);
    if (fromOnboarding) {
      router.replace("/(tabs)/Workout");
    } else {
      router.back();
    }
  };

  const canGoNext =
    (step === "program" && program !== null) ||
    (step === "goal" && goal !== null) ||
    (step === "experience" && experience !== null) ||
    step === "days" ||
    step === "minutes" ||
    (step === "equipment" && equipment !== null) ||
    (step === "preview" && plan.length > 0);

  if (generating || saving) {
    return (
      <View className="flex-1 items-center justify-center bg-[#0A0A0A] px-8">
        <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
          <ActivityIndicator size="large" color="#22c55e" />
        </View>
        <Text className="text-center text-2xl font-bold text-white">
          {generating ? t.plan.building : t.plan.savingTitle}
        </Text>
        <Text className="mt-2 text-center text-base text-neutral-400">
          {generating ?
            t.plan.buildingHint
          : t.plan.savingProgress(
              Math.min(savedCount + 1, plan.length),
              plan.length,
            )}
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#0A0A0A] px-5 pt-16">
      <View className="flex-row items-center justify-between">
        <View className="flex-1 flex-row gap-1.5 pr-6">
          {steps.map((item, index) => (
            <View
              key={item}
              className={
                index <= stepIndex ?
                  "h-1.5 flex-1 rounded-full bg-green-500"
                : "h-1.5 flex-1 rounded-full bg-neutral-800"
              }
            />
          ))}
        </View>
        <Pressable
          onPress={leave}
          disabled={saving}
          className="py-2 active:opacity-70"
        >
          <Text className="text-base font-semibold text-neutral-500">
            {fromOnboarding ? t.common.skip : t.common.cancel}
          </Text>
        </Pressable>
      </View>

      <Text className="mt-10 text-3xl font-bold text-white">
        {t.plan.steps[step].title}
      </Text>
      <Text className="mt-2 text-base text-neutral-400">
        {t.plan.steps[step].helper}
      </Text>

      <ScrollView
        className="mt-8 flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerClassName="pb-4"
      >
        {step === "choice" && (
          <>
            <ChoiceCard
              icon="📋"
              title={t.plan.choice.program}
              subtitle={t.plan.choice.programHint}
              selected={false}
              onPress={() => chooseMode(true)}
            />
            <ChoiceCard
              icon="✨"
              title={t.plan.choice.plan}
              subtitle={t.plan.choice.planHint}
              selected={false}
              onPress={() => chooseMode(false)}
            />
            {fromOnboarding && (
              <ChoiceCard
                icon="🛠️"
                title={t.plan.choice.own}
                subtitle={t.plan.choice.ownHint}
                selected={false}
                onPress={buildOwn}
              />
            )}
          </>
        )}

        {step === "program" &&
          PROGRAMS.map((item) => (
            <ChoiceCard
              key={item.id}
              icon={item.icon}
              title={t.plan.programs[item.id].name}
              subtitle={`${t.plan.programs[item.id].description}
${t.plan.programMeta(
                item.answers.daysPerWeek,
                item.answers.minutesPerSession,
              )}`}
              selected={program === item.id}
              onPress={() => pickProgram(item.id)}
            />
          ))}

        {step === "goal" && (
          <>
            <ChoiceCard
              icon="💪"
              title={t.plan.goal.muscle}
              subtitle={t.plan.goal.muscleHint}
              selected={goal === "muscle"}
              onPress={() => setGoal("muscle")}
            />
            <ChoiceCard
              icon="🏋️"
              title={t.plan.goal.strength}
              subtitle={t.plan.goal.strengthHint}
              selected={goal === "strength"}
              onPress={() => setGoal("strength")}
            />
            <ChoiceCard
              icon="❤️"
              title={t.plan.goal.general}
              subtitle={t.plan.goal.generalHint}
              selected={goal === "general"}
              onPress={() => setGoal("general")}
            />
          </>
        )}

        {step === "experience" && (
          <>
            <ChoiceCard
              icon="🌱"
              title={t.plan.experience.beginner}
              subtitle={t.plan.experience.beginnerHint}
              selected={experience === "beginner"}
              onPress={() => setExperience("beginner")}
            />
            <ChoiceCard
              icon="📈"
              title={t.plan.experience.intermediate}
              subtitle={t.plan.experience.intermediateHint}
              selected={experience === "intermediate"}
              onPress={() => setExperience("intermediate")}
            />
            <ChoiceCard
              icon="🔥"
              title={t.plan.experience.advanced}
              subtitle={t.plan.experience.advancedHint}
              selected={experience === "advanced"}
              onPress={() => setExperience("advanced")}
            />
          </>
        )}

        {step === "days" && (
          <>
            <View className="flex-row gap-2">
              {days.map((value) => (
                <Pressable
                  key={value}
                  onPress={() => setDaysPerWeek(value)}
                  className={
                    value === daysPerWeek ?
                      "h-16 flex-1 items-center justify-center rounded-2xl border-2 border-green-500 bg-green-500/10"
                    : "h-16 flex-1 items-center justify-center rounded-2xl border-2 border-neutral-800 bg-[#151515]"
                  }
                >
                  <Text className="text-2xl font-bold text-white">{value}</Text>
                </Pressable>
              ))}
            </View>
            <Text className="mt-4 text-center text-sm text-neutral-400">
              {daysPerWeek <= 3 ?
                t.plan.split.fullBody
              : daysPerWeek === 4 ?
                t.plan.split.upperLower
              : t.plan.split.ppl}
            </Text>

            <View className="mt-6 rounded-2xl border border-neutral-800 bg-[#151515] p-4">
              <View className="flex-row items-center justify-between">
                <View className="flex-1 pr-3">
                  <Text className="text-base font-semibold text-white">
                    {t.plan.goalReminder.title}
                  </Text>
                  <Text className="mt-0.5 text-xs text-neutral-400">
                    {t.plan.goalReminder.hint(daysPerWeek)}
                  </Text>
                </View>
                <Switch
                  value={remind}
                  onValueChange={setRemind}
                  trackColor={{ false: "#404040", true: "#16a34a" }}
                  thumbColor="#fff"
                />
              </View>
            </View>
          </>
        )}

        {step === "minutes" &&
          SESSION_MINUTES.map((value) => (
            <ChoiceCard
              key={value}
              icon="⏱️"
              title={
                t.plan.minutes(
                  value,
                  value === SESSION_MINUTES[SESSION_MINUTES.length - 1],
                )
              }
              selected={minutesPerSession === value}
              onPress={() => setMinutesPerSession(value)}
            />
          ))}

        {step === "equipment" && (
          <>
            <ChoiceCard
              icon="🏢"
              title={t.plan.equipment.gym}
              subtitle={t.plan.equipment.gymHint}
              selected={equipment === "gym"}
              onPress={() => setEquipment("gym")}
            />
            <ChoiceCard
              icon="🏠"
              title={t.plan.equipment.dumbbells}
              subtitle={t.plan.equipment.dumbbellsHint}
              selected={equipment === "dumbbells"}
              onPress={() => setEquipment("dumbbells")}
            />
            <ChoiceCard
              icon="🤸"
              title={t.plan.equipment.bodyweight}
              subtitle={t.plan.equipment.bodyweightHint}
              selected={equipment === "bodyweight"}
              onPress={() => setEquipment("bodyweight")}
            />
          </>
        )}

        {step === "preview" &&
          plan.map((workout) => (
            <View
              key={workout.name}
              className="mb-3 rounded-3xl border border-neutral-800 bg-[#151515] p-5"
            >
              <Text className="text-lg font-bold text-white">
                {workout.name}
              </Text>
              <Text className="mt-1 text-sm text-neutral-400">
                {workout.muscleGroups.map(muscleLabel).join(" • ")}
              </Text>
              <View className="mt-4 border-t border-neutral-800 pt-3">
                {workout.exercises.map((exercise) => (
                  <View
                    key={exercise.id}
                    className="mt-1.5 flex-row items-center justify-between"
                  >
                    <Text className="flex-1 pr-3 text-sm text-neutral-300">
                      {exerciseLabel(exercise.name)}
                    </Text>
                    <Text
                      className="text-sm font-semibold text-neutral-400"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {exercise.targetSets} × {exercise.targetReps}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          ))}
        {step === "preview" && usingPrograms && (
          <View className="mt-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4">
            <View className="flex-row items-center justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-base font-semibold text-white">
                  {t.plan.goalReminder.title}
                </Text>
                <Text className="mt-0.5 text-xs text-neutral-400">
                  {t.plan.goalReminder.hint(daysPerWeek)}
                </Text>
              </View>
              <Switch
                value={remind}
                onValueChange={setRemind}
                trackColor={{ false: "#404040", true: "#16a34a" }}
                thumbColor="#fff"
              />
            </View>
          </View>
        )}
      </ScrollView>

      {step !== "choice" && (
        <View className="gap-3 pb-10 pt-4">
          {errorMessage && (
            <Text className="text-center text-sm font-semibold text-red-500">
              {errorMessage}
            </Text>
          )}

          <View className="flex-row gap-3">
            {/* Com parte do plano salva, mudar as respostas geraria outro plano */}
            {stepIndex > 0 && savedCount === 0 && (
              <Pressable
                onPress={() => setStepIndex((prev) => prev - 1)}
                disabled={saving}
                className="flex-1 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
              >
                <Text className="text-center text-lg font-bold text-white">
                  {t.common.back}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={goNext}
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
                : step === "preview" ?
                  t.plan.save(plan.length)
                : t.common.next}
              </Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}
