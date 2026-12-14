# Setting up checkout

The app sells contract credits: **Single contract, USD $19, 1 credit** and **Five-pack, USD $49, 5 credits**. One credit unlocks the final PDF of one contract package (one document type between one creator and one brand or collaborator). Previews, watermarked drafts, invoices and the rate card stay free.

Checkout is **off** until every required setting in `site.config.json` is filled in. While it is off, every complete contract downloads unwatermarked, which suits development and self-hosting. `npm run build` lists what is still missing.

## How it works

1. In the app, the buyer ticks the Terms and Privacy checkbox and clicks **Buy**. That opens your Stripe Payment Link, a page hosted by Stripe.
2. After payment, Stripe redirects to `https://<your-site>/api/license?session_id={CHECKOUT_SESSION_ID}`.
3. The licence function (`functions/api/license.ts`, which calls `server/license.ts`) works through these steps:
   - it looks up the Checkout Session with Stripe;
   - it checks the session is complete and paid;
   - it maps the price ids to credits;
   - it signs a licence key with your private key;
   - it redirects to `/#license=<key>`.
4. The app checks the key against the public key in `site.config.json` and adds the credits to the browser's wallet. Browsers never send the part of an address after `#` to a server.

The function stores nothing and logs nothing itself. The licence id is a hash of the Checkout Session id, so opening the success link twice never doubles the credits. A licence key holds the licence id, product, credit count, date and test/live mode. It holds no name, email or deal data.

## 1. Generate the signing keys

```bash
npm run keys
```

- Copy the **public** key (one line of JSON) into `checkout.license_public_key` in `site.config.json`. It is safe to commit.
- Keep the **private** key only in your password manager and your host's secret store. Never commit it, email it or paste it into a chat.
- Use a separate key pair for test deployments, so a test licence never works on the live site.

## 2. Create the products and Payment Links in Stripe

1. Create two products, each with a one-time price: **Single contract** at USD 19.00 and **Five-pack** at USD 49.00. Note each price id (`price_…`).
2. Create a Payment Link for each price.
   - **After payment:** don't show Stripe's confirmation page. Redirect to `https://<your-site>/api/license?session_id={CHECKOUT_SESSION_ID}`, typed exactly like that, braces included.
   - **Terms of service:** turn on "require customers to accept your terms of service". This needs your Terms URL in Stripe's public business details.
   - **Quantity:** optional. If buyers can change the quantity, each unit adds its credits.
   - **Tax:** if you must collect sales tax, turn on Stripe Tax or add tax rates. See "Before you go live" below.
3. Copy each link (`https://buy.stripe.com/…`) into `checkout.products.single.url` and `checkout.products.five_pack.url`. The prices and labels in `site.config.json` must match Stripe's.
4. In Stripe's settings:
   - Fill in your public business details: legal name, support email and phone, address, and links to `/terms.html` and `/privacy.html`.
   - Turn on email receipts for successful payments.

## 3. Create a restricted API key

In the Stripe Dashboard, go to Developers → API keys and create a **restricted key** with **Checkout Sessions: Read**. The function only reads sessions. If buyers come back with `license-error=stripe_error`, check the key's permissions in Stripe's request logs.

## 4. Deploy on Cloudflare Pages

- **Build:** command `npm run build`, output directory `dist`, Node 22.18 or later.
- **Function:** the `functions/` folder is deployed automatically, which gives the `/api/license` route.
- **Settings → Variables and Secrets:**

| Name | Type | Value |
|---|---|---|
| `STRIPE_SECRET_KEY` | Secret | The restricted key from step 3 |
| `LICENSE_PRIVATE_KEY` | Secret | The private key from step 1, as one line of JSON |
| `STRIPE_PRICE_SINGLE` | Text | The Single contract price id |
| `STRIPE_PRICE_FIVE_PACK` | Text | The Five-pack price id |

`public/_headers` adds security headers to every page, including `frame-ancestors 'none'`, which a meta tag can't set.

`server/license.ts` only uses web-standard `Request`, `Response`, `fetch` and `crypto`. To host somewhere else, such as Netlify or Vercel Edge, write a two-line adapter like `functions/api/license.ts`.

## 5. Fill in `site.config.json`

| Setting | Required for checkout | Notes |
|---|---|---|
| `site_url` | Yes | For example `https://contracts.example.com`. No trailing slash. |
| `operator.legal_name`, `address`, `email`, `phone` | Yes | Shown in the buy dialog and the legal pages. Consumer law expects them before purchase. |
| `operator.trade_name` | No | The app's name in the header, title and legal pages. |
| `operator.privacy_officer` | No | Name or title of the person responsible for privacy. If blank, "Privacy Officer, <legal name>" is used. |
| `operator.governing_province` | No | Governing law of the Terms. Defaults to Ontario. |
| `hosting.provider`, `hosting.email_provider` | No | Named in the Privacy Policy. |
| `checkout.products.*.url`, `price` | Yes | From step 2. |
| `checkout.currency` | No | `USD` by default. It is always shown next to prices. |
| `checkout.license_public_key` | Yes | From step 1. |
| `checkout.revoked_license_ids` | No | Licence ids to cancel (refunds, leaked keys). |
| `legal.terms_effective_date`, `legal.privacy_effective_date` | Yes | Written as you want them shown, for example `January 15, 2027`. |
| `legal.refund_days` | No | 14 by default. Stated in the buy dialog and the Terms. |
| `legal.reviewed_by_lawyer` | No | While `false`, the legal pages carry a "Draft pending legal review" banner and the build warns. |

## 6. Test in Stripe test mode

Use a preview deployment set up with all of the following:

- a test-mode restricted key;
- test prices and test Payment Links;
- a separate key pair.

Check each of these:

- Buying with card `4242 4242 4242 4242` brings you back with "credits added", and the header shows the credits.
- Opening the same success link again says the licence is already in this browser.
- A complete contract asks before using a credit. Re-downloading it doesn't use another.
- With no credits left, the buy dialog offers a watermarked sample.
- An unpaid or made-up session id returns to the app with an error banner.

Test licences are labelled "test" in the Licences dialog.

## Support tasks

- **Lost key.** Find the Checkout Session id (`cs_live_…`) in Stripe and send the buyer `https://<your-site>/api/license?session_id=<id>`. Opening it re-issues the same licence: same id, same credits. Buyers can also restore their own **Download backup** file.
- **Refund.** Refund in Stripe, then run the command below. Add the printed id to `checkout.revoked_license_ids` and redeploy.

```bash
npm run license-id -- cs_live_...
```

- **Complimentary or replacement credits.** Keep the private key in a file outside the repository, then run the command below. It prints a key, and a link when `site_url` is set.

```bash
npm run issue-license -- --credits 5 --sku comp --key-file /path/outside/repo/license-private-key.json
```

## What the honour system does not stop

Credits are counted in the buyer's browser. Someone who clears their storage and enters the key again gets the credits back. Someone who shares a key lets others use it. A technical user could also bypass the check in the browser's developer tools.

The Terms forbid all of this. Closing these gaps would need a server-side ledger, which means storing deal data or device identifiers, and the app's privacy design avoids that. If a key is posted publicly, revoke it.

## Before you go live

- Have a lawyer review the Terms of Use, the Privacy Policy and the contract templates. Then set `legal.reviewed_by_lawyer` to `true`.
- **Ontario internet agreements:** check the disclosure before purchase, the chance to accept or decline and correct errors, and delivery of a copy of the agreement within 15 days. Confirm that the Stripe receipt, together with your Terms, meets these rules, or send a copy yourself. Also confirm which Ontario consumer protection statute is in force.
- **Quebec:** check the distance-contract rules and whether the Terms and checkout must be offered in French first. Don't sell to Quebec consumers until this is settled.
- **Sales tax on your own sales:**
  - GST/HST registration once you pass the small-supplier threshold;
  - QST for Quebec buyers;
  - US state rules on digital products;
  - whether to use Stripe Tax or a merchant-of-record service instead.

  Ask an accountant.
- **Privacy:** do the Quebec transfer assessment for Stripe, Cloudflare and your email provider, and name your privacy officer. Keep the Privacy Policy true: update it before adding analytics, a mailing list or error reporting.
