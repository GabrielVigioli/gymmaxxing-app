import {
  View,
  Text,
  Pressable,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useEffect } from "react";
import { router } from "expo-router";

import CreateWorkoutModal from "@/components/workout/CreateWorkoutModal";
import { Workout } from "@/types/workout";
import EditWorkoutModal from "@/components/workout/EditWorkoutModal";
import YouSureModal from "@/components/workout/YouSureModal";
import WorkoutDetailModal from "@/components/workout/WorkoutDetailModal";

export default function WorkoutScreen() {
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
  const getWorkout = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return [];
    }
    console.log("antes insert workout", Date.now());
    const { data, error } = await supabase
      .from("workouts")
      .select("*")
      .eq("user_id", user.id);

    if (error) {
      console.log("Erro ao buscar workouts:", error);
      return [];
    }

    const workoutsWithExercises = await Promise.all(
      data.map(async (workout) => {
        const { data: exerciseData, error: exerciseError } = await supabase
          .from("workout_exercises")
          .select("*")
          .eq("workout_id", workout.id)
          .order("position");

        if (exerciseError) {
          console.log("Erro ao buscar exercícios:", exerciseError);
        }

        return {
          id: workout.id,
          name: workout.name ?? "Workout",
          muscleGroups: workout.muscle_groups,
          estimatedTime: workout.estimated_time ?? 0,
          exercises: (exerciseData ?? []).map((exercise) => ({
            id: exercise.id,
            name: exercise.name,
            muscleGroup: exercise.muscle_group,
            targetSets: exercise.target_sets,
            targetReps: exercise.target_reps,
            targetWeight: exercise.target_weight ?? undefined,
          })),
        };
      }),
    );

    return workoutsWithExercises;
  };
  useEffect(() => {
    const loadWorkouts = async () => {
      const data = await getWorkout();
      setWorkouts(data);
      setLoading(false);
    };

    loadWorkouts();
  }, []);

  const handleSelected = (workout: Workout) => {
    setSelectedWorkoutId(workout.id);
  };

  const onClose = () => {
    setVisible(false);
  };

  const onCloseEdit = () => {
    setVisibleEdit(false);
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
      <CreateWorkoutModal
        visible={visible}
        onClose={onClose}
        setWorkouts={setWorkouts}
        setLoading={setLoading}
      />
      {selectedWorkout && (
        <EditWorkoutModal
          visible={visibleEdit}
          onClose={onCloseEdit}
          workout={selectedWorkout}
          setWorkouts={setWorkouts}
          setLoading={setLoading}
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
          workout={selectedWorkout}
        />
      )}

      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pt-4 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <View className="mb-8">
          <Text className="text-3xl font-bold text-white">My Workouts</Text>

          <Text className="mt-2 text-base text-neutral-400">
            Create and manage your workout routines.
          </Text>
        </View>

        {loading ?
          <View className="items-center justify-center rounded-3xl border border-neutral-800 bg-[#151515] py-12">
            <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-green-500/10">
              <ActivityIndicator size="small" color="#22c55e" />
            </View>

            <Text className="text-lg font-bold text-white">
              Loading workouts
            </Text>

            <Text className="mt-2 text-sm text-neutral-500">
              Getting your routines ready...
            </Text>
          </View>
        : workouts.length === 0 ?
          <View className="items-center rounded-3xl border border-neutral-800 bg-[#151515] px-6 py-12">
            <View className="mb-6 h-20 w-20 items-center justify-center rounded-full bg-green-500/10">
              <Text className="text-4xl">🏋️</Text>
            </View>

            <Text className="text-center text-2xl font-bold text-white">
              No workouts yet
            </Text>

            <Text className="mt-3 max-w-[300px] text-center text-base leading-6 text-neutral-400">
              Create your first workout and start building your routine.
            </Text>

            <Pressable
              onPress={() => setVisible(true)}
              className="mt-8 w-full rounded-2xl bg-green-500 py-4 active:opacity-80"
            >
              <Text className="text-center text-lg font-bold text-white">
                + Create Workout
              </Text>
            </Pressable>
          </View>
        : <View>
            <View className="mb-4 flex-row items-center justify-between">
              <Text className="text-xl font-bold text-white">
                Your Workouts
              </Text>

              <Text className="text-sm text-neutral-500">
                {workouts.length}{" "}
                {workouts.length === 1 ? "workout" : "workouts"}
              </Text>
            </View>

            {workouts.map((workout) => (
              <View
                key={workout.id}
                className="mb-4 rounded-3xl border border-neutral-800 bg-[#151515] p-5"
              >
                <Pressable
                  className="active:opacity-80"
                  onPress={() => {
                    handleSelected(workout);
                    setVisibleDetail(true);
                  }}
                >
                  <View className="flex-row items-start justify-between">
                    <View className="flex-1 pr-4">
                      <Text className="text-xl font-bold text-white">
                        {workout.name}
                      </Text>

                      <Text className="mt-2 text-sm text-neutral-400">
                        {workout.muscleGroups.length > 0 ?
                          workout.muscleGroups.join(" • ")
                        : "No muscle groups selected"}
                      </Text>
                    </View>

                    <View className="rounded-xl bg-green-500/10 px-3 py-2">
                      <Text className="font-bold text-green-500">
                        {workout.estimatedTime} min
                      </Text>
                    </View>
                  </View>
                </Pressable>

                <View className="mt-5 flex-row items-end border-t border-neutral-800 pt-4">
                  <View className="mr-8">
                    <Text className="text-xs text-neutral-500">EXERCISES</Text>

                    <Text className="mt-1 text-base font-semibold text-white">
                      {workout.exercises.length}
                    </Text>
                  </View>

                  <View>
                    <Text className="text-xs text-neutral-500">
                      ESTIMATED TIME
                    </Text>

                    <Text className="mt-1 text-base font-semibold text-white">
                      {workout.estimatedTime} min
                    </Text>
                  </View>

                  <Pressable
                    className="ml-auto rounded-xl p-2 active:opacity-60"
                    onPress={() => {
                      setWorkoutToDelete(workout);
                    }}
                  >
                    <Text className="text-lg">🗑️</Text>
                  </Pressable>
                </View>
              </View>
            ))}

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
                + Create Another Workout
              </Text>
            </Pressable>
          </View>
        }
      </ScrollView>
    </View>
  );
}
