# THEOS PC Enterprises — First-pass branding and operating guide
Version 1 · 29 December 2026

This is a separate source-code revision of the supplied website export, not a deployment. Existing Firebase configuration, collections, rules, forms, prices, business logic and admin authentication are preserved.

## 1. What changed
- Matched the earlier purple/black logo more closely: signature plum #902BAA, light purple #C783D9, near-black #0D0D12, white #FFFFFF, pale canvas #F7F6FA.
- Rethemed existing buttons, links, navigation, selection/focus styles and the admin interface. Genuine success indicators and the direct WhatsApp shortcut retain green.
- Added the proposed simplified TP logo to the header and favicon, as a reversible first-pass digital brand concept. The raster profile asset is not a final vector print logo.
- Added lightweight once-per-section scroll entrances on the homepage, About, TSPC, marketplace grid, contact and grouped service catalogue. Existing controls and forms are not delayed or hidden. Reduced-motion preference disables these effects.
- Added a subtle purple-lit homepage hero. No animation library or external image requests were added.

## 2. Run and review
In a clean checkout, run:
```sh
npm install --legacy-peer-deps
npm run lint
npm run build
npm run dev
```
The supplied dependency ranges triggered an npm esbuild/Vite peer-resolution conflict without the legacy-peer-deps option. The original dependency declarations and Bun lock are unchanged. Review the local URL printed by the development server, or import the source folder into your existing development workflow. Do not replace production before reviewing the visual changes and testing the existing data connection. Do not re-create the Firebase project or change its configuration when importing the revision.

## 3. Your operator workflow
Open your deployed website's /admin route. Sign in through an already-authorized business Google account.
- Overview: check new leads, service requests, listings, claims, transactions and inspection workload. Use Refresh Data when returning to the dashboard.
- Listings & Inventory → public listings: add a listing with exact model, condition, known defects, real price, ownership source, test status, warranty, location, image(s), and confirmation date. Review the public product card. On sale, change its status to SOLD; use UNAVAILABLE for stock that cannot currently be obtained. Keep the private inventory tab for serial numbers, dealer references and costs.
- Enquiries (WTB/WTS): review Want to Buy, Want to Sell and product enquiries. Each form stores a reference and customer details. Use the WhatsApp follow-up action, then update the enquiry status manually. CSV export is available; handle exports as confidential customer data.
- Services & Catalogue: review service requests, confirm scope before work, update each service status as the job progresses. Update rate catalogue items when authorized.
- Dealers, Finance & Warranty: maintain dealer records, transaction and payment information, warranties and claims. Confirm amounts against your own books.
- TSPC Certificates: document the actual inspection, status and findings; publish the public verification and generate the certificate. Do not claim a manufacturer or government certification.
- Community, Settings & Logs: edit publicly visible contact links, booking availability, channel links, announcements and other existing settings. Review the audit log when investigating changes.

IMPORTANT: do not click Initialize Default Catalog again if live settings, catalog or pricing have already been configured. The implementation merges default values into existing documents and can overwrite customized fields. Use it only for confirmed first-time setup or in a disposable test database.

### Enquiries and WhatsApp
Structured forms (product enquiry, WTB, WTS, service booking) first save a Firestore record, then attempt an optional WhatsApp notification. The customer can also open a prefilled WhatsApp message with the reference number. A person clicking the WhatsApp shortcut directly will not automatically create a website enquiry. WhatsApp chats and replies are not synced into the admin portal.
The optional server notification relay requires valid Meta credentials and a supported hosting setup. It is not proven configured or working for the deployment. Keep the portal as the source of truth; use WhatsApp as the conversation channel. Do not turn the optional relay on before abuse prevention and notification authorization are reviewed.

Daily routine: refresh admin → check new enquiries and service requests → follow up in WhatsApp → record outcome/status → check reservations and availability → publish verified listings or updates.

## 4. Source audit: before a public launch or wider promotion
These are observations from the ZIP, not from a live Firebase rules deployment.
- HIGH: firestore.rules isAdmin() uses admin document existence rather than verifying active == true. The frontend checks active, but server-side rules are what enforce authorization. Review the bootstrap allowlist, enforce active status and role-specific rights server-side, and test with revoked users. Storage rules currently recognize the bootstrap email allowlist only; align authorized staff access deliberately.
- HIGH: public customer intake and bounded upload paths can receive anonymous submissions. The optional server WhatsApp relay accepts client-supplied summaries and references and uses only a per-process IP limiter. Before enabling it or inviting high traffic, validate requests against server-side records, prevent duplicates and abuse, constrain data sent, and verify privacy and quota controls. No changes were made to the security rules in this branding revision.
- HIGH: public community event reads currently return all records, including DRAFT (the rules allow listing and the public query does not filter status). Do not enter private draft details in this collection until publication access is fixed.
- MEDIUM: the admin portal fetches up to 150 records per standard collection in each full refresh (fetchAdminCollection); the marketplace page requests 100 products. Admin counts and revenue snapshot can therefore omit older records. Add paginated, filtered reads and trustworthy aggregate reporting; stop downloading every collection when entering a single module. Add metrics with real date-range and payment reconciliation.
- MEDIUM: current admin updates are primarily fetch-on-load or refresh, not a live inbox. Add scoped real-time listeners for new enquiries and service requests, unread badges, assignee/priority/due date fields, and a follow-up history.
- MEDIUM: site settings and service catalogue fall back to local defaults when some reads fail. Make configuration/data-read failures clear to admins and do not mistake an empty view for verified zero records.
- MEDIUM: public listing documents are readable regardless of status; Sold/Unavailable are not private drafts. Use a separate private draft/publication model if internal unpublished listings are needed. Never put serial numbers, dealer cost, customer details or private notes in a public listing or announcement.
- MEDIUM: default-catalog initialization can overwrite customized values. Make it idempotent and require explicit confirmation or restrict it to empty collections.
- PERFORMANCE: build succeeded with a warning for a large main bundle (about 1.46 MB minified, 432 KB gzip at audit time). Use route-level lazy loading, especially for admin and PDF libraries, as a future optimization.

## 5. Recommended scaling sequence
1. Confirm the live hosting, ownership of Firebase and domain, authorized admin account, existing deployed rules, backup/export procedure, and billing/quota alerts. Keep staging separate from production.
2. Complete the authorization, privacy, abuse prevention and staging test items above before opening the site to broad traffic.
3. Add a proper enquiry work queue (new/unread, owner, next follow-up, history) and dependable, authorized notifications. Keep a business WhatsApp number and reference-based workflow before introducing a larger inbox integration.
4. Implement paginated queries, search, accurate reporting, publication/draft separation and per-role access. Use private inventory as the stock/cost record, rather than treating dealer stock as owned.
5. Track enquiries by source, lead-to-order conversion, service turnaround, stale listings, and repeat customer journeys. Review monthly; add new features only when demand justifies them.

## 6. Verification checklist
- TypeScript check and Vite production build: pass in local dependency setup.
- The local headless browser could not launch because the Chromium binary was unavailable, so responsive visuals, scroll motion and actual button interactions still require manual browser review.
- No live deployment or database writes were performed during this work.
- Test mobile and desktop navigation, all form submissions with authorized staging test data, admin login and refresh, photo uploads where configured, notification behavior, live certificate verification and recent listings. Test a non-admin account, a revoked administrator and public anonymous access against rules in a separate Firebase test setup.
- Verify all live business facts, rates, links and policies before deployment.
