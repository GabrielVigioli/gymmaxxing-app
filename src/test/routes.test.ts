/// <reference types="node" />
// tsconfig só carrega os tipos do Jest; este teste lê arquivos com fs e path
import fs from "fs";
import path from "path";

jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));
jest.mock("expo-router", () => require("@/test/routerMock"));
// Sem manifest no Jest o createURL lança; o CSS do Tailwind não é JS
jest.mock("expo-linking", () => ({ createURL: (path: string) => `gymmaxxing://${path}` }));
jest.mock("@/global.css", () => ({}));
jest.spyOn(console, "warn").mockImplementation(() => {});

// Outras frentes estão mexendo nestas telas agora; elas ganham testes próprios
const SKIP = new Set([
  "_layout.tsx",
  "(tabs)/Progress.tsx",
  "Settings.tsx",
  "BodyPhotos.tsx",
  "AiReview.tsx",
]);

const APP_DIR = path.join(__dirname, "..", "app");
const routes = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ?
      routes(path.join(dir, entry.name))
    : /\.tsx?$/.test(entry.name) ? [path.relative(APP_DIR, path.join(dir, entry.name)).replace(/\\/g, "/")]
    : [],
  );

const files = routes(APP_DIR).filter((file) => !SKIP.has(file));

test("acha as rotas", () => {
  expect(files.length).toBeGreaterThan(10);
});

// O expo-router só monta a rota se o arquivo exportar um componente por padrão
test.each(files)("%s exporta um componente por padrão", (file) => {
  const route = require(path.join(APP_DIR, file));
  expect(typeof route.default).toBe("function");
});
