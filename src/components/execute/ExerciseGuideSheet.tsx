import { Ionicons } from "@expo/vector-icons";
import { Modal, View, Text, Pressable, ScrollView } from "react-native";
import MuscleBody, { TRAINED_COLORS } from "@/components/MuscleBody";
import { getMuscleInvolvement, toIntensityLevels } from "@/utils/muscleWork";

import { ExerciseGuide } from "@/types/exerciseGuide";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";

type ExerciseGuideSheetProps = {
  visible: boolean;
  onClose: () => void;
  name: string;
  muscleGroup: string;
  guide: ExerciseGuide | null;
};

function GuideSection({
  title,
  items,
  numbered,
}: {
  title: string;
  items: string[];
  numbered?: boolean;
}) {
  return (
    <View className="mt-6">
      <Text className="mb-3 text-base font-bold text-white">{title}</Text>

      {items.map((item, index) => (
        <View key={item} className="mb-3 flex-row">
          <View
            className={
              numbered ?
                "mr-3 h-6 w-6 items-center justify-center rounded-full bg-green-500/15"
              : "mr-3 mt-2 h-1.5 w-1.5 rounded-full bg-red-400"
            }
          >
            {numbered && (
              <Text className="text-xs font-bold text-green-500">
                {index + 1}
              </Text>
            )}
          </View>
          <Text className="flex-1 text-base leading-6 text-neutral-300">
            {item}
          </Text>
        </View>
      ))}
    </View>
  );
}

export default function ExerciseGuideSheet({
  visible,
  onClose,
  name,
  muscleGroup,
  guide,
}: ExerciseGuideSheetProps) {
  const { t } = useI18n();
  const involvement = getMuscleInvolvement(name, muscleGroup);
  const secondary = Object.entries(involvement)
    .filter(([group]) => group !== muscleGroup)
    .sort((a, b) => b[1] - a[1])
    .map(([group]) => muscleLabel(group).toLowerCase());

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View className="flex-1 justify-end bg-black/60">
        <Pressable className="flex-1" onPress={onClose} />

        <View className="max-h-[85%] rounded-t-3xl border-t border-neutral-800 bg-[#151515]">
          <View className="items-center pt-3">
            <View className="h-1 w-10 rounded-full bg-neutral-700" />
          </View>

          <ScrollView
            contentContainerClassName="px-5 pt-4 pb-4"
            showsVerticalScrollIndicator={false}
          >
            <Text className="text-2xl font-bold text-white">
              {exerciseLabel(name)}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.execute.guide.targets}{" "}
              {muscleLabel(muscleGroup).toLowerCase()}
              {secondary.length > 0 ?
                t.execute.guide.alsoWorks(secondary.join(", "))
              : ""}
            </Text>

            <View className="mt-5 rounded-2xl border border-neutral-800 bg-[#0A0A0A] py-4">
              <MuscleBody
                intensityByGroup={toIntensityLevels(
                  involvement,
                  TRAINED_COLORS.length,
                )}
                colors={TRAINED_COLORS}
                scale={0.55}
              />
              <View className="mt-3 flex-row items-center justify-center gap-2">
                <Text className="text-xs text-neutral-500">
                  {t.execute.guide.helps}
                </Text>
                {TRAINED_COLORS.map((color) => (
                  <View
                    key={color}
                    className="h-2.5 w-6 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                ))}
                <Text className="text-xs text-neutral-500">
                  {t.execute.guide.main}
                </Text>
              </View>
            </View>

            <View
              className="mt-5 w-full items-center justify-center self-center rounded-2xl border border-neutral-800 bg-[#0A0A0A]"
              style={{ aspectRatio: 16 / 9 }}
            >
              <View className="h-14 w-14 items-center justify-center rounded-full bg-neutral-800">
                <Ionicons name="play" size={24} color="#a3a3a3" />
              </View>
              <Text className="mt-3 text-center text-sm text-neutral-500">
                {t.execute.guide.videoSoon}
              </Text>
            </View>

            {guide ?
              <>
                <GuideSection
                  title={t.execute.guide.setup}
                  items={guide.setup}
                  numbered
                />
                <GuideSection
                  title={t.execute.guide.movement}
                  items={guide.movement}
                  numbered
                />
                <GuideSection
                  title={t.execute.guide.mistakes}
                  items={guide.mistakes}
                />
              </>
            : <Text className="mt-6 text-sm text-neutral-500">
                {t.execute.guide.comingSoon}
              </Text>
            }
          </ScrollView>

          <View className="border-t border-neutral-800 px-5 pb-10 pt-4">
            <Pressable
              onPress={onClose}
              className="rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Text className="text-center text-lg font-bold text-white">
                {t.execute.guide.gotIt}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
