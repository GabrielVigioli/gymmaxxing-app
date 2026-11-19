import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  ActiveWorkout,
  clearActiveWorkout,
  loadActiveWorkout,
  saveActiveWorkout,
} from "@/lib/activeWorkout";

jest.spyOn(console, "log").mockImplementation(() => {});

const draft: ActiveWorkout = {
  session: {
    id: "s-1",
    workoutId: "w-1",
    startedAt: "2026-11-18T10:00:00.000Z",
    exercises: [
      {
        id: "e-1",
        exerciseId: "we-1",
        name: "Bench Press",
        muscleGroup: "Chest",
        targetSets: 3,
        targetReps: 10,
        sets: [
          { id: "set-1", setNumber: 1, weight: 60, reps: 10, rpe: 8, completedAt: "2026-11-18T10:05:00.000Z" },
        ],
        warmups: [],
        warmupSlots: 1,
        notes: "pegada fechada",
      },
    ],
  },
  workoutName: "Push",
  currentExerciseIndex: 0,
  weight: 60,
  reps: 10,
  restEndsAt: 1_763_460_000_000,
  restTotal: 90,
};

beforeEach(() => AsyncStorage.clear());

test("salva e lê o mesmo treino (sobrevive a fechar o app)", async () => {
  await saveActiveWorkout(draft);
  expect(await loadActiveWorkout()).toEqual(draft);
});

test("sem treino salvo devolve null", async () => {
  expect(await loadActiveWorkout()).toBeNull();
});

test("JSON corrompido devolve null em vez de quebrar", async () => {
  await AsyncStorage.setItem("active-workout", "{nao é json");
  expect(await loadActiveWorkout()).toBeNull();
});

test("rascunho antigo (sem aquecimento, notas e rpe) ainda carrega", async () => {
  const old = {
    ...draft,
    session: {
      ...draft.session,
      exercises: [
        {
          id: "e-1",
          exerciseId: "we-1",
          name: "Bench Press",
          muscleGroup: "Chest",
          targetSets: 3,
          targetReps: 10,
          sets: [{ id: "set-1", setNumber: 1, weight: 60, reps: 10, completedAt: "x" }],
        },
      ],
    },
  };
  await AsyncStorage.setItem("active-workout", JSON.stringify(old));
  const loaded = await loadActiveWorkout();
  expect(loaded?.session.exercises[0].warmups).toBeUndefined();
  expect(loaded?.session.exercises[0].sets).toHaveLength(1);
});

test("clear apaga o treino em andamento", async () => {
  await saveActiveWorkout(draft);
  await clearActiveWorkout();
  expect(await loadActiveWorkout()).toBeNull();
});

test("erro do armazenamento ao salvar não lança", async () => {
  jest.spyOn(AsyncStorage, "setItem").mockRejectedValueOnce(new Error("disk full"));
  await expect(saveActiveWorkout(draft)).resolves.toBeUndefined();
});
