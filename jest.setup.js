// Módulos nativos de animação e gestos não existem no Jest: mocks oficiais
jest.mock("react-native-worklets", () => require("react-native-worklets/src/mock"));
require("react-native-gesture-handler/jestSetup");
jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default,
);
