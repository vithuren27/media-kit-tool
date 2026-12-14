/**
 * Generates the licence signing key pair. Run once: `npm run keys`.
 *  - The PUBLIC key goes in site.config.json (checkout.license_public_key). It is safe to commit.
 *  - The PRIVATE key goes in your host's secret store as LICENSE_PRIVATE_KEY. Never commit it.
 * Re-running creates a new pair; keys signed with the old private key stop verifying.
 */
import { generateKeyPair } from "../shared/token.ts";

const { publicJwk, privateJwk } = await generateKeyPair();
console.log("PUBLIC key -> site.config.json, checkout.license_public_key:\n");
console.log(JSON.stringify(publicJwk));
console.log("\nPRIVATE key -> secret LICENSE_PRIVATE_KEY on your host (do not commit, do not share):\n");
console.log(JSON.stringify(privateJwk));
