// Fuso fixo com horário de verão: as contas de semana (segunda a domingo) dão
// o mesmo resultado em qualquer máquina e o teste de virada de horário vale
process.env.TZ = "America/New_York";

module.exports = {
  preset: "jest-expo",
  setupFiles: ["<rootDir>/jest.setup.js"],
  // Resolver oficial do Reanimated 4.7+: carrega as versões web dos módulos
  // que dependem do nativo
  resolver: "react-native-reanimated/jest/resolver",
  moduleNameMapper: {
    // Mock oficial: o módulo nativo não existe no Jest
    "^@react-native-async-storage/async-storage$":
      "@react-native-async-storage/async-storage/jest/async-storage-mock",
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
};
