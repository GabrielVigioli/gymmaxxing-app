import { ReactNode, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  Text,
  View,
  ViewInstance,
  useWindowDimensions,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import {
  DEFAULT_SHARE_BACKGROUND,
  SHARE_THEMES,
  ShareBackgroundValue,
} from "./ShareBackground";
import { shareCardImage } from "@/lib/shareCard";
import { useI18n } from "@/i18n";

type Props = {
  visible: boolean;
  onClose: () => void;
  // Desenha o cartão (treino, cardio...) no tamanho e fundo escolhidos aqui
  renderCard: (width: number, background: ShareBackgroundValue) => ReactNode;
  shareLabel?: string; // texto do botão; padrão "Compartilhar treino"
};

// Espaço reservado para os botões abaixo do preview
const CONTROLS_HEIGHT = 230;

export default function ShareSheet({
  visible,
  onClose,
  renderCard,
  shareLabel,
}: Props) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const cardRef = useRef<ViewInstance>(null);
  const mounted = useRef(true);
  const [sharing, setSharing] = useState(false);
  const [failed, setFailed] = useState(false);
  const [background, setBackground] = useState<ShareBackgroundValue>(
    DEFAULT_SHARE_BACKGROUND,
  );

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // Ao abrir de novo zera a falha anterior (ajuste de estado durante o render, sem efeito)
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setFailed(false);
  }

  const cardWidth = Math.min(
    width - 48,
    ((height - insets.top - insets.bottom - CONTROLS_HEIGHT) * 9) / 16,
  );

  // Foto da galeria como fundo; cancelar mantém o fundo atual
  const pickPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [9, 16],
        quality: 0.8,
      });
      if (!result.canceled && mounted.current) {
        setBackground({ kind: "photo", uri: result.assets[0].uri });
      }
    } catch (error) {
      console.log("Erro ao escolher foto do card:", error);
    }
  };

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
          {renderCard(cardWidth, background)}
        </View>

        <View className="mt-4 flex-row items-center gap-3">
          {SHARE_THEMES.map((theme) => {
            const selected =
              background.kind === "theme" && background.id === theme.id;
            return (
              <Pressable
                key={theme.id}
                onPress={() => setBackground({ kind: "theme", id: theme.id })}
                disabled={sharing}
                accessibilityRole="button"
                accessibilityLabel={theme.id}
                hitSlop={6}
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{
                  backgroundColor: theme.base[0],
                  borderWidth: 2,
                  borderColor: selected ? theme.accent : "#404040",
                }}
              >
                <View
                  className="h-4 w-4 rounded-full"
                  style={{ backgroundColor: theme.accent }}
                />
              </Pressable>
            );
          })}
          <Pressable
            onPress={pickPhoto}
            disabled={sharing}
            accessibilityRole="button"
            hitSlop={6}
            className={
              background.kind === "photo" ?
                "h-9 flex-row items-center rounded-full border-2 border-green-500 px-4"
              : "h-9 flex-row items-center rounded-full border-2 border-neutral-700 px-4"
            }
          >
            <Text className="text-sm font-semibold text-white">
              {t.progress.session.sharePhoto}
            </Text>
          </Pressable>
        </View>

        <View className="mt-4 w-full px-6" style={{ maxWidth: 420 }}>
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
                {failed ? t.common.tryAgain : (shareLabel ?? t.progress.session.share)}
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
