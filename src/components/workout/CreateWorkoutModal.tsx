import { View, Text, Modal } from "react-native";
import { useState } from "react";
import WorkoutBasicInfo from "./WorkoutBasicInfo";
import WorkoutExercises from "./WorkoutExercises";
import WorkoutReview from "./WorkoutReview";
import StepIndicator from "./StepIndicator";
import { WorkoutExercise } from "@/types/workoutExercise";
import { Workout } from "@/types/workout";
import { supabase } from "@/lib/supabase";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";

type CreateWorkoutModalProps = {
  visible: boolean;
  onClose: () => void;
  setWorkouts: React.Dispatch<React.SetStateAction<Workout[]>>;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
};

export default function CreateWorkoutModal({
  visible,
  onClose,
  setWorkouts,
  setLoading,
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
    //console.log("antes insert workout", Date.now());
    const { data, error } = await supabase
      .from("workouts")
      .insert({
        user_id: user.id,
        name,
        muscle_groups: selectedMuscles,
        estimated_time: calculateEstimateTime(exercisesAdded),
      })
      .select();
    //console.log("depois insert workout", Date.now());

    if (error) {
      console.log("Erro ao criar workout:", error);
      setLoading(false);
      return;
    }

    console.log("workout created:", data);

    const newWorkout: Workout = {
      id: data[0].id,
      name,
      muscleGroups: selectedMuscles,
      estimatedTime: calculateEstimateTime(exercisesAdded),
      exercises: exercisesAdded,
    };

    const exercisesToInsert = exercisesAdded.map((exercise, index) => ({
      workout_id: data[0].id,
      position: index,
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      target_sets: exercise.targetSets,
      target_reps: exercise.targetReps,
      target_weight: exercise.targetWeight,
    }));
    // console.log("antes insert exercises", Date.now());
    const { error: exerciseError } = await supabase
      .from("workout_exercises")
      .insert(exercisesToInsert);
    //console.log("depois insert exercises", Date.now());
    if (exerciseError) {
      console.log("Erro ao salvar exercícios:", exerciseError);
      setLoading(false);
      return;
    }

    setExercisesAdded([]);
    setName("");
    setSelectedMuscles([]);

    setWorkouts((prev) => [...prev, newWorkout]);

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
