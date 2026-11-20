import AsyncStorage from "@react-native-async-storage/async-storage";
import { cached, clearCache, readCache } from "@/lib/cache";

const offline = () => Promise.reject(new Error("Network request failed"));

beforeEach(() => AsyncStorage.clear());

test("com rede devolve o novo e guarda", async () => {
  expect(await cached("u1", "workouts", async () => [1, 2])).toEqual({
    data: [1, 2],
    fromCache: false,
  });
  expect(await readCache("u1", "workouts")).toEqual([1, 2]);
});

test("sem rede devolve o guardado", async () => {
  await cached("u1", "workouts", async () => ["a"]);
  expect(await cached("u1", "workouts", offline)).toEqual({
    data: ["a"],
    fromCache: true,
  });
});

test("sem rede e sem cache relança o erro", async () => {
  await expect(cached("u1", "workouts", offline)).rejects.toThrow(
    "Network request failed",
  );
});

test("cache de um usuário não vale para outro", async () => {
  await cached("u1", "workouts", async () => ["do u1"]);
  await expect(cached("u2", "workouts", offline)).rejects.toThrow();
});

test("clearCache apaga cache e treino em andamento, mas não a fila de envio", async () => {
  await cached("u1", "workouts", async () => ["a"]);
  await AsyncStorage.setItem("pending-workout-saves", "[]");
  await AsyncStorage.setItem("active-workout", "{}");
  await AsyncStorage.setItem("active-cardio", "{}");
  await AsyncStorage.setItem("active-cardio-track", "{}");
  await clearCache();
  expect(await readCache("u1", "workouts")).toBeNull();
  expect(await AsyncStorage.getItem("pending-workout-saves")).toBe("[]");
  expect(await AsyncStorage.multiGet(["active-workout", "active-cardio", "active-cardio-track"]))
    .toEqual([["active-workout", null], ["active-cardio", null], ["active-cardio-track", null]]);
});
