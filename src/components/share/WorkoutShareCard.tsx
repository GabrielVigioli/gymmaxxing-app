import { View, Text } from "react-native";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { UnitSystem, formatLoad, formatVolume } from "@/utils/units";
import { isBodyweight } from "@/data/exercises";
import { formatTime } from "@/utils/formatTime";
import { exerciseLabel, muscleLabel, useI18n } from "@/i18n";
import MuscleBody from "@/components/MuscleBody";
import {
  ExerciseSets,
  effectiveSets,
  sumMuscleSets,
  toIntensityLevels,
} from "@/utils/muscleWork";
import ShareBackground, {
  DEFAULT_SHARE_BACKGROUND,
  ShareBackgroundValue,
  accentOf,
  rampOf,
} from "./ShareBackground";

export type ShareExercise = {
  name: string;
  best: { weight: number; reps: number } | null;
  hasRecord: boolean;
};

export type WorkoutShareCardProps = {
  workoutName: string;
  dateLabel: string;
  durationSeconds: number;
  totalSets: number;
  totalVolume: number; // kg
  exercises: ShareExercise[];
  unitSystem: UnitSystem;
  width: number; // altura = width * 16/9
  muscles?: Record<string, number>; // séries efetivas por grupo muscular
  streak?: number; // semanas seguidas; aparece a partir de 2
  background?: ShareBackgroundValue;
};

const BASE_WIDTH = 360;
const MAX_EXERCISES = 3;
const AMBER = "#fbbf24";

// Séries por músculo (principal inteiro, secundários pelo peso) para pintar o boneco
export function toShareMuscles(items: ExerciseSets[]): Record<string, number> {
  return Object.fromEntries(
    Object.entries(sumMuscleSets(items))
      .map(([group, sets]) => [group, effectiveSets(sets)] as const)
      .filter(([, value]) => value > 0),
  );
}

// Maior carga; empate decide por reps. Exercícios pulados ficam de fora
export function toShareExercises(
  exercises: {
    name: string;
    sets: { weight: number; reps: number }[];
    hasRecord: boolean;
  }[],
): ShareExercise[] {
  return exercises
    .filter((exercise) => exercise.sets.length > 0)
    .map((exercise) => ({
      name: exercise.name,
      hasRecord: exercise.hasRecord,
      best: exercise.sets.reduce((best, set) =>
        (
          set.weight > best.weight ||
          (set.weight === best.weight && set.reps > best.reps)
        ) ?
          set
        : best,
      ),
    }));
}

export default function WorkoutShareCard({
  workoutName,
  dateLabel,
  durationSeconds,
  totalSets,
  totalVolume,
  exercises,
  unitSystem,
  width,
  muscles = {},
  streak = 0,
  background = DEFAULT_SHARE_BACKGROUND,
}: WorkoutShareCardProps) {
  const { t } = useI18n();
  const accent = accentOf(background);
  const ramp = rampOf(background);
  const topMuscles = Object.entries(muscles)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([group]) => muscleLabel(group));
  // Todas as medidas escalam com a largura: o preview e a captura usam o mesmo layout
  const s = width / BASE_WIDTH;
  const shown = exercises.slice(0, MAX_EXERCISES);
  const hidden = exercises.length - shown.length;
  const [volumeValue, volumeUnit] = formatVolume(totalVolume, unitSystem).split(
    " ",
  );
  const tabular = { fontVariant: ["tabular-nums" as const] };
  const glass = {
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
    borderRadius: 14 * s,
  };

  return (
    <View
      collapsable={false}
      style={{
        width,
        height: width * (16 / 9),
        backgroundColor: "#0A0A0A",
        paddingHorizontal: 26 * s,
        paddingTop: 40 * s,
        paddingBottom: 26 * s,
        overflow: "hidden",
      }}
    >
      <ShareBackground background={background} />

      <Text
        style={{
          color: accent,
          fontSize: 11 * s,
          fontWeight: "800",
          letterSpacing: 2 * s,
        }}
      >
        {dateLabel.toUpperCase()}
        {streak >= 2 && `  ·  🔥 ${t.progress.session.shareStreak(streak).toUpperCase()}`}
      </Text>
      <Text
        numberOfLines={2}
        style={{
          color: "#fff",
          fontSize: 30 * s,
          lineHeight: 33 * s,
          fontWeight: "800",
          marginTop: 6 * s,
          letterSpacing: -0.5 * s,
        }}
      >
        {workoutName}
      </Text>

      {/* Peça central: o volume total */}
      <View
        style={{ marginTop: 16 * s, flexDirection: "row", alignItems: "baseline" }}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            color: accent,
            fontSize: 60 * s,
            lineHeight: 64 * s,
            fontWeight: "900",
            letterSpacing: -2 * s,
            flexShrink: 1,
            ...tabular,
          }}
        >
          {volumeValue}
        </Text>
        <Text
          style={{
            color: "#fff",
            fontSize: 15 * s,
            fontWeight: "700",
            marginLeft: 8 * s,
          }}
        >
          {t.progress.session.shareLifted(volumeUnit ?? "")}
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 8 * s, marginTop: 14 * s }}>
        {[
          [formatTime(durationSeconds), t.progress.session.duration],
          [String(totalSets), t.progress.session.sets],
          [String(exercises.length), t.progress.session.exercises],
        ].map(([value, label]) => (
          <View
            key={label}
            style={{
              flex: 1,
              paddingVertical: 9 * s,
              paddingHorizontal: 10 * s,
              ...glass,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 18 * s,
                fontWeight: "800",
                ...tabular,
              }}
            >
              {value}
            </Text>
            <Text
              numberOfLines={1}
              style={{ color: "#a3a3a3", fontSize: 10 * s, marginTop: 1 * s }}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      {/* Boneco com os músculos trabalhados, sobre um brilho suave */}
      {topMuscles.length > 0 && (
        <View style={{ alignItems: "center", marginTop: 6 * s }}>
          <View style={{ alignItems: "center", justifyContent: "center" }}>
            <Svg
              width={300 * s}
              height={190 * s}
              style={{ position: "absolute" }}
              viewBox="0 0 300 190"
            >
              <Defs>
                <RadialGradient
                  id="figureGlow"
                  cx="150"
                  cy="95"
                  r="130"
                  gradientUnits="userSpaceOnUse"
                >
                  <Stop offset="0" stopColor={accent} stopOpacity="0.28" />
                  <Stop offset="1" stopColor={accent} stopOpacity="0" />
                </RadialGradient>
              </Defs>
              <Rect width="300" height="190" fill="url(#figureGlow)" />
            </Svg>
            <MuscleBody
              intensityByGroup={toIntensityLevels(muscles, ramp.length)}
              colors={[...ramp]}
              scale={0.44 * s}
            />
          </View>
          <Text
            numberOfLines={1}
            style={{
              color: "#d4d4d4",
              fontSize: 12 * s,
              fontWeight: "600",
              marginTop: 2 * s,
            }}
          >
            {topMuscles.join("  ·  ")}
          </Text>
        </View>
      )}

      <View style={{ marginTop: 10 * s }}>
        {shown.map((exercise, index) => (
          <View
            key={exercise.name}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 7 * s,
              borderTopWidth: index === 0 ? 0 : 1,
              borderColor: "rgba(255,255,255,0.08)",
            }}
          >
            <View
              style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: "#f5f5f5",
                  fontSize: 14 * s,
                  fontWeight: "700",
                  flexShrink: 1,
                }}
              >
                {exerciseLabel(exercise.name)}
              </Text>
              {exercise.hasRecord && (
                <View
                  style={{
                    marginLeft: 8 * s,
                    paddingHorizontal: 6 * s,
                    paddingVertical: 1 * s,
                    borderRadius: 6 * s,
                    backgroundColor: "rgba(251,191,36,0.18)",
                  }}
                >
                  <Text
                    style={{ color: AMBER, fontSize: 10 * s, fontWeight: "800" }}
                  >
                    {t.progress.session.prShort}
                  </Text>
                </View>
              )}
            </View>
            {exercise.best && (
              <Text
                style={{
                  color: "#d4d4d4",
                  fontSize: 14 * s,
                  fontWeight: "600",
                  marginLeft: 12 * s,
                  ...tabular,
                }}
              >
                {formatLoad(exercise.best.weight, unitSystem, isBodyweight(exercise.name))} ×{" "}
                {exercise.best.reps}
              </Text>
            )}
          </View>
        ))}
        {hidden > 0 && (
          <Text
            style={{ color: "#a3a3a3", fontSize: 11 * s, marginTop: 2 * s }}
          >
            {t.progress.session.shareMore(hidden)}
          </Text>
        )}
      </View>

      <View style={{ flex: 1, minHeight: 10 * s }} />

      <View
        style={{
          height: 3 * s,
          width: 28 * s,
          borderRadius: 2 * s,
          backgroundColor: accent,
          marginBottom: 8 * s,
        }}
      />
      <Text
        style={{
          color: "#fff",
          fontSize: 20 * s,
          fontWeight: "900",
          letterSpacing: 1 * s,
        }}
      >
        GYMMAXXING
      </Text>
    </View>
  );
}
