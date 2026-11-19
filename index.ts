import { registerWidgetTaskHandler } from "react-native-android-widget";
import { widgetTaskHandler } from "@/widget/taskHandler";
import "expo-router/entry";

// Registro do widget precisa rodar em todo carregamento do JS, inclusive o headless
// que o Android abre sem o app. Por isso fica antes do entry do expo-router
registerWidgetTaskHandler(widgetTaskHandler);
