import { defineConfig } from "vitest/config";

/**
 * The production build ships a strict Content-Security-Policy: connect-src 'none'
 * means the page cannot send form data anywhere, even by accident.
 * (Not applied in dev, where Vite needs a websocket for hot reload.)
 */
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
  "connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

export default defineConfig({
  base: "./",
  plugins: [
    {
      name: "csp",
      apply: "build",
      transformIndexHtml: (html) =>
        html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`),
    },
  ],
  test: { environment: "node" },
});
