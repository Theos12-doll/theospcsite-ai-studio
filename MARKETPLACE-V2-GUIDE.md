# THEOS PC — Marketplace v2
**Proposed branch: `chatgpt-marketplace-v2`** • built on ChatGPT branding v1 (not a fetch of your latest AI Studio branch).

## What is implemented
- Click any home or Buy Hardware product card to open its unique detail page. Visible View details action, real recorded detail-page views, most-viewed sort, condition detail, quantity where known, listing date and shareable URL.
- Listing view counts increment atomically; once per browser tab session per active listing. No fabricated historic traffic, no unique-person claims, and no client-side logging of identity. Legacy listings start at zero until viewed. A failed write is not counted locally. Because public clients can repeatedly increment, treat the number as an approximate pilot metric, not verified visitors or guaranteed demand.
- Sell form: free submission, condition, notes, photos, optional request for physical assurance. The buyer can request assurance from the product enquiry form too.
- Private publication queue: an admin converts a seller enquiry to a private draft, reviews/sanitizes customer data and photos, and approves publication. Public listings are not synonymous with inspected or warranted stock.
- Admin → Marketplace Deals: create a private quote, enter an agreed fee (no fixed rate imposed), additional services and shipping; compute buyer total and seller net. Record acceptance, inspection, dispatch, tracking, delivery confirmation, packing/unboxing evidence received, dispute notes and completion/cancellation. This does NOT collect payment, send money, process refunds, bind customers to a quote, or provide escrow.
- Public /marketplace-guide explains the current operating workflow and optional assurance, recommends packing and unboxing evidence, and explicitly says payment protection is not active.

## Daily operations
1. Open /admin → Enquiries (WTB/WTS) → WTS. Review the seller's product, contact them and confirm permission, condition and price.
2. Click Create Private Draft. The seller contact, invoice, serial and notes stay in their private enquiry. Go to Listings & Inventory → Review Drafts → Review & edit.
3. Review exact name, condition grade, actual quantity, location, price, description, all images (crop or replace sensitive photos before approving), included items, known issues, physical inspection and warranty terms. Do not enter serials, invoice details, contact information or internal costs in the public description. Tick the review checkbox and Approve & Publish. It now appears on Buy Hardware and may appear on Home.
4. To post THEOS PC-owned hardware directly: Listings & Inventory → Public Listings → New Listing. Add the product photos, status, price, description, confirmed condition and real warranty scope. Sold, unavailable and zero-stock items are omitted from the public browsing array and blocked from new product enquiries.
5. Check Listing Enquiries in /admin or use the configured WhatsApp follow-up flow. For an interested buyer, create a Marketplace Deal with the reference, quote, and agreed fee. The optional assurance service is quoted separately. Share the agreed terms manually and mark acceptance after both parties confirm.
6. If physical assurance is chosen, receive and test the product, record the inspection result, document packing, ship and enter tracking. If Standard, seller ships and supplies evidence. Do not mark tested/warranted unless actually established.
7. Mark delivery using real courier/buyer confirmation, not dispatch date. Record a concern as DISPUTED, gather both accounts and available evidence, document an agreed resolution. Update status only when confirmed; record completed financial transactions separately in the existing Finance ledger. This tracker never initiates a payment.
8. In the old version, WTS "drafts" were actually in the public products collection. Review old UNAVAILABLE rows; use Move to draft only for records that were genuinely meant to remain private. This transaction removes their public product document; it does not revoke previously distributed image download URLs. Review/revoke access to sensitive images separately if necessary. Existing direct public records are not migrated automatically.

## Data storage
- wtsEnquiries: private submission and support preference.
- listingDrafts: private editable-at-review queue (draft form changes are saved when publishing; cancelling discards unsaved edits).
- products: public sanitized approved listing; stock and view count.
- productEnquiries: private enquiries and optional buyer request prefixed in message.
- marketplaceDeals: private manual quote and progress tracker.
- existing inventory, transactions, warranties and certificates remain separate.
- Storage: existing folders and limits remain unchanged. Seller image token URLs may be accessible to anyone holding the URL; never publish sensitive images. Review Storage access and billing separately.

## Pricing assumptions FOR REVIEW
Listing price = zero. This version uses manually agreed **seller-paid success fee** as a percentage of item price, due only upon completed deal; **buyer pays** separately agreed assurance/shipping in the quote. You have not approved a fixed percentage, charge allocation, warranty length, tax treatment, inspection-failure charge or payment handling. The quote calculator leaves fee blank until entered, handles 0%, and does not process cash. Example only: item ₹25,000, 2% fee, assurance ₹750, shipping ₹350 → buyer ₹26,100, seller ₹24,500, platform success fee ₹500, separately quoted assurance and freight ₹1,100. Costs, taxes, refunds and gateway charges are not deducted by this calculator.

## Payment protection + dispute roadmap (NOT activated)
Reference: RigMart's public marketplace and escrow page (https://rigmart.in/policies/escrow), observed 29 Dec 2026. Its listing cards show visits; details display gallery, condition, stock, city, date, contact and description. Its policy describes buyer-funded payment protection, 1% service fee, 4-day issue window after confirmed delivery, packing/unboxing evidence, manual admin decisions and payout/refund/split outcomes.

Adapt the workflow, not RigMart's policy wording or brand:
- Seller profiles and ratings from verified completed transactions; sign-in and private buyer-seller chat with final quote snapshots. No public phone/address.
- User acceptance of immutable quote, terms version and price/fees, seller onboarding/KYC as required by provider.
- Evaluate Razorpay Route or another suitable authorized marketplace/payment partner. Obtain written provider confirmation and counsel/CA review on funds flow, permitted settlement holds, timelines, KYC, tax, consumer protection and warranty obligations. See RBI Payment Aggregators Directions 2025 announcement: https://www.rbi.org.in/Scripts/BS_PressReleaseDisplay.aspx?prid=61218 and Razorpay Route API: https://razorpay.com/docs/api/payments/route. Do not collect customers' money into a personal/business account and call it escrow.
- Provider-confirmed payment via authenticated server and signed webhook, idempotency/deduplication, and ledger reconciliation. No secret keys in frontend.
- Document actual delivery, offer a proposed 4-day report window and 3-day evidence-submission goal only after policy/legal/provider review. Do not start issue countdown at shipment. Specify late delivery, pickup, damaged packaging and chargeback handling.
- Continuous packing/unboxing video recommended, ideally 1080p where practical. Use private authenticated evidence upload with limits and retention, access restricted to parties/reviewer. Allow alternative credible proof; never automatically deny valid complaints or forfeit funds just because footage is missing.
- Dispute freezes eligible settlement via approved provider controls; admin views both submissions; record decision/reason, refund/compensation acceptance, separate payout/refund references and relevant deadlines. No anonymous uploads of dispute videos or automatic payment release.
- Build staff dispute and case-management roles, notification reliability, delivery-verification and evidence policy, COD/local pickup and returns/warranty exceptions. No automatic payout until these and the provider architecture are verified.

## Deploy safely into Google AI Studio
- This is a separate revision of the prior branding source, NOT the current live branch. Review diffs and merge the changes into a fresh AI Studio/GitHub branch. Preserve any newer changes from AI Studio, live database config, brand assets, deployment secrets and environment.
- Import the changed components and matching firestore.rules and firebase-blueprint.json together. Do not overwrite the existing Firebase project config or re-initialize production data.
- Review the new rules before production; deploy to staging using the named database configured in firebase-applet-config.json, not the default database. Admin page now reads both new private collections, so rules must be deployed before testing the new app. Real Storage and authentication require their existing setup.
- Run the staging test matrix in security_spec.md. Test anon/admin read permissions, increment attacks, repeat visits, draft publication and conversion rollback, old unavailable rows, quote amount/status integrity, 0 stock, and actual photo access. Check desktop/mobile, actual Google login, notifications and all policy links.
- Open the app and verify actual live product content before launch. No production database or payment operation was performed during this revision.
- Local tests: npm run lint; npm run build; node --import tsx --test tests/dealQuote.test.ts. All passed in this workspace. No Firestore emulator/production end-to-end deployment test was run. Build inherited bundle-size/native config warnings; marketplace search still loads a bounded number of rows, and view counters aren't bot-proof. Plan pagination/server search, verified seller accounts, App Check/rate limiting and data-retention controls before scaling.
