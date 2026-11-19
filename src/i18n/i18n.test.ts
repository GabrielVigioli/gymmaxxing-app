import { exercises as catalog } from "@/data/exercises";
import { exerciseNamesPt } from "@/data/exerciseNamesPt";
import { MUSCLE_GROUPS } from "@/data/muscleGroups";
import en from "@/i18n/en";
import ptBR from "@/i18n/pt-BR";

// Caminhos de todas as chaves; listas contam como valor (tamanho comparado à parte)
const keyPaths = (value: unknown, prefix = ""): string[] =>
  value !== null && typeof value === "object" && !Array.isArray(value) ?
    Object.entries(value).flatMap(([key, child]) =>
      keyPaths(child, prefix ? `${prefix}.${key}` : key),
    )
  : [prefix];

const valueAt = (dictionary: object, path: string) =>
  path.split(".").reduce<any>((node, key) => node?.[key], dictionary);

describe("dicionários", () => {
  const enKeys = keyPaths(en);
  const ptKeys = keyPaths(ptBR);

  test("toda chave do inglês existe no português", () => {
    expect(enKeys.filter((key) => !ptKeys.includes(key))).toEqual([]);
  });

  test("toda chave do português existe no inglês", () => {
    expect(ptKeys.filter((key) => !enKeys.includes(key))).toEqual([]);
  });

  test("mesmo tipo e mesmo tamanho de lista nos dois idiomas", () => {
    const mismatched = enKeys.filter((key) => {
      const a = valueAt(en, key);
      const b = valueAt(ptBR, key);
      if (typeof a !== typeof b) return true;
      if (Array.isArray(a)) return !Array.isArray(b) || a.length !== b.length;
      if (typeof a === "function") return a.length !== b.length;
      return false;
    });
    expect(mismatched).toEqual([]);
  });

  test("nenhum texto vazio", () => {
    const empty = [...enKeys.map((k) => ["en", k] as const), ...ptKeys.map((k) => ["pt-BR", k] as const)]
      .filter(([lang, key]) => valueAt(lang === "en" ? en : ptBR, key) === "");
    expect(empty).toEqual([]);
  });

  test("todo grupo muscular tem nome nos dois idiomas", () => {
    for (const group of MUSCLE_GROUPS) {
      expect((en.muscles as Record<string, string>)[group]).toBeTruthy();
      expect((ptBR.muscles as Record<string, string>)[group]).toBeTruthy();
    }
  });
});

describe("catálogo", () => {
  test("ids e nomes únicos", () => {
    const ids = catalog.map((exercise) => exercise.id);
    const names = catalog.map((exercise) => exercise.name.toLowerCase());
    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(names).size).toBe(names.length);
  });

  test("músculos principais e secundários são grupos conhecidos, pesos entre 0 e 1", () => {
    const groups = new Set<string>(MUSCLE_GROUPS);
    const invalid = catalog.filter(
      (exercise) =>
        !groups.has(exercise.muscleGroup) ||
        Object.entries(exercise.secondary ?? {}).some(
          ([group, weight]) =>
            !groups.has(group) || group === exercise.muscleGroup || !(weight! > 0 && weight! <= 1),
        ),
    );
    expect(invalid.map((exercise) => exercise.name)).toEqual([]);
  });

  test("todo exercício tem nome em português e vice-versa", () => {
    const names = new Set(catalog.map((exercise) => exercise.name));
    expect(catalog.filter((exercise) => !exerciseNamesPt[exercise.name]).map((e) => e.name)).toEqual([]);
    expect(Object.keys(exerciseNamesPt).filter((name) => !names.has(name))).toEqual([]);
  });
});

describe("helpers de idioma", () => {
  afterEach(() => jest.restoreAllMocks());

  // Carrega o módulo de novo com o aparelho em outro idioma (o idioma é lido na importação)
  const loadWithLocale = (locale: string): typeof import("@/i18n") => {
    jest.restoreAllMocks();
    jest
      .spyOn(Intl, "DateTimeFormat")
      .mockImplementation(
        () => ({ resolvedOptions: () => ({ locale }) }) as Intl.DateTimeFormat,
      );
    let mod!: typeof import("@/i18n");
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- isolateModules precisa de require
      mod = require("@/i18n");
    });
    return mod;
  };

  test("aparelho em português usa pt-BR, outros usam inglês", () => {
    expect(loadWithLocale("pt-BR").getLanguage()).toBe("pt-BR");
    expect(loadWithLocale("pt-PT").getLanguage()).toBe("pt-BR");
    expect(loadWithLocale("en-US").getLanguage()).toBe("en");
    expect(loadWithLocale("es-ES").getLanguage()).toBe("en");
  });

  test("foldText tira acentos e maiúsculas", () => {
    const { foldText } = loadWithLocale("en-US");
    expect(foldText("Supino Inclinado É Ação")).toBe("supino inclinado e acao");
    expect(foldText("")).toBe("");
  });

  test("exerciseLabel em inglês devolve o nome salvo", () => {
    const { exerciseLabel } = loadWithLocale("en-US");
    expect(exerciseLabel("Bench Press")).toBe("Bench Press");
  });

  test("exerciseLabel em português traduz sem diferenciar maiúsculas", () => {
    const { exerciseLabel } = loadWithLocale("pt-BR");
    expect(exerciseLabel("bench press")).toBe(exerciseNamesPt["Bench Press"]);
    expect(exerciseLabel("My Custom Move")).toBe("My Custom Move");
  });

  test("muscleLabel traduz e mantém grupo desconhecido", () => {
    const { muscleLabel } = loadWithLocale("pt-BR");
    expect(muscleLabel("Chest")).toBe(ptBR.muscles.Chest);
    expect(muscleLabel("Tail")).toBe("Tail");
  });

  test("tr segue o idioma do aparelho", () => {
    expect(loadWithLocale("pt-BR").tr().muscles.Chest).toBe(ptBR.muscles.Chest);
    expect(loadWithLocale("en-US").tr().muscles.Chest).toBe(en.muscles.Chest);
  });

  test("Intl quebrado cai no inglês", () => {
    jest.spyOn(Intl, "DateTimeFormat").mockImplementation(() => {
      throw new Error("sem Intl");
    });
    let mod!: typeof import("@/i18n");
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- isolateModules precisa de require
      mod = require("@/i18n");
    });
    expect(mod.getLanguage()).toBe("en");
  });
});
