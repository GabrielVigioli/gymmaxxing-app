import { Workout } from "@/types/workout";
import { Modal, View, Text, Pressable } from "react-native";
import WorkoutBasicInfo from "./WorkoutBasicInfo";
import { useEffect, useState } from "react";
import { WorkoutExercise } from "@/types/workoutExercise";
import WorkoutExercises from "./WorkoutExercises";
import WorkoutReview from "./WorkoutReview";
import StepIndicator from "./StepIndicator";
import { supabase } from "@/lib/supabase";
import { fetchWorkout } from "@/lib/workouts";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";
import { useI18n } from "@/i18n";

type EditWorkoutModalProps = {
  visible: boolean;
  onClose: () => void;
  workout: Workout;
  setWorkouts: React.Dispatch<React.SetStateAction<Workout[]>>;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function EditWorkoutModal({
  visible,
  onClose,
  workout,
  setWorkouts,
  setLoading,
}: EditWorkoutModalProps) {
  const { t } = useI18n();
  const [name, setName] = useState<string>(workout.name);
  const [visible1, setVisible1] = useState(false);
  const [steps, setSteps] = useState(0);

  const [selectedMuscles, setSelectedMuscles] = useState<string[]>(
    workout.muscleGroups,
  );

  const [exercisesAdded, setExercisesAdded] = useState<WorkoutExercise[]>(
    workout.exercises,
  );

  useEffect(() => {
    setName(workout.name);
    setSelectedMuscles(workout.muscleGroups);
    setExercisesAdded(workout.exercises);
    setSteps(0);
  }, [workout]);

  const handleEditWorkout = async () => {
    setLoading(true);

    const oldIds = new Set(workout.exercises.map((exercise) => exercise.id));
    const newIds = new Set(exercisesAdded.map((exercise) => exercise.id));
    const idsToDelete = workout.exercises
      .filter((exercise) => !newIds.has(exercise.id))
      .map((exercise) => exercise.id);

    const results = await Promise.all([
      supabase
        .from("workouts")
        .update({
          name,
          muscle_groups: selectedMuscles,
          estimated_time: calculateEstimateTime(exercisesAdded),
        })
        .eq("id", workout.id),
      ...(idsToDelete.length > 0 ?
        [supabase.from("workout_exercises").delete().in("id", idsToDelete)]
      : []),
      // A posição na lista vira a ordem salva no banco
      ...exercisesAdded.map((exercise, index) =>
        oldIds.has(exercise.id) ?
          supabase
            .from("workout_exercises")
            .update({
              target_sets: exercise.targetSets,
              target_reps: exercise.targetReps,
              target_weight: exercise.targetWeight ?? null,
              rest_seconds: exercise.restSeconds ?? null,
              position: index,
            })
            .eq("id", exercise.id)
        : supabase.from("workout_exercises").insert({
            workout_id: workout.id,
            position: index,
            name: exercise.name,
            muscle_group: exercise.muscleGroup,
            target_sets: exercise.targetSets,
            target_reps: exercise.targetReps,
            target_weight: exercise.targetWeight ?? null,
            rest_seconds: exercise.restSeconds ?? null,
          }),
      ),
    ]);

    const failed = results.find((result) => result.error);
    if (failed) {
      console.log("Erro ao salvar workout:", failed.error);
    }

    // Recarrega do banco: a tela mostra exatamente o que ficou salvo,
    // inclusive os ids novos, mesmo se alguma parte falhou
    const saved = await fetchWorkout(workout.id);
    if (saved) {
      setWorkouts((prev) =>
        prev.map((item) => (item.id === workout.id ? saved : item)),
      );
    }

    setLoading(false);
  };

  const handleCancel = () => {
    setName(workout.name);
    setSelectedMuscles(workout.muscleGroups);
    setExercisesAdded(workout.exercises);
    setSteps(0);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide">
      <View className="flex-1 bg-[#0A0A0A] pt-20">
        <View className="mb-2 flex-row items-center justify-between px-5 pb-4">
          <View>
            <Text className="text-3xl font-bold text-white">
              {t.workout.builder.editTitle}
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              {t.workout.builder.editSubtitle}
            </Text>
          </View>

          <StepIndicator steps={3} currentStep={steps} />
        </View>

        {steps === 0 && (
          <WorkoutBasicInfo
            hide={handleCancel}
            onNext={() => setSteps(1)}
            name={name}
            setName={setName}
            selectedMuscles={selectedMuscles}
            setSelectedMuscles={setSelectedMuscles}
          />
        )}

        {steps === 1 && (
          <WorkoutExercises
            visible1={visible1}
            onNext={() => setSteps(2)}
            onBack={() => setSteps(0)}
            hide={handleCancel}
            onClose={() => setVisible1(false)}
            onOpen={() => setVisible1(true)}
            selectedMuscles={selectedMuscles}
            name={name}
            exercisesAdded={exercisesAdded}
            setExercisesAdded={setExercisesAdded}
            setName={setName}
          />
        )}

        {steps === 2 && (
          <WorkoutReview
            onBack={() => setSteps(1)}
            hide={handleCancel}
            name={name}
            selectedMuscles={selectedMuscles}
            exercisesAdded={exercisesAdded}
            createWorkout={handleEditWorkout}
            buttonText={t.workout.builder.save}
          />
        )}
      </View>
    </Modal>
  );
}
