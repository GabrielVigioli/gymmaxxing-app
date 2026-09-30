import { useMemo } from "react";
import { Gesture } from "react-native-gesture-handler";

// Quanto tempo segurar um item para começar a arrastar
export const DRAG_DELAY_MS = 250;

// No Android o gesto de arrastar disputava com a rolagem e a tela travava.
// Ativando só depois do toque longo, deslizar o dedo volta a apenas rolar.
export const useReorderPanGesture = () =>
  useMemo(() => Gesture.Pan().activateAfterLongPress(DRAG_DELAY_MS + 20), []);
