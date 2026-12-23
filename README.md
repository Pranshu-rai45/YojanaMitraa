# Yojana Mitra — AI-Powered Government Schemes, Scholarships & Jobs Platform

**Yojana Mitra** is an independent citizen discovery platform built with **React, TypeScript, Vite, Tailwind CSS, Redux Toolkit, Firebase, Express/Cloud Functions, and Google Gemini AI**. It helps Indian citizens discover relevant government schemes, central/state scholarships, PSU recruitments, government jobs, and internships using a **deterministic rule-based eligibility engine** paired with **retrieval-grounded AI explanations**.

> **Independent Platform Notice:** Yojana Mitra is an independent discovery and eligibility-guidance platform. It is **not** affiliated with, endorsed by, or operated by any Government of India or State Government ministry. Always verify final eligibility, deadlines, and circulars on the linked official portals before applying.

---

## 1. Architecture & Project Structure

```text
d:\Yojana_Mitra/
├── client/                     # React + Vite + TypeScript + Tailwind frontend
│   ├── public/                 # robots.txt, sitemap.xml, favicon
│   └── src/
│       ├── assets/             # Preserved Yojana Mitra logos, hero & category SVGs
│       ├── components/         # Navbar, Footer, OpportunityCard, YojanaMitraChatbot, SeoHead
│       ├── config/             # Firebase Web SDK + Emulator + Consent-gated Analytics
│       ├── constants/          # Indian states, branches, qualifications, application statuses
│       ├── hooks/              # Firebase Auth state + Redux hydration hook
│       ├── layouts/            # PublicLayout, DashboardLayout, AdminLayout
│       ├── locales/            # i18next English (en.json) & Hindi (hi.json) translations
│       ├── pages/
│       │   ├── public/         # Home, Catalogs (Schemes/Scholarships/Jobs/PSU/Internships), Details, Eligibility Checker, About, Contact, FAQ, Legal
│       │   ├── auth/           # Login, Register, Forgot Password, Reset Password, Admin Login
│       │   ├── user/           # 5-step Onboarding + Dashboard (Overview, Profile, Recommended, Saved, Applications, Documents, Notifications, AI, Settings)
│       │   └── admin/          # Admin Dashboard (Recharts), Users, Schemes/Scholarships/Jobs CRUD, Imports, Verification Queue, Broadcasts, Logs
│       ├── routes/             # ProtectedRoute + RBAC guards
│       ├── services/           # API client, Catalog, Auth/Firestore user ops, Chatbot, Admin
│       ├── store/              # Redux Toolkit slices (auth, ui, opportunities)
│       └── styles/             # Tailwind + CSS custom properties (Light & Dark themes)
├── server/                     # Provider-independent Express API + Firebase Cloud Functions v2
│   └── src/
│       ├── admin/              # Metrics, user status/roles, CRUD, verification queue, broadcasts, logs
│       ├── auth/               # Session verification endpoint
│       ├── chatbot/            # Retrieval-grounded Gemini AI service + deterministic fallback
│       ├── imports/            # Normalization, duplicate detection, diffing, draft staging
│       ├── middleware/         # Firebase ID token verification, RBAC, App Check, CORS, Helmet, Rate limiting
│       ├── notifications/      # Resend email API + FCM push + deduplication
│       ├── recommendations/    # Eligibility checker & personalized ranking endpoints
│       ├── schemes/            # Catalog router for schemes, scholarships, jobs, categories
│       ├── users/              # Profile CRUD, completion score, applications, data export, account deletion
│       ├── validators/         # Zod request body validation middleware
│       ├── app.ts              # Shared Express app (hosting-provider independent)
│       ├── server.ts           # Standalone Node.js/Express server entrypoint
│       └── index.ts            # Firebase Cloud Functions v2 + Cloud Scheduler triggers
├── shared/                     # Shared TypeScript types, Zod schemas, IST date utils, Eligibility Engine, Demo Fixtures
├── scripts/
│   └── provision-admin.ts      # Secure Firebase Admin SDK custom-claims provisioning CLI
├── templates/imports/          # CSV & JSON import templates for admins
├── tests/                      # Vitest + React Testing Library test suite
├── firestore.rules             # Strict Firestore Security Rules
├── firestore.indexes.json      # Composite indexes
├── storage.rules               # Firebase Storage Rules
├── firebase.json               # Firebase project & Emulator Suite configuration
└── .env.example                # Environment variable placeholders
```

---

## 2. Key Implemented Features

1. **Deterministic Hybrid Eligibility Engine (`shared/eligibility/engine.ts`)**:
   - Evaluates age (with cutoff date & category/PwD relaxation), gender, state/domicile, district, rural/urban residence, annual family income, social category, EWS, disability, minority, farmer status, qualification, branch, marks, GATE, and `AND`/`OR` condition groups.
   - Supports three explicit results: `Appears Eligible`, `Needs Verification`, and `Does Not Meet Listed Criteria`. Missing fields are never assumed eligible.
   - **Final-Year Eligibility Policy**: Explicitly differentiates `final_year_allowed`, `completed_degree_required`, `conditional`, and `eligibility_unclear` with degree-completion cutoff dates—never inferred from degree name alone.
   - Documented, testable deterministic scoring (0–100) across eligibility, interests, qualification/branch, location, deadline proximity, and freshness.
2. **Yojana Mitra AI (`server/src/chatbot/geminiService.ts`)**:
   - Retrieval-grounded (RAG) assistant supporting **English, Hindi, and Hinglish**.
   - Retrieves verified catalog records first, treats retrieved text as untrusted data, calls Gemini server-side with structured JSON output, attaches official portal citations, and falls back to deterministic verified matches when `GEMINI_API_KEY` is absent.
   - Gemini API key is kept strictly on the backend (replaces the insecure client-side keys in the original HTML/JS files).
3. **Authentication, RBAC & Privacy**:
   - Firebase Auth (Email/Password, Google Sign-In, Email Verification, Password Reset, Reauthentication for account deletion).
   - Three roles (`user`, `admin`, `super_admin`) enforced via Firebase Admin custom claims, Express middleware, and `firestore.rules`. Public registration always creates `user`.
   - Never collects Aadhaar numbers or bank details. Optional sensitive onboarding fields can be skipped with clear explanations.
4. **Application Tracking & Notifications**:
   - 12 application statuses, personal notes, reference numbers, interactive document checklists, timeline history, and IST (`Asia/Kolkata`) deadline calculations.
   - Deduplicated in-app notifications, Resend email integration, and FCM push hooks (respecting opt-in preferences and skipping external sends during tests).
5. **Modular Ingestion & Admin Verification Queue**:
   - CSV/JSON normalization, slug/title duplicate detection, field diff comparison, draft staging (`publicationStatus: 'draft'`, `verificationStatus: 'pending'`), and admin approve/reject/correction workflow + sanitized audit logs.

---

## 3. Local Development Setup

### Prerequisites
- **Node.js 22+** and **npm 10+**
- Optional (for local Firebase Emulators): **Firebase CLI** (`npm i -g firebase-tools`) and **Java JDK 17+**

### Step 1: Install Dependencies
```bash
npm install
npm --prefix shared install
npm --prefix server install
npm --prefix client install
```

### Step 2: Configure Environment Variables
Copy `.env.example` values into:
- `client/.env` (only `VITE_*` public client variables — **never** put `GEMINI_API_KEY` or `RESEND_API_KEY` here)
- `server/.env` or root `.env` (server-side `GEMINI_API_KEY`, `RESEND_API_KEY`, `ALLOWED_ORIGINS`, etc.)

### Step 3: Build Shared Core & Run Dev Servers
```bash
npm --prefix shared run build
npm run dev
```
- Frontend runs at `http://localhost:5173`
- Standalone Express API runs at `http://localhost:5001` (health check: `GET http://localhost:5001/api/health`)

### Step 4: (Optional) Run Firebase Emulator Suite
```bash
firebase emulators:start
```
Set `VITE_USE_FIREBASE_EMULATORS=true` in `client/.env` and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`, `FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099` in `server/.env`.

---

## 4. Provisioning the First Admin / Super Admin

Never hardcode admin passwords. Register a user normally through `/register`, verify their email, enable MFA in Firebase Console, and run:

```bash
# Set GOOGLE_APPLICATION_CREDENTIALS=./secrets/firebase-service-account.json (or emulator env vars)
npx tsx scripts/provision-admin.ts --email admin@yourdomain.com --role super_admin
```
The user must sign out and sign back in for the new custom claims (`role`, `admin`, `superAdmin`) to refresh in their ID token.

---

## 5. Deployment Instructions

### A. Frontend Deployment (Vercel)
1. Connect the repository in Vercel with **Root Directory** set to `client` (or build command `npm --prefix shared run build && npm --prefix client run build` and output directory `client/dist`).
2. Add a `vercel.json` SPA rewrite if deploying `client/` directly (`"rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]`).
3. Configure public `VITE_FIREBASE_*` and `VITE_API_BASE_URL` environment variables in Vercel Project Settings.

### B. Backend & Security Rules Deployment (Firebase)
1. Login & select project:
   ```bash
   firebase login
   firebase use --add
   ```
2. Configure server secrets (recommended via Firebase Secret Manager / `.env` for server):
   - `GEMINI_API_KEY`
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL`
   - `ALLOWED_ORIGINS`
3. Deploy rules, indexes, and Cloud Functions:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes,storage:rules,functions
   ```

### C. Alternative Node.js / Express Deployment
Because `server/src/app.ts` isolates Express business logic from Firebase triggers, you can host the backend on any Node.js host (Render, Railway, Cloud Run, VM):
```bash
npm --prefix shared run build && npm --prefix server run build
npm --prefix server run start:express
```

---

## 6. External Services & Billing Considerations

Do **not** enable paid plans automatically without reviewing usage quotas:

| Integration | Purpose | Credential Required | Free Tier / Billing Notes |
| --- | --- | --- | --- |
| **Firebase Auth & Firestore** | Authentication, RBAC, database | `VITE_FIREBASE_*` + Admin SDK | Spark (free) tier covers Auth & Firestore dev quotas; **Blaze (pay-as-you-go)** is required by Firebase to deploy Cloud Functions v2 and Cloud Scheduler. |
| **Firebase App Check** | Bot/API abuse protection | `VITE_FIREBASE_APP_CHECK_SITE_KEY` (reCAPTCHA v3) | Free within reCAPTCHA limits; enforce via `ENABLE_APP_CHECK=true` in production. |
| **Google Gemini API** | Grounded AI chat & summaries | `GEMINI_API_KEY` (Backend only) | Google AI Studio offers a free tier with rate limits; monitor token quotas & set `AI_RATE_LIMIT_MAX_REQUESTS`. |
| **Resend API** | Transactional email alerts | `RESEND_API_KEY` (Backend only) | Free tier supports limited monthly emails; verify sending domain before production use. |
| **Firebase Cloud Messaging** | Web push notifications | `VITE_FIREBASE_VAPID_KEY` | Included free with Firebase. |
| **Open Government Data (data.gov.in)** | Optional authorized datasets | `DATA_GOV_IN_API_KEY` | Free registration on `data.gov.in` subject to dataset API terms. |

---

## 7. Data Import Templates & Fixture Separation

- Admin CSV/JSON templates live in `templates/imports/`:
  - `schemes-template.csv`
  - `scholarships-template.json`
  - `jobs-template.json`
- Development/demonstration fixture records in `shared/fixtures/opportunities.ts` carry `isDemoFixture: true` and are clearly badged in the UI as **Reference Fixture** so they are never confused with live verified production entries.

---

## 8. Testing & Verification

Run the automated Vitest + React Testing Library suite:
```bash
npm test
```
Run full TypeScript + Vite production build:
```bash
npm run build
```
