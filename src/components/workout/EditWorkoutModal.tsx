import { Workout } from "@/types/workout";
import { Modal, View, Text, Pressable } from "react-native";
import WorkoutBasicInfo from "./WorkoutBasicInfo";
import { useEffect, useState } from "react";
import { WorkoutExercise } from "@/types/workoutExercise";
import WorkoutExercises from "./WorkoutExercises";
import WorkoutReview from "./WorkoutReview";
import StepIndicator from "./StepIndicator";
import { supabase } from "@/lib/supabase";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";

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
    const oldIdsSet = new Set(
      workout.exercises.map((exercises) => exercises.id),
    );
    const newIdsSet = new Set(exercisesAdded.map((exercise) => exercise.id));

    const toInsert = exercisesAdded.filter(
      (exercise) => !oldIdsSet.has(exercise.id),
    );
    const toUpdate = exercisesAdded.filter((exercise) =>
      oldIdsSet.has(exercise.id),
    );

    const toDelete = workout.exercises.filter(
      (exercise) => !newIdsSet.has(exercise.id),
    );

    const { data: updateWorkout, error: updateWorkoutError } = await supabase
      .from("workouts")
      .update({
        name,
        muscle_groups: selectedMuscles,
        estimated_time: calculateEstimateTime(exercisesAdded),
      })
      .eq("id", workout.id);

    if (updateWorkoutError) {
      console.log("Erro Atualizando Workout", updateWorkoutError);
      setLoading(false);
      return;
    }

    const exercisesToInsert = toInsert.map((exercise) => ({
      workout_id: workout.id,
      position: exercisesAdded.indexOf(exercise),
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      target_sets: exercise.targetSets,
      target_reps: exercise.targetReps,
      target_weight: exercise.targetWeight,
    }));

    const { data: insertedExercises, error: exerciseError } = await supabase
      .from("workout_exercises")
      .insert(exercisesToInsert)
      .select();

    if (exerciseError) {
      console.log("erro adicionando novos exercicios ao", workout.id);
      setLoading(false);
      return;
    }

    const newExercises: WorkoutExercise[] = (insertedExercises ?? []).map(
      (exercise) => ({
        id: exercise.id,
        name: exercise.name,
        muscleGroup: exercise.muscle_group,
        targetSets: exercise.target_sets,
        targetReps: exercise.target_reps,
        targetWeight: exercise.target_weight ?? undefined,
      }),
    );

    const { data: deleteExerciseData, error: deleteExerciseError } =
      await supabase
        .from("workout_exercises")
        .delete()
        .in(
          "id",
          toDelete.map((exercises) => {
            return exercises.id;
          }),
        );

    if (deleteExerciseError) {
      console.log("erro ao deletar exercicio", deleteExerciseError);
      setLoading(false);
      return;
    }

    const updateResults = await Promise.all(
      toUpdate.map((exercise) => {
        return supabase
          .from("workout_exercises")
          .update({
            target_reps: exercise.targetReps,
            target_sets: exercise.targetSets,
            target_weight: exercise.targetWeight,
            position: exercisesAdded.indexOf(exercise),
          })
          .eq("id", exercise.id);
      }),
    );
    const updatedWorkout: Workout = {
      ...workout,
      name,
      muscleGroups: selectedMuscles,
      estimatedTime: calculateEstimateTime(exercisesAdded),
      // Mantém a ordem da tela, trocando os novos pelos ids que o banco gerou
      exercises: exercisesAdded.map((exercise) =>
        oldIdsSet.has(exercise.id) ?
          exercise
        : newExercises[toInsert.indexOf(exercise)],
      ),
    };
    const hasError = updateResults.some((result) => result.error);

    if (hasError) {
      console.log("Erro atualizando exercícios");
      console.log(updateResults.filter((r) => r.error));
      setLoading(false);
      return;
    }

    setWorkouts((prev) =>
      prev.map((item) => (item.id === workout.id ? updatedWorkout : item)),
    );

    onClose();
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
              Edit Workout
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              Update your routine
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
            buttonText="Save Workout"
          />
        )}
      </View>
    </Modal>
  );
}
