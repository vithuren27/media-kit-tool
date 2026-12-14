/**
 * Prints the licence id for a Stripe Checkout Session, so you can cancel the
 * licence after a refund (add the id to checkout.revoked_license_ids).
 *
 *   npm run license-id -- cs_live_...
 */
import { licenseIdFor } from "../shared/token.ts";

const sid = process.argv[2] ?? "";
if (!/^cs_(test|live)_[A-Za-z0-9]{8,240}$/.test(sid)) {
  console.error("Usage: npm run license-id -- <Checkout Session id, cs_live_... or cs_test_...>");
  process.exit(1);
}
console.log(await licenseIdFor(sid));
