import { View, Text } from "react-native";
import { useI18n } from "@/i18n";
import ShareBackground, {
  DEFAULT_SHARE_BACKGROUND,
  ShareBackgroundValue,
  accentOf,
} from "./ShareBackground";

export type MedalShareCardProps = {
  place: 0 | 1 | 2; // 0 = ouro
  total: number; // participantes no desafio
  challengeName: string;
  scoreLabel: string; // já formatado por quem chama ("12 pts", "8 treinos")
  dateLabel: string;
  width: number; // altura = width * 16/9
  background?: ShareBackgroundValue;
};

const BASE_WIDTH = 360;
const MEDALS = [
  { emoji: "🥇", color: "#f59e0b" },
  { emoji: "🥈", color: "#cbd5e1" },
  { emoji: "🥉", color: "#d97706" },
];

// Cartão 9:16 da medalha de um desafio, no mesmo estilo dos outros cartões
export default function MedalShareCard({
  place,
  total,
  challengeName,
  scoreLabel,
  dateLabel,
  width,
  background = DEFAULT_SHARE_BACKGROUND,
}: MedalShareCardProps) {
  const { t } = useI18n();
  const accent = accentOf(background);
  const medal = MEDALS[place];
  const s = width / BASE_WIDTH;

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

      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <View
          style={{
            paddingHorizontal: 10 * s,
            paddingVertical: 4 * s,
            borderRadius: 8 * s,
            backgroundColor: medal.color + "2E",
          }}
        >
          <Text
            style={{
              color: medal.color,
              fontSize: 12 * s,
              fontWeight: "900",
              letterSpacing: 1.5 * s,
            }}
          >
            {t.social.challenges.medalCardLabel.toUpperCase()}
          </Text>
        </View>
        <View
          style={{
            marginTop: 22 * s,
            width: 150 * s,
            height: 150 * s,
            borderRadius: 75 * s,
            borderWidth: 3 * s,
            borderColor: medal.color,
            backgroundColor: medal.color + "1F",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ fontSize: 84 * s, lineHeight: 100 * s }}>
            {medal.emoji}
          </Text>
        </View>
        <Text
          style={{
            color: medal.color,
            fontSize: 22 * s,
            fontWeight: "900",
            marginTop: 16 * s,
          }}
        >
          {t.social.challenges.medalPlace(place + 1, total)}
        </Text>
        <Text
          numberOfLines={2}
          style={{
            color: "#fff",
            fontSize: 30 * s,
            lineHeight: 33 * s,
            fontWeight: "800",
            marginTop: 8 * s,
            letterSpacing: -0.5 * s,
            textAlign: "center",
          }}
        >
          {challengeName}
        </Text>
        <Text
          style={{
            color: accent,
            fontSize: 18 * s,
            fontWeight: "800",
            marginTop: 8 * s,
            fontVariant: ["tabular-nums"],
          }}
        >
          {scoreLabel}
        </Text>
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
