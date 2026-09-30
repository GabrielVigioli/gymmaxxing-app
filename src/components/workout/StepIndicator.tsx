import { View } from "react-native";

type StepIndicatorProps = {
  steps: number;
  currentStep: number;
};

export default function StepIndicator({
  steps,
  currentStep,
}: StepIndicatorProps) {
  return (
    <View className="flex-row gap-2">
      {Array.from({ length: steps }).map((_, index) => (
        <View
          key={index}
          className={
            index === currentStep ?
              "h-1.5 w-6 rounded-full bg-green-500"
            : "h-1.5 w-1.5 rounded-full bg-neutral-700"
          }
        />
      ))}
    </View>
  );
}
