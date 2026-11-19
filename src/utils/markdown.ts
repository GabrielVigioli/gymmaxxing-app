// Markdown mínimo para a análise por IA: títulos, listas (com ou sem número),
// parágrafos e **negrito**. O prompt pede só isso; o resto vira texto puro.

export type MdSpan = { text: string; bold: boolean };

export type MdBlock =
  | { type: "heading"; level: number; spans: MdSpan[] }
  | { type: "bullet"; indent: number; spans: MdSpan[] }
  | { type: "numbered"; indent: number; number: string; spans: MdSpan[] }
  | { type: "paragraph"; spans: MdSpan[] };

// **negrito** vira span em negrito; tira marcas soltas de itálico e `código`
export const parseInline = (text: string): MdSpan[] =>
  text
    .split(/(\*\*[^*]+?\*\*)/)
    .filter(Boolean)
    .map((part) => {
      const bold = /^\*\*[^*]+\*\*$/.test(part);
      const raw = bold ? part.slice(2, -2) : part;
      return {
        text: raw.replace(/`([^`]+)`/g, "$1").replace(/(^|[\s(])\*([^*\s][^*]*?)\*/g, "$1$2"),
        bold,
      };
    });

// Recuo de 2 espaços (ou 1 tab) por nível, até 2
const indentOf = (spaces: string) =>
  Math.min(2, Math.floor(spaces.replace(/\t/g, "  ").length / 2));

export const parseMarkdown = (markdown: string): MdBlock[] => {
  const blocks: MdBlock[] = [];
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length) {
      blocks.push({ type: "paragraph", spans: parseInline(paragraph.join(" ")) });
    }
    paragraph = [];
  };

  for (const line of markdown.replace(/\r\n?/g, "\n").split("\n")) {
    const heading = line.match(/^\s*(#{1,6})\s+(.*?)\s*#*\s*$/);
    const bullet = line.match(/^(\s*)[-*+]\s+(.*)$/);
    const numbered = line.match(/^(\s*)(\d+)[.)]\s+(.*)$/);

    // Linha vazia ou separador (---, ***) fecha o parágrafo
    if (!line.trim() || /^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      flush();
    } else if (heading) {
      flush();
      blocks.push({ type: "heading", level: heading[1].length, spans: parseInline(heading[2]) });
    } else if (bullet) {
      flush();
      blocks.push({ type: "bullet", indent: indentOf(bullet[1]), spans: parseInline(bullet[2]) });
    } else if (numbered) {
      flush();
      blocks.push({
        type: "numbered",
        indent: indentOf(numbered[1]),
        number: numbered[2],
        spans: parseInline(numbered[3]),
      });
    } else {
      paragraph.push(line.trim().replace(/^>\s?/, ""));
    }
  }
  flush();
  return blocks;
};
