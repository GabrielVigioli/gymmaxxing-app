import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useCallback, useState } from "react";
import { router, useFocusEffect } from "expo-router";
import { supabase } from "@/lib/supabase";
import { usePreferences } from "@/lib/preferences";
import { formatVolume, formatWeight } from "@/utils/units";
import { formatCardDate, formatSessionDate } from "@/utils/formatSessionDate";
import { Ionicons } from "@expo/vector-icons";
import ShareSheet from "@/components/share/ShareSheet";
import PrShareCard, { PrShareRecord } from "@/components/share/PrShareCard";
import {
  ExerciseRecords,
  RECORD_KINDS,
  recordLabel,
  RecordEvent,
  RecordKind,
  buildRecordBoard,
} from "@/utils/personalRecords";
import { exerciseLabel, useI18n } from "@/i18n";

const RECENT_SHOWN = 10;

export default function PersonalRecordsScreen() {
  const { t } = useI18n();
  const { unitSystem } = usePreferences();
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [exercises, setExercises] = useState<ExerciseRecords[]>([]);
  const [events, setEvents] = useState<RecordEvent[]>([]);
  const [sharing, setSharing] = useState<{
    name: string;
    date: string;
    records: PrShareRecord[];
  } | null>(null);

  const formatValue = (kind: RecordKind, value: number) =>
    kind === "volume" ?
      formatVolume(value, unitSystem)
    : formatWeight(value, unitSystem);

  const openSession = (sessionId: string) =>
    router.push({ pathname: "/SessionDetail", params: { sessionId } });

  const loadRecords = async () => {
    const { data, error } = await supabase
      .from("workout_sessions")
      .select("id, started_at, session_exercises(name, session_sets(weight, reps))")
      .eq("session_exercises.session_sets.is_warmup", false);

    if (error) {
      console.log("Erro ao buscar recordes:", error);
      setLoadFailed(true);
      setLoading(false);
      return;
    }

    const board = buildRecordBoard(
      data.map((session) => ({
        id: session.id,
        startedAt: session.started_at,
        exercises: session.session_exercises.map((exercise) => ({
          name: exercise.name,
          sets: exercise.session_sets,
        })),
      })),
    );

    setLoadFailed(false);
    setExercises(board.exercises);
    setEvents(board.events);
    setLoading(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadRecords();
    }, []),
  );

  return (
    <View className="flex-1 bg-[#0A0A0A] pt-16">
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => router.back()}
          className="mb-6 h-10 w-10 items-center justify-center rounded-full bg-neutral-800 active:opacity-70"
        >
          <Text className="text-lg font-bold text-white">‹</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-white">
          {t.progress.records.title}
        </Text>
        <Text className="mt-2 text-base text-neutral-400">
          {t.progress.records.subtitle}
        </Text>

        {loading ?
          <View className="mt-8 items-center py-12">
            <ActivityIndicator size="small" color="#22c55e" />
          </View>
        : loadFailed ?
          <Pressable
            onPress={() => {
              setLoading(true);
              loadRecords();
            }}
            className="mt-8 rounded-3xl border border-red-600/40 bg-red-600/10 p-5 active:opacity-80"
          >
            <Text className="text-lg font-bold text-white">
              {t.progress.records.loadFailed}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.common.loadFailedTap}
            </Text>
          </Pressable>
        : exercises.length === 0 ?
          <View className="mt-8 items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
            <Text className="text-4xl">🏆</Text>
            <Text className="mt-4 text-center text-xl font-bold text-white">
              {t.progress.records.emptyTitle}
            </Text>
            <Text className="mt-2 max-w-[280px] text-center text-sm leading-5 text-neutral-400">
              {t.progress.records.emptyText}
            </Text>
          </View>
        : <>
            {events.length > 0 && (
              <View className="mt-8">
                <Text className="mb-3 text-xl font-bold text-white">
                  {t.progress.records.recent}
                </Text>
                {events.slice(0, RECENT_SHOWN).map((event, index) => (
                  <Pressable
                    key={`${event.sessionId}-${event.name}-${event.kind}-${index}`}
                    onPress={() => openSession(event.sessionId)}
                    className="mb-2 flex-row items-center rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 active:opacity-80"
                  >
                    <Text className="mr-3 text-xl">🏆</Text>
                    <View className="flex-1 pr-3">
                      <Text className="text-base font-bold text-white">
                        {exerciseLabel(event.name)}
                      </Text>
                      <Text className="mt-0.5 text-xs text-neutral-500">
                        {recordLabel(event.kind)} ·{" "}
                        {formatSessionDate(event.date)}
                      </Text>
                    </View>
                    <Text
                      className="text-sm text-neutral-400"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {formatValue(event.kind, event.previous)} →{" "}
                      <Text className="font-bold text-amber-400">
                        {formatValue(event.kind, event.current)}
                      </Text>
                    </Text>
                    <Pressable
                      onPress={() =>
                        setSharing({
                          name: event.name,
                          date: event.date,
                          records: [
                            {
                              label: recordLabel(event.kind),
                              current: formatValue(event.kind, event.current),
                              previous: formatValue(event.kind, event.previous),
                              gain: `+${formatValue(event.kind, event.current - event.previous)}`,
                              showLabel: event.kind !== "weight",
                            },
                          ],
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={t.progress.session.sharePr}
                      hitSlop={8}
                      className="ml-3 h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 active:opacity-70"
                    >
                      <Ionicons name="share-outline" size={16} color="#fbbf24" />
                    </Pressable>
                  </Pressable>
                ))}
              </View>
            )}

            <Text className="mb-3 mt-8 text-xl font-bold text-white">
              {t.progress.records.allLifts}
            </Text>
            {exercises.map((exercise) => (
              <View
                key={exercise.name}
                className="mb-3 rounded-2xl border border-neutral-800 bg-[#151515] p-4"
              >
                <View className="mb-3 flex-row items-center justify-between">
                  <Text className="flex-1 pr-3 text-base font-bold text-white">
                    {exerciseLabel(exercise.name)}
                  </Text>
                  {RECORD_KINDS.some((kind) => exercise.marks[kind]) && (
                    <Pressable
                      onPress={() =>
                        setSharing({
                          name: exercise.name,
                          date: exercise.lastRecordAt,
                          records: RECORD_KINDS.flatMap((kind) => {
                            const mark = exercise.marks[kind];
                            return mark ?
                                [
                                  {
                                    label: recordLabel(kind),
                                    current: formatValue(kind, mark.value),
                                    showLabel: kind !== "weight",
                                  },
                                ]
                              : [];
                          }),
                        })
                      }
                      accessibilityRole="button"
                      accessibilityLabel={t.progress.session.sharePr}
                      hitSlop={8}
                      className="h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 active:opacity-70"
                    >
                      <Ionicons name="share-outline" size={16} color="#fbbf24" />
                    </Pressable>
                  )}
                </View>
                <View className="flex-row gap-2">
                  {RECORD_KINDS.map((kind) => {
                    const mark = exercise.marks[kind];

                    return (
                      <Pressable
                        key={kind}
                        disabled={!mark}
                        onPress={() => mark && openSession(mark.sessionId)}
                        className="flex-1 rounded-xl bg-[#0A0A0A] px-3 py-2 active:opacity-70"
                      >
                        <Text className="text-xs text-neutral-500">
                          {recordLabel(kind)}
                        </Text>
                        <Text
                          className="mt-1 text-sm font-bold text-white"
                          style={{ fontVariant: ["tabular-nums"] }}
                        >
                          {mark ? formatValue(kind, mark.value) : "—"}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}
          </>
        }
      </ScrollView>

      <ShareSheet
        visible={sharing !== null}
        onClose={() => setSharing(null)}
        shareLabel={t.progress.session.sharePr}
        renderCard={(width, background) =>
          sharing && (
            <PrShareCard
              dateLabel={formatCardDate(sharing.date)}
              items={[
                { exerciseName: exerciseLabel(sharing.name), records: sharing.records },
              ]}
              width={width}
              background={background}
            />
          )
        }
      />
    </View>
  );
}
