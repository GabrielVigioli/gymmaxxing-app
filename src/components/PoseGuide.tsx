import type { ReactNode } from "react";
import { Pressable, ScrollView, Text } from "react-native";
import Svg, { G, Path } from "react-native-svg";
import { bodyFront } from "react-native-body-highlighter/dist/assets/bodyFront";
import { bodyBack } from "react-native-body-highlighter/dist/assets/bodyBack";
import { useI18n } from "@/i18n";

// Poses das fotos do shape, desenhadas com o mesmo corpo do mapa de músculos.
// Os braços giram no ombro e no cotovelo; o resto do corpo fica parado.
// De perfil não existe no desenho: as poses de lado giram o corpo de frente em 3/4
// (lado de perto inteiro, lado de longe estreito).
// ponytail: só o corpo masculino (os pivôs do feminino são outros); a pose é só ilustração
const UPPER = ["triceps", "biceps"];
const LOWER = ["forearm", "hands"];
const VIEWS = {
  front: { parts: bodyFront, viewBox: "0 0 724 1448", cx: 362, shoulder: [238, 350], elbow: [205, 500] },
  back: { parts: bodyBack, viewBox: "724 0 724 1448", cx: 1086, shoulder: [945, 355], elbow: [925, 520] },
};

type PoseSpec = {
  view: keyof typeof VIEWS;
  arms?: [number, number]; // giro no ombro e no cotovelo, em graus (lado esquerdo da tela)
  turn?: boolean; // de lado, giro de 3/4
  behind?: boolean; // braços atrás da cabeça
  muscles: string[];
};

export const POSES = {
  front: { view: "front", muscles: ["chest", "abs", "obliques", "quadriceps"] },
  side: { view: "front", turn: true, muscles: ["chest", "abs", "deltoids"] },
  back: { view: "back", muscles: ["upper-back", "trapezius", "lower-back"] },
  doubleBiceps: { view: "front", arms: [78, 95], muscles: ["biceps", "deltoids", "forearm"] },
  latSpread: { view: "front", arms: [35, -85], muscles: ["deltoids", "chest", "trapezius"] },
  sideChest: { view: "front", turn: true, arms: [10, -135], muscles: ["chest", "deltoids", "biceps"] },
  backDoubleBiceps: {
    view: "back",
    arms: [85, 82],
    muscles: ["upper-back", "trapezius", "deltoids", "hamstring", "calves"],
  },
  absThigh: { view: "front", arms: [150, 135], behind: true, muscles: ["abs", "obliques", "quadriceps", "adductors"] },
  legs: { view: "front", arms: [40, -75], muscles: ["quadriceps", "adductors", "calves", "tibialis"] },
} satisfies Record<string, PoseSpec>;
export type Pose = keyof typeof POSES;
export const POSE_KEYS = Object.keys(POSES) as Pose[];

export function PoseFigure({ pose, size = 120 }: { pose: Pose; size?: number }) {
  const spec: PoseSpec = POSES[pose];
  const view = VIEWS[spec.view];
  const lit = new Set(spec.muscles);
  const paths = (slugs: string[] | null, side: "left" | "right" | "common") =>
    view.parts
      .filter((part) => part.slug && (slugs ? slugs.includes(part.slug) : ![...UPPER, ...LOWER].includes(part.slug)))
      .flatMap((part) =>
        (part.path?.[side] ?? []).map((d) => (
          <Path
            key={d}
            d={d}
            fill={lit.has(part.slug!) ? "#22c55e" : "#3f3f3f"}
            stroke="#0A0A0A"
            strokeWidth={2}
          />
        )),
      );
  const [shoulderDeg, elbowDeg] = spec.arms ?? [0, 0];
  // O braço direito é o espelho do esquerdo em torno do centro do corpo
  const arm = (side: "left" | "right") => {
    const sign = side === "left" ? 1 : -1;
    const x = (value: number) => (side === "left" ? value : 2 * view.cx - value);
    return (
      <G key={side} transform={`rotate(${sign * shoulderDeg} ${x(view.shoulder[0])} ${view.shoulder[1]})`}>
        {paths(UPPER, side)}
        <G transform={`rotate(${sign * elbowDeg} ${x(view.elbow[0])} ${view.elbow[1]})`}>
          {paths(LOWER, side)}
        </G>
      </G>
    );
  };
  const arms = [arm("left"), arm("right")];
  const body = (["common", "left", "right"] as const).flatMap((side) => paths(null, side));
  // Giro de 3/4: cada lado com uma largura, o de longe desenhado primeiro
  const squeeze = (scale: number, key: string, children: ReactNode) => (
    <G key={key} transform={`translate(${view.cx} 0) scale(${scale} 1) translate(${-view.cx} 0)`}>
      {children}
    </G>
  );
  const turned = [
    squeeze(0.45, "far", [paths(null, "right"), arm("right")]),
    squeeze(0.8, "mid", paths(null, "common")),
    squeeze(1, "near", [paths(null, "left"), arm("left")]),
  ];

  return (
    <Svg width={size / 2} height={size} viewBox={view.viewBox}>
      {spec.turn ? turned : spec.behind ? [...arms, ...body] : [...body, ...arms]}
    </Svg>
  );
}

// Carrossel de poses com dica. Com onSelect vira um seletor (a pose da foto)
export default function PoseGuide({
  selected,
  onSelect,
  inset = 20,
}: {
  selected?: Pose | null;
  onSelect?: (pose: Pose | null) => void;
  inset?: number; // padding do pai: o carrossel vai até a borda em vez de cortar no padding
}) {
  // Seletor: cartões menores, sem a dica
  const compact = !!onSelect;
  const { t } = useI18n();
  const text = t.bodyPhotos;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -inset }}
      contentContainerStyle={{ gap: 12, paddingHorizontal: inset }}
    >
      {POSE_KEYS.map((pose) => {
        const on = selected === pose;
        return (
          <Pressable
            key={pose}
            disabled={!onSelect}
            onPress={() => onSelect?.(on ? null : pose)}
            accessibilityRole={onSelect ? "radio" : undefined}
            accessibilityState={onSelect ? { checked: on } : undefined}
            className={`${compact ? "w-28" : "w-40"} items-center rounded-3xl border bg-[#151515] p-3 active:opacity-80 ${
              on ? "border-green-500" : "border-neutral-800"
            }`}
          >
            <PoseFigure pose={pose} size={compact ? 84 : 120} />
            <Text className="mt-2 text-center text-sm font-semibold text-white">
              {text.poses[pose].name}
            </Text>
            {!compact && (
              <Text className="mt-1 text-center text-xs leading-4 text-neutral-400">
                {text.poses[pose].tip}
              </Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
