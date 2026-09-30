import { useMemo } from "react";
import { Gesture, PanGesture } from "react-native-gesture-handler";
import { useReorderableDrag } from "react-native-reorderable-list";

// Quanto tempo segurar um item para começar a arrastar
export const DRAG_DELAY_MS = 250;

// No Android o gesto de arrastar disputava com a rolagem e a tela travava.
// Ativando só depois do toque longo, deslizar o dedo volta a apenas rolar.
export const useReorderPanGesture = () =>
  useMemo(() => Gesture.Pan().activateAfterLongPress(DRAG_DELAY_MS), []);

// Toque longo nativo que inicia o arraste. Com o onLongPress do Pressable o
// tempo corria no JS e às vezes o arraste da lista ativava antes, cancelando
// o toque; aqui os dois contam no mesmo lugar e rodam juntos.
export const useLongPressDrag = (panGesture: PanGesture) => {
  const drag = useReorderableDrag();

  return useMemo(
    () =>
      Gesture.LongPress()
        .minDuration(DRAG_DELAY_MS)
        .simultaneousWithExternalGesture(panGesture)
        .runOnJS(true)
        .onStart(() => drag()),
    [drag, panGesture],
  );
};
