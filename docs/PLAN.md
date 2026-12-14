# Alpna Fruit: where we are and where to go

Written 14 Dec 2026. Three parts: what exists today, the architecture I recommend, and what I need from you.

---

## 1. Where you are today

### What exists

| Part | What it is | Where it lives | Status |
|---|---|---|---|
| **Billing app (POS)** | The Android app used at the counter: bills, stock, credit book, orders | Repo `darshanrachchh-creator/alpna-fruit-pos` (builds the APK) | Live. Not touched by any of this work. |
| **Customer shop** | Web app (React) where customers browse, sign in with phone + PIN, and order for delivery or pickup | Repo `darshanrachchh-creator/Alpna-shop-`, file `index.html` (source in `src/`) | Built and tested. Not online yet. |
| **Shop backend ("Shop" button in the POS)** | Admin-only screens: Orders, Customers, Sell (reorder, groups, offers, invites, left carts, bulk leads), Wholesale (chitthi on credit, PDFs, reminders), Insights, Prices | A copy of the POS in `pos/index.html`, between `ALPNA ONLINE SHOP CONTROL` and `END ONLINE SHOP CONTROL` | Built and tested. Not yet copied into the live POS. |
| **Database and login** | Firebase: Firestore database plus Firebase Authentication, in a **separate** Firebase project from billing | `firestore.rules` (security rules) and the config in `src/template.html` | Designed and tested on a simulated Firebase. **No real project connected yet** (`SHOP_FIREBASE_CONFIG = null` means preview mode). |

### Tech used today

- **Frontend:** React 19, bundled by esbuild into one self-contained HTML file. Pictures are built in, so it loads fast and needs no server.
- **Backend:** no server of our own ("serverless"). The browser talks straight to Firebase. Firestore security rules decide who can read and write what. Customers see only their own data; costs, wholesale rates and notes are owner-only.
- **Hosting plan:** GitHub Pages (free).
- **Messages:** WhatsApp `wa.me` links that you send by hand. Free, no SMS.
- **Cost today:** ₹0 (Firebase free plan, GitHub Pages).

### GitHub status

- GitHub is connected. This session can read and write `darshanrachchh-creator/Alpna-shop-`.
- `main` holds only the first shop version. All later work (sales features, bulk board, new design, wholesale) is on branch **`claude/happy-curie-halm6i`** and is **not merged into `main` yet**.
- The latest changes are written but **not tested or committed** yet:
  - "Make wholesale" on any customer
  - wholesale rate per fruit in Prices
  - Auto show/hide by stock
- GitHub Pages is not switched on yet (repo Settings → Pages).
- POS update ready (14 Dec): branch `claude/happy-curie-halm6i` in `alpna-fruit-pos` adds the shop control block (billing code unchanged, full tests pass) and a test APK was built from it. Its `main` is untouched: merging into `main` rebuilds the live APK, so that only happens when you say so.

### Before the shop can go live

1. Create the shop Firebase project and paste its config into `src/template.html`.
2. Create your owner login in Firebase Authentication. Put its UID in `firestore.rules` and publish the rules.
3. Merge the branch, build, and switch on GitHub Pages (or Firebase Hosting).
4. Copy the shop control block into the POS repo as one planned update, then build and test the APK.
5. Put your shop link in Settings.

That is about one day of work. Everything else in this document is for after launch.

---

## 2. Recommended architecture

### 2.1 My main advice: don't build clusters yet

"Multiple clusters" (Kubernetes, several servers in different regions) solves problems you don't have yet: millions of users, many teams, strict uptime contracts. For one fruit shop, or even 10 branches, it would:

- cost ₹15,000–50,000+ a month from day one, against about ₹0 now;
- need someone to look after servers, updates and security patches;
- slow down every new feature.

Firestore is already copied across several machines by Google and scales on its own. You get the reliability of "multiple clusters" without running them.

**Recommendation:** stay serverless and add a small set of **cloud functions** only where the browser can't be trusted. Those places are payments, delivery partners and secrets.

### 2.2 Target picture

```
 Customers (web app / installable app)        You + staff (POS APK, admin block)
            │                                          │
            ▼                                          ▼
   ┌──────────────────────── Firebase (shop project) ───────────────────────┐
   │  Auth (customers, owner)   Firestore (products, orders, customers,      │
   │                            wholesale, private/*)   Hosting / Storage    │
   └───────────────┬────────────────────────────────────────────────────────┘
                   │ triggers / HTTPS
                   ▼
        Cloud Functions (small Node.js server code, runs only when called)
          • payments: create Razorpay order, verify payment webhook
          • delivery: get quote, book rider, receive status webhooks
          • scheduled: nightly backup, daily reminders
          • secrets read from Secret Manager (never in the app or GitHub)
                   │
                   ▼
     Razorpay · Rapido / Uber Direct / Porter · WhatsApp Business API (later)
```

### 2.3 Each part, and the choice I'd make

| Area | Recommendation | Why | Alternatives |
|---|---|---|---|
| **Customer app** | Keep the React web app and make it an installable **PWA** (home-screen icon, works offline). Later, if you want the Play Store and push notifications, wrap the same React code with **Capacitor**, or rebuild in **React Native (Expo)**. | One codebase. No Play Store review for every change. Works on iPhone too. | Flutter (a full rewrite, not worth it now) |
| **Server code** | **Firebase Cloud Functions (Node.js / TypeScript)** | Sits next to your data, needs no servers, Node.js as you suggested. You pay only per use, so it's close to free at your volume. | AWS Lambda + API Gateway (works, but it's a second cloud to manage) |
| **Database** | **Firestore** (already designed) | Live updates (orders appear in the POS instantly), offline support, rules already written | Postgres (Supabase, AWS RDS) if you later need heavy reports. Export to BigQuery is easier. |
| **Login** | **Keep Firebase Auth.** Optionally add **SMS OTP** later instead of the PIN. | Already built in. Free for the current phone + PIN method. | Auth0 (good, but costly per user and overkill for a shop); Clerk; Supabase Auth |
| **Secrets** | **Google Secret Manager**, used by Cloud Functions | Same place as the code that uses them. Nothing stored in GitHub or in the app. | AWS Secrets Manager. Only worth it if you move your server code to AWS. |
| **Payments** | **Razorpay** | Built for India: UPI, cards, netbanking, wallets, settlement in INR, easy GST invoices | Stripe. Check its current rules for Indian businesses before choosing it; it has restricted onboarding for Indian accounts in the past. Cashfree and PhonePe PG are also good. |
| **Delivery** | One **"delivery adapter"** in Cloud Functions with the same four actions for every partner: *quote, book, track, cancel*. Rapido, Uber or others plug in behind it. | You can switch partners, or use two, without touching the app. | — |
| **Hosting** | **Firebase Hosting** (free tier, custom domain, HTTPS) or GitHub Pages | Firebase Hosting fits better once functions exist | AWS Amplify, Vercel, Netlify |
| **Code and CI** | GitHub, plus **GitHub Actions**: run the tests on every push, deploy automatically when `main` changes | Nothing reaches customers without passing the tests | — |
| **Environments** | Two Firebase projects: **staging** (testing) and **production** (real customers) | Try changes on fake data first | — |

### 2.4 AWS or Google: pick one

You mentioned AWS for secrets. That works, but splitting across two clouds means two bills, two logins and two security setups, and the data (Firestore) is on Google. **My suggestion: run everything on Firebase/Google Cloud** (functions + Secret Manager). Use AWS only if you already have credits or a team that knows it well. In that case put the functions on AWS Lambda, keep secrets in AWS Secrets Manager, and let Lambda reach Firestore with a service account.

### 2.5 Payments (Razorpay), how it would work

1. The customer taps **Pay** → a Cloud Function creates a Razorpay order for the amount the **server** worked out. The price the browser sends is never trusted.
2. The Razorpay checkout opens (UPI / card).
3. Razorpay calls our **webhook**. The function checks the signature with the secret key and marks the order `paid` in Firestore.
4. The POS sees the order as paid, and it is checked out as GPAY/ONLINE in the billing app.
5. Refunds for cancelled orders go through the same function.

Needs:
- Firebase **Blaze** plan. It is pay-as-you-go but keeps the free quota. Set a budget alert of, say, ₹500.
- A Razorpay account with KYC done.
- Razorpay charges about 2% per payment. Check their current pricing page.

### 2.6 Rapido / Uber delivery, how it would work

What to ask their team for:
- API documentation
- **sandbox (test) keys**
- **webhooks** for rider status
- pricing, service area, cancellation rules, and how a payment collected on delivery is settled

Things to know:
- Uber's delivery API product is **Uber Direct**. Ask whether it runs in your city.
- Rapido's delivery service is usually reached through a business partnership, not open self-serve sign-up, so the person you're talking to there is the right route.
- Good fallbacks with business APIs in India: **Porter**, **Borzo**, **Shadowfax**, **Shiprocket Quick**.

Flow: the order is packed (stage DISPATCH) → the backend shows a **Book rider** button with the quoted price → a function books the rider → status updates (assigned, picked up, delivered) arrive by webhook and update the order → the customer's tracking screen moves on by itself.

### 2.7 Things a full product needs that are easy to forget

- **Backups:** nightly Firestore export to a storage bucket (needs Blaze).
- **Monitoring:** Firebase Crashlytics or Sentry for errors; alerts when a function fails.
- **Abuse protection:** Firebase **App Check**, rate limits on sign-in and order creation.
- **Privacy law (India DPDP Act 2023):** a privacy policy page, a consent line at sign-in, and a way for a customer to delete their data.
- **GST invoices** for online paid orders.
- **Notifications:** later, the WhatsApp Business API (via Meta or a provider like Gupshup or Interakt) for automatic order updates. It costs per conversation, so keep the free `wa.me` links until volume justifies it.
- **Several branches later:** add a `shopId` to the data (one app, many shops). That is the scalable answer, not clusters.

---

## 3. Roadmap

| Phase | What | Rough effort | Running cost |
|---|---|---|---|
| **0. Launch** (now) | Firebase project, rules, hosting, merge, copy the control block into the POS | 1 day | ₹0 |
| **1. Solidify** | Staging + production projects, GitHub Actions (tests + deploy), PWA install, App Check, privacy page, backups | 1 week | ₹0–300/month |
| **2. Payments** | Cloud Functions + Razorpay (pay online, refunds, paid status into the POS) | 1–2 weeks | Razorpay fee per payment |
| **3. Delivery** | Delivery adapter + first partner (Rapido / Uber Direct / Porter), live tracking | 2–3 weeks once API access arrives | Per-trip partner fee |
| **4. Grow** | Play Store app (Capacitor), push notifications, WhatsApp Business API, SMS OTP option | 2–4 weeks | Per message / per SMS |
| **5. Scale** | Several branches (`shopId`), reports in BigQuery, staff roles | When needed | Grows with use |

---

## 4. What I need from you

**To launch (phase 0):**
1. A Google account for the shop's own Firebase project. Create the project, add a web app, and paste the config into `src/template.html` (or send it to me; it is not a secret).
2. Your owner login email in Firebase Authentication, and its **UID** for the rules. Never send me the password.
3. Your OK to merge the branch into `main` and switch on GitHub Pages or Firebase Hosting.
4. A date when it's safe to update the live POS app (a quiet day). I prepare it as one update; you approve the push.
5. Optional: a domain name (for example `alpnafruit.in`), about ₹800/year.

**For payments (phase 2):** Razorpay account with KYC (business PAN, GST if registered, bank account). Test keys first. You add keys to Secret Manager yourself, or through the cloud session's secure credential form. **Never paste keys in chat.** Also, the Firebase Blaze plan with a budget alert.

**For delivery (phase 3):** from Rapido / Uber, the API docs, sandbox keys, webhook details, pricing and the service area. Also the shop's exact pickup location (latitude, longitude) and your delivery radius.

**Decisions only you can make:**
- AWS or Google for server code and secrets (I recommend Google, see 2.4).
- Keep phone + PIN, or move to SMS OTP (costs per SMS).
- Who pays delivery: the customer, you, or free above an amount.
- Whether staff get their own logins with limited screens (today only the owner sees the backend).

---

*Short version: you already have a working, free, serverless product: a customer shop, an owner backend inside the POS, and a secure database design. Don't jump to clusters. Launch what exists, then add a thin layer of Cloud Functions for Razorpay and the delivery partner, with secrets kept server-side. That gives you a full product at a small running cost, and the same design grows to more branches later.*

## Update: three separate apps

The shop now runs as three apps that share the same data:

| App | Who | iPhone | Android |
|---|---|---|---|
| Customer app | customers | Safari, Add to Home Screen | APK (`customer-apk.yml` in this repo) |
| POS | counter staff | POS web page, Add to Home Screen | the existing POS APK |
| Alpna Owner | the owner | `owner.html` on the POS repo's GitHub Pages, Add to Home Screen | APK (`build-owner-apk.yml` in the POS repo) |

The POS keeps billing and the counter helpers. All day it sends stock and packing progress to the customer app with a
limited **counter login**. The owner app accepts orders and runs everything else. Both use the same billing cloud.

Needed from the owner to go live: the shop Firebase config, the owner User UID, a second "counter" user and its UID
(both pasted into `firestore.rules`), and where to host the customer app (this repo is private, so GitHub Pages needs
either a public copy of `index.html` or a public repo).
