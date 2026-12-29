# THEOS PC Security Specification & Test Scenarios

## Core Data Invariants

1. **Zero Public PII**: `wtbEnquiries`, `wtsEnquiries`, `serviceRequests`, `productEnquiries`, `listingDrafts`, `dealers`, `marketplaceDeals`, `warranties`, `warrantyClaims`, `inventory`, `transactions`, `certifications`, and `auditLogs` can never be read or listed by unauthenticated users or non-admin users. Financial/workflow collections (`dealers`, `marketplaceDeals`, `transactions`, `warranties`, `warrantyClaims`, `auditLogs`, `admins`) are restricted strictly to Super Admins.
2. **Public Projection Isolation**: Public `products` never store `serialNumber`, `acquisitionCost`, `dealerPhone`, or profit margin fields. Public visits on active listings (`quantity > 0`) may only increment `viewCount` by `+1`. Public `certificateVerifications` allows exact-ID `get` only and omits private notes, customer references, and serial numbers.
3. **Consent, Draft Review & Status Enforcement**: `wtsEnquiries` requires `ownerConfirmed == true` and `inspectionAgreed == true` at creation and never publishes directly to `products` — admins review inside `listingDrafts` before atomic publish. All public intake forms force `status == 'ENQUIRY RECEIVED'` and forbid setting `adminNotes`, `negotiatedPrice`, `diagnosis`, or `repairCost` on create. `productEnquiries` requires the target listing to be active with `quantity > 0`.
4. **Verified Admin RBAC**: Super Admin access requires verified email `mrxsujithop@gmail.com` or an active `/admins/{email}` document with `role == 'super_admin'`. Moderator (`admin`) access requires an active `/admins/{email}` document or default moderator `gunamad2004@gmail.com` (when no overriding `/admins/gunamad2004@gmail.com` doc exists). Users can never self-assign admin roles.
5. **Temporal Integrity & Auditability**: All documents validate `createdAt == request.time` on create and immutable `createdAt` + `updatedAt == request.time` on update. `marketplaceDeals` freeze quote amounts after creation and enforce valid status transitions. `auditLogs` are append-only (`update`/`delete` denied).
6. **Customer Accounts, Seller Profiles & Private Chat (v3)**:
   - `sellerProfiles/{uid}` forbids `list`, allows exact-ID `get` only when `published == true` (or owner/admin), and lets admins only set `published: false` (hide).
   - `accountActivity/{uid}/entries/{entryId}` exposes only safe status/title/ref projections to the owner, created atomically with intake (`refId == entryId`) and updated/deleted alongside the parent enquiry.
   - `marketplaceConversations/{threadId}` allows exact two-participant access only (no public or broad admin read), requires an active seller-linked product + published profile to open, enforces deterministic thread IDs (`productId~buyerUid~sellerUid`), and blocks new messages once `closedBy` is set.
   - `marketplaceConversations/{threadId}/messages/{messageId}` is append-only (`update`/`delete` denied) and atomically updates the thread header via `getAfter`.

## High-Risk Rejected Payloads (Red Team Cases)

1. Unauthenticated `list` on `/wtbEnquiries` -> `PERMISSION_DENIED`.
2. Unauthenticated `list` on `/wtsEnquiries` (serial numbers) -> `PERMISSION_DENIED`.
3. Public `create` on `/wtsEnquiries` with `ownerConfirmed: false` -> `PERMISSION_DENIED`.
4. Public `create` on `/wtsEnquiries` injecting `negotiatedPrice: 100` -> `PERMISSION_DENIED` (shadow field).
5. Public `create` on `/serviceRequests` injecting `status: "COMPLETED"` -> `PERMISSION_DENIED`.
6. Public `create` on `/products` -> `PERMISSION_DENIED`.
7. Spoofed admin email with `email_verified: false` reading `/transactions` -> `PERMISSION_DENIED`.
8. Non-admin `create` on `/admins/{uid}` -> `PERMISSION_DENIED`.
9. Public `create` on `/wtbEnquiries` with `customerName` > 100 chars -> `PERMISSION_DENIED`.
10. Public `create` on `/productEnquiries` referencing non-existent `productId` -> `PERMISSION_DENIED`.
11. Unauthenticated `list` on `/certificateVerifications` -> `PERMISSION_DENIED` (exact-ID `get` only).
12. Admin `delete` or `update` on `/auditLogs/{logId}` -> `PERMISSION_DENIED` (immutable trail).
