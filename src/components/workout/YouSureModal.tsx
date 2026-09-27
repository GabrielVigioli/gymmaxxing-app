import { Workout } from "@/types/workout";
import { Modal, View, Text, Pressable } from "react-native";

type YouSureModalProps = {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  workout: Workout;
};

export default function YouSureModal({
  visible,
  onCancel,
  onConfirm,
  workout,
}: YouSureModalProps) {
  return (
    <Modal visible={visible} animationType="fade" transparent>
      <View className="flex-1 items-center justify-center bg-black/60 p-5">
        <View className="w-full rounded-3xl bg-[#151515] p-6">
          <Text className="text-2xl font-bold text-white">Delete workout?</Text>

          <Text className="mt-3 text-base text-neutral-400">
            Are you sure you want to delete {workout.name}?
          </Text>

          <View className="mt-6 flex-row justify-end gap-3">
            <Pressable
              onPress={onCancel}
              className="rounded-xl bg-neutral-800 px-5 py-3"
            >
              <Text className="font-bold text-white">Cancel</Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              className="rounded-xl bg-red-600 px-5 py-3"
            >
              <Text className="font-bold text-white">Delete</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
