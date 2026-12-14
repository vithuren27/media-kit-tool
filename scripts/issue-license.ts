/**
 * Issues a licence by hand, for support (a lost key), a comp or a refund replacement.
 *
 *   LICENSE_PRIVATE_KEY='{"kty":"EC",...}' npm run issue-license -- --credits 5 [--sku comp] [--mode live]
 *
 * Prints the key and a link that adds it to the customer's browser when opened.
 */
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { signToken, type LicensePayload, type Sku } from "../shared/token.ts";

const args = new Map<string, string>();
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) args.set(argv[i].replace(/^--/, ""), argv[i + 1] ?? "");

const keyJson = process.env.LICENSE_PRIVATE_KEY ?? (args.get("key-file") ? readFileSync(args.get("key-file")!, "utf8") : "");
if (!keyJson) {
  console.error("Set LICENSE_PRIVATE_KEY (the private JWK) or pass --key-file <path>.");
  process.exit(1);
}

const payload: LicensePayload = {
  v: 1,
  lid: `m${randomUUID().replace(/-/g, "").slice(0, 21)}`,
  sku: (args.get("sku") ?? "comp") as Sku,
  credits: Number(args.get("credits") ?? "1"),
  iat: Math.floor(Date.now() / 1000),
  mode: args.get("mode") === "test" ? "test" : "live",
};

const token = await signToken(payload, JSON.parse(keyJson) as JsonWebKey);
const config = JSON.parse(readFileSync(new URL("../site.config.json", import.meta.url), "utf8")) as { site_url?: string };
console.log(`Licence ${payload.lid}: ${payload.credits} credit(s), ${payload.sku}, ${payload.mode}\n`);
console.log(token);
if (config.site_url) console.log(`\nLink: ${config.site_url.replace(/\/$/, "")}/#license=${token}`);
