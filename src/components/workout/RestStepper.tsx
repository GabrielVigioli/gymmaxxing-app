import { View, Text, Pressable } from "react-native";
import {
  MAX_REST_SECONDS,
  MIN_REST_SECONDS,
  REST_STEP_SECONDS,
  formatRest,
  getDefaultRestSeconds,
  getRestSeconds,
} from "@/utils/restTime";
import { useI18n } from "@/i18n";

type RestStepperProps = {
  exercise: { name: string; restSeconds?: number };
  // undefined = voltar ao padrão do exercício
  onChange: (restSeconds?: number) => void;
};

export default function RestStepper({ exercise, onChange }: RestStepperProps) {
  const { t } = useI18n();
  const restSeconds = getRestSeconds(exercise);

  // Voltar ao padrão guarda "sem valor", assim ele acompanha o padrão do app
  const changeRest = (delta: number) => {
    const next = Math.min(
      MAX_REST_SECONDS,
      Math.max(MIN_REST_SECONDS, restSeconds + delta),
    );
    onChange(next === getDefaultRestSeconds(exercise.name) ? undefined : next);
  };

  return (
    <View className="flex-row items-center justify-between">
      <Text className="text-xs font-semibold uppercase text-neutral-500">
        {t.workout.builder.rest}
        {exercise.restSeconds === undefined ? t.workout.builder.restDefault : ""}
      </Text>
      <View className="flex-row items-center gap-2">
        <Pressable
          onPress={() => changeRest(-REST_STEP_SECONDS)}
          hitSlop={6}
          className="h-8 w-8 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-base font-bold text-white">−</Text>
        </Pressable>
        <Text
          className="w-12 text-center text-base font-semibold text-white"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {formatRest(restSeconds)}
        </Text>
        <Pressable
          onPress={() => changeRest(REST_STEP_SECONDS)}
          hitSlop={6}
          className="h-8 w-8 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-base font-bold text-white">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
