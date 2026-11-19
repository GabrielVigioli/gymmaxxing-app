import { createElement } from "react";
import type { WidgetTaskHandler } from "react-native-android-widget";
import { loadWidgetSnapshot } from "@/widget/snapshot";
import { StreakWidget } from "@/widget/StreakWidget";

// Chamado pelo Android (widget adicionado, redimensionado ou atualização do sistema)
// com o app fechado: desenha o último resumo salvo
export const widgetTaskHandler: WidgetTaskHandler = async ({
  widgetAction,
  renderWidget,
}) => {
  if (widgetAction === "WIDGET_DELETED" || widgetAction === "WIDGET_CLICK") return;
  const snapshot = await loadWidgetSnapshot();
  renderWidget(createElement(StreakWidget, { snapshot }));
};
