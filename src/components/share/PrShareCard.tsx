import { View, Text } from "react-native";
import { useI18n } from "@/i18n";
import ShareBackground, {
  DEFAULT_SHARE_BACKGROUND,
  ShareBackgroundValue,
  accentOf,
} from "./ShareBackground";

// Recorde já formatado por quem chama ("100 kg", "+5 kg"). Sem previous/gain =
// marca atual, sem comparação (tela de PRs, "Todos os exercícios").
// showLabel: o nome do recorde aparece junto do número (maior carga dispensa)
export type PrShareRecord = {
  label: string;
  current: string;
  previous?: string;
  gain?: string;
  showLabel?: boolean;
};

// O primeiro recorde de cada exercício é o principal
export type PrShareItem = { exerciseName: string; records: PrShareRecord[] };

export type PrShareCardProps = {
  title?: string; // nome do treino, no cartão com vários exercícios
  dateLabel: string;
  items: PrShareItem[]; // 1 = cartão de um exercício; mais = lista do treino
  width: number; // altura = width * 16/9
  background?: ShareBackgroundValue;
};

const BASE_WIDTH = 360;
const AMBER = "#fbbf24";
const MAX_LINES = 9;

// "100 kg" vira ["100", "kg"]
const splitUnit = (text: string) => {
  const at = text.lastIndexOf(" ");
  return at < 0 ? [text, ""] : [text.slice(0, at), text.slice(at + 1)];
};

// Cartão 9:16 de recordes pessoais, no mesmo estilo dos outros cartões
export default function PrShareCard({
  title,
  dateLabel,
  items,
  width,
  background = DEFAULT_SHARE_BACKGROUND,
}: PrShareCardProps) {
  const { t } = useI18n();
  const accent = accentOf(background);
  const s = width / BASE_WIDTH;
  const tabular = { fontVariant: ["tabular-nums" as const] };
  const single = items.length === 1 ? items[0] : null;
  const recordCount = items.reduce((acc, item) => acc + item.records.length, 0);

  const gainPill = (record: PrShareRecord, size: number) =>
    record.gain ?
      <View
        style={{
          paddingHorizontal: 7 * s,
          paddingVertical: 2 * s,
          borderRadius: 6 * s,
          backgroundColor: "rgba(251,191,36,0.18)",
        }}
      >
        <Text style={{ color: AMBER, fontSize: size * s, fontWeight: "800", ...tabular }}>
          ▲ {record.gain}
        </Text>
      </View>
    : null;

  const badge = (
    <View
      style={{
        alignSelf: "flex-start",
        paddingHorizontal: 10 * s,
        paddingVertical: 4 * s,
        borderRadius: 8 * s,
        backgroundColor: "rgba(251,191,36,0.18)",
      }}
    >
      <Text
        style={{
          color: AMBER,
          fontSize: 12 * s,
          fontWeight: "900",
          letterSpacing: 1.5 * s,
        }}
      >
        🏆{" "}
        {(single ?
          t.progress.session.shareNewPr
        : t.progress.session.shareNewPrs(recordCount)
        ).toUpperCase()}
      </Text>
    </View>
  );

  const heading = (text: string, marginTop: number) => (
    <Text
      numberOfLines={2}
      style={{
        color: "#fff",
        fontSize: 30 * s,
        lineHeight: 33 * s,
        fontWeight: "800",
        marginTop: marginTop * s,
        letterSpacing: -0.5 * s,
      }}
    >
      {text}
    </Text>
  );

  const singleBody = () => {
    if (!single) return null;
    const [main, ...others] = single.records;
    const [value, unit] = splitUnit(main?.current ?? "");
    return (
      <>
        {heading(single.exerciseName, 14)}
        {main && (
          <>
            <View
              style={{ marginTop: 12 * s, flexDirection: "row", alignItems: "baseline" }}
            >
              <Text
                adjustsFontSizeToFit
                numberOfLines={1}
                style={{
                  color: accent,
                  fontSize: 96 * s,
                  lineHeight: 100 * s,
                  fontWeight: "900",
                  letterSpacing: -3 * s,
                  flexShrink: 1,
                  ...tabular,
                }}
              >
                {value}
              </Text>
              {unit !== "" && (
                <Text
                  style={{
                    color: "#fff",
                    fontSize: 22 * s,
                    fontWeight: "700",
                    marginLeft: 8 * s,
                  }}
                >
                  {unit}
                </Text>
              )}
            </View>
            {/* Quanto subiu e a marca de antes; sem comparação, só o nome quando precisa */}
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8 * s,
                marginTop: 4 * s,
              }}
            >
              {gainPill(main, 13)}
              {(main.showLabel || main.previous) && (
                <Text style={{ color: "#a3a3a3", fontSize: 14 * s, ...tabular }}>
                  {[
                    main.showLabel ? main.label : null,
                    main.previous ?
                      t.progress.session.sharePrevious(main.previous)
                    : null,
                  ]
                    .filter(Boolean)
                    .join("  ·  ")}
                </Text>
              )}
            </View>
          </>
        )}

        {others.length > 0 && (
          <View style={{ flexDirection: "row", gap: 8 * s, marginTop: 22 * s }}>
            {others.map((record) => (
              <View
                key={record.label}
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
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{ color: "#fff", fontSize: 18 * s, fontWeight: "800", ...tabular }}
                >
                  {record.current}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{ color: "#a3a3a3", fontSize: 10 * s, marginTop: 1 * s }}
                >
                  {record.label}
                  {record.gain ? `  ▲ ${record.gain}` : ""}
                </Text>
              </View>
            ))}
          </View>
        )}
      </>
    );
  };

  // Vários exercícios: cada exercício com todos os recordes batidos, até
  // MAX_LINES linhas de recorde; o resto vira "+N outros"
  const listBody = () => {
    let lines = 0;
    const shown = items.filter((item) => {
      if (lines > 0 && lines + item.records.length > MAX_LINES) return false;
      lines += item.records.length;
      return true;
    });
    const hidden = items.length - shown.length;
    return (
      <>
        {title && heading(title, 14)}
        <View style={{ marginTop: 14 * s }}>
          {shown.map((item, index) => (
            <View
              key={item.exerciseName}
              style={{
                paddingVertical: 10 * s,
                borderTopWidth: index === 0 ? 0 : 1,
                borderColor: "rgba(255,255,255,0.08)",
              }}
            >
              <Text
                numberOfLines={1}
                style={{ color: "#f5f5f5", fontSize: 16 * s, fontWeight: "700" }}
              >
                {item.exerciseName}
              </Text>
              {item.records.map((record) => (
                <View
                  key={record.label}
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    marginTop: 6 * s,
                  }}
                >
                  <Text
                    numberOfLines={1}
                    style={{ flex: 1, color: "#a3a3a3", fontSize: 12 * s }}
                  >
                    {record.label}
                  </Text>
                  <Text
                    style={{
                      color: accent,
                      fontSize: 17 * s,
                      fontWeight: "900",
                      marginRight: 8 * s,
                      ...tabular,
                    }}
                  >
                    {record.current}
                  </Text>
                  {gainPill(record, 11)}
                </View>
              ))}
            </View>
          ))}
          {hidden > 0 && (
            <Text style={{ color: "#a3a3a3", fontSize: 11 * s, marginTop: 4 * s }}>
              {t.progress.session.shareMore(hidden)}
            </Text>
          )}
        </View>
      </>
    );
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
      </Text>

      <View style={{ flex: 1, justifyContent: "center" }}>
        {badge}
        {single ? singleBody() : listBody()}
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
