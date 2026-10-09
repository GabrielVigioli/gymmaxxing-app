import { Modal, Pressable, Text } from "react-native";
import { useI18n } from "@/i18n";
import UsernameForm from "@/components/social/UsernameForm";

export default function UsernameEditModal({
  visible,
  current,
  onSaved,
  onClose,
}: {
  visible: boolean;
  current: string | null;
  onSaved: (username: string) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <Pressable
        onPress={onClose}
        className="flex-1 items-center justify-center bg-black/60 p-5"
      >
        <Pressable onPress={() => {}} className="w-full rounded-3xl bg-[#151515] p-6">
          <UsernameForm
            initial={current ?? ""}
            onSaved={(username) => {
              onSaved(username);
              onClose();
            }}
          />
          <Pressable onPress={onClose} className="mt-3 items-center py-3">
            <Text className="font-semibold text-neutral-400">{t.social.close}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
