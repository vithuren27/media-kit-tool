/** Parses the small Markdown subset the templates use. Shared by the preview and the PDF renderer. */
export type Block =
  | { kind: "h1" | "h2" | "h3" | "p"; text: string }
  | { kind: "table"; rows: string[][] }
  | { kind: "pagebreak" };

export function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  const lines = md.split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ").trim() });
    para = [];
  };
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (t === "---pagebreak---") { flush(); blocks.push({ kind: "pagebreak" }); continue; }
    if (t === "") { flush(); continue; }
    const h = /^(#{1,3}) (.*)$/.exec(t);
    if (h) { flush(); blocks.push({ kind: (["h1", "h2", "h3"] as const)[h[1].length - 1], text: h[2] }); continue; }
    if (t.startsWith("|")) {
      flush();
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const r = lines[i].trim();
        if (!/^\|[\s|:-]+\|$/.test(r)) rows.push(r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
        i++;
      }
      i--;
      blocks.push({ kind: "table", rows });
      continue;
    }
    para.push(t);
  }
  flush();
  return blocks;
}

