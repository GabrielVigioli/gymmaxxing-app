// Checagem rápida, sem framework: node --experimental-strip-types (precisa
// resolver o alias @/, ver relatório) ou ts-node/tsx se disponível
import assert from "node:assert/strict";
import { deriveMuscleGroups, exercisesAlsoWorking } from "./workoutMuscles";

const bench = { name: "bench press", muscleGroup: "Chest" };

assert.deepEqual(
  [...deriveMuscleGroups([bench], [])].sort(),
  ["Chest", "Shoulders", "Triceps"],
);
assert.equal(deriveMuscleGroups([bench], [])[0], "Chest");
assert.deepEqual(
  deriveMuscleGroups([{ name: "Zzz Unknown", muscleGroup: "Calves" }], []),
  ["Calves"],
);
assert.deepEqual(deriveMuscleGroups([], ["Abs"]), ["Abs"]);

const names = exercisesAlsoWorking("Triceps").map((e) => e.name);
assert.ok(names.includes("Bench Press"));
assert.ok(!names.includes("Tricep Pushdown"));

console.log("workoutMuscles: ok");
