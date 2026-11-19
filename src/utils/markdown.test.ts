import { parseInline, parseMarkdown } from "@/utils/markdown";

describe("parseInline", () => {
  test("negrito vira span separado", () => {
    expect(parseInline("Add **2.5 kg** next week")).toEqual([
      { text: "Add ", bold: false },
      { text: "2.5 kg", bold: true },
      { text: " next week", bold: false },
    ]);
  });

  test("negrito sem fechar fica como texto", () => {
    expect(parseInline("a **b")).toEqual([{ text: "a **b", bold: false }]);
  });

  test("tira itálico e código, mantém asterisco de conta", () => {
    expect(parseInline("*really* `RPE` 3 * 8")).toEqual([
      { text: "really RPE 3 * 8", bold: false },
    ]);
  });

  test("texto vazio não gera span", () => {
    expect(parseInline("")).toEqual([]);
  });
});

describe("parseMarkdown", () => {
  test("títulos, listas e parágrafos", () => {
    const blocks = parseMarkdown(
      [
        "## Summary",
        "Good month.",
        "Keep going.",
        "",
        "- **Bench**: up 5 kg",
        "  * nested",
        "1. Squat 3x5",
        "2) Row 3x8",
        "### Sub ##",
      ].join("\r\n"),
    );
    expect(blocks).toEqual([
      { type: "heading", level: 2, spans: [{ text: "Summary", bold: false }] },
      { type: "paragraph", spans: [{ text: "Good month. Keep going.", bold: false }] },
      {
        type: "bullet",
        indent: 0,
        spans: [
          { text: "Bench", bold: true },
          { text: ": up 5 kg", bold: false },
        ],
      },
      { type: "bullet", indent: 1, spans: [{ text: "nested", bold: false }] },
      { type: "numbered", indent: 0, number: "1", spans: [{ text: "Squat 3x5", bold: false }] },
      { type: "numbered", indent: 0, number: "2", spans: [{ text: "Row 3x8", bold: false }] },
      { type: "heading", level: 3, spans: [{ text: "Sub", bold: false }] },
    ]);
  });

  test("separador fecha parágrafo e some", () => {
    expect(parseMarkdown("one\n---\ntwo\n***")).toEqual([
      { type: "paragraph", spans: [{ text: "one", bold: false }] },
      { type: "paragraph", spans: [{ text: "two", bold: false }] },
    ]);
  });

  test("linha toda em negrito é parágrafo, não lista", () => {
    expect(parseMarkdown("**Week 1**")).toEqual([
      { type: "paragraph", spans: [{ text: "Week 1", bold: true }] },
    ]);
  });

  test("sem # seguido de espaço não é título; vazio dá lista vazia", () => {
    expect(parseMarkdown("#tag")[0].type).toBe("paragraph");
    expect(parseMarkdown("\n\n")).toEqual([]);
  });
});
