import { Modal, View, Text, Pressable } from "react-native";

type ConfirmDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export default function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} animationType="fade" transparent>
      <Pressable
        onPress={onCancel}
        className="flex-1 items-center justify-center bg-black/60 p-5"
      >
        <Pressable
          onPress={() => {}}
          className="w-full rounded-3xl bg-[#151515] p-6"
        >
          <Text className="text-2xl font-bold text-white">{title}</Text>
          <Text className="mt-3 text-base text-neutral-400">{message}</Text>

          <View className="mt-6 flex-row gap-3">
            <Pressable
              onPress={onCancel}
              className="flex-1 rounded-xl bg-neutral-800 py-3 active:opacity-80"
            >
              <Text className="text-center font-bold text-white">
                {cancelLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={onConfirm}
              className={
                destructive ?
                  "flex-1 rounded-xl bg-red-600 py-3 active:opacity-80"
                : "flex-1 rounded-xl bg-green-500 py-3 active:opacity-80"
              }
            >
              <Text className="text-center font-bold text-white">
                {confirmLabel}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
