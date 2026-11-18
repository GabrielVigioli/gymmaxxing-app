import { View, Text } from "react-native";
import MuscleBody, { TRAINED_COLORS } from "@/components/MuscleBody";
import { WorkoutExercise } from "@/types/workoutExercise";
import {
  effectiveSets,
  formatMuscleSets,
  sumMuscleSets,
  toIntensityLevels,
} from "@/utils/muscleWork";
import { muscleLabel, useI18n } from "@/i18n";

// Resumo somente leitura: o que as séries planejadas trabalham
export default function WorkoutMuscleSummary({
  exercises,
}: {
  exercises: WorkoutExercise[];
}) {
  const { t } = useI18n();

  const muscleSets = Object.entries(
    sumMuscleSets(
      exercises.map((exercise) => ({
        name: exercise.name,
        muscleGroup: exercise.muscleGroup,
        // Campo vazio enquanto a pessoa digita não vira NaN no desenho
        sets: exercise.targetSets || 0,
      })),
    ),
  ).sort((a, b) => effectiveSets(b[1]) - effectiveSets(a[1]));

  if (muscleSets.length === 0) return null;

  const muscleIntensity = toIntensityLevels(
    Object.fromEntries(
      muscleSets.map(([group, sets]) => [group, effectiveSets(sets)]),
    ),
    TRAINED_COLORS.length,
  );

  return (
    <View className="rounded-2xl border border-neutral-800 bg-[#151515] p-4">
      <Text className="mb-1 text-base font-bold text-white">
        {t.workout.detail.musclesWorked}
      </Text>
      <Text className="mb-4 text-xs text-neutral-500">
        {t.workout.detail.musclesHint}
      </Text>
      <MuscleBody
        intensityByGroup={muscleIntensity}
        colors={TRAINED_COLORS}
        scale={0.6}
      />
      <View className="mt-4 flex-row flex-wrap gap-2">
        {muscleSets.map(([group, sets]) => (
          <View
            key={group}
            className="rounded-full border border-neutral-800 bg-[#0A0A0A] px-3 py-1.5"
          >
            <Text
              className={
                sets.direct > 0 ?
                  "text-xs font-semibold text-neutral-300"
                : "text-xs font-semibold text-neutral-500"
              }
            >
              {muscleLabel(group)}, {formatMuscleSets(sets)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}
