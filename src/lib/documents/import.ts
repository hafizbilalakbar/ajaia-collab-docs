import type { JSONContent } from "@tiptap/core";

/**
 * Convert a plain text / markdown-ish string into a basic Tiptap JSON document.
 * This is intentionally simple and deterministic (no external markdown parser).
 */
export function plainTextToTiptap(text: string): JSONContent {
  const normalized = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }

  const blocks = normalized.split(/\n{2,}/);
  const content: JSONContent[] = [];

  for (const block of blocks) {
    const lines = block.split("\n");
    // Heading detection (#, ##, ###)
    const headingMatch = block.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch && !block.includes("\n")) {
      const level = headingMatch[1].length as 1 | 2 | 3;
      content.push({
        type: "heading",
        attrs: { level },
        content: headingMatch[2] ? [{ type: "text", text: headingMatch[2] }] : [],
      });
      continue;
    }

    // Unordered list
    if (lines.every((l) => /^\s*[-*]\s+/.test(l))) {
      content.push({
        type: "bulletList",
        content: lines.map((l) => ({
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: l.replace(/^\s*[-*]\s+/, "") }],
            },
          ],
        })),
      });
      continue;
    }

    // Ordered list
    if (lines.every((l) => /^\s*\d+\.\s+/.test(l))) {
      content.push({
        type: "orderedList",
        content: lines.map((l) => ({
          type: "listItem",
          content: [
            {
              type: "paragraph",
              content: [{ type: "text", text: l.replace(/^\s*\d+\.\s+/, "") }],
            },
          ],
        })),
      });
      continue;
    }

    // Paragraph with soft breaks
    const paragraphContent: JSONContent[] = [];
    lines.forEach((line, i) => {
      if (line.length > 0) {
        paragraphContent.push({ type: "text", text: line });
      }
      if (i < lines.length - 1) {
        paragraphContent.push({ type: "hardBreak" });
      }
    });
    content.push({
      type: "paragraph",
      content: paragraphContent.length > 0 ? paragraphContent : undefined,
    });
  }

  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}
