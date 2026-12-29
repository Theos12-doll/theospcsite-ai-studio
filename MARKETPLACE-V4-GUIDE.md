# THEOS PC Marketplace v4 — Trust and reputation

This is an additive revision of v3. Existing buyer/seller accounts, product catalogue, private enquiries, messaging and listing-review workflows remain in place.

## Day-to-day operation

| Feature | Customer workflow | Admin workflow |
|---|---|---|
| Verification | Sign in with Google, create and publish seller profile, request verification in My account. | Open Admin → Verification, Reviews & Reports → Verification. Check public name, city, email/contact and appropriate identity evidence manually; record the outcome and approve or decline. Revoke an approved badge when appropriate. |
| Seller reviews | Signed-in buyer submits a product enquiry; after a completed eligible deal, the buyer gets a review invitation in My account. Submit 1–5 stars plus 10–800 characters once. | In Admin → Deals, complete the actual deal, then grant the review invitation through the completed deal's exact enquiry reference. In Verification, Reviews & Reports → Reviews, review for personal information, abuse and relevance, publish or decline with a response; hide a published review if necessary. Apply the same standards to positive and negative reviews. |
| Reporting | Use Report listing, Report seller or Report conversation; choose a reason and explain the concern; follow status in My account. | Open Verification, Reviews & Reports → Reports. Review reporter-provided details, mark under review and resolve or dismiss with a response. Contact participants if necessary; handle listing restrictions separately. |
| Notifications | Bell in header and dedicated notifications page; select a notice or mark displayed notices read. | Enquiry status, draft conversion/publication, verification decisions, review invitations/moderation, report status updates and marketplace messages generate in-app notices automatically. Check the trust queues regularly. |

**Verification meaning:** THEOS PC manually reviewed the displayed seller identity/contact; this is not a verified government KYC result, TSPC inspection, financial guarantee, buyer protection, or warranty. If identity fields change, the badge no longer matches; request verification again. Do not collect government IDs in the request note. Use a reviewed secure procedure for any separately necessary checks.

**Review eligibility:** one invitation and one submission per product enquiry, tied to an actual completed manual deal and a different seller identity. Guest enquiries and products without a linked seller are not eligible. Buyer submits once; reviews are moderated before publication and are not editable. Buyer/account/deal IDs are not exposed by the public review projection; text itself must be checked for personal data. The profile shows aggregate average and count of published reviews, plus the latest 20. No seeded reviews or ratings.

**Reports:** one private report per reporter/target. Conversation reports require participation; the report supplies the reporter's own written context, not automatic access to chat history. Operators do not receive blanket access to private messages. No automatic bans, financial penalties, refunds or payout changes are triggered.

**Notifications:** latest 100 under each account, with persistent read flags; read by selecting a notice or mark all displayed as read. Message notices link to their conversation; other notices link to My account. No background push, SMS, email or WhatsApp delivery. Older records remain stored; plan archival, pagination and retention as usage grows. Admin trust queues currently return up to 100 records per status; no external admin alerts.

## Google Business reviews — manual, no paid API

Home page shows a separate, animated Google customer review carousel and the supplied direct link, https://share.google/cxe6fHSJsPbxdqIC1. The destination was not independently verified in this workspace; verify your business link before launch. No review records are seeded: if there are no published reviews, only the Google link and heading are visible. No Google Places credentials, API calls, scraping, paid widget or external review subscription is used; ordinary Firebase usage applies.

1. Open your own Google Business Profile (or follow the supplied link and open Reviews).
2. Identify a genuine review. Obtain permission to republish the review and the display name (e.g. first name, initials or approved public alias). Copy the actual rating and original text or an approved faithful excerpt. Do not include private contact details or profile photos.
3. Sign in to the THEOS PC admin portal → Google Customer Reviews → Add review.
4. Enter the approved display name, actual stars, review text, optional individual Google Maps review/share link, excerpt flag and display order. Without an individual link, the card's source link uses the official business link.
5. Confirm permission, select Publish, save. Reviews are stored in Firestore and shown automatically on the homepage. Save as draft if not yet authorised.
6. Edit, reorder, unpublish or delete from the same screen. Changes to quoted content require renewed confirmation in the UI. Periodically check against the original review, and promptly remove content on withdrawal or request.

The carousel auto-scrolls with two or more published reviews, pauses on hover/focus and provides a pause/play control and manual horizontal scrolling when paused or reduced motion is preferred. It shows up to 24 selected published entries from a maximum 100 fetched published records (admin list up to 100). Review cards are labelled as manually curated and attributed to Google, not a complete or live review feed. No aggregate score or review count is implied. Keep marketplace seller ratings separate.

## Firestore and deployment

Rules and fields are defined in firestore.rules and firebase-blueprint.json. Deploy with existing named Firebase database configuration from v3; do not accidentally deploy to another database. New single-field filters and per-seller aggregate queries use built-in indexes, assuming default single-field indexing remains enabled. Keep v3 composite indexes. Back up existing production data, retain existing listing IDs, test on staging using correct rules/indexes, then deploy server and frontend. Do not deploy live secrets or override legitimate existing data.

Private collections: sellerVerifications, reviewEntitlements, reviewPublicationKeys, marketplaceReviewSubmissions, marketplaceReports, marketplaceNotices/{uid}/items. Public exact-ID badge projection: sellerTrust; public moderated reviews: sellerReviews/{sellerUid}/items. Business reviews are stored under businessReviews; admins read and manage all records and the public can read only published records.

## Acceptance checks before production

Use a separate staging Firebase database with a guest, buyer, seller, unrelated user and authorised admin. Test service calls and direct SDK requests, not only the buttons.

- A seller can request verification only for their own published profile; others cannot read request email or note, change its status, or assign a badge. Admin verifies only a matching pending profile. Public badge vanishes when identity changes or verification is revoked.
- Verified labels never imply product inspection. Unapproved/hidden profile cannot gain the public approved badge.
- Only completed deals with a signed-in product enquiry, actual seller linkage and distinct parties qualify. Duplicate invitations, self reviews, guest reviews, and unauthorised grants fail. Buyers cannot submit for others, modify a submitted review or publish public records. An authorised admin publishes the exact moderated submission, without buyer identity; declined and hidden reviews are not counted.
- Report creation requires verified identity, valid listing/seller/thread target, and participation for chat reports. Duplicate and unauthorised reports fail. Non-reporters cannot read reports or decide outcomes; admin responses are visible to the reporter.
- Send a valid message; recipient receives one notice, sender does not. Attempt forged recipient, thread, message, arbitrary title, other user's read update, notice deletion, or unrelated direct creation; all fail. Only a recipient can mark their corresponding read flag true. Existing chat privacy/close behavior remains intact.
- Confirm product enquiry/draft/publication status transitions and recipient notices after admin decisions. Guest forms still work.
- With no published or only draft Google reviews, homepage shows the direct link and no invented cards or rating. Admin saves a valid draft and publishes only with permission confirmed; public listing queries are constrained to published records. Non-admin direct writes or draft reads fail. Verify editing, unpublishing/deleting, original source links, attribution, animation, pause and reduced-motion layout.
- Check small-screen header, account, products, seller profile, notices and admin trust at mobile and desktop widths.

Local TypeScript checks, production bundle and unit tests are provided. Firestore rules have not been compiled or exercised against a Firebase emulator in this workspace; staging validation is required. Production auth/database are not tested. Review privacy/legal notices with a qualified local adviser and plan abuse controls, retention, deletion/support and cost monitoring before widespread launch.
