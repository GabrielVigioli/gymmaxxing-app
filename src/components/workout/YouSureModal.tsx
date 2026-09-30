import { Workout } from "@/types/workout";
import { Modal, View, Text, Pressable } from "react-native";
import { useI18n } from "@/i18n";

type YouSureModalProps = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  workout: Workout;
  deleting?: boolean;
};

export default function YouSureModal({
  visible,
  onCancel,
  onConfirm,
  workout,
  deleting,
}: YouSureModalProps) {
  const { t } = useI18n();
  return (
    <Modal visible={visible} animationType="fade" transparent>
      <Pressable
        onPress={deleting ? undefined : onCancel}
        className="flex-1 items-center justify-center bg-black/60 p-5"
      >
        <Pressable
          onPress={() => {}}
          className="w-full rounded-3xl bg-[#151515] p-6"
        >
          <Text className="text-2xl font-bold text-white">
            {t.workout.deleteDialog.title}
          </Text>

          <Text className="mt-3 text-base text-neutral-400">
            {t.workout.deleteDialog.message(
              workout.name,
              workout.exercises.length,
            )}
          </Text>

          <View className="mt-6 flex-row gap-3">
            <Pressable
              onPress={onCancel}
              disabled={deleting}
              className="flex-1 rounded-xl bg-neutral-800 py-3 active:opacity-80"
            >
              <Text className="text-center font-bold text-white">
                {t.common.cancel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              disabled={deleting}
              className={
                deleting ?
                  "flex-1 rounded-xl bg-red-600/60 py-3"
                : "flex-1 rounded-xl bg-red-600 py-3 active:opacity-80"
              }
            >
              <Text className="text-center font-bold text-white">
                {deleting ? t.common.deleting : t.common.delete}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
