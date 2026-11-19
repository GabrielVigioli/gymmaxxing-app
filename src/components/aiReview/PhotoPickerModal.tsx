import { useEffect, useState } from "react";
import { ActivityIndicator, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import Svg, { Circle, Polygon, Polyline } from "react-native-svg";
import { useI18n } from "@/i18n";
import { BodyPhoto, fetchBodyPhotos } from "@/lib/bodyPhotos";

export const MAX_PHOTOS = 4;

// Silhuetas das poses (viewBox 60x100): tronco preenchido, membros como traços
// grossos. De costas ganha a coluna e as escápulas marcadas
const FRONT = "16,22 44,22 37,50 39,60 21,60 23,50";
const WIDE = "11,22 49,22 37,50 39,60 21,60 23,50";
const SIDE = "25,22 35,22 38,36 34,50 35,60 25,60 26,50 24,36";
const LEGS = ["26,58 24,78 24,95", "34,58 36,78 36,95"];
const RELAXED = ["17,24 13,40 12,55", "43,24 47,40 48,55"];
const BICEPS = ["17,24 5,26 8,9", "43,24 55,26 52,9"];
const POSES = {
  front: { torso: FRONT, limbs: [...LEGS, ...RELAXED] },
  side: { torso: SIDE, limbs: ["28,58 28,78 28,95", "32,58 32,78 32,95 38,95", "30,24 31,40 31,54"] },
  back: { torso: FRONT, limbs: [...LEGS, ...RELAXED], back: true },
  doubleBiceps: { torso: FRONT, limbs: [...LEGS, ...BICEPS] },
  latSpread: { torso: WIDE, limbs: [...LEGS, "13,24 7,38 23,48", "47,24 53,38 37,48"] },
  sideChest: {
    torso: SIDE,
    limbs: ["28,58 27,78 27,95", "31,58 37,76 34,95", "28,25 31,40 37,43", "33,25 42,36 37,43"],
  },
  backDoubleBiceps: { torso: WIDE, limbs: [...LEGS, ...BICEPS], back: true },
};
type Pose = keyof typeof POSES;

function PoseFigure({ pose }: { pose: Pose }) {
  const { torso, limbs, back } = POSES[pose] as (typeof POSES)[Pose] & { back?: boolean };
  return (
    <Svg width={56} height={92} viewBox="0 0 60 100">
      <Circle cx={30} cy={11} r={7} fill="#22c55e" />
      <Polygon points={torso} fill="#22c55e" stroke="#22c55e" strokeWidth={2} strokeLinejoin="round" />
      {limbs.map((points) => (
        <Polyline
          key={points}
          points={points}
          fill="none"
          stroke="#22c55e"
          strokeWidth={7}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {back &&
        ["30,25 30,50", "22,28 27,36", "38,28 33,36"].map((points) => (
          <Polyline key={points} points={points} stroke="#151515" strokeWidth={1.5} strokeLinecap="round" />
        ))}
    </Svg>
  );
}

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
                    </Pressable>
                  );
                })}
              </View>
            </>
          }

          {/* Guia de poses: fotos padronizadas deixam a comparação do Claude melhor */}
          <Text className="mt-8 text-xl font-bold text-white">{t.aiReview.picker.guideTitle}</Text>
          <Text className="mt-2 text-sm leading-5 text-neutral-400">
            {t.aiReview.picker.guideText}
          </Text>
          {(Object.keys(POSES) as Pose[]).map((pose) => (
            <View
              key={pose}
              className="mt-3 flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-4"
            >
              <PoseFigure pose={pose} />
              <View className="ml-4 flex-1">
                <Text className="text-base font-semibold text-white">
                  {t.aiReview.picker.poses[pose].name}
                </Text>
                <Text className="mt-1 text-sm leading-5 text-neutral-400">
                  {t.aiReview.picker.poses[pose].tip}
                </Text>
              </View>
            </View>
          ))}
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
