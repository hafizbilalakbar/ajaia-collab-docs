export const EMPTY_DOC = {
  type: "doc",
  content: [
    {
      type: "paragraph",
    },
  ],
};

export function isEmptyDoc(content: unknown): boolean {
  if (!content || typeof content !== "object") return true;
  const doc = content as { type?: string; content?: unknown[] };
  if (doc.type !== "doc" || !Array.isArray(doc.content)) return true;
  if (doc.content.length === 0) return true;
  if (doc.content.length === 1) {
    const node = doc.content[0] as { type?: string; content?: unknown[] };
    if (node.type === "paragraph" && (!node.content || node.content.length === 0)) {
      return true;
    }
  }
  return false;
}

export function countWordsFromText(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
