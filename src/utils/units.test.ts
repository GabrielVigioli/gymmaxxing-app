import {
  cmToFeetInches,
  displayToMeters,
  distanceUnit,
  feetInchesToCm,
  formatHeight,
  formatLoad,
  formatVolume,
  formatWeight,
  fromDisplayWeight,
  kgToLbs,
  lbsToKg,
  metersToDisplay,
  toDisplayWeight,
  weightStep,
  weightUnit,
} from "@/utils/units";

describe("peso", () => {
  test("métrico arredonda em 0,1 kg", () => {
    expect(toDisplayWeight(82.46, "metric")).toBe(82.5);
    expect(toDisplayWeight(82.44, "metric")).toBe(82.4);
  });

  test("imperial mostra libras inteiras", () => {
    expect(toDisplayWeight(100, "imperial")).toBe(220);
  });

  test("peso 0 continua 0 nos dois sistemas", () => {
    expect(toDisplayWeight(0, "metric")).toBe(0);
    expect(toDisplayWeight(0, "imperial")).toBe(0);
    expect(formatWeight(0, "imperial")).toBe("0 lbs");
  });

  test("formata com a unidade", () => {
    expect(formatWeight(60, "imperial")).toBe("132 lbs");
    expect(formatWeight(60, "metric")).toBe("60 kg");
    expect(weightUnit("metric")).toBe("kg");
    expect(weightUnit("imperial")).toBe("lbs");
  });

  test("métrico salva o valor digitado sem conversão", () => {
    expect(fromDisplayWeight(80, "metric")).toBe(80);
  });

  test("imperial converte libras para kg", () => {
    expect(fromDisplayWeight(225, "imperial")).toBeCloseTo(102.0582, 3);
  });

  test("ida e volta em libras inteiras não desloca o valor mostrado", () => {
    for (const lbs of [0, 5, 45, 135, 225, 315, 405]) {
      const kg = fromDisplayWeight(lbs, "imperial");
      expect(toDisplayWeight(kg, "imperial")).toBe(lbs);
    }
  });

  test("ida e volta em kg com uma casa não desloca o valor mostrado", () => {
    for (const kg of [0, 2.5, 20, 62.5, 100.1]) {
      expect(toDisplayWeight(fromDisplayWeight(kg, "metric"), "metric")).toBe(kg);
    }
  });

  test("kgToLbs e lbsToKg são inversas", () => {
    expect(lbsToKg(kgToLbs(73.3))).toBeCloseTo(73.3, 10);
  });

  test("passo do botão vale 1 unidade mostrada", () => {
    expect(weightStep("metric")).toBe(1);
    expect(toDisplayWeight(weightStep("imperial"), "imperial")).toBe(1);
  });
});

describe("volume", () => {
  test("arredonda e mostra a unidade", () => {
    expect(formatVolume(999.6, "metric")).toBe(
      `${(1000).toLocaleString()} kg`,
    );
    expect(formatVolume(100, "imperial")).toBe("220 lbs");
    expect(formatVolume(0, "metric")).toBe("0 kg");
  });
});

describe("altura", () => {
  test("cm para pés e polegadas", () => {
    expect(cmToFeetInches(180)).toEqual({ feet: 5, inches: 11 });
  });

  test("polegadas arredondadas para 12 viram mais um pé", () => {
    // 182,5 cm ≈ 71,85 in → 72 in = 6'0"
    expect(cmToFeetInches(182.5)).toEqual({ feet: 6, inches: 0 });
  });

  test("formata nos dois sistemas", () => {
    expect(formatHeight(180, "imperial")).toBe(`5'11"`);
    expect(formatHeight(180, "metric")).toBe("180 cm");
    expect(formatHeight(179.6, "metric")).toBe("180 cm");
  });

  test("pés e polegadas para cm", () => {
    expect(feetInchesToCm(6, 0)).toBeCloseTo(182.88, 9);
    expect(feetInchesToCm(0, 0)).toBe(0);
  });

  test("ida e volta preserva pés e polegadas", () => {
    expect(cmToFeetInches(feetInchesToCm(5, 7))).toEqual({ feet: 5, inches: 7 });
  });
});

describe("distância", () => {
  test("metros para km ou milhas com duas casas", () => {
    expect(metersToDisplay(5000, "metric")).toBe(5);
    expect(metersToDisplay(1609.344, "imperial")).toBe(1);
    expect(metersToDisplay(1234, "metric")).toBe(1.23);
    expect(metersToDisplay(0, "imperial")).toBe(0);
  });

  test("km ou milhas para metros", () => {
    expect(displayToMeters(1, "imperial")).toBeCloseTo(1609.344, 9);
    expect(displayToMeters(5, "metric")).toBe(5000);
  });

  test("ida e volta preserva o valor mostrado", () => {
    expect(metersToDisplay(displayToMeters(3.1, "imperial"), "imperial")).toBe(3.1);
    expect(metersToDisplay(displayToMeters(42.19, "metric"), "metric")).toBe(42.19);
  });

  test("unidade de distância", () => {
    expect(distanceUnit("metric")).toBe("km");
    expect(distanceUnit("imperial")).toBe("mi");
  });
});

describe("formato do idioma", () => {
  afterEach(() => jest.restoreAllMocks());

  test("português: vírgula decimal e ponto de milhar", () => {
    jest.spyOn(require("@/i18n"), "getLanguage").mockReturnValue("pt-BR");
    expect(formatWeight(22.5, "metric")).toBe("22,5 kg");
    expect(formatLoad(10, "metric", true)).toBe("BW + 10 kg");
    expect(formatVolume(1400, "metric")).toBe("1.400 kg");
  });
});
