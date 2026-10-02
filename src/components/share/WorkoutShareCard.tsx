import { View, Text } from "react-native";
import { UnitSystem, formatVolume, formatWeight } from "@/utils/units";
import { formatTime } from "@/utils/formatTime";
import { exerciseLabel, useI18n } from "@/i18n";
import ShareBackground, {
  DEFAULT_SHARE_BACKGROUND,
  ShareBackgroundValue,
  accentOf,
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
  background?: ShareBackgroundValue;
};

const BASE_WIDTH = 360;
const MAX_EXERCISES = 5;
const AMBER = "#fbbf24";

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
  background = DEFAULT_SHARE_BACKGROUND,
}: WorkoutShareCardProps) {
  const { t } = useI18n();
  const accent = accentOf(background);
  // Todas as medidas escalam com a largura: o preview e a captura usam o mesmo layout
  const s = width / BASE_WIDTH;
  const shown = exercises.slice(0, MAX_EXERCISES);
  const hidden = exercises.length - shown.length;
  const [volumeValue, volumeUnit] = formatVolume(totalVolume, unitSystem).split(
    " ",
  );
  const tabular = { fontVariant: ["tabular-nums" as const] };
  const divider = "#262626";

  return (
    <View
      collapsable={false}
      style={{
        width,
        height: width * (16 / 9),
        backgroundColor: "#0A0A0A",
        paddingHorizontal: 28 * s,
        paddingTop: 52 * s,
        paddingBottom: 36 * s,
        overflow: "hidden",
      }}
    >
      <ShareBackground background={background} />
      <Text style={{ color: "#d4d4d4", fontSize: 13 * s }}>{dateLabel}</Text>
      <Text
        numberOfLines={2}
        style={{
          color: "#fff",
          fontSize: 30 * s,
          lineHeight: 34 * s,
          fontWeight: "800",
          marginTop: 6 * s,
          letterSpacing: -0.5 * s,
        }}
      >
        {workoutName}
      </Text>

      {/* Peça central: o volume total */}
      <View style={{ marginTop: 40 * s }}>
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            color: accent,
            fontSize: 76 * s,
            lineHeight: 82 * s,
            fontWeight: "800",
            letterSpacing: -2 * s,
            ...tabular,
          }}
        >
          {volumeValue}
        </Text>
        <Text
          style={{
            color: "#fff",
            fontSize: 16 * s,
            fontWeight: "600",
            marginTop: 2 * s,
          }}
        >
          {t.progress.session.shareLifted(volumeUnit ?? "")}
        </Text>
      </View>

      <View
        style={{
          flexDirection: "row",
          marginTop: 28 * s,
          paddingVertical: 14 * s,
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: divider,
        }}
      >
        {[
          [formatTime(durationSeconds), t.progress.session.duration],
          [String(totalSets), t.progress.session.sets],
          [String(exercises.length), t.progress.session.exercises],
        ].map(([value, label], index) => (
          <View
            key={label}
            style={{
              flex: 1,
              paddingLeft: index > 0 ? 14 * s : 0,
              borderLeftWidth: index > 0 ? 1 : 0,
              borderColor: divider,
            }}
          >
            <Text
              style={{
                color: "#fff",
                fontSize: 20 * s,
                fontWeight: "700",
                ...tabular,
              }}
            >
              {value}
            </Text>
            <Text
              style={{ color: "#737373", fontSize: 11 * s, marginTop: 2 * s }}
            >
              {label}
            </Text>
          </View>
        ))}
      </View>

      <View style={{ marginTop: 22 * s }}>
        {shown.map((exercise) => (
          <View
            key={exercise.name}
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingVertical: 8 * s,
            }}
          >
            <View
              style={{ flex: 1, flexDirection: "row", alignItems: "center" }}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: "#e5e5e5",
                  fontSize: 14 * s,
                  fontWeight: "600",
                  flexShrink: 1,
                }}
              >
                {exerciseLabel(exercise.name)}
              </Text>
              {exercise.hasRecord && (
                <Text
                  style={{
                    color: AMBER,
                    fontSize: 10 * s,
                    fontWeight: "800",
                    marginLeft: 8 * s,
                  }}
                >
                  {t.progress.session.prShort}
                </Text>
              )}
            </View>
            {exercise.best && (
              <Text
                style={{
                  color: "#a3a3a3",
                  fontSize: 14 * s,
                  marginLeft: 12 * s,
                  ...tabular,
                }}
              >
                {formatWeight(exercise.best.weight, unitSystem)} ×{" "}
                {exercise.best.reps}
              </Text>
            )}
          </View>
        ))}
        {hidden > 0 && (
          <Text
            style={{ color: "#737373", fontSize: 12 * s, marginTop: 4 * s }}
          >
            {t.progress.session.shareMore(hidden)}
          </Text>
        )}
      </View>

      <View style={{ flex: 1 }} />

      <Text
        style={{
          color: "#fff",
          fontSize: 22 * s,
          fontWeight: "900",
          letterSpacing: 1 * s,
        }}
      >
        GYMMAXXING
      </Text>
    </View>
  );
}
