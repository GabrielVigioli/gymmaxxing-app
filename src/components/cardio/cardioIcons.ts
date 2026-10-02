import type { Ionicons } from "@expo/vector-icons";
import type { CardioKind } from "@/lib/cardio";

// Ícone de cada tipo de cardio (card, gravação e lançamento manual)
export const CARDIO_ICONS: Record<CardioKind, keyof typeof Ionicons.glyphMap> = {
  run: "walk",
  walk: "footsteps",
  bike: "bicycle",
  row: "boat",
  elliptical: "sync",
  swim: "water",
  other: "pulse",
};
