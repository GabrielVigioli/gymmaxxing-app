import { Pressable, Text, TextInput, View } from "react-native";
import {
  EQUIPMENTS,
  EXPERIENCES,
  EquipmentKind,
  Experience,
  TRAINING_GOALS,
  TrainingGoal,
} from "@/lib/preferences";
import { useI18n } from "@/i18n";

export const INJURIES_MAX = 300;

function ChipGroup<T extends string>({
  label,
  options,
  names,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  names: Record<T, string>;
  value: T | null | T[];
  onChange: (value: T | null | T[]) => void;
}) {
  // Lista = múltipla escolha; valor único = escolha opcional
  const multi = Array.isArray(value);
  return (
    <View className="mb-6">
      <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
        {label}
      </Text>
      <View className="flex-row flex-wrap gap-2">
        {options.map((option) => {
          const on = multi ? value.includes(option) : option === value;
          return (
            <Pressable
              key={option}
              // Tocar de novo tira a escolha
              onPress={() =>
                onChange(
                  multi ?
                    on ? value.filter((v) => v !== option) : [...value, option]
                  : on ? null
                  : option,
                )
              }
              accessibilityRole={multi ? "checkbox" : "radio"}
              accessibilityState={multi ? { checked: on } : { selected: on }}
              className={`min-h-11 justify-center rounded-2xl border px-4 active:opacity-70 ${on ? "border-green-500 bg-green-500/10" : "border-neutral-800 bg-[#151515]"}`}
            >
              <Text
                className={`text-sm font-semibold ${on ? "text-green-500" : "text-white"}`}
              >
                {names[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export type TrainingProfile = {
  goals: TrainingGoal[];
  experience: Experience | null;
  equipment: EquipmentKind | null;
  injuries: string;
};

// Usado na etapa do onboarding e no formulário de edição do perfil
export default function TrainingProfileFields({
  value,
  onChange,
}: {
  value: TrainingProfile;
  onChange: (value: TrainingProfile) => void;
}) {
  const { t } = useI18n();
  const copy = t.onboarding.training;

  return (
    <View>
      <ChipGroup
        label={copy.goalLabel}
        options={TRAINING_GOALS}
        names={copy.goals}
        value={value.goals}
        onChange={(goals) => onChange({ ...value, goals: goals as TrainingGoal[] })}
      />
      <ChipGroup
        label={copy.experienceLabel}
        options={EXPERIENCES}
        names={copy.experiences}
        value={value.experience}
        onChange={(experience) => onChange({ ...value, experience: experience as Experience | null })}
      />
      <ChipGroup
        label={copy.equipmentLabel}
        options={EQUIPMENTS}
        names={copy.equipments}
        value={value.equipment}
        onChange={(equipment) => onChange({ ...value, equipment: equipment as EquipmentKind | null })}
      />
      <Text className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-400">
        {copy.injuriesLabel}
      </Text>
      <TextInput
        value={value.injuries}
        onChangeText={(injuries) => onChange({ ...value, injuries })}
        placeholder={copy.injuriesPlaceholder}
        placeholderTextColor="#71717A"
        multiline
        maxLength={INJURIES_MAX}
        className="min-h-24 rounded-2xl border border-neutral-800 bg-[#151515] p-4 text-base text-white"
        style={{ textAlignVertical: "top" }}
      />
    </View>
  );
}
