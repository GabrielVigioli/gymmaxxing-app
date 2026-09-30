import { View, Text, Modal } from "react-native";
import { useState } from "react";
import WorkoutBasicInfo from "./WorkoutBasicInfo";
import WorkoutExercises from "./WorkoutExercises";
import WorkoutReview from "./WorkoutReview";
import StepIndicator from "./StepIndicator";
import { WorkoutExercise } from "@/types/workoutExercise";
import { Workout } from "@/types/workout";
import { supabase } from "@/lib/supabase";
import { fetchWorkout } from "@/lib/workouts";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";

type CreateWorkoutModalProps = {
  visible: boolean;
  onClose: () => void;
  setWorkouts: React.Dispatch<React.SetStateAction<Workout[]>>;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  nextPosition: number;
};

export default function CreateWorkoutModal({
  visible,
  onClose,
  setWorkouts,
  setLoading,
  nextPosition,
}: CreateWorkoutModalProps) {
  const [steps, setSteps] = useState(0);
  const hide = () => {
    onClose();
    setSteps(0);
  };

  const [visible1, setVisible1] = useState(false);
  const [exercisesAdded, setExercisesAdded] = useState<WorkoutExercise[]>([]);
  const [name, setName] = useState("");
  const [selectedMuscles, setSelectedMuscles] = useState<string[]>([]);
  const handleCreateWorkout = async () => {
    onClose();
    setLoading(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      console.log("Usuário não encontrado");
      setLoading(false);
      return;
    }

    const { data: created, error } = await supabase
      .from("workouts")
      .insert({
        user_id: user.id,
        name,
        muscle_groups: selectedMuscles,
        estimated_time: calculateEstimateTime(exercisesAdded),
        position: nextPosition,
      })
      .select()
      .single();

    if (error) {
      console.log("Erro ao criar workout:", error);
      setLoading(false);
      return;
    }

    const exercisesToInsert = exercisesAdded.map((exercise, index) => ({
      workout_id: created.id,
      position: index,
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      target_sets: exercise.targetSets,
      target_reps: exercise.targetReps,
      target_weight: exercise.targetWeight ?? null,
      rest_seconds: exercise.restSeconds ?? null,
    }));

    const { error: exerciseError } = await supabase
      .from("workout_exercises")
      .insert(exercisesToInsert);

    if (exerciseError) {
      console.log("Erro ao salvar exercícios:", exerciseError);
      // Sem os exercícios o treino ficaria vazio no banco
      await supabase.from("workouts").delete().eq("id", created.id);
      setLoading(false);
      return;
    }

    // Busca de volta para ter os ids do banco; o edit depende deles
    const newWorkout = await fetchWorkout(created.id);
    if (newWorkout) {
      setWorkouts((prev) => [...prev, newWorkout]);
    }

    setExercisesAdded([]);
    setName("");
    setSelectedMuscles([]);
    setLoading(false);
    setSteps(0);
  };

  return (
    <Modal visible={visible} animationType="slide">
      <View className="flex-1 bg-[#0A0A0A] pt-20">
        <View className="mb-2 flex-row items-center justify-between px-5 pb-4">
          <View>
            <Text className="text-3xl font-bold text-white">
              Create Workout
            </Text>
            <Text className="mt-1 text-sm text-neutral-400">
              Build a new routine
            </Text>
          </View>

          <StepIndicator steps={3} currentStep={steps} />
        </View>

        {steps === 0 && (
          <WorkoutBasicInfo
            hide={hide}
            onNext={() => setSteps((prev) => prev + 1)}
            name={name}
            setName={setName}
            selectedMuscles={selectedMuscles}
            setSelectedMuscles={setSelectedMuscles}
          />
        )}

        {steps === 1 && (
          <WorkoutExercises
            name={name}
            selectedMuscles={selectedMuscles}
            exercisesAdded={exercisesAdded}
            setExercisesAdded={setExercisesAdded}
            visible1={visible1}
            hide={hide}
            onNext={() => setSteps((prev) => prev + 1)}
            onBack={() => setSteps((prev) => prev - 1)}
            onClose={() => setVisible1(false)}
            onOpen={() => setVisible1(true)}
            setName={setName}
          />
        )}
        {steps === 2 && (
          <WorkoutReview
            hide={hide}
            onBack={() => setSteps((prev) => prev - 1)}
            selectedMuscles={selectedMuscles}
            exercisesAdded={exercisesAdded}
            name={name}
            createWorkout={handleCreateWorkout}
            buttonText="Create Workout"
          />
        )}
      </View>
    </Modal>
  );
}
