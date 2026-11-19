import { supabase } from "@/lib/supabase";
import { ExerciseBests, bestsOf, mergeBests } from "@/utils/personalRecords";
import { isBodyweight } from "@/data/exercises";
import { readCache, writeCache } from "@/lib/cache";
import { getCurrentUser } from "@/lib/currentUser";
import { mergeHistory, pickHistory } from "@/utils/historyCache";
import { Workout } from "@/types/workout";

export type PastSet = {
  setNumber: number;
  weight: number;
  reps: number;
  rpe: number | null;
};

export type ExerciseHistory = {
  // notes = nota que a pessoa deixou no exercício naquele treino
  lastTime: Record<
    string,
    { date: string; sets: PastSet[]; notes: string | null }
  >;
  // Recordes de cada exercício (carga, 1RM estimado e volume)
  best: Record<string, ExerciseBests>;
};

export const emptyHistory: ExerciseHistory = { lastTime: {}, best: {} };

// Um item só por conta com todos os exercícios já buscados
const CACHE_NAME = "exercise-history";

// Com `before`, considera só os treinos anteriores a essa data (sem cache).
// Sem rede, devolve o histórico guardado da última vez que buscou com rede
export async function loadExerciseHistory(
  exerciseNames: string[],
  before?: string,
): Promise<ExerciseHistory> {
  if (exerciseNames.length === 0) return emptyHistory;

  let query = supabase
    .from("workout_sessions")
    .select(
      "started_at, session_exercises!inner(name, notes, session_sets(set_number, weight, reps, rpe))",
    )
    .in("session_exercises.name", exerciseNames)
    .eq("session_exercises.session_sets.is_warmup", false);
  if (before) query = query.lt("started_at", before);

  const { data, error } = await query.order("started_at", { ascending: false });

  if (error) {
    console.log("Erro ao buscar histórico dos exercícios:", error);
    const user = before ? null : await getCurrentUser();
    const saved = user && (await readCache<ExerciseHistory>(user.id, CACHE_NAME));
    return saved ? pickHistory(saved, exerciseNames) : emptyHistory;
  }

  const lastTime: ExerciseHistory["lastTime"] = {};
  const best: ExerciseHistory["best"] = {};

  data.forEach((session) => {
    session.session_exercises.forEach((exercise) => {
      if (exercise.session_sets.length === 0) return;

      const sets = [...exercise.session_sets]
        .sort((a, b) => a.set_number - b.set_number)
        .map((set) => ({
          setNumber: set.set_number,
          weight: set.weight,
          reps: set.reps,
          rpe: set.rpe,
        }));

      if (!lastTime[exercise.name]) {
        lastTime[exercise.name] = {
          date: session.started_at,
          sets,
          notes: exercise.notes,
        };
      }

      const previous = best[exercise.name];
      const bests = bestsOf(sets, isBodyweight(exercise.name));
      best[exercise.name] = previous ? mergeBests(previous, bests) : bests;
    });
  });

  const result = { lastTime, best };
  if (!before) void saveToCache(result, exerciseNames);
  return result;
}

// ponytail: ler-juntar-gravar sem trava; duas buscas ao mesmo tempo podem
// perder a junção de uma delas (volta a valer na próxima busca com rede)
async function saveToCache(fresh: ExerciseHistory, names: string[]) {
  const user = await getCurrentUser();
  if (!user) return;
  const saved = await readCache<ExerciseHistory>(user.id, CACHE_NAME);
  await writeCache(
    user.id,
    CACHE_NAME,
    mergeHistory(saved ?? emptyHistory, fresh, names),
  );
}

const PRECACHE_INTERVAL_MS = 10 * 60 * 1000;
let lastPrecacheAt = 0;

// Uma busca só com o histórico de todos os exercícios dos treinos, para
// iniciar qualquer treino sem internet com carga sugerida e "da última vez".
// No máximo a cada 10 min: Home e aba Treino chamam a cada foco
export function precacheHistory(workouts: Workout[]) {
  if (Date.now() - lastPrecacheAt < PRECACHE_INTERVAL_MS) return;
  lastPrecacheAt = Date.now();
  const names = new Set(
    workouts.flatMap((workout) => workout.exercises.map((item) => item.name)),
  );
  void loadExerciseHistory([...names]);
}
