import { View, Text, Pressable, TextInput } from "react-native";
import { useState } from "react";
import Checkbox from "expo-checkbox"; //

type WorkoutBasicInfoProps = {
  name: string;
  setName: (name: string) => void;
  selectedMuscles: string[];
  setSelectedMuscles: (muscles: string[]) => void;
  hide: () => void;
  onNext: () => void;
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
  const muscleGroups = [
    "Chest",
    "Back",
    "Shoulders",
    "Biceps",
    "Triceps",
    "Legs",
    "Abs",
  ];
  return (
    <View className="flex bg-background flex-1 mt-16 justify-center p-4">
      <Text className="text-xl mb-8 font-bold text-white">Workout Name:</Text>

      <TextInput
        value={name}
        onChangeText={setName}
        placeholder="Workout name"
        placeholderTextColor="#A1A1AA"
        className="rounded-xl bg-[#202020] p-4 text-white mb-8"
      />
      <Text className="text-xl mb-8 font-bold text-white">Muscle Groups:</Text>
      <View className="flex-row flex-wrap gap-">
        {muscleGroups.map((muscle) => (
          <View key={muscle} className="flex-row items-center w-1/3 mb-6">
            <Checkbox
              value={selectedMuscles.includes(muscle)}
              onValueChange={() => toggleMuscle(muscle)}
              color="white"
            />

            <Text className="ml-2 text-white font-bold">{muscle}</Text>
          </View>
        ))}
      </View>
      <View className="mt-auto mb-16">
        <View className="flex flex-row justify-evenly">
          <Pressable
            onPress={() => {
              if (name === "") {
                setName("Workout 1");
              }
              onNext();
            }}
            className="rounded-xl bg-blue-500 px-16 py-4"
          >
            <Text className="text-center text-xl font-bold text-white">
              Next
            </Text>
          </Pressable>
          <Pressable
            onPress={hide}
            className="rounded-xl bg-red-600 px-5 py-4 "
          >
            <Text className="text-center text-xl font-bold text-white">
              Cancel
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
