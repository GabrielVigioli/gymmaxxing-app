import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import WorkoutShareCard, { WorkoutShareCardProps } from "./WorkoutShareCard";
import { shareCardImage } from "@/lib/shareCard";
import { useI18n } from "@/i18n";

type Props = {
  visible: boolean;
  onClose: () => void;
  card: Omit<WorkoutShareCardProps, "width">;
};

// Espaço reservado para os botões abaixo do preview
const CONTROLS_HEIGHT = 170;

export default function ShareWorkoutSheet({ visible, onClose, card }: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const cardRef = useRef<View>(null);
  const mounted = useRef(true);
  const [sharing, setSharing] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (visible) setFailed(false);
  }, [visible]);

  const cardWidth = Math.min(
    width - 48,
    ((height - insets.top - insets.bottom - CONTROLS_HEIGHT) * 9) / 16,
  );

  const share = async () => {
    if (sharing) return;
    setSharing(true);
    setFailed(false);
    const ok = await shareCardImage(cardRef, t.progress.session.share);
    if (!mounted.current) return;
    setSharing(false);
    setFailed(!ok);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        className="flex-1 items-center justify-center bg-black/90"
        style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}
      >
        <View ref={cardRef} collapsable={false}>
          <WorkoutShareCard {...card} width={cardWidth} />
        </View>

        <View className="mt-5 w-full px-6" style={{ maxWidth: 420 }}>
          {failed && (
            <Text
              accessibilityRole="alert"
              className="mb-3 text-center text-sm text-red-400"
            >
              {t.progress.session.shareFailed}
            </Text>
          )}
          <Pressable
            onPress={share}
            disabled={sharing}
            accessibilityRole="button"
            className="h-12 items-center justify-center rounded-2xl bg-green-500 active:opacity-80"
          >
            {sharing ?
              <ActivityIndicator color="#fff" />
            : <Text className="text-base font-bold text-white">
                {failed ? t.common.tryAgain : t.progress.session.share}
              </Text>
            }
          </Pressable>
          <Pressable
            onPress={onClose}
            disabled={sharing}
            accessibilityRole="button"
            className="mt-2 h-12 items-center justify-center active:opacity-70"
          >
            <Text className="text-base font-semibold text-neutral-400">
              {t.common.close}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
