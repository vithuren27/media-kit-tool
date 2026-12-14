/**
 * Cloudflare Pages Function adapter for GET /api/license.
 * Set STRIPE_SECRET_KEY and LICENSE_PRIVATE_KEY as encrypted secrets, and
 * STRIPE_PRICE_SINGLE / STRIPE_PRICE_FIVE_PACK as variables, in the Pages project.
 */
import { handleLicenseRequest, type LicenseEnv } from "../../server/license.ts";

export const onRequestGet = (context: { request: Request; env: LicenseEnv }): Promise<Response> =>
  handleLicenseRequest(context.request, context.env);
