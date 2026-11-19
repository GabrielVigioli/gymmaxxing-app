// @expo/vector-icons falso: o ícone vira um Text com testID "icon-<nome>",
// para achar botões que só têm ícone. Uso:
//   jest.mock("@expo/vector-icons", () => require("@/test/iconsMock"));
import { Text } from "react-native";

export const Ionicons = ({ name }: { name: string }) => <Text testID={`icon-${name}`} />;
