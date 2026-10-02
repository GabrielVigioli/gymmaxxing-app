import { Image, StyleSheet } from "react-native";
import Svg, {
  Defs,
  LinearGradient,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

// Fundos do card desenhados em SVG (sem arquivos de imagem) ou uma foto da galeria
export const SHARE_THEMES = [
  { id: "green", accent: "#22c55e", ramp: ["#14532d", "#15803d", "#22c55e", "#86efac"], base: ["#05140b", "#0a0a0a"], glow: "#16a34a", glow2: "#4ade80" },
  { id: "ocean", accent: "#38bdf8", ramp: ["#0c4a6e", "#0369a1", "#38bdf8", "#bae6fd"], base: ["#06101f", "#0a0a0a"], glow: "#2563eb", glow2: "#22d3ee" },
  { id: "ember", accent: "#fb923c", ramp: ["#7c2d12", "#c2410c", "#fb923c", "#fed7aa"], base: ["#1a0b05", "#0a0a0a"], glow: "#ea580c", glow2: "#f43f5e" },
  { id: "mono", accent: "#ffffff", ramp: ["#404040", "#737373", "#d4d4d4", "#ffffff"], base: ["#171717", "#0a0a0a"], glow: "#525252", glow2: "#a3a3a3" },
] as const;

export type ShareThemeId = (typeof SHARE_THEMES)[number]["id"];

export type ShareBackgroundValue =
  | { kind: "theme"; id: ShareThemeId }
  | { kind: "photo"; uri: string };

export const DEFAULT_SHARE_BACKGROUND: ShareBackgroundValue = {
  kind: "theme",
  id: "green",
};

export const PHOTO_ACCENT = "#22c55e";

export function accentOf(background: ShareBackgroundValue) {
  if (background.kind === "photo") return PHOTO_ACCENT;
  return SHARE_THEMES.find((theme) => theme.id === background.id)!.accent;
}

// Cores do boneco: do músculo menos ao mais trabalhado, combinando com o fundo
export function rampOf(background: ShareBackgroundValue): readonly string[] {
  if (background.kind === "photo") return SHARE_THEMES[0].ramp;
  return SHARE_THEMES.find((theme) => theme.id === background.id)!.ramp;
}

export default function ShareBackground({
  background,
}: {
  background: ShareBackgroundValue;
}) {
  if (background.kind === "photo") {
    return (
      <>
        <Image
          source={{ uri: background.uri }}
          resizeMode="cover"
          style={StyleSheet.absoluteFill}
        />
        {/* Escurece para o texto continuar legível sobre qualquer foto */}
        <Svg
          style={StyleSheet.absoluteFill}
          viewBox="0 0 360 640"
          preserveAspectRatio="none"
        >
          <Defs>
            <LinearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor="#000" stopOpacity="0.6" />
              <Stop offset="0.45" stopColor="#000" stopOpacity="0.5" />
              <Stop offset="1" stopColor="#000" stopOpacity="0.9" />
            </LinearGradient>
          </Defs>
          <Rect width="360" height="640" fill="url(#shade)" />
        </Svg>
      </>
    );
  }

  const theme = SHARE_THEMES.find((item) => item.id === background.id)!;
  return (
    <Svg
      style={StyleSheet.absoluteFill}
      viewBox="0 0 360 640"
      preserveAspectRatio="xMidYMid slice"
    >
      <Defs>
        <LinearGradient id="base" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={theme.base[0]} />
          <Stop offset="1" stopColor={theme.base[1]} />
        </LinearGradient>
        <RadialGradient id="glowTop" cx="300" cy="110" r="300" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={theme.glow} stopOpacity="0.55" />
          <Stop offset="1" stopColor={theme.glow} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="glowBottom" cx="40" cy="600" r="280" gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={theme.glow2} stopOpacity="0.28" />
          <Stop offset="1" stopColor={theme.glow2} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="streak" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#fff" stopOpacity="0" />
          <Stop offset="0.5" stopColor="#fff" stopOpacity="0.06" />
          <Stop offset="1" stopColor="#fff" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      <Rect width="360" height="640" fill="url(#base)" />
      <Rect width="360" height="640" fill="url(#glowTop)" />
      <Rect width="360" height="640" fill="url(#glowBottom)" />
      {/* Faixas diagonais discretas dão sensação de movimento */}
      <Polygon points="-40,470 190,250 245,250 15,470" fill="url(#streak)" />
      <Polygon points="120,640 380,380 420,380 160,640" fill="url(#streak)" />
    </Svg>
  );
}
