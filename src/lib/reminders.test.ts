import { reminderDate } from "@/lib/reminders";

jest.mock("expo-notifications", () => ({}));
jest.mock("@/lib/supabase", () => require("@/test/supabaseMock"));

describe("reminderDate", () => {
  const now = new Date(2026, 10, 19, 15, 0);

  test("última medição + dias, às 9h", () => {
    expect(reminderDate("2026-11-18", 7, now)).toEqual(new Date(2026, 10, 25, 9));
  });

  test("virada de mês", () => {
    expect(reminderDate("2026-11-25", 7, now)).toEqual(new Date(2026, 11, 2, 9));
  });

  test("data no passado agenda amanhã às 9h", () => {
    expect(reminderDate("2026-10-01", 7, now)).toEqual(new Date(2026, 10, 20, 9));
  });

  test("hoje às 9h já passou: amanhã", () => {
    expect(reminderDate("2026-11-12", 7, now)).toEqual(new Date(2026, 10, 20, 9));
  });
});
