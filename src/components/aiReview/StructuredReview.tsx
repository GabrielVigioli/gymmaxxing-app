import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { router } from "expo-router";
import Markdown from "@/components/aiReview/Markdown";
import { exercises as catalog, isBodyweight } from "@/data/exercises";
import { exerciseLabel, useI18n } from "@/i18n";
import { CoachReview, RoutineTweak } from "@/lib/aiReview";
import { applyRoutineTweak, createRoutinesFromPlan } from "@/lib/coachPlan";
import { usePreferences } from "@/lib/preferences";
import { formatLoad } from "@/utils/units";

const Card = ({
  children,
  accent,
}: {
  children: React.ReactNode;
  accent?: boolean;
}) => (
  <View
    className={`mt-4 rounded-3xl border bg-[#151515] p-5 ${accent ? "border-green-600/40" : "border-neutral-800"}`}
  >
    {children}
  </View>
);

const Title = ({ children }: { children: string }) => (
  <Text className="mb-3 text-lg font-bold text-white">{children}</Text>
);

// Ajuste do coach numa rotina existente, aplicado com um toque
function TweakRow({ tweak, first }: { tweak: RoutineTweak; first: boolean }) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const copy = t.aiReview.structured.tweaks;
  const [state, setState] = useState<"idle" | "saving" | "done" | "failed">(
    "idle",
  );

  const change =
    tweak.change === "sets" ? copy.sets(tweak.sets)
    : tweak.change === "reps" ? copy.reps(tweak.reps)
    : tweak.change === "load" ?
      formatLoad(tweak.loadKg, unitSystem, isBodyweight(tweak.exercise))
    : `→ ${tweak.newExerciseLabel}`;

  const apply = async () => {
    setState("saving");
    setState((await applyRoutineTweak(tweak)) ? "done" : "failed");
  };

  return (
    <View className={`flex-row items-center ${first ? "" : "mt-4"}`}>
      <View className="flex-1 pr-3">
        <Text className="text-xs text-neutral-500" numberOfLines={1}>
          {tweak.workout}
        </Text>
        <Text className="text-sm font-semibold text-white" numberOfLines={2}>
          {exerciseLabel(tweak.exercise)}: {change}
        </Text>
        {tweak.why !== "" && (
          <Text className="mt-0.5 text-xs text-neutral-400">{tweak.why}</Text>
        )}
        {state === "failed" && (
          <Text className="mt-0.5 text-xs text-red-400">{copy.failed}</Text>
        )}
      </View>
      {state === "done" ?
        <Text className="text-sm font-semibold text-green-400">
          ✓ {copy.applied}
        </Text>
      : <Pressable
          onPress={apply}
          disabled={state === "saving"}
          accessibilityRole="button"
          className="rounded-full border border-green-500/50 px-3 py-1.5 active:opacity-70"
        >
          {state === "saving" ?
            <ActivityIndicator size="small" color="#22c55e" />
          : <Text className="text-xs font-bold text-green-400">
              {copy.apply}
            </Text>
          }
        </Pressable>
      }
    </View>
  );
}

// Resumo curto primeiro (nota, uma frase, 3 ações); o texto longo e o plano
// ficam fechados em "Ver detalhes"
export default function StructuredReview({
  review,
  previousScore,
}: {
  review: CoachReview;
  // Nota da análise anterior, para a seta de evolução
  previousScore?: number;
}) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const copy = t.aiReview.structured;
  const [creating, setCreating] = useState(false);
  const [details, setDetails] = useState(false);
  const delta = previousScore ? review.score - previousScore : 0;
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    [],
  );

  // Nome do catálogo traduzido; fora do catálogo, o rótulo que a IA escreveu
  const nameOf = (name: string, label: string) =>
    catalog.some((item) => item.name.toLowerCase() === name.toLowerCase()) ?
      exerciseLabel(name)
    : label || name;

  const usePlan = async () => {
    setCreating(true);
    const count = await createRoutinesFromPlan(review.plan.days);
    if (mounted.current) setCreating(false);
    if (count === 0) {
      Alert.alert(copy.createFailed);
    } else {
      Alert.alert(copy.created(count), undefined, [
        { text: t.common.cancel, style: "cancel" },
        {
          text: copy.goToWorkout,
          onPress: () => router.navigate("/(tabs)/Workout"),
        },
      ]);
    }
  };

  const confirmPlan = () =>
    Alert.alert(copy.confirmTitle, copy.confirmText(review.plan.days.length), [
      { text: t.common.cancel, style: "cancel" },
      { text: copy.usePlan, onPress: usePlan },
    ]);

  return (
    <View>
      <Card>
        <View className="flex-row items-center">
          <View className="mr-4 items-center">
            <Text className="text-4xl font-bold text-green-500">
              {review.score}
            </Text>
            <Text className="text-xs text-neutral-500">{copy.outOf}</Text>
            {delta !== 0 && (
              <Text
                className={`mt-1 text-xs font-bold ${delta > 0 ? "text-green-400" : "text-amber-300"}`}
              >
                {delta > 0 ? `↑ +${delta}` : `↓ ${delta}`}
              </Text>
            )}
          </View>
          <Text className="flex-1 text-base leading-6 text-neutral-300">
            {review.summary}
          </Text>
        </View>
      </Card>

      {review.actions.length > 0 && (
        <Card>
          <Title>{copy.actions}</Title>
          {review.actions.map((action, index) => (
            <View key={index} className={`flex-row ${index > 0 ? "mt-4" : ""}`}>
              <Text className="w-7 text-base font-bold leading-6 text-green-500">
                {index + 1}.
              </Text>
              <View className="flex-1">
                <Text className="text-base font-semibold leading-6 text-white">
                  {action.title}
                </Text>
                {details && (
                  <Text className="mt-1 text-sm leading-5 text-neutral-400">
                    {action.detail}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </Card>
      )}

      {(review.tweaks ?? []).length > 0 && (
        <Card>
          <Title>{copy.tweaks.title}</Title>
          {review.tweaks.map((tweak, index) => (
            <TweakRow key={index} tweak={tweak} first={index === 0} />
          ))}
        </Card>
      )}

      <Pressable
        onPress={() => setDetails((open) => !open)}
        accessibilityRole="button"
        className="mt-4 flex-row items-center justify-center rounded-2xl border border-neutral-800 py-3 active:opacity-70"
      >
        <Text className="text-sm font-semibold text-neutral-300">
          {details ? copy.hideDetails : copy.showDetails} {details ? "▴" : "▾"}
        </Text>
      </Pressable>

      {details &&
        review.sections.map((section, index) => (
          <Card key={index}>
            <Title>{section.title}</Title>
            <Markdown content={section.body} />
          </Card>
        ))}

      {details && (
        <Card accent>
          <Title>{copy.nextWeeks}</Title>
          <Text className="text-base leading-6 text-neutral-300">
            {review.plan.overview}
          </Text>

          {review.plan.days.map((day, dayIndex) => (
            <View
              key={dayIndex}
              className="mt-5 border-t border-neutral-800 pt-4"
            >
              <Text className="text-base font-bold text-white">{day.name}</Text>
              {day.exercises.map((exercise, index) => {
                const details = [
                  `${exercise.sets} × ${exercise.reps}`,
                  exercise.loadKg > 0 &&
                    formatLoad(
                      exercise.loadKg,
                      unitSystem,
                      isBodyweight(exercise.name),
                    ),
                  exercise.rpe > 0 && copy.rpe(exercise.rpe),
                ].filter(Boolean);
                return (
                  <View key={index} className="mt-3">
                    <Text className="text-base text-white">
                      {nameOf(exercise.name, exercise.label)}
                    </Text>
                    <Text className="text-sm text-neutral-400">
                      {details.join(" · ")}
                    </Text>
                    {exercise.note !== "" && (
                      <Text className="mt-0.5 text-xs text-neutral-500">
                        {exercise.note}
                      </Text>
                    )}
                  </View>
                );
              })}
            </View>
          ))}

          <Text className="mt-5 text-sm font-semibold uppercase tracking-wider text-neutral-400">
            {copy.progression}
          </Text>
          <Text className="mt-1 text-base leading-6 text-neutral-300">
            {review.plan.progressionRule}
          </Text>

          {review.plan.days.length > 0 && (
            <Pressable
              onPress={confirmPlan}
              disabled={creating}
              accessibilityRole="button"
              className={`mt-5 h-14 flex-row items-center justify-center gap-2 rounded-2xl ${creating ? "bg-neutral-800" : "bg-green-600 active:opacity-80"}`}
            >
              {creating && <ActivityIndicator size="small" color="#22c55e" />}
              <Text className="text-base font-bold text-white">
                {creating ? t.common.saving : copy.usePlan}
              </Text>
            </Pressable>
          )}
        </Card>
      )}
    </View>
  );
}
