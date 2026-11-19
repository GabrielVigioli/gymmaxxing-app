import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useI18n } from "@/i18n";
import PoseGuide from "@/components/PoseGuide";
import { BodyPhoto, fetchBodyPhotos } from "@/lib/bodyPhotos";

export const MAX_PHOTOS = 10;

// Abre ao enviar o relatório ou gerar a análise com as fotos ligadas
// (a tela monta o modal só enquanto ele está aberto, então carrega a cada vez).
// Começa com a seleção anterior ou, na primeira vez, a mais antiga e a mais recente
export default function PhotoPickerModal({
  visible,
  initial,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  initial: string[] | null;
  onConfirm: (ids: string[]) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [photos, setPhotos] = useState<BodyPhoto[] | null>(null);
  // null = ainda não mexeu: vale a seleção inicial
  const [picked, setPicked] = useState<string[] | null>(null);

  useEffect(() => {
    fetchBodyPhotos().then((data) => setPhotos(data ?? []));
  }, []);

  const list = photos ?? [];
  const ids =
    picked ??
    initial?.filter((id) => list.some((photo) => photo.id === id)) ??
    ([...new Set([list[list.length - 1]?.id, list[0]?.id])].filter(Boolean) as string[]);

  // "18 nov 26": a data local da foto, curta para caber embaixo da miniatura
  const formatDate = (date: string) => {
    const [y, m, d] = date.split("-").map(Number);
    return `${d} ${t.dates.monthsShort[m - 1]} ${String(y).slice(2)}`;
  };
  const toggle = (id: string) =>
    setPicked(
      ids.includes(id) ? ids.filter((x) => x !== id)
      : ids.length < MAX_PHOTOS ? [...ids, id]
      : ids,
    );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-[#0A0A0A] pt-16">
        <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8">
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel={t.common.back}
            className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          >
            <Text className="text-lg font-bold text-white">‹</Text>
          </Pressable>
          <Text className="text-3xl font-bold text-white">{t.aiReview.picker.title}</Text>
          <Text className="mt-2 text-base text-neutral-400">
            {t.aiReview.picker.subtitle(MAX_PHOTOS)}
          </Text>

          {!photos ?
            <ActivityIndicator className="mt-8" size="small" color="#22c55e" />
          : photos.length === 0 ?
            <Text className="mt-6 text-sm text-neutral-400">{t.aiReview.noPhotos}</Text>
          : <>
              <Text className="mb-3 mt-6 text-sm font-semibold text-neutral-300">
                {t.aiReview.picker.selected(ids.length, MAX_PHOTOS)}
              </Text>
              {/* Da mais antiga à mais nova, como o Claude recebe */}
              <View className="flex-row flex-wrap gap-2">
                {[...photos].reverse().map((photo) => {
                  const on = ids.includes(photo.id);
                  return (
                    <Pressable
                      key={photo.id}
                      onPress={() => toggle(photo.id)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={formatDate(photo.date)}
                      className="w-[31%] active:opacity-70"
                    >
                      <Image
                        source={{ uri: photo.url ?? undefined }}
                        style={{
                          width: "100%",
                          aspectRatio: 3 / 4,
                          borderRadius: 14,
                          opacity: on ? 1 : 0.4,
                          borderWidth: 2,
                          borderColor: on ? "#22c55e" : "transparent",
                        }}
                        contentFit="cover"
                      />
                      {on && (
                        <View className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-green-500">
                          <Ionicons name="checkmark" size={16} color="white" />
                        </View>
                      )}
                      <Text className="mt-1 text-center text-xs text-neutral-500">
                        {formatDate(photo.date)}
                      </Text>
                      {photo.pose && (
                        <Text className="text-center text-[10px] text-neutral-600" numberOfLines={1}>
                          {t.bodyPhotos.poses[photo.pose].name}
                        </Text>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </>
          }

          {/* Guia de poses: fotos padronizadas deixam a comparação do Claude melhor */}
          <Text className="mt-8 text-xl font-bold text-white">{t.bodyPhotos.guideTitle}</Text>
          <Text className="mb-4 mt-2 text-sm leading-5 text-neutral-400">
            {t.bodyPhotos.guideText}
          </Text>
          <PoseGuide />
        </ScrollView>

        <View className="border-t border-neutral-800 px-5 pb-10 pt-4">
          <Pressable
            onPress={() => onConfirm(ids)}
            disabled={!photos}
            accessibilityRole="button"
            className="h-14 items-center justify-center rounded-2xl bg-green-600 active:opacity-80"
          >
            <Text className="text-base font-bold text-white">
              {ids.length > 0 ?
                t.aiReview.picker.continueWith(ids.length)
              : t.aiReview.picker.continueWithout}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
