import { parseBlocks } from "./blocks.ts";

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** Link targets allowed in [text](url): web, email and same-site links only. */
const SAFE_URL = /^(https?:\/\/|mailto:|\.\/|\/|#)/i;

function links(s: string): string {
  return s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, text: string, url: string) => {
    if (!SAFE_URL.test(url)) return all;
    const external = /^https?:/i.test(url) ? ' rel="noopener noreferrer" target="_blank"' : "";
    return `<a href="${url}"${external}>${text}</a>`;
  });
}

function inline(s: string, opts: HtmlOptions = {}): string {
  const escaped = esc(s);
  return (opts.links ? links(escaped) : escaped)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\uE002/g, "<br />")
    .replace(/\[____ (.+?) ____\]/g, '<mark class="blank" title="Not filled in yet">$1</mark>');
}

export interface HtmlOptions {
  /** Turn [text](url) into links. Off for contract previews, which show user text. */
  links?: boolean;
}

/** HTML preview of a rendered template. All text is escaped before markup is added. */
export function toHtml(md: string, opts: HtmlOptions = {}): string {
  const inline_ = (t: string) => inline(t, opts);
  return parseBlocks(md)
    .map((b) => {
      switch (b.kind) {
        case "h1": return `<h1>${inline_(b.text)}</h1>`;
        case "h2": return `<h2>${inline_(b.text)}</h2>`;
        case "h3": return `<h3>${inline_(b.text)}</h3>`;
        case "p": return `<p>${inline_(b.text)}</p>`;
        case "list": return `<ul>${b.items.map((i) => `<li>${inline_(i)}</li>`).join("")}</ul>`;
        case "pagebreak": return '<hr class="pagebreak" />';
        case "table": {
          const [head, ...body] = b.rows;
          if (!head) return "";
          const al = (c: number) => (b.align[c] === "right" ? ' class="num"' : "");
          const th = head.map((c, i) => `<th${al(i)}>${inline_(c)}</th>`).join("");
          const tr = body.map((r) => `<tr>${r.map((c, i) => `<td${al(i)}>${inline_(c)}</td>`).join("")}</tr>`).join("");
          return `<table><thead><tr>${th}</tr></thead><tbody>${tr}</tbody></table>`;
        }
      }
    })
    .join("\n");
}
