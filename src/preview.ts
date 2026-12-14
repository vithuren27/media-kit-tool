import { parseBlocks } from "./blocks";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(s: string): string {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\[____ (.+?) ____\]/g, '<mark class="blank" title="Not filled in yet">$1</mark>');
}

/** HTML preview of a rendered template. All text is escaped before markup is added. */
export function toHtml(md: string): string {
  return parseBlocks(md)
    .map((b) => {
      switch (b.kind) {
        case "h1": return `<h1>${inline(b.text)}</h1>`;
        case "h2": return `<h2>${inline(b.text)}</h2>`;
        case "h3": return `<h3>${inline(b.text)}</h3>`;
        case "p": return `<p>${inline(b.text)}</p>`;
        case "pagebreak": return '<hr class="pagebreak" />';
        case "table": {
          const [head, ...body] = b.rows;
          const th = head.map((c) => `<th>${inline(c)}</th>`).join("");
          const tr = body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("");
          return `<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
        }
      }
    })
    .join("\n");
}
