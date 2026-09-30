import { View } from "react-native";
import Body, { ExtendedBodyPart } from "react-native-body-highlighter";
import { groupToSlugs, slugToGroup } from "@/data/muscleGroups";
import { usePreferences } from "@/lib/preferences";

const UNTRAINED_COLOR = "#3f3f3f";

// Do mais fraco ao mais forte: músculo secundário fica mais apagado
export const TRAINED_COLORS = ["#14532d", "#15803d", "#22c55e", "#86efac"];

type MuscleBodyProps = {
  intensityByGroup: Record<string, number>;
  colors: string[];
  scale?: number;
  onGroupPress?: (group: string) => void;
};

export default function MuscleBody({
  intensityByGroup,
  colors,
  scale = 0.8,
  onGroupPress,
}: MuscleBodyProps) {
  const { profile } = usePreferences();
  const gender = profile?.sex === "female" ? "female" : "male";

  const data: ExtendedBodyPart[] = [
    ...Object.entries(intensityByGroup).flatMap(([group, intensity]) =>
      (groupToSlugs[group] ?? []).map((slug) => ({ slug, intensity })),
    ),
    { slug: "head", color: UNTRAINED_COLOR },
  ];

  return (
    <View className="flex-row justify-center">
      {(["front", "back"] as const).map((side) => (
        <Body
          key={side}
          data={data}
          side={side}
          gender={gender}
          scale={scale}
          colors={colors}
          border="#262626"
          defaultFill="#262626"
          defaultStroke="#0A0A0A"
          defaultStrokeWidth={1}
          onBodyPartPress={
            onGroupPress ?
              (part) => {
                const group = part.slug ? slugToGroup(part.slug) : undefined;
                if (group) onGroupPress(group);
              }
            : undefined
          }
        />
      ))}
    </View>
  );
}
