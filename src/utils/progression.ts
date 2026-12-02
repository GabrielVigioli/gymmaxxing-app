import { PastSet } from "@/lib/exerciseHistory";
import { KG_PER_LB, UnitSystem, formatWeight } from "@/utils/units";
import { tr } from "@/i18n";

export type SuggestionKind = "increase" | "repeat" | "reps" | "deload";

export type Suggestion = {
  kind: SuggestionKind;
  weight: number; // kg
  reps: number;
  reason: string;
};

// Até RPE 8 ainda sobravam ~2 reps: dá para subir a carga
const MAX_RPE_TO_INCREASE = 8;
const INCREASE_PERCENT = 0.05;
// Duas sessões seguidas na mesma carga, no limite e sem progredir, pedem descarga
const DELOAD_RPE = 9.5;
const DELOAD_PERCENT = 0.1;
// Todas as séries com RPE até 6 (sobravam 4+ reps): sobe dois passos
const EASY_RPE = 6;
// Três semanas ou mais sem o exercício: volta com a carga de descarga
const LONG_BREAK_DAYS = 21;
const DAY_MS = 24 * 60 * 60 * 1000;
// ~5% arredondado para um passo que existe na academia, no mínimo um passo
export const weightIncrement = (weightKg: number, unitSystem: UnitSystem) => {
  if (unitSystem === "imperial") {
    // Halteres e pares de anilhas sobem de 5 em 5 lbs
    const lbs = weightKg / KG_PER_LB;
    const step = 5;
    const increment = Math.max(
      step,
      Math.round((lbs * INCREASE_PERCENT) / step) * step,
    );
    return increment * KG_PER_LB;
  }

  const step = weightKg < 20 ? 1 : 2.5;
  return Math.max(
    step,
    Math.round((weightKg * INCREASE_PERCENT) / step) * step,
  );
};

// ~10% a menos, arredondado para um passo real e sempre abaixo da carga atual
const deloadWeight = (weightKg: number, unitSystem: UnitSystem) => {
  const step =
    unitSystem === "imperial" ? 5 * KG_PER_LB
    : weightKg < 20 ? 1
    : 2.5;
  const target = Math.round((weightKg * (1 - DELOAD_PERCENT)) / step) * step;
  return Math.max(step, Math.min(target, weightKg - step));
};

// Reps do fim da série feitas com ajuda, roubo ou meia rep (nulo = a série toda)
export const flaggedReps = (set: Pick<PastSet, "reps" | "flag" | "flagReps">) =>
  set.flag ? Math.min(set.reps, set.flagReps ?? set.reps) : 0;

export const cleanReps = (set: Pick<PastSet, "reps" | "flag" | "flagReps">) =>
  set.reps - flaggedReps(set);

// Série limpa: as reps sem marca bateram a meta (marcadas além dela não contam contra)
const clean = (set: PastSet, targetReps: number) =>
  cleanReps(set) >= targetReps;

// Esforço na meta. Marca = a série chegou na falha; o que sobrou de reps limpas
// acima da meta vira reserva (meta 8, 10 limpas + 2 meias = RPE 8)
const effortAtTarget = (set: PastSet, targetReps: number) =>
  set.flag ?
    Math.max(EASY_RPE, 10 - Math.max(0, cleanReps(set) - targetReps))
  : set.rpe;

// Séries de trabalho = as com a carga mais alta (aquecimento fica de fora)
const workingSets = (sets: PastSet[]) => {
  const topWeight = Math.max(...sets.map((set) => set.weight));
  return { topWeight, working: sets.filter((set) => set.weight === topWeight) };
};

// Sessão no limite: esforço máximo ou alguma série não limpa. cleanReps soma
// só as reps sem marca, para comparar se houve progresso.
// ponytail: rep marcada vale 0; dá para pesar meia rep como metade se precisar
const strained = (sets: PastSet[], targetReps: number) => {
  const { topWeight, working } = workingSets(sets);
  const rpes = working.flatMap((set) => {
    const rpe = effortAtTarget(set, targetReps);
    return rpe === null ? [] : [rpe];
  });
  return {
    topWeight,
    struggling:
      (rpes.length > 0 && Math.max(...rpes) >= DELOAD_RPE) ||
      working.some((set) => !clean(set, targetReps)),
    cleanReps: working.reduce((acc, set) => acc + cleanReps(set), 0),
  };
};

// "10" limpa, "8+2" com as 2 últimas marcadas, "10*" marcada inteira
export const formatSetReps = (set: Pick<PastSet, "reps" | "flag" | "flagReps">) => {
  const marked = flaggedReps(set);
  if (marked === 0) return String(set.reps);
  return marked < set.reps ? `${set.reps - marked}+${marked}` : `${set.reps}*`;
};

const joinReps = (sets: PastSet[]) => sets.map(formatSetReps).join(", ");

// Progressão dupla: bateu as reps em todas as séries, limpas e sem ir ao limite,
// sobe a carga (dois passos se foi fácil); senão, repete a carga até bater.
// Descarga quando fica duas sessões seguidas na mesma carga no limite sem
// ganhar reps, ou depois de uma pausa longa.
export const suggestProgression = (
  lastSets: PastSet[] | undefined,
  targetReps: number,
  unitSystem: UnitSystem,
  // Sessão anterior à última, para detectar dois treinos seguidos no limite
  priorSets?: PastSet[],
  // Dias desde a última vez que fez o exercício
  daysSinceLast = 0,
): Suggestion | null => {
  if (!lastSets || lastSets.length === 0 || targetReps <= 0) return null;

  const text = tr().stats.suggestion;

  const { topWeight, working } = workingSets(lastSets);
  const hitReps = working.every((set) => clean(set, targetReps));
  const flagged = working.some((set) => set.flag);
  // Séries sem RPE (a pessoa pulou a pergunta) não entram na conta
  const rated = working.flatMap((set) => {
    const rpe = effortAtTarget(set, targetReps);
    return rpe === null ? [] : [rpe];
  });
  const hardestRpe = rated.length > 0 ? Math.max(...rated) : null;

  if (topWeight <= 0) {
    const bestReps = Math.max(0, ...working.map(cleanReps));
    return hitReps ?
        {
          kind: "reps",
          weight: 0,
          reps: bestReps + 1,
          reason: text.bodyweightMore(bestReps),
        }
      : {
          kind: "reps",
          weight: 0,
          reps: targetReps,
          reason: text.bodyweightTarget(joinReps(working), targetReps),
        };
  }

  const last = formatWeight(topWeight, unitSystem);

  if (daysSinceLast >= LONG_BREAK_DAYS) {
    const lighter = deloadWeight(topWeight, unitSystem);
    return {
      kind: "deload",
      weight: lighter,
      reps: targetReps,
      reason: text.comeback(
        Math.floor(daysSinceLast / 7),
        last,
        formatWeight(lighter, unitSystem),
      ),
    };
  }

  if (priorSets && priorSets.length > 0) {
    const now = strained(lastSets, targetReps);
    const before = strained(priorSets, targetReps);
    if (
      now.topWeight === before.topWeight &&
      now.struggling &&
      before.struggling &&
      // Ganhou reps limpas desde a anterior: ainda está progredindo
      now.cleanReps <= before.cleanReps
    ) {
      const lighter = deloadWeight(topWeight, unitSystem);
      return {
        kind: "deload",
        weight: lighter,
        reps: targetReps,
        reason: text.deload(last, formatWeight(lighter, unitSystem)),
      };
    }
  }

  // Marcada inteira mas com as reps da meta: explica que faltou sair limpa
  const hitWithHelp =
    flagged && working.every((set) => set.reps >= targetReps);

  if (!hitReps && !hitWithHelp) {
    return {
      kind: "reps",
      weight: topWeight,
      reps: targetReps,
      reason: text.stayUntil(joinReps(working), last, targetReps),
    };
  }

  // Marca dentro da meta, ou logo depois dela (foi até a falha): repete limpo
  if (!hitReps || (flagged && hardestRpe !== null && hardestRpe > MAX_RPE_TO_INCREASE)) {
    return {
      kind: "repeat",
      weight: topWeight,
      reps: targetReps,
      reason: text.repeatClean(last),
    };
  }

  if (hardestRpe !== null && hardestRpe > MAX_RPE_TO_INCREASE) {
    return {
      kind: "repeat",
      weight: topWeight,
      reps: targetReps,
      reason: text.repeatHard(last, hardestRpe),
    };
  }

  const easy = hardestRpe !== null && hardestRpe <= EASY_RPE;
  const increment = weightIncrement(topWeight, unitSystem) * (easy ? 2 : 1);
  return {
    kind: "increase",
    weight: topWeight + increment,
    reps: targetReps,
    reason:
      hardestRpe === null ?
        text.increaseNoRpe(targetReps, last, formatWeight(increment, unitSystem))
      : text.increase(
          targetReps,
          last,
          hardestRpe,
          formatWeight(increment, unitSystem),
        ),
  };
};

// Sugestão a partir do item de "última vez" do histórico
export const suggestFromHistory = (
  last:
    | { date: string; sets: PastSet[]; prior?: PastSet[] }
    | undefined,
  targetReps: number,
  unitSystem: UnitSystem,
  now = Date.now(),
) =>
  last ?
    suggestProgression(
      last.sets,
      targetReps,
      unitSystem,
      last.prior,
      (now - Date.parse(last.date)) / DAY_MS,
    )
  : null;
