# THEOS PC — Marketplace v3: Accounts, Seller Profiles & Messaging

This is an additive revision of `chatgpt-marketplace-v2`. Preserve existing Google AI Studio modifications, brand assets, Firebase configuration, admin tools, product/inspection flow and existing Firestore records. Do not merge over a newer version blindly.

## What's new
- One verified Google login for buying and selling; no separate role registrations or passwords.
- `/account`: private account dashboard, three kinds of enquiry activity, active published linked listings, optional public seller profile editor.
- `/seller/{uid}`: optional alias, city, self-described bio and active listings; public if explicitly published. No private contact, Google identity, verification badge, ratings or business assurance.
- `/messages` and `/messages/{threadId}`: two-participant real-time, listing-specific text messaging, send, timestamps, historical message paging, terminal close. Latest 100 conversations shown. Existing chats remain available after the listing is sold or seller profile is hidden.
- Listing pages offer chat and seller profile when consented linkage exists. Existing seller submissions and inventory still use THEOS PC's enquiry/WhatsApp process. Seller submissions remain private and reviewed before publishing. No account is required to submit a guest enquiry.
- Admin enquiries show linked seller consent and private status changes reflect in the user's account. Admin does not automatically see private chats. Private disputes remain managed through contact/support.

## Apply in Google AI Studio
1. Use the latest v2-compatible app; apply the v3 changes as a merge rather than replacing your current config. Include all new files, not just JSX. Keep the existing named Firebase database in `firebase-applet-config.json`.
2. Check that Google Auth provider is enabled in the existing Firebase project, and that your deployed website origin is an authorized domain. Existing admin Google login uses the same provider.
3. In Firebase/AI Studio publish the updated **firestore.rules** to the named applet database from the app config (not the default database). Do not overwrite rules with open test-mode rules. Review and run staging acceptance checks from `security_spec.md` first; if AI Studio deploys rules itself, verify they match the v3 source.
4. Create the composite index described in **firestore.indexes.json** in that same database: collection `marketplaceConversations`, Collection scope, `participantUids` Array contains, `lastMessageAt` Descending. Wait until index is enabled. If your project already has additional indexes, preserve them.
5. Run `npm run lint`, `npm run build`, and `node --import tsx --test tests/*.test.ts`. Use the two-account end-to-end check below before going live.

## Seller workflow
1. Log in with Google and open My account.
2. Choose a public alias, city, bio; enable Make my profile public and save.
3. Open Sell Hardware. Complete listing info/photos, tick the explicit profile link consent and submit. Submissions remain private until THEOS PC approval.
4. THEOS PC Admin → Enquiries → WTS → Convert to draft → Listings & Inventory → Review Drafts → Publish. Review description, images, contact/serial exclusions, price, condition, inspection status. Public listing now links to the seller profile, and new messages can arrive.
5. Seller sees incoming discussions in Messages and status in My account. A seller can hide the profile, which stops new conversations even if existing products remain visible on the marketplace. Existing threads and historical product association persist.

## Buyer workflow
1. Browse Buy Hardware. Sign in if you want to track enquiries or message a participating seller.
2. Open an active seller-linked product, view its details and seller profile, click Message seller.
3. Send a message in the listing conversation. Sellers can reply from their own account inbox. Use the associated product link to confirm current price/condition.
4. For THEOS PC's managed transaction or extensive assurance, submit a listing enquiry or request a quote. The success fee and any inspection/shipping/warranty quote remain agreed separately. No automatic payment, escrow, online checkout or payout is added here.
5. Close a conversation when finished. Support requests can be sent through Contact us; chat closure does not delete conversation evidence.

## Collections and access
| Firestore collection | Holds | Access |
| --- | --- | --- |
| sellerProfiles/{uid} | Chosen public alias, city, bio, visibility | owner writes; published exact-ID reads; admin may review/temporarily hide |
| accountActivity/{uid}/entries/{refId} | Safe status + reference, title, optional listing ID | owner reads; admin updates; initial owner create atomically with intake |
| products/{id} | Approved public listing, optional opaque sellerUid | public read; reviewed admin writes |
| productEnquiries, wtbEnquiries, wtsEnquiries | Private intake incl. contact details; optional ownerUid; WTS optional sellerUid | admin read; valid public create including controlled account linkage |
| marketplaceConversations/{threadId} | Immutable listing and participants, last activity, closure | only verified participant write; only participant read |
| marketplaceConversations/{threadId}/messages/{messageId} | text, sender UID, server timestamp | only participants; append-only; cannot send after closure |

The existing Firebase Auth account, not a new public users collection, identifies signed-in users. New collections are created on first valid write. Do not manually bulk-copy private enquiries into public profiles. Old records are not automatically claimed or assigned, including prior guest submissions.

## Two-account QA before enabling customers
- Guest can browse and submit existing enquiries; no private activity or messages.
- Seller A signs in, creates a hidden profile, confirms guest can't open it, publishes it, submits a product with consent. Admin reviews/publishes. Verify one public listing and accurate seller info.
- Buyer B signs in, opens listing, creates a thread and sends. Seller A receives and replies in a separate session. Reload both: history and timestamps persist. Repeat opening same listing: same thread, no duplicate. Send more than 50 messages and load older.
- User C and guest cannot read A–B thread/message or private activity even with exact URLs. Verify attempts to forge participants/sender UID, alter price, modify message, recreate closed chat fail at rules level. A cannot chat with their own listing.
- Hide seller profile, try creating new thread from B/C; hidden profile must not expose alias/bio. Mark product SOLD; new chats blocked. Close existing thread and verify both retain history but cannot send.
- Verify statuses for BUY, WTB, WTS update from admin as expected without exposing internal notes. Delete a staging intake and confirm linked activity is removed.
- Admin functionality, legacy links, enquiry notification relay, fee and assurance flows continue to work.

## Explicit limits / next phase
- UI and TypeScript build checked locally, and unit tests exercise pure validation. Firebase Emulator and a live production two-account test were unavailable; **do not treat the permissions as verified until staging tests pass.**
- Plain-text chat only. No attachments, unread/read receipts, push/email notifications, ratings, seller KYC / verification, abuse report queue, account deletion tooling or automated rate limiting.
- For a public-scale marketplace, add App Check, server-side rate limits, moderation/reporting, notifications, audit-approved customer data deletion/retention and clarify privacy/terms before onboarding at scale. A seller can change their alias or republish a hidden profile; permanent suspensions require a separate admin-controlled enforcement model.
- The existing Storage setup must still be enabled/tested for photo uploads. Existing listing counter is an approximate visit count, not a unique-user count.
