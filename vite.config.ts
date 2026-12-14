import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vitest/config";
import siteConfig from "./site.config.json" with { type: "json" };
import { checkoutMissing, type SiteConfig } from "./src/config.ts";
import { fillPlaceholders, renderLegal } from "./src/legal.ts";

const SITE = siteConfig as unknown as SiteConfig;

/**
 * The production build ships a strict Content-Security-Policy: connect-src 'none'
 * means the page cannot send form data anywhere, even by accident.
 * (Not applied in dev, where Vite needs a websocket for hot reload.)
 * public/_headers repeats it as an HTTP header for Cloudflare Pages.
 */
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
  "connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

/**
 * Fills {{operator.trade_name}}-style placeholders in every page from
 * site.config.json, and renders legal/terms.md and legal/privacy.md into
 * the <!--legal:name--> markers of terms.html and privacy.html.
 */
function sitePages(): Plugin {
  return {
    name: "site-pages",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return fillPlaceholders(html, SITE, { html: true }).replace(/<!--legal:([a-z]+)-->/g, (_, name: string) =>
          renderLegal(readFileSync(resolve(import.meta.dirname, "legal", `${name}.md`), "utf8"), SITE),
        );
      },
    },
    configResolved(config) {
      if (config.command !== "build") return;
      const missing = checkoutMissing(SITE);
      if (missing.length) {
        config.logger.warn(`\nCheckout is OFF (all contracts download free) until site.config.json has: ${missing.join(", ")}.\n`);
      }
      if (!SITE.legal.reviewed_by_lawyer) {
        config.logger.warn("Terms of Use and Privacy Policy are marked as not yet reviewed by a lawyer (legal.reviewed_by_lawyer).\n");
      }
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [
    sitePages(),
    {
      name: "csp",
      apply: "build",
      transformIndexHtml: (html) =>
        html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
    },
  ],
  build: {
    rolldownOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        terms: resolve(import.meta.dirname, "terms.html"),
        privacy: resolve(import.meta.dirname, "privacy.html"),
      },
    },
  },
  test: { environment: "node" },
});
