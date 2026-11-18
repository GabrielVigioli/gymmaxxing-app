import { tr } from "@/i18n";
import { calculateEstimateTime } from "@/utils/calculateEstimatedTime";
import { formatCardDate, formatSessionDate } from "@/utils/formatSessionDate";
import { formatTime } from "@/utils/formatTime";
import { createUuid, isUuid } from "@/utils/uuid";

describe("formatTime", () => {
  test("minutos e segundos", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(59)).toBe("0:59");
    expect(formatTime(60)).toBe("1:00");
    expect(formatTime(3599)).toBe("59:59");
  });

  test("com horas, minutos com dois dígitos", () => {
    expect(formatTime(3600)).toBe("1:00:00");
    expect(formatTime(3725)).toBe("1:02:05");
  });
});

describe("calculateEstimateTime", () => {
  const exercise = (
    name: string,
    targetSets: number,
    targetReps: number,
    restSeconds?: number,
  ) => ({ name, targetSets, targetReps, restSeconds });

  test("sem exercícios ou sem séries: 0", () => {
    expect(calculateEstimateTime([])).toBe(0);
    expect(calculateEstimateTime([exercise("Squat", 0, 10)])).toBe(0);
  });

  test("um exercício: sem descanso depois da última série", () => {
    // 3 x (10 reps x 3 s + 15 s) + 2 descansos de 60 s = 255 s → 5 min
    expect(calculateEstimateTime([exercise("X", 3, 10, 60)])).toBe(5);
  });

  test("troca de exercício soma 30 s", () => {
    // 2 x (1 x (3 + 15)) + 1 descanso de 60 s + 30 s de troca = 126 s → 3 min
    expect(
      calculateEstimateTime([exercise("A", 1, 1, 60), exercise("B", 1, 1, 60)]),
    ).toBe(3);
  });

  test("reps negativas contam como 0", () => {
    expect(calculateEstimateTime([exercise("X", 1, -5, 0)])).toBe(1);
  });

  test("exercício sem séries não conta descanso nem troca", () => {
    expect(
      calculateEstimateTime([exercise("X", 3, 10, 60), exercise("Y", 0, 10, 300)]),
    ).toBe(5);
  });
});

describe("formatSessionDate", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2025, 9, 15, 12));
  });
  afterEach(() => jest.useRealTimers());

  const dates = () => tr().dates;

  test("hoje com hora", () => {
    expect(formatSessionDate(new Date(2025, 9, 15, 7, 5).toISOString())).toBe(
      dates().today("7:05"),
    );
  });

  test("ontem com hora", () => {
    expect(formatSessionDate(new Date(2025, 9, 14, 23, 59).toISOString())).toBe(
      dates().yesterday("23:59"),
    );
  });

  test("mais antigo: dia da semana, dia e mês", () => {
    // 13/10/2025 é segunda
    expect(formatSessionDate(new Date(2025, 9, 13, 10).toISOString())).toBe(
      dates().dayMonth(dates().weekdaysShort[1], 13, dates().monthsShort[9]),
    );
  });

  test("cartão usa sempre a data absoluta", () => {
    expect(formatCardDate(new Date(2025, 9, 15, 10).toISOString())).toBe(
      dates().dayMonth(dates().weekdaysShort[3], 15, dates().monthsShort[9]),
    );
  });
});

describe("uuid", () => {
  afterEach(() => jest.restoreAllMocks());

  test("gera UUID v4 válido", () => {
    for (let i = 0; i < 50; i++) expect(isUuid(createUuid())).toBe(true);
  });

  test("versão 4 e variante nos extremos do aleatório", () => {
    jest.spyOn(Math, "random").mockReturnValue(0);
    expect(createUuid()).toBe("00000000-0000-4000-8000-000000000000");
    jest.spyOn(Math, "random").mockReturnValue(0.9999);
    expect(createUuid()).toBe("ffffffff-ffff-4fff-bfff-ffffffffffff");
  });

  test("isUuid aceita maiúsculas e rejeita formatos errados", () => {
    expect(isUuid("A0EEBC99-9C0B-4EF8-BB6D-6BB9BD380A11")).toBe(true);
    expect(isUuid("")).toBe(false);
    expect(isUuid("plan-0-1")).toBe(false);
    expect(isUuid("a0eebc99-9c0b-0ef8-bb6d-6bb9bd380a11")).toBe(false); // versão 0
    expect(isUuid("a0eebc99-9c0b-4ef8-cb6d-6bb9bd380a11")).toBe(false); // variante c
    expect(isUuid(" a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11")).toBe(false);
  });
});
