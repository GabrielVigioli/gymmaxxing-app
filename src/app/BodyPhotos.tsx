import { useCallback, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
  Modal,
  useWindowDimensions,
} from "react-native";
import { Image } from "expo-image";
import { router, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "@/i18n";
import CalendarPicker from "@/components/progress/CalendarPicker";
import ConfirmDialog from "@/components/execute/ConfirmDialog";
import PoseGuide, { Pose } from "@/components/PoseGuide";
import {
  BodyPhoto,
  PickedPhoto,
  deleteBodyPhoto,
  fetchBodyPhotos,
  pickBodyPhoto,
  updateBodyPhoto,
  uploadBodyPhoto,
} from "@/lib/bodyPhotos";
import { daysBetween, groupByMonth } from "@/utils/bodyPhotos";

const COLUMNS = 3;
const GAP = 6;
const SIDE = 20;

// URL assinada muda a cada carregamento; o cache usa o caminho como chave
const photoSource = (photo: BodyPhoto) =>
  photo.url ? { uri: photo.url, cacheKey: photo.path } : null;

export default function BodyPhotosScreen() {
  const { t } = useI18n();
  const text = t.bodyPhotos;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const thumb = (width - SIDE * 2 - GAP * (COLUMNS - 1)) / COLUMNS;

  const [photos, setPhotos] = useState<BodyPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Adicionar: escolher origem → prévia com data → salvar
  const [sourceOpen, setSourceOpen] = useState(false);
  const [picked, setPicked] = useState<PickedPhoto | null>(null);
  const [pickedDate, setPickedDate] = useState("");
  const [pickedPose, setPickedPose] = useState<Pose | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  // Ver uma foto em tela cheia
  const [viewing, setViewing] = useState<BodyPhoto | null>(null);
  const [viewerCalendar, setViewerCalendar] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  // Comparar: escolher duas fotos
  const [compareMode, setCompareMode] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);

  // Data local "Seg, 18 de nov de 2026"
  const formatDate = (date: string, withWeekday = true) => {
    const [y, m, d] = date.split("-").map(Number);
    const local = new Date(y, m - 1, d);
    const { dates } = t;
    return withWeekday ?
        `${dates.dayMonth(dates.weekdaysShort[local.getDay()], d, dates.monthsShort[m - 1])} ${y}`
      : `${d} ${dates.monthsShort[m - 1]}`;
  };

  const loadPhotos = async () => {
    const data = await fetchBodyPhotos();
    if (data) {
      setPhotos(data);
      setLoadFailed(false);
    } else {
      setLoadFailed(true);
    }
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadPhotos();
    }, []),
  );

  const pick = async (source: "camera" | "library") => {
    setSourceOpen(false);
    setNotice(null);
    const result = await pickBodyPhoto(source);
    if (result === "denied") return setNotice(text.denied);
    if (result === "tooLarge") return setNotice(text.tooLarge);
    if (result === "notJpeg") return setNotice(text.notJpeg);
    if (!result) return;
    setPicked(result);
    setPickedDate(result.date);
    setPickedPose(null);
    setSaveFailed(false);
    setCalendarOpen(false);
  };

  const save = async () => {
    if (!picked || saving) return;
    setSaving(true);
    setSaveFailed(false);
    const ok = await uploadBodyPhoto(picked, pickedDate, pickedPose);
    setSaving(false);
    if (!ok) return setSaveFailed(true);
    setPicked(null);
    loadPhotos();
  };

  const changePhoto = async (changes: { date?: string; pose?: Pose | null }) => {
    if (!viewing) return;
    setViewerCalendar(false);
    setBusy(true);
    const ok = await updateBodyPhoto(viewing.id, { taken_at: changes.date, pose: changes.pose });
    setBusy(false);
    if (!ok) return setNotice(text.saveFailed);
    setViewing({ ...viewing, ...changes });
    loadPhotos();
  };

  const remove = async () => {
    if (!viewing) return;
    setConfirmDelete(false);
    setBusy(true);
    const ok = await deleteBodyPhoto(viewing);
    setBusy(false);
    if (!ok) return setNotice(text.deleteFailed);
    setViewing(null);
    loadPhotos();
  };

  const tapPhoto = (photo: BodyPhoto) => {
    if (!compareMode) return setViewing(photo);
    setSelected((current) =>
      current.includes(photo.id) ? current.filter((id) => id !== photo.id)
      : current.length < 2 ? [...current, photo.id]
      : current,
    );
  };

  const exitCompare = () => {
    setCompareMode(false);
    setSelected([]);
  };

  // Mais antiga à esquerda
  const compared =
    selected.length === 2 ?
      photos
        .filter((p) => selected.includes(p.id))
        .sort((a, b) => a.date.localeCompare(b.date))
    : null;

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: SIDE, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-6 flex-row items-center justify-between">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel={t.common.back}
            className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
          >
            <Text className="text-lg font-bold text-white">‹</Text>
          </Pressable>
          {photos.length >= 2 && (
            <Pressable
              onPress={compareMode ? exitCompare : () => setCompareMode(true)}
              className={
                compareMode ?
                  "h-10 flex-row items-center rounded-full bg-neutral-800 px-4 active:opacity-70"
                : "h-10 flex-row items-center rounded-full border border-green-500/40 bg-green-500/10 px-4 active:opacity-70"
              }
            >
              {!compareMode && (
                <Ionicons name="git-compare-outline" size={16} color="#22c55e" />
              )}
              <Text
                className={
                  compareMode ?
                    "text-sm font-bold text-white"
                  : "ml-2 text-sm font-bold text-green-500"
                }
              >
                {compareMode ? text.cancelCompare : text.compare}
              </Text>
            </Pressable>
          )}
        </View>

        <Text className="text-3xl font-bold text-white">{text.title}</Text>
        <Text className="mt-2 text-base text-neutral-400">
          {compareMode ? text.compareHint : text.subtitle}
        </Text>

        {notice && (
          <Pressable
            onPress={() => setNotice(null)}
            className="mt-4 flex-row items-center rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 active:opacity-80"
          >
            <Text className="flex-1 text-sm text-amber-200">{notice}</Text>
            <Ionicons name="close" size={16} color="#fcd34d" />
          </Pressable>
        )}

        {loading ?
          <View className="mt-8 items-center py-12">
            <ActivityIndicator size="small" color="#22c55e" />
          </View>
        : loadFailed ?
          <Pressable
            onPress={() => {
              setLoading(true);
              loadPhotos();
            }}
            className="mt-8 rounded-3xl border border-red-600/40 bg-red-600/10 p-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">{text.loadFailed}</Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.common.loadFailedTap}
            </Text>
          </Pressable>
        : photos.length === 0 ?
          <View className="mt-8 items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
            <Text className="text-4xl">📸</Text>
            <Text className="mt-4 text-center text-xl font-bold text-white">
              {text.emptyTitle}
            </Text>
            <Text className="mt-2 max-w-[300px] text-center text-sm leading-5 text-neutral-400">
              {text.emptyText}
            </Text>
          </View>
        : groupByMonth(photos).map((group) => (
            <View key={`${group.year}-${group.month}`} className="mt-8">
              <View className="mb-3 flex-row items-baseline justify-between">
                <Text className="text-xl font-bold text-white">
                  {t.dates.months[group.month]} {group.year}
                </Text>
                <Text className="text-sm text-neutral-500">
                  {text.photoCount(group.items.length)}
                </Text>
              </View>
              <View className="flex-row flex-wrap" style={{ gap: GAP }}>
                {group.items.map((photo) => {
                  const order = selected.indexOf(photo.id);
                  return (
                    <Pressable
                      key={photo.id}
                      onPress={() => tapPhoto(photo)}
                      accessibilityLabel={formatDate(photo.date)}
                      className="overflow-hidden rounded-xl bg-neutral-900 active:opacity-80"
                      style={{ width: thumb, height: thumb * (4 / 3) }}
                    >
                      <Image
                        source={photoSource(photo)}
                        recyclingKey={photo.id}
                        contentFit="cover"
                        cachePolicy="memory-disk"
                        transition={150}
                        style={{ flex: 1 }}
                      />
                      <View className="absolute bottom-0 left-0 right-0 bg-black/55 px-2 py-1">
                        <Text className="text-xs font-semibold text-white">
                          {formatDate(photo.date, false)}
                        </Text>
                        {photo.pose && (
                          <Text className="text-[10px] text-neutral-300" numberOfLines={1}>
                            {text.poses[photo.pose].name}
                          </Text>
                        )}
                      </View>
                      {compareMode && (
                        <View
                          className={
                            order >= 0 ?
                              "absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-green-500"
                            : "absolute right-1.5 top-1.5 h-6 w-6 rounded-full border-2 border-white/80 bg-black/30"
                          }
                        >
                          {order >= 0 && (
                            <Text className="text-xs font-bold text-black">
                              {order + 1}
                            </Text>
                          )}
                        </View>
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))
        }
      </ScrollView>

      {!compareMode && !loading && !loadFailed && (
        <View
          className="absolute left-5 right-5"
          style={{ bottom: insets.bottom + 16 }}
        >
          <Pressable
            onPress={() => setSourceOpen(true)}
            className="flex-row items-center justify-center rounded-2xl bg-green-500 py-4 active:opacity-80"
          >
            <Ionicons name="camera" size={20} color="#000" />
            <Text className="ml-2 text-base font-bold text-black">{text.add}</Text>
          </Pressable>
        </View>
      )}

      {/* Origem da foto */}
      <Modal
        visible={sourceOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setSourceOpen(false)}
      >
        {/* Fundo e folha são irmãos: um Pressable em volta roubava o arraste do carrossel */}
        <View className="flex-1 justify-end bg-black/60">
          <Pressable
            onPress={() => setSourceOpen(false)}
            accessibilityLabel={t.common.close}
            className="absolute inset-0"
          />
          <View
            className="rounded-t-3xl border-t border-neutral-800 bg-[#121212] px-5 pt-3"
            style={{ paddingBottom: insets.bottom + 24 }}
          >
            <View className="mb-4 h-1 w-10 self-center rounded-full bg-neutral-700" />
            <Text className="text-xl font-bold text-white">{text.guideTitle}</Text>
            <Text className="mb-4 mt-2 text-sm leading-5 text-neutral-400">{text.guideText}</Text>
            <View className="mb-5">
              <PoseGuide />
            </View>
            {(
              [
                ["camera", "camera-outline", text.camera],
                ["library", "images-outline", text.library],
              ] as const
            ).map(([source, icon, label]) => (
              <Pressable
                key={source}
                onPress={() => pick(source)}
                className="mb-3 flex-row items-center rounded-2xl bg-neutral-800 px-5 py-4 active:opacity-80"
              >
                <Ionicons name={icon} size={22} color="#fff" />
                <Text className="ml-3 text-base font-bold text-white">{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* Prévia da foto nova, com data editável */}
      <Modal
        visible={picked !== null}
        animationType="fade"
        transparent
        onRequestClose={() => !saving && setPicked(null)}
      >
        <View className="flex-1 items-center justify-center bg-black/80 p-5">
          <View
            className="w-full rounded-3xl bg-[#151515] p-6"
            style={{ maxHeight: "92%" }}
          >
            <Text className="text-2xl font-bold text-white">{text.addTitle}</Text>
            {calendarOpen ?
              <View className="mt-4">
                <CalendarPicker
                  value={pickedDate}
                  onSelect={(date) => {
                    setPickedDate(date);
                    setCalendarOpen(false);
                  }}
                />
                <Pressable
                  onPress={() => setCalendarOpen(false)}
                  className="mt-4 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
                >
                  <Text className="text-center text-base font-bold text-white">
                    {t.common.back}
                  </Text>
                </Pressable>
              </View>
            : <>
                {picked && (
                  <Image
                    source={{ uri: picked.uri }}
                    contentFit="contain"
                    style={{ width: "100%", height: 240, marginTop: 16 }}
                  />
                )}
                <Pressable
                  onPress={() => setCalendarOpen(true)}
                  disabled={saving}
                  className="mt-4 flex-row items-center justify-between rounded-2xl bg-neutral-800 px-4 py-3 active:opacity-80"
                >
                  <Text className="text-base text-neutral-300">{text.date}</Text>
                  <View className="flex-row items-center">
                    <Text className="mr-2 text-base font-bold text-white">
                      {pickedDate && formatDate(pickedDate)}
                    </Text>
                    <Ionicons name="calendar-outline" size={18} color="#a3a3a3" />
                  </View>
                </Pressable>
                <Text className="mb-2 mt-4 text-sm font-semibold text-neutral-300">{text.pose}</Text>
                <PoseGuide selected={pickedPose} onSelect={setPickedPose} inset={24} />
                {saveFailed && (
                  <Text className="mt-3 text-sm text-red-400">{text.saveFailed}</Text>
                )}
                <View className="mt-5 flex-row gap-3">
                  <Pressable
                    onPress={() => setPicked(null)}
                    disabled={saving}
                    className="flex-1 rounded-xl bg-neutral-800 py-3 active:opacity-80"
                  >
                    <Text className="text-center font-bold text-white">
                      {t.common.cancel}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={save}
                    disabled={saving}
                    className="flex-1 rounded-xl bg-green-500 py-3 active:opacity-80"
                  >
                    <Text className="text-center font-bold text-black">
                      {saving ? text.saving : t.common.save}
                    </Text>
                  </Pressable>
                </View>
              </>
            }
          </View>
        </View>
      </Modal>

      {/* Foto em tela cheia */}
      <Modal
        visible={viewing !== null}
        animationType="fade"
        onRequestClose={() => setViewing(null)}
      >
        <View
          className="flex-1 bg-black"
          style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}
        >
          <View className="flex-row items-center justify-between px-5">
            <Text className="text-lg font-bold text-white">
              {viewing && formatDate(viewing.date)}
            </Text>
            <Pressable
              onPress={() => setViewing(null)}
              hitSlop={10}
              accessibilityLabel={t.common.close}
              className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
            >
              <Ionicons name="close" size={20} color="#fff" />
            </Pressable>
          </View>

          {viewing && (
            <Image
              source={photoSource(viewing)}
              contentFit="contain"
              cachePolicy="memory-disk"
              style={{ flex: 1, marginVertical: 12 }}
            />
          )}

          {viewing && (
            <View className="mb-3 px-5">
              <PoseGuide selected={viewing.pose} onSelect={(pose) => changePhoto({ pose })} />
            </View>
          )}
          <View className="flex-row gap-3 px-5">
            <Pressable
              onPress={() => setViewerCalendar(true)}
              disabled={busy}
              className="flex-1 flex-row items-center justify-center rounded-2xl bg-neutral-800 py-4 active:opacity-80"
            >
              <Ionicons name="calendar-outline" size={18} color="#fff" />
              <Text className="ml-2 font-bold text-white">{text.changeDate}</Text>
            </Pressable>
            <Pressable
              onPress={() => setConfirmDelete(true)}
              disabled={busy}
              className="flex-1 flex-row items-center justify-center rounded-2xl bg-red-600/20 py-4 active:opacity-80"
            >
              <Ionicons name="trash-outline" size={18} color="#f87171" />
              <Text className="ml-2 font-bold text-red-400">{t.common.delete}</Text>
            </Pressable>
          </View>

          {busy && (
            <View className="absolute inset-0 items-center justify-center bg-black/50">
              <ActivityIndicator color="#22c55e" />
            </View>
          )}

          {viewerCalendar && viewing && (
            <Pressable
              onPress={() => setViewerCalendar(false)}
              className="absolute inset-0 items-center justify-center bg-black/70 p-5"
            >
              <Pressable
                onPress={() => {}}
                className="w-full rounded-3xl bg-[#151515] p-6"
              >
                <CalendarPicker value={viewing.date} onSelect={(date) => changePhoto({ date })} />
                <Pressable
                  onPress={() => setViewerCalendar(false)}
                  className="mt-4 rounded-2xl bg-neutral-800 py-4 active:opacity-80"
                >
                  <Text className="text-center text-base font-bold text-white">
                    {t.common.back}
                  </Text>
                </Pressable>
              </Pressable>
            </Pressable>
          )}

          <ConfirmDialog
            visible={confirmDelete}
            title={text.deleteTitle}
            message={text.deleteMessage}
            confirmLabel={t.common.delete}
            cancelLabel={t.common.cancel}
            destructive
            onConfirm={remove}
            onCancel={() => setConfirmDelete(false)}
          />
        </View>
      </Modal>

      {/* Comparação lado a lado */}
      <Modal
        visible={compared !== null}
        animationType="fade"
        onRequestClose={() => setSelected([])}
      >
        {compared && (
          <View
            className="flex-1 bg-black"
            style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 16 }}
          >
            <View className="flex-row items-center justify-between px-5">
              <Text className="text-lg font-bold text-white">
                {text.daysBetween(daysBetween(compared[0].date, compared[1].date))}
              </Text>
              <Pressable
                onPress={() => setSelected([])}
                hitSlop={10}
                accessibilityLabel={t.common.close}
                className="h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
              >
                <Ionicons name="close" size={20} color="#fff" />
              </Pressable>
            </View>
            <View className="mt-4 flex-1 flex-row gap-1">
              {compared.map((photo) => (
                <View key={photo.id} className="flex-1">
                  <Image
                    source={photoSource(photo)}
                    contentFit="contain"
                    cachePolicy="memory-disk"
                    style={{ flex: 1 }}
                  />
                  <Text className="mt-3 text-center text-sm font-semibold text-white">
                    {formatDate(photo.date)}
                  </Text>
                  {photo.pose && (
                    <Text className="text-center text-xs text-neutral-400">
                      {text.poses[photo.pose].name}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          </View>
        )}
      </Modal>
    </View>
  );
}
