import { View, Text, Pressable, TextInput, ScrollView } from "react-native";
import MuscleBody from "@/components/MuscleBody";
import { MUSCLE_GROUPS } from "@/data/muscleGroups";

type WorkoutBasicInfoProps = {
  name: string;
  setName: (name: string) => void;
  selectedMuscles: string[];
  setSelectedMuscles: (muscles: string[]) => void;
  hide: () => void;
  onNext: () => void;
};

const suggestName = (muscles: string[]) => {
  if (muscles.length === 0) return "My workout";
  if (muscles.length <= 2) return muscles.join(" & ");
  return `${muscles.slice(0, 2).join(", ")} & more`;
};

export default function WorkoutBasicInfo({
  hide,
  onNext,
  name,
  setName,
  selectedMuscles,
  setSelectedMuscles,
}: WorkoutBasicInfoProps) {
  const toggleMuscle = (muscle: string) => {
    if (selectedMuscles.includes(muscle)) {
      setSelectedMuscles(
        selectedMuscles.filter((item: string) => item !== muscle),
      );
    } else {
      setSelectedMuscles([...selectedMuscles, muscle]);
    }
  };

  const canContinue = selectedMuscles.length > 0;
  const suggestedName = suggestName(selectedMuscles);

  const handleNext = () => {
    if (!canContinue) return;
    if (name.trim() === "") {
      setName(suggestedName);
    }
    onNext();
  };

  return (
    <View className="flex-1">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-4"
        showsVerticalScrollIndicator={false}
      >
        <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
          Workout Name
        </Text>

        <TextInput
          value={name}
          onChangeText={setName}
          placeholder={suggestedName}
          placeholderTextColor="#71717A"
          maxLength={40}
          className="rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
        />
        <Text className="mt-2 mb-8 text-xs text-neutral-500">
          Leave it empty to use "{suggestedName}".
        </Text>

        <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
          Muscle Groups
        </Text>

        <View className="flex-row flex-wrap gap-2">
          {MUSCLE_GROUPS.map((muscle) => {
            const selected = selectedMuscles.includes(muscle);
            return (
              <Pressable
                key={muscle}
                onPress={() => toggleMuscle(muscle)}
                className={
                  selected ?
                    "rounded-full border border-green-500 bg-green-500/10 px-4 py-2"
                  : "rounded-full border border-neutral-800 bg-[#151515] px-4 py-2"
                }
              >
                <Text
                  className={
                    selected ?
                      "font-semibold text-green-500"
                    : "font-semibold text-neutral-300"
                  }
                >
                  {muscle}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View className="mt-6 rounded-3xl border border-neutral-800 bg-[#151515] py-4">
          <MuscleBody
            intensityByGroup={Object.fromEntries(
              selectedMuscles.map((muscle) => [muscle, 1]),
            )}
            colors={["#22c55e"]}
            scale={0.7}
            onGroupPress={toggleMuscle}
          />
          <Text className="mt-2 text-center text-xs text-neutral-500">
            Tap a muscle to select it
          </Text>
        </View>
      </ScrollView>

      <View className="gap-3 px-5 pb-10 pt-4">
        {!canContinue && (
          <Text className="text-center text-sm text-neutral-400">
            Pick at least one muscle group to continue.
          </Text>
        )}

        <Pressable
          onPress={handleNext}
          disabled={!canContinue}
          className={
            canContinue ?
              "rounded-2xl bg-green-500 py-4 active:opacity-80"
            : "rounded-2xl bg-neutral-800 py-4"
          }
        >
          <Text
            className={
              canContinue ?
                "text-center text-lg font-bold text-white"
              : "text-center text-lg font-bold text-neutral-500"
            }
          >
            Next
          </Text>
        </Pressable>

        <Pressable
          onPress={hide}
          className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
        >
          <Text className="text-center text-lg font-bold text-white">
            Cancel
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
