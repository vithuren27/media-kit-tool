/**
 * Parses the small Markdown subset the templates and legal pages use.
 * Shared by the HTML preview, the static legal pages and the PDF renderer.
 *
 *   # / ## / ###        headings
 *   - item              bullet list (indented or unindented continuation lines join the item)
 *   | a | b |           pipe table; a separator row like |---|---:| sets right alignment
 *   ---pagebreak---     page break (PDF only)
 *   anything else       paragraph (consecutive lines join)
 */
export type Align = "left" | "right";

export type Block =
  | { kind: "h1" | "h2" | "h3" | "p"; text: string }
  | { kind: "list"; items: string[] }
  | { kind: "table"; rows: string[][]; align: Align[] }
  | { kind: "pagebreak" };

const SEPARATOR = /^\|(\s*:?-+:?\s*\|)+$/;

export function parseBlocks(md: string): Block[] {
  const blocks: Block[] = [];
  const lines = md.split("\n");
  let para: string[] = [];
  let list: string[] | null = null;
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ").trim() });
    para = [];
    if (list) blocks.push({ kind: "list", items: list });
    list = null;
  };
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t === "---pagebreak---") { flush(); blocks.push({ kind: "pagebreak" }); continue; }
    if (t === "") { flush(); continue; }
    const h = /^(#{1,3}) (.*)$/.exec(t);
    if (h) { flush(); blocks.push({ kind: (["h1", "h2", "h3"] as const)[h[1].length - 1], text: h[2] }); continue; }
    if (t.startsWith("|")) {
      flush();
      const rows: string[][] = [];
      let align: Align[] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const r = lines[i].trim();
        if (SEPARATOR.test(r)) {
          align = r.replace(/^\||\|$/g, "").split("|").map((c) => (c.trim().endsWith(":") ? "right" : "left"));
        } else {
          rows.push(r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim()));
        }
        i++;
      }
      i--;
      blocks.push({ kind: "table", rows, align });
      continue;
    }
    if (/^[-*] /.test(t)) {
      if (para.length) { blocks.push({ kind: "p", text: para.join(" ").trim() }); para = []; }
      (list ??= []).push(t.slice(2).trim());
      continue;
    }
    if (list) { list[list.length - 1] += ` ${t}`; continue; }
    para.push(t);
  }
  flush();
  return blocks;
}
