import { exercises } from "@/data/exercises";
import { tr } from "@/i18n";

const catalogByName = new Map(
  exercises.map((exercise) => [exercise.name.toLowerCase(), exercise]),
);

// Quanto cada músculo trabalha no exercício: o principal vale 1 e os
// secundários vêm do catálogo (ex.: Seated Cable Row também pega traps)
export const getMuscleInvolvement = (
  name: string,
  muscleGroup: string,
): Record<string, number> => ({
  ...catalogByName.get(name.toLowerCase())?.secondary,
  [muscleGroup]: 1,
});

export type MuscleSets = {
  direct: number;
  indirect: number;
};

export type ExerciseSets = {
  name: string;
  muscleGroup: string;
  sets: number;
};

// Séries por músculo: as do músculo principal contam inteiras, as dos
// secundários contam pelo peso de cada um
export const sumMuscleSets = (
  items: ExerciseSets[],
): Record<string, MuscleSets> => {
  const result: Record<string, MuscleSets> = {};

  items.forEach(({ name, muscleGroup, sets }) => {
    Object.entries(getMuscleInvolvement(name, muscleGroup)).forEach(
      ([group, weight]) => {
        const entry = (result[group] ??= { direct: 0, indirect: 0 });

        if (group === muscleGroup) {
          entry.direct += sets;
        } else {
          entry.indirect += sets * weight;
        }
      },
    );
  });

  return result;
};

export const effectiveSets = ({ direct, indirect }: MuscleSets) =>
  direct + indirect;

// Transforma valores em níveis de cor (1..levels) relativos ao maior valor
export const toIntensityLevels = (
  values: Record<string, number>,
  levels: number,
): Record<string, number> => {
  const max = Math.max(0, ...Object.values(values));
  if (max === 0) return {};

  return Object.fromEntries(
    Object.entries(values)
      .filter(([, value]) => value > 0)
      .map(([group, value]) => [
        group,
        Math.max(1, Math.ceil((value / max) * levels)),
      ]),
  );
};

const formatCount = (value: number) => String(Math.round(value * 10) / 10);

export const formatMuscleSets = ({ direct, indirect }: MuscleSets) => {
  const t = tr();
  const setsLabel = t.common.sets(direct);
  const indirectLabel = t.stats.muscleSets.indirect(formatCount(indirect));

  if (direct > 0 && indirect >= 0.5) return `${setsLabel} + ${indirectLabel}`;
  if (direct > 0) return setsLabel;
  return indirectLabel;
};
