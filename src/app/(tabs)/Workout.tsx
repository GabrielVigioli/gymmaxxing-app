import { View, Text, Pressable, ActivityIndicator } from "react-native";
import { useCallback, useState } from "react";
import { supabase } from "@/lib/supabase";
import { router, useFocusEffect } from "expo-router";
import {
  NestedReorderableList,
  ReorderableListReorderEvent,
  ScrollViewContainer,
  reorderItems,
} from "react-native-reorderable-list";
import { Ionicons } from "@expo/vector-icons";
import { GestureDetector } from "react-native-gesture-handler";
import { WithReorderPan, useLongPressDrag, ReorderPanGesture } from "@/lib/reorder";
import {
  fetchWorkoutsCached,
  saveExerciseOrder,
  saveWorkoutOrder,
} from "@/lib/workouts";
import { precacheHistory } from "@/lib/exerciseHistory";
import OfflineHint from "@/components/OfflineHint";
import { WorkoutExercise } from "@/types/workoutExercise";

import WorkoutBuilder from "@/components/workout/WorkoutBuilder";
import { Workout } from "@/types/workout";
import YouSureModal from "@/components/workout/YouSureModal";
import WorkoutDetailModal from "@/components/workout/WorkoutDetailModal";
import StartCardioCard from "@/components/workout/StartCardioCard";
import { muscleLabel, useI18n } from "@/i18n";

import { getCurrentUser } from "@/lib/currentUser";
export default function WorkoutScreen() {
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [visibleEdit, setVisibleEdit] = useState(false);
  const [visibleDetail, setVisibleDetail] = useState(false);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedWorkoutId, setSelectedWorkoutId] = useState<string | null>(
    null,
  );
  // Derivado da lista: quando o edit atualiza workouts, isso atualiza junto
  const selectedWorkout =
    workouts.find((workout) => workout.id === selectedWorkoutId) ?? null;
  const [workoutToDelete, setWorkoutToDelete] = useState<Workout | null>(null);
  const [loading, setLoading] = useState(true);
  const [deletingWorkout, setDeletingWorkout] = useState(false);
  const [offline, setOffline] = useState(false);
  const loadWorkouts = async () => {
    const user = await getCurrentUser();

    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const { data, fromCache } = await fetchWorkoutsCached(user.id);
      setWorkouts(data);
      setOffline(fromCache);
      // Guarda o histórico dos exercícios para iniciar qualquer treino sem internet
      if (!fromCache) precacheHistory(data);
    } catch {
      // Sem rede e sem nada guardado: fica a lista que já estava na tela
    }
    setLoading(false);
  };

  // Recarrega sempre que a aba abre, para refletir o que está no banco
  useFocusEffect(
    useCallback(() => {
      loadWorkouts();
    }, []),
  );

  const handleReorderWorkouts = ({ from, to }: ReorderableListReorderEvent) => {
    const reordered = reorderItems(workouts, from, to);
    setWorkouts(reordered);
    saveWorkoutOrder(reordered);
  };

  const handleReorderExercises = (
    workoutId: string,
    exercises: WorkoutExercise[],
  ) => {
    setWorkouts((prev) =>
      prev.map((workout) =>
        workout.id === workoutId ? { ...workout, exercises } : workout,
      ),
    );
    saveExerciseOrder(exercises);
  };

  const handleSelected = (workout: Workout) => {
    setSelectedWorkoutId(workout.id);
  };

  const onClose = () => {
    setVisible(false);
  };

  const onCloseEdit = () => {
    setVisibleEdit(false);
  };

  // Treino criado ou editado; null = salvou, mas a busca de volta falhou
  const handleSavedWorkout = (saved: Workout | null) => {
    if (!saved) {
      loadWorkouts();
      return;
    }
    setWorkouts((prev) =>
      prev.some((item) => item.id === saved.id) ?
        prev.map((item) => (item.id === saved.id ? saved : item))
      : [...prev, saved],
    );
  };

  const onCloseDetail = () => {
    setVisibleDetail(false);
  };

  const handleDeleteWorkoutDB = async (workout: Workout) => {
    if (deletingWorkout) return;

    setDeletingWorkout(true);

    const { error } = await supabase
      .from("workouts")
      .delete()
      .eq("id", workout.id);

    setDeletingWorkout(false);

    if (error) {
      console.log("Erro ao deletar workout:", error);
      return;
    }

    setWorkouts((prev) => prev.filter((item) => item.id !== workout.id));

    setWorkoutToDelete(null);
  };
  return (
    <View className="flex-1 mt-24  bg-[#0A0A0A]">
      {visible && (
        <WorkoutBuilder onClose={onClose} onSaved={handleSavedWorkout} />
      )}
      {selectedWorkout && visibleEdit && (
        <WorkoutBuilder
          workout={selectedWorkout}
          onClose={onCloseEdit}
          onSaved={handleSavedWorkout}
        />
      )}
      {selectedWorkout && (
        <WorkoutDetailModal
          visible={visibleDetail}
          onClose={onCloseDetail}
          onEdit={() => {
            setVisibleDetail(false);
            setVisibleEdit(true);
          }}
          onStart={() => {
            setVisibleDetail(false);
            router.push({
              pathname: "/ExecuteWorkout",
              params: { workoutId: selectedWorkout.id },
            });
          }}
          onReorder={(exercises) =>
            handleReorderExercises(selectedWorkout.id, exercises)
          }
          workout={selectedWorkout}
        />
      )}

      <ScrollViewContainer
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 40,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-8">
          <Text className="text-3xl font-bold text-white">{t.workout.title}</Text>

          <Text className="mt-2 text-base text-neutral-400">
            {t.workout.subtitle}
          </Text>
        </View>

        {offline && <OfflineHint />}

        <Pressable
          onPress={() => router.push("/ExecuteWorkout")}
          accessibilityRole="button"
          className="mb-3 flex-row items-center rounded-3xl border border-neutral-800 bg-[#151515] p-4 active:opacity-80"
        >
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-green-500/15">
            <Ionicons name="flash" size={24} color="#22c55e" />
          </View>
          <View className="ml-4 flex-1">
            <Text className="text-base font-bold text-white">
              {t.workout.free.title}
            </Text>
            <Text className="mt-0.5 text-sm text-neutral-400">
              {t.workout.free.hint}
            </Text>
          </View>
          <View className="rounded-full bg-green-500 px-4 py-2">
            <Text className="text-sm font-bold text-white">
              {t.workout.free.start}
            </Text>
          </View>
        </Pressable>

        <StartCardioCard />

        {loading ?
          <View className="items-center justify-center rounded-3xl border border-neutral-800 bg-[#151515] py-12">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
              <ActivityIndicator size="small" color="#22c55e" />
            </View>

            <Text className="text-lg font-bold text-white">
              {t.workout.loading}
            </Text>

            <Text className="mt-2 text-sm text-neutral-500">
              {t.workout.loadingHint}
            </Text>
          </View>
        : workouts.length === 0 ?
          <View className="items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
            <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
              <Text className="text-4xl">🏋️</Text>
            </View>

            <Text className="text-center text-2xl font-bold text-white">
              {t.workout.emptyTitle}
            </Text>

            <Text className="mt-3 max-w-[300px] text-center text-base leading-6 text-neutral-400">
              {t.workout.emptyText}
            </Text>

            <Pressable
              onPress={() => setVisible(true)}
              className="mt-8 w-full rounded-2xl bg-green-500 py-4 active:opacity-80"
            >
              <Text className="text-center text-lg font-bold text-white">
                {t.workout.create}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => router.push("/PlanSetup")}
              className="mt-3 w-full rounded-2xl border border-green-500 bg-green-500/10 py-4 active:opacity-70"
            >
              <Text className="text-center text-lg font-bold text-green-500">
                {t.workout.getPlan}
              </Text>
            </Pressable>
          </View>
        : <View>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-white">
                {t.workout.yourWorkouts}
              </Text>

              <Text className="text-sm text-neutral-500">
                {t.common.workouts(workouts.length)}
              </Text>
            </View>

            <Text className="mb-3 text-xs text-neutral-500">
              {t.workout.dragHint}
            </Text>

            <WithReorderPan>
              {(panGesture) => (
                <NestedReorderableList
                  panGesture={panGesture}
                  // A lista cresce com o conteúdo; quem rola é o ScrollViewContainer
                  scrollEnabled={false}
                  data={workouts}
                  keyExtractor={(workout) => workout.id}
                  onReorder={handleReorderWorkouts}
                  renderItem={({ item }) => (
                    <WorkoutListCard
                      workout={item}
                      panGesture={panGesture}
                      onOpen={() => {
                        handleSelected(item);
                        setVisibleDetail(true);
                      }}
                      onDelete={() => setWorkoutToDelete(item)}
                    />
                  )}
                />
              )}
            </WithReorderPan>

            {workoutToDelete && (
              <YouSureModal
                visible={true}
                onCancel={() => setWorkoutToDelete(null)}
                onConfirm={() => handleDeleteWorkoutDB(workoutToDelete)}
                workout={workoutToDelete}
                deleting={deletingWorkout}
              />
            )}

            <Pressable
              className="mt-2 rounded-2xl border border-green-500 bg-green-500/10 py-4 active:opacity-70"
              onPress={() => setVisible(true)}
            >
              <Text className="text-center text-base font-bold text-green-500">
                {t.workout.createAnother}
              </Text>
            </Pressable>

            <Pressable
              className="mt-3 py-2 active:opacity-70"
              onPress={() => router.push("/PlanSetup")}
            >
              <Text className="text-center text-sm font-semibold text-neutral-400">
                {t.workout.getPlanLink}
              </Text>
            </Pressable>
          </View>
        }
      </ScrollViewContainer>
    </View>
  );
}

function WorkoutListCard({
  workout,
  panGesture,
  onOpen,
  onDelete,
}: {
  workout: Workout;
  panGesture: ReorderPanGesture;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const longPress = useLongPressDrag(panGesture);

  return (
    <GestureDetector gesture={longPress}>
      <View className="mb-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5">
        <Pressable className="active:opacity-80" onPress={onOpen}>
          <View className="flex-row items-start justify-between">
            <View className="-ml-1 mr-2 mt-0.5 py-1">
              <Ionicons name="reorder-three" size={24} color="#737373" />
            </View>

            <View className="flex-1 pr-4">
              <Text className="text-xl font-bold text-white">
                {workout.name}
              </Text>

              <Text className="mt-2 text-sm text-neutral-400">
                {workout.muscleGroups.length > 0 ?
                  workout.muscleGroups.map(muscleLabel).join(" • ")
                : t.workout.noMuscles}
              </Text>
            </View>

            <View className="rounded-xl bg-green-500/10 px-3 py-2">
              <Text className="font-bold text-green-500">
                {workout.estimatedTime} {t.common.min}
              </Text>
            </View>
          </View>
        </Pressable>

        <View className="mt-5 flex-row items-end border-t border-neutral-800 pt-4">
          <View>
            <Text className="text-xs text-neutral-500">
              {t.workout.exercisesCaps}
            </Text>

            <Text className="mt-1 text-base font-semibold text-white">
              {workout.exercises.length}
            </Text>
          </View>


          <Pressable
            className="ml-auto rounded-xl p-2 active:opacity-60"
            onPress={onDelete}
          >
            <Text className="text-lg">🗑️</Text>
          </Pressable>
        </View>
      </View>
    </GestureDetector>
  );
}
