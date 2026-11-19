import { daysBetween, exifDate, groupByMonth, photoPath } from "@/utils/bodyPhotos";

describe("photoPath", () => {
  test("pasta do usuário + id.jpg", () => {
    expect(photoPath("user-1", "abc")).toBe("user-1/abc.jpg");
  });
});

describe("daysBetween", () => {
  test("mesma data é zero", () => {
    expect(daysBetween("2026-11-18", "2026-11-18")).toBe(0);
  });

  test("não depende da ordem", () => {
    expect(daysBetween("2026-01-01", "2026-01-31")).toBe(30);
    expect(daysBetween("2026-01-31", "2026-01-01")).toBe(30);
  });

  test("atravessa ano bissexto e horário de verão", () => {
    expect(daysBetween("2024-02-28", "2024-03-01")).toBe(2);
    expect(daysBetween("2025-10-01", "2025-11-30")).toBe(60);
  });
});

describe("groupByMonth", () => {
  test("lista vazia", () => {
    expect(groupByMonth([])).toEqual([]);
  });

  test("agrupa por mês, mais novo primeiro, e separa anos", () => {
    const groups = groupByMonth([
      { date: "2026-10-05" },
      { date: "2026-11-02" },
      { date: "2025-11-20" },
      { date: "2026-11-18" },
    ]);
    expect(groups).toEqual([
      { year: 2026, month: 10, items: [{ date: "2026-11-18" }, { date: "2026-11-02" }] },
      { year: 2026, month: 9, items: [{ date: "2026-10-05" }] },
      { year: 2025, month: 10, items: [{ date: "2025-11-20" }] },
    ]);
  });

  test("não altera a lista original", () => {
    const items = [{ date: "2026-01-01" }, { date: "2026-02-01" }];
    groupByMonth(items);
    expect(items[0].date).toBe("2026-01-01");
  });
});

describe("exifDate", () => {
  test("usa DateTimeOriginal", () => {
    expect(
      exifDate({ DateTimeOriginal: "2026:11:18 09:30:00", DateTime: "2020:01:01 00:00:00" }),
    ).toBe("2026-11-18");
  });

  test("cai para DateTime", () => {
    expect(exifDate({ DateTime: "2025:02:03 10:00:00" })).toBe("2025-02-03");
  });

  test("sem EXIF ou data inválida devolve null", () => {
    expect(exifDate(null)).toBeNull();
    expect(exifDate(undefined)).toBeNull();
    expect(exifDate({})).toBeNull();
    expect(exifDate({ DateTimeOriginal: "0000:00:00 00:00:00" })).toBeNull();
    expect(exifDate({ DateTimeOriginal: "2026:02:30 00:00:00" })).toBeNull();
    expect(exifDate({ DateTimeOriginal: 12345 })).toBeNull();
  });
});
