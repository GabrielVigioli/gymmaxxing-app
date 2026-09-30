import { View, Pressable, Text, ScrollView } from "react-native";

import { WorkoutExercise } from "@/types/workoutExercise";
import { usePreferences } from "@/lib/preferences";
import { formatWeight } from "@/utils/units";
import { formatRest, getRestSeconds } from "@/utils/restTime";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

type WorkoutReviewProps = {
  hide: () => void;
  onBack: () => void;
  name: string;
  selectedMuscles: string[];
  exercisesAdded: WorkoutExercise[];
  createWorkout: () => void;
  buttonText: string;
};

export default function WorkoutReview({
  onBack,
  hide,
  name,
  selectedMuscles,
  exercisesAdded,
  createWorkout,
  buttonText,
}: WorkoutReviewProps) {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();

  return (
    <View className="flex-1 px-5">
      <Text className="mb-6 text-3xl font-bold text-white">
        {t.workout.builder.review}
      </Text>

      <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
        <View className="mb-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <Text className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            {t.workout.builder.workout}
          </Text>

          <Text className="text-2xl font-bold text-white">{name}</Text>

          <Text className="mt-3 text-base text-neutral-400">
            {selectedMuscles.length > 0 ?
              selectedMuscles.map(muscleLabel).join(" • ")
            : t.workout.noMusclesAdded}
          </Text>
        </View>

        <View className="rounded-3xl border border-neutral-800 bg-[#151515] p-5">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-bold text-white">
              {t.workout.builder.exercises}
            </Text>

            <View className="rounded-full bg-green-500/10 px-3 py-1">
              <Text className="text-sm font-bold text-green-500">
                {exercisesAdded.length}
              </Text>
            </View>
          </View>

          {exercisesAdded.length === 0 ?
            <Text className="text-base font-semibold text-white">
              {t.workout.builder.noExercisesAdded}
            </Text>
          : exercisesAdded.map((exercise, index) => (
              <View
                key={exercise.id}
                className="mb-3 rounded-2xl border border-neutral-800 bg-[#202020] p-4"
              >
                <View className="flex-row items-center">
                  <Text className="mr-3 text-sm font-bold text-green-500">
                    {String(index + 1).padStart(2, "0")}
                  </Text>

                  <Text className="flex-1 text-base font-bold text-white">
                    {exerciseLabel(exercise.name)}
                  </Text>
                </View>

                <Text className="mt-2 ml-8 text-sm text-neutral-400">
                  {t.workout.exerciseLine(
                    exercise.targetSets,
                    exercise.targetReps,
                  )}
                  {exercise.targetWeight ?
                    ` • ${formatWeight(exercise.targetWeight, unitSystem)}`
                  : ""}
                  {` • ${t.workout.restSuffix(formatRest(getRestSeconds(exercise)))}`}
                </Text>
              </View>
            ))
          }
        </View>
      </ScrollView>

      <View className="gap-3 pb-10 pt-4">
        <Pressable
          className="rounded-2xl bg-green-500 py-4 active:opacity-80"
          onPress={() => {
            createWorkout();
            hide();
          }}
        >
          <Text className="text-center text-lg font-bold text-white">
            {buttonText}
          </Text>
        </Pressable>

        <View className="flex-row gap-3">
          <Pressable
            onPress={onBack}
            className="flex-1 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
          >
            <Text className="text-center text-lg font-bold text-white">
              {t.common.back}
            </Text>
          </Pressable>

          <Pressable
            onPress={hide}
            className="flex-1 rounded-2xl border border-neutral-700 py-4 active:opacity-80"
          >
            <Text className="text-center text-lg font-bold text-white">
              {t.common.cancel}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
