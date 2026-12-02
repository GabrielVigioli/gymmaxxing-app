import { ReactNode, useMemo } from "react";
import {
  Gesture,
  LegacyPanGesture,
  PanGesture,
} from "react-native-gesture-handler";
import { useReorderableDrag } from "react-native-reorderable-list";

// Quanto tempo segurar um item para começar a arrastar
export const DRAG_DELAY_MS = 250;

// Crie o gesto aqui dentro, junto com a lista: a biblioteca configura o objeto
// ao montar e, se ele for reaproveitado depois de ir para a thread de
// animação, o Reanimated reclama e ignora a mudança.
// No Android o gesto de arrastar disputava com a rolagem e a tela travava.
// Ativando só depois do toque longo, deslizar o dedo volta a apenas rolar.
// ponytail: o react-native-reorderable-list tipa panGesture com o PanGesture
// novo do gesture-handler 3, mas em runtime usa a API legada (Gesture.Pan()).
// O tipo cobre os dois até a biblioteca acompanhar o gesture-handler 3.
export type ReorderPanGesture = LegacyPanGesture & PanGesture;

export const useReorderPanGesture = () =>
  useMemo(
    () =>
      Gesture.Pan().activateAfterLongPress(DRAG_DELAY_MS) as ReorderPanGesture,
    [],
  );

// Toque longo nativo que inicia o arraste. Com o onLongPress do Pressable o
// tempo corria no JS e às vezes o arraste da lista ativava antes, cancelando
// o toque; aqui os dois contam no mesmo lugar e rodam juntos.
export const useLongPressDrag = (panGesture: ReorderPanGesture) => {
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

// Envolve a lista para o gesto nascer e morrer junto com ela (a lista some e
// volta quando o modal fecha ou a tela recarrega)
export function WithReorderPan({
  children,
}: {
  children: (panGesture: ReorderPanGesture) => ReactNode;
}) {
  const panGesture = useReorderPanGesture();
  return <>{children(panGesture)}</>;
}
