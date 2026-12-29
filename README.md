# THEOS PC Enterprises — Web Platform

Production-oriented hardware marketplace, Want to Buy (WTB) / Want to Sell (WTS) intake platform, PC & console service booking system, TSPC inspection verification portal, and private Admin Operations Dashboard for **THEOS PC Enterprises** (Chennai, Tamil Nadu, India).

---

## Architecture

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide icons, `jsPDF` (client-side TSPC PDF certificates & service reports).
- **Database & Auth:** Firebase Cloud Firestore (`ai-studio-6f991699-80fd-4dde-9d81-f8244bec956e`) + Firebase Google Authentication (popup sign-in).
- **File Uploads:** Firebase Storage (optional; bounded JPG/PNG/WebP uploads ≤ 5 MB) with graceful URL-paste fallback.
- **Backend Relay:** Express server (`server.ts`) providing `/api/health` and an optional `/api/notify/whatsapp` relay for WhatsApp Cloud API so access tokens never touch browser code.

---

## Firestore Public vs. Private Split

- **Public Read (Admin Write, narrow visit-counter increment):** `products` (zero serial numbers or costs), `categories`, `serviceCatalog`, `communityEvents`, `siteSettings/public`, `certificateVerifications` (exact-ID `get` only; sanitized fields).
- **Public Create (Admin Read/Write/Delete):** `productEnquiries`, `wtbEnquiries`, `wtsEnquiries` (mandatory ownership & inspection consent booleans), `serviceRequests`.
- **Admin-Only:** `listingDrafts`, `marketplaceDeals`, `admins`, `inventory` (serials & acquisition cost), `dealers`, `transactions` (gross margin, net profit, royalty, partner share), `warranties`, `warrantyClaims`, `certifications` (internal inspection + serials), `notifications`, `auditLogs` (append-only).

See `firebase-blueprint.json`, `firestore.rules`, `storage.rules`, and `security_spec.md` for full schemas and rules.

---

## First-Time Admin Setup

1. Open `/admin` and click **Sign in with Google**.
2. Verified admin access is enforced by `firestore.rules` using:
   - Verified email match (`email_verified == true`) for `subashcris662000@gmail.com` and `theospcenterprises@gmail.com`, OR
   - An active document in `/admins/{uid}`.
3. Inside **Overview**, click **Initialize Default Catalog** once to populate the 15 hardware categories, exact PC & console service catalogue rates, and editable `siteSettings/public`.
4. To add another technician/admin later, create a document in Firestore under `admins/<their-firebase-uid>` with `{ uid, email, displayName, role, active: true, createdAt }`.

---

## Free-Tier vs. Paid Services

- **Included on Free Tier (Spark / Starter):** Cloud Firestore (daily free read/write caps), Google Sign-In, client-side CSV export, client-side PDF certificate/service report generation, `wa.me` follow-up buttons.
- **May Require Billing / External Setup:**
  - **Firebase Storage:** Newer Firebase projects may require upgrading to the Blaze plan (pay-as-you-go with free monthly quota) to activate the default Storage bucket. Until activated, forms gracefully allow pasting image URLs or submitting without images.
  - **WhatsApp Cloud API:** Requires a Meta Business App + WhatsApp Cloud API credentials configured in server environment variables (`WHATSAPP_CLOUD_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ADMIN_RECIPIENT`). When unset, `/api/notify/whatsapp` truthfully reports fallback mode and customers use the prefilled WhatsApp button.
  - **Custom Domain (`theospc.shop`):** Confirm domain ownership/registrar access first before pointing DNS.

---

## Environment Variables (`.env`)

Copy `.env.example` to `.env` for local or custom hosting:

```
WHATSAPP_CLOUD_ACCESS_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_ADMIN_RECIPIENT=918838022016
WHATSAPP_GRAPH_VERSION=v21.0
```

Never place WhatsApp Cloud API tokens or Admin credentials in `VITE_*` variables.

---

## Deployment & Connecting `theospc.shop`

1. Build the frontend: `npm run build`
2. Run full-stack production server: `npm start` (or publish directly from AI Studio).
3. Deploy Firestore rules (`firestore.rules`) and Storage rules (`storage.rules`) via Firebase CLI:
   ```bash
   firebase deploy --only firestore:rules,storage
   ```
4. To connect `theospc.shop`: verify active ownership at your registrar, add the domain in your hosting console (Firebase Hosting or Cloud Run Custom Domains), add the provided `A`/`AAAA`/`TXT` verification records, and wait for SSL provisioning. Add `theospc.shop` to **Firebase Auth → Settings → Authorized domains** so Google Sign-In works on the live domain.
5. Review and harden `firestore.rules` and `storage.rules`, and have Indian legal counsel review the draft policies on `/terms`, `/warranty`, `/returns`, `/shipping`, `/repair-agreement`, and `/privacy`.

---

## Branding revision
See [OPERATING-GUIDE.md](OPERATING-GUIDE.md) for the visual changes, operator workflow, known scaling/security issues, local validation and pre-deployment checklist.

## Marketplace v2
See [MARKETPLACE-V2-GUIDE.md](MARKETPLACE-V2-GUIDE.md) for the new listing review workflow, view metrics, assurance quote tracker, deployment/testing checklist and future provider-backed payment design.

### Marketplace v3 — customer accounts and chat
See [MARKETPLACE-V3-GUIDE.md](MARKETPLACE-V3-GUIDE.md) for Google sign-in, opt-in seller profile, private activity and messaging, named database rules and composite index deployment, and required staging checks.
