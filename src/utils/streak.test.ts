import { computeStreak, getWeekStart } from "@/utils/streak";

// Quarta-feira, 15/10/2025 ao meio-dia (hora local)
const now = new Date(2025, 9, 15, 12);
// Treino N semanas atrás, num dia da semana (0 = segunda)
const at = (weeksAgo: number, weekday = 0) =>
  new Date(2025, 9, 13 - weeksAgo * 7 + weekday, 18).toISOString();

describe("getWeekStart", () => {
  test("volta para segunda-feira à meia-noite", () => {
    expect(getWeekStart(new Date(2025, 9, 15, 12))).toEqual(
      new Date(2025, 9, 13),
    );
  });

  test("segunda à meia-noite é o próprio início da semana", () => {
    expect(getWeekStart(new Date(2025, 9, 13))).toEqual(new Date(2025, 9, 13));
  });

  test("domingo pertence à semana que começou na segunda anterior", () => {
    expect(getWeekStart(new Date(2025, 9, 19, 23, 59))).toEqual(
      new Date(2025, 9, 13),
    );
  });

  test("não altera a data recebida", () => {
    const date = new Date(2025, 9, 15, 12);
    getWeekStart(date);
    expect(date).toEqual(new Date(2025, 9, 15, 12));
  });
});

describe("computeStreak", () => {
  test("sem treinos: zero", () => {
    expect(computeStreak([], 3, now)).toEqual({ current: 0, best: 0 });
  });

  test("sem meta basta 1 treino por semana e a semana atual vazia não quebra", () => {
    expect(computeStreak([at(1), at(2), at(3)], 0, now)).toEqual({
      current: 3,
      best: 3,
    });
  });

  test("meta negativa vale como 1 treino", () => {
    expect(computeStreak([at(1)], -2, now)).toEqual({ current: 1, best: 1 });
  });

  test("semana atual conta quando já bateu a meta", () => {
    expect(
      computeStreak([at(0), at(0, 1), at(1), at(1, 2)], 2, now),
    ).toEqual({ current: 2, best: 2 });
  });

  test("semana atual abaixo da meta não conta nem quebra", () => {
    expect(computeStreak([at(0), at(1), at(1, 2)], 2, now)).toEqual({
      current: 1,
      best: 1,
    });
  });

  test("semana que não bateu a meta quebra, o recorde fica", () => {
    const history = [
      at(1), at(1, 2), // bateu
      at(2), // não bateu (1 de 2)
      at(3), at(3, 1), at(4), at(4, 1), at(5), at(5, 3), // 3 seguidas
    ];
    expect(computeStreak(history, 2, now)).toEqual({ current: 1, best: 3 });
  });

  test("semana passada vazia zera a sequência atual", () => {
    expect(computeStreak([at(2), at(3)], 1, now)).toEqual({
      current: 0,
      best: 2,
    });
  });

  test("domingo à noite ainda é a mesma semana", () => {
    const sunday = new Date(2025, 9, 19, 23).toISOString();
    expect(computeStreak([sunday], 1, now)).toEqual({ current: 1, best: 1 });
  });

  test("segunda à meia-noite já é a semana seguinte", () => {
    const sundayLate = new Date(2025, 9, 12, 23, 59).toISOString();
    const mondayStart = new Date(2025, 9, 13, 0, 0).toISOString();
    // Treinos em semanas diferentes, meta 2: nenhuma semana bate
    expect(computeStreak([sundayLate, mondayStart], 2, now)).toEqual({
      current: 0,
      best: 0,
    });
  });

  test("atravessa a troca de horário de verão sem perder semanas", () => {
    // Nova York sai do horário de verão em 2/11/2025 (semana com 1 hora a mais)
    const after = new Date(2025, 10, 12, 12);
    // Garante que o fuso do jest.config.js está valendo
    expect(new Date(2025, 9, 27).getTimezoneOffset()).not.toBe(
      new Date(2025, 10, 3).getTimezoneOffset(),
    );
    const weeks = [0, 1, 2, 3].map((weeksAgo) =>
      new Date(2025, 10, 10 - weeksAgo * 7, 18).toISOString(),
    );
    expect(computeStreak(weeks, 1, after)).toEqual({ current: 4, best: 4 });
  });

  test("ordem dos treinos não importa", () => {
    const history = [at(3), at(1), at(2)];
    expect(computeStreak(history, 1, now)).toEqual({ current: 3, best: 3 });
  });
});
