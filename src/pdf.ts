import { PDFDocument, StandardFonts, degrees, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { Assembly } from "./documents";
import { parseBlocks } from "./blocks";

export { parseBlocks };

/**
 * Renders the assembled documents to a PDF entirely in the browser.
 * Supports the small Markdown subset in src/blocks.ts: headings, paragraphs,
 * **bold**, bullet lists, pipe tables (with right-aligned columns) and page breaks.
 */

const PAGE_W = 612; // US Letter; Canada uses Letter for most business documents
const PAGE_H = 792;
const MARGIN = 64;
const BODY = 10;
const LEADING = 1.4;
const CONTENT_W = PAGE_W - MARGIN * 2;

// Characters the standard (WinAnsi) fonts can draw.
const CP1252_EXTRA = "€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ";
export function sanitize(text: string): string {
  let out = "";
  for (const ch of text.normalize("NFC")) {
    const c = ch.codePointAt(0)!;
    if (ch === "\t") out += " ";
    else if ((c >= 0x20 && c <= 0x7e) || (c >= 0xa0 && c <= 0xff) || CP1252_EXTRA.includes(ch)) out += ch;
    else if (ch === " " || ch === " ") out += " ";
    else if (ch === "≥") out += ">=";
    else if (ch === "≤") out += "<=";
    else if (ch === "→") out += "->";
    else out += "?";
  }
  return out;
}

interface Run { text: string; bold: boolean }

function runs(text: string): Run[] {
  const out: Run[] = [];
  const parts = text.split("**");
  parts.forEach((p, i) => { if (p) out.push({ text: p, bold: i % 2 === 1 }); });
  return out;
}

interface Fonts { regular: PDFFont; bold: PDFFont }

interface Word { text: string; bold: boolean; width: number; space: number }

function layoutLines(text: string, fonts: Fonts, size: number, width: number, forceBold = false): Word[][] {
  // Hard breaks (multi-line answers) start a new line; bold markers are balanced per segment.
  const segments = text.split("\uE002");
  if (segments.length > 1) return segments.flatMap((seg) => layoutSegment(seg, fonts, size, width, forceBold));
  return layoutSegment(text, fonts, size, width, forceBold);
}

function layoutSegment(text: string, fonts: Fonts, size: number, width: number, forceBold = false): Word[][] {
  const words: Word[] = [];
  for (const r of runs(sanitize(text))) {
    const font = r.bold || forceBold ? fonts.bold : fonts.regular;
    const pieces = r.text.split(/(\s+)/);
    for (const piece of pieces) {
      if (piece === "") continue;
      if (/^\s+$/.test(piece)) {
        if (words.length) words[words.length - 1].space = font.widthOfTextAtSize(" ", size);
        continue;
      }
      words.push({ text: piece, bold: r.bold || forceBold, width: font.widthOfTextAtSize(piece, size), space: 0 });
    }
  }
  const lines: Word[][] = [];
  let line: Word[] = [];
  let w = 0;
  for (const word of words) {
    // Hard-break words wider than the column (long emails, URLs).
    if (word.width > width) {
      const font = word.bold ? fonts.bold : fonts.regular;
      let chunk = "";
      for (const ch of word.text) {
        if (font.widthOfTextAtSize(chunk + ch, size) > width) {
          if (line.length) { lines.push(line); line = []; w = 0; }
          lines.push([{ text: chunk, bold: word.bold, width: font.widthOfTextAtSize(chunk, size), space: 0 }]);
          chunk = "";
        }
        chunk += ch;
      }
      word.text = chunk;
      word.width = font.widthOfTextAtSize(chunk, size);
    }
    const prevSpace = line.length ? line[line.length - 1].space : 0;
    if (line.length && w + prevSpace + word.width > width) {
      lines.push(line);
      line = [];
      w = 0;
    }
    w += (line.length ? line[line.length - 1].space : 0) + word.width;
    line.push(word);
  }
  if (line.length) lines.push(line);
  return lines.length ? lines : [[]];
}

class Writer {
  page!: PDFPage;
  y = 0;
  pages: { page: PDFPage; docTitle: string }[] = [];
  constructor(private pdf: PDFDocument, private fonts: Fonts, public docTitle: string) {}

  newPage() {
    this.page = this.pdf.addPage([PAGE_W, PAGE_H]);
    this.pages.push({ page: this.page, docTitle: this.docTitle });
    this.y = PAGE_H - MARGIN;
  }

  ensure(h: number) {
    if (this.y - h < MARGIN + 20) this.newPage();
  }

  drawLines(lines: Word[][], x: number, size: number, maxY?: number, alignRightWidth?: number) {
    const lh = size * LEADING;
    for (const line of lines) {
      if (maxY === undefined) this.ensure(lh);
      // Draw consecutive same-font words as one string so the viewer handles spacing.
      let cx = x;
      if (alignRightWidth !== undefined) {
        const w = line.reduce((n, wd, i) => n + wd.width + (i < line.length - 1 ? wd.space : 0), 0);
        cx = x + Math.max(0, alignRightWidth - w);
      }
      for (let i = 0; i < line.length; ) {
        const bold = line[i].bold;
        const font = bold ? this.fonts.bold : this.fonts.regular;
        let text = "";
        let j = i;
        for (; j < line.length && line[j].bold === bold; j++) text += line[j].text + (j < line.length - 1 && line[j].space ? " " : "");
        this.page.drawText(text, { x: cx, y: this.y - size, size, font, color: rgb(0.1, 0.1, 0.12) });
        cx += font.widthOfTextAtSize(text, size);
        i = j;
      }
      this.y -= lh;
    }
  }

  text(text: string, size: number, opts: { bold?: boolean; before?: number; after?: number; center?: boolean } = {}) {
    const lines = layoutLines(text, this.fonts, size, CONTENT_W, opts.bold);
    this.y -= opts.before ?? 0;
    // Keep headings with at least two lines of what follows.
    this.ensure(size * LEADING * (opts.bold ? 3 : 1));
    if (opts.center) {
      for (const line of lines) {
        const w = line.reduce((n, wd, i) => n + wd.width + (i < line.length - 1 ? wd.space : 0), 0);
        this.drawLines([line], MARGIN + (CONTENT_W - w) / 2, size);
      }
    } else this.drawLines(lines, MARGIN, size);
    this.y -= opts.after ?? 0;
  }

  list(items: string[]) {
    const indent = 16;
    for (const item of items) {
      const lines = layoutLines(item, this.fonts, BODY, CONTENT_W - indent);
      this.ensure(BODY * LEADING);
      this.page.drawText("•", { x: MARGIN + 4, y: this.y - BODY, size: BODY, font: this.fonts.regular, color: rgb(0.1, 0.1, 0.12) });
      this.drawLines(lines, MARGIN + indent, BODY);
      this.y -= 2;
    }
    this.y -= 4;
  }

  table(rows: string[][], align: ("left" | "right")[] = []) {
    if (!rows.length) return;
    const cols = Math.max(...rows.map((r) => r.length));
    const size = 8.5;
    const pad = 4;
    // Column widths proportional to the longest cell, with a floor.
    const longest = Array.from({ length: cols }, (_, c) => Math.max(4, ...rows.map((r) => sanitize(r[c] ?? "").length)));
    const total = longest.reduce((a, b) => a + b, 0);
    const widths = longest.map((l) => Math.max(28, (l / total) * CONTENT_W));
    const scale = CONTENT_W / widths.reduce((a, b) => a + b, 0);
    for (let c = 0; c < cols; c++) widths[c] *= scale;
    this.y -= 4;
    rows.forEach((row, ri) => {
      const cells = widths.map((w, c) => layoutLines(row[c] ?? "", this.fonts, size, w - pad * 2, ri === 0));
      const h = Math.max(...cells.map((l) => l.length)) * size * LEADING + pad * 2;
      if (this.y - h < MARGIN + 20) this.newPage();
      let x = MARGIN;
      const top = this.y;
      if (ri === 0) this.page.drawRectangle({ x: MARGIN, y: top - h, width: CONTENT_W, height: h, color: rgb(0.93, 0.94, 0.96) });
      cells.forEach((lines, c) => {
        this.page.drawRectangle({ x, y: top - h, width: widths[c], height: h, borderColor: rgb(0.7, 0.72, 0.76), borderWidth: 0.5 });
        this.y = top - pad;
        this.drawLines(lines, x + pad, size, top - h, align[c] === "right" ? widths[c] - pad * 2 : undefined);
        x += widths[c];
      });
      this.y = top - h;
    });
    this.y -= 8;
  }
}

export interface PdfMeta {
  title: string;
  version: string;
  /** Overrides the default DRAFT watermark (e.g. "SAMPLE - UNLICENSED"). */
  watermark?: string;
  /** Footer middle text. Defaults to the drafting-template notice. */
  footerNote?: string;
  /** Print an initials line on each page (contracts yes, invoices no). */
  initials?: boolean;
}

export async function renderPdf(assembly: Pick<Assembly, "docs" | "draftReasons">, meta: PdfMeta): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.setTitle(sanitize(meta.title));
  pdf.setCreator("media-kit-tool contract builder");
  pdf.setProducer("media-kit-tool (rendered in browser)");
  const fonts = { regular: await pdf.embedFont(StandardFonts.Helvetica), bold: await pdf.embedFont(StandardFonts.HelveticaBold) };
  const w = new Writer(pdf, fonts, "");

  for (const doc of assembly.docs) {
    w.docTitle = doc.title;
    w.newPage();
    for (const b of parseBlocks(doc.markdown)) {
      switch (b.kind) {
        case "h1": w.text(b.text, 17, { bold: true, after: 10, center: true }); break;
        case "h2": w.text(b.text, 11.5, { bold: true, before: 8, after: 3 }); break;
        case "h3": w.text(b.text, 10.5, { bold: true, before: 5, after: 2 }); break;
        case "p": w.text(b.text, BODY, { after: 6 }); break;
        case "list": w.list(b.items); break;
        case "table": w.table(b.rows, b.align); break;
        case "pagebreak": w.newPage(); break;
      }
    }
  }

  const watermark = meta.watermark ?? (assembly.draftReasons.length > 0 ? "DRAFT - NOT FOR SIGNATURE" : undefined);
  const note = meta.footerNote ?? `Drafting template ${meta.version}, not legal advice`;
  const total = w.pages.length;
  w.pages.forEach(({ page, docTitle }, i) => {
    const footer = sanitize([docTitle, note, `Page ${i + 1} of ${total}`].filter(Boolean).join("  |  "));
    const fw = fonts.regular.widthOfTextAtSize(footer, 7.5);
    page.drawText(footer, { x: (PAGE_W - fw) / 2, y: MARGIN / 2, size: 7.5, font: fonts.regular, color: rgb(0.45, 0.45, 0.5) });
    if (meta.initials !== false) {
      page.drawText("Initials: ______  ______", { x: PAGE_W - MARGIN - 100, y: MARGIN / 2 - 11, size: 7, font: fonts.regular, color: rgb(0.55, 0.55, 0.6) });
    }
    if (watermark) {
      const text = sanitize(watermark);
      const size = Math.min(40, 900 / Math.max(10, text.length));
      page.drawText(text, {
        x: 110, y: 220, size, font: fonts.bold, color: rgb(0.85, 0.2, 0.2), opacity: 0.12, rotate: degrees(40),
      });
    }
  });

  return pdf.save();
}
