/**
 * A JSON text too long for `limit`, with whole items dropped from the end of its longest list
 * until it fits. The text stays valid JSON and keeps what follows the list, such as a paging
 * cursor, and nothing in it is rewritten. Null when the text is not JSON or not even one item fits.
 */
export function cutItems(
  text: string,
  limit: number,
): { text: string; kept: number; total: number } | null {
  try {
    JSON.parse(text);
  } catch {
    return null;
  }
  // The longest list that is not inside another list: where it closes and where each item ends.
  let longest = { length: 0, close: 0, ends: [] as number[] };
  let open = -1;
  let ends: number[] = [];
  let depth = 0;
  let listDepth = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '"') {
      // A string ends at the next quote that no backslash escapes.
      for (i++; text[i] !== '"'; i++) if (text[i] === "\\") i++;
    } else if (c === "[" || c === "{") {
      depth++;
      if (c === "[" && open < 0) {
        open = i;
        listDepth = depth;
        ends = [];
      }
    } else if (c === "]" || c === "}") {
      if (open >= 0 && depth === listDepth) {
        if (text.slice(open + 1, i).trim()) ends.push(i);
        if (i - open > longest.length) longest = { length: i - open, close: i, ends };
        open = -1;
      }
      depth--;
    } else if (c === "," && open >= 0 && depth === listDepth) ends.push(i);
  }
  const { close, ends: all } = longest;
  const tail = text.length - close;
  const kept = all.findLastIndex((end) => end + tail <= limit) + 1;
  if (kept === 0) return null;
  return { text: text.slice(0, all[kept - 1]) + text.slice(close), kept, total: all.length };
}
