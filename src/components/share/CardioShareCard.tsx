import { View, Text } from "react-native";
import RouteTrace from "@/components/cardio/RouteTrace";
import ShareBackground, {
  DEFAULT_SHARE_BACKGROUND,
  ShareBackgroundValue,
  accentOf,
} from "./ShareBackground";

// Textos já formatados por quem chama (unidade, ritmo ou velocidade)
export type CardioShareCardProps = {
  kindLabel: string;
  dateLabel: string;
  duration: string;
  durationLabel: string;
  distance: { value: string; unit: string } | null;
  rate: { value: string; label: string } | null;
  path?: [number, number][][];
  width: number; // altura = width * 16/9
  background?: ShareBackgroundValue;
};

const BASE_WIDTH = 360;

// Cartão 9:16 de uma sessão de cardio, no mesmo estilo do cartão de treino
export default function CardioShareCard({
  kindLabel,
  dateLabel,
  duration,
  durationLabel,
  distance,
  rate,
  path = [],
  width,
  background = DEFAULT_SHARE_BACKGROUND,
}: CardioShareCardProps) {
  const accent = accentOf(background);
  const s = width / BASE_WIDTH;
  const tabular = { fontVariant: ["tabular-nums" as const] };
  // Sem distância, o tempo vira o número principal
  const hero = distance ?? { value: duration, unit: "" };
  const tiles = [
    ...(distance ? [[duration, durationLabel]] : []),
    ...(rate ? [[rate.value, rate.label]] : []),
  ];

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
      </Text>
      <Text
        numberOfLines={1}
        style={{
          color: "#fff",
          fontSize: 30 * s,
          lineHeight: 33 * s,
          fontWeight: "800",
          marginTop: 6 * s,
          letterSpacing: -0.5 * s,
        }}
      >
        {kindLabel}
      </Text>

      <View
        style={{ marginTop: 16 * s, flexDirection: "row", alignItems: "baseline" }}
      >
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          style={{
            color: accent,
            fontSize: 72 * s,
            lineHeight: 76 * s,
            fontWeight: "900",
            letterSpacing: -2 * s,
            flexShrink: 1,
            ...tabular,
          }}
        >
          {hero.value}
        </Text>
        {hero.unit !== "" && (
          <Text
            style={{
              color: "#fff",
              fontSize: 18 * s,
              fontWeight: "700",
              marginLeft: 8 * s,
            }}
          >
            {hero.unit}
          </Text>
        )}
      </View>

      {tiles.length > 0 && (
        <View style={{ flexDirection: "row", gap: 8 * s, marginTop: 14 * s }}>
          {tiles.map(([value, label]) => (
            <View
              key={label}
              style={{
                flex: 1,
                paddingVertical: 9 * s,
                paddingHorizontal: 10 * s,
                backgroundColor: "rgba(255,255,255,0.06)",
                borderWidth: 1,
                borderColor: "rgba(255,255,255,0.1)",
                borderRadius: 14 * s,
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
      )}

      {/* Trajeto desenhado no aparelho, sem mapa por baixo */}
      <View style={{ flex: 1, justifyContent: "center", marginTop: 10 * s }}>
        {path.some((segment) => segment.length > 1) && (
          <RouteTrace path={path} height={260 * s} bare color={accent} />
        )}
      </View>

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
