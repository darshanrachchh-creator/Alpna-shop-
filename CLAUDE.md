# Alpna Fruit online shop

Customer ordering app for Alpna Fruit, a fruit shop in Gujarat. The live billing app (POS) lives in a
DIFFERENT repo, `darshanrachchh-creator/alpna-fruit-pos`, which builds the Android APK used in the shop.
Nothing in this repo changes the live app.

## Parts

- `index.html` (root): the built customer shop, one self-contained file (React + pictures inlined).
  Hosted later on GitHub Pages. Do not hand-edit; it is produced by `npm run build`.
- `src/`: shop source. `app.jsx`, `store.js`, `style.css`, `names.js` (POS fruit code → customer name,
  Gujarati name, shelf, picture), `template.html` (page head + Firebase config).
- `pos/index.html`: a COPY of the POS with the admin-only shop control block added (orders, insights,
  customers, prices, settings). Used for testing here. The block sits between
  `ALPNA ONLINE SHOP CONTROL` and `END ONLINE SHOP CONTROL`, just before `</body>`.
- `firestore.rules`: security rules for the shop Firebase project.
- `assets/`: fruit pictures (WebP), shelf sprites, crate. `art/`: scripts that rendered them (not needed to build).
- `tests/`: `fake.js` (simulated Firebase), `e2e.js` (POS + shop together), `chk.js` (recomputes analytics
  totals), `link.js`, `mkprev.py`, `mklink.py` (previews in `previews/`).

## Rules

- **Never edit the original billing code in `pos/index.html`.** Only the shop control block may change.
  When the owner says to go live, that block is copied into the POS repo as one planned update.
  Never push to the POS repo's `main` without the owner's say-so: it rebuilds the live APK.
- The shop uses its own Firebase project, never the billing one. Config goes in `src/template.html`
  (`var SHOP_FIREBASE_CONFIG = null;` = preview mode with sample data). The owner's UID goes in
  `firestore.rules` in place of `PASTE_OWNER_UID_HERE`. Never commit passwords.
- Costs are private (`private/` collection, owner only). Old sales keep the cost they had.
- Keep it free: Firebase free plan, GitHub Pages, WhatsApp messages sent by hand (wa.me links), no SMS.

## Commands

```
npm install
npx playwright install chromium   # first time only
npm run build          # writes index.html
npm test               # must end with "ALL OK"
npm run previews       # backend preview + linked demo
npm run check-totals   # "independent totals match"
npm run check-linked   # "LINKED OK"
```

Run `npm run build` and `npm test` after every change.

## Planned next (owner's choice)

Sales features for the backend, borrowed from popular open-source projects: a "due to reorder" list,
customer groups (best / regular / slipping / lost / new) with one-tap WhatsApp messages, coupons and
quick sales on slow stock, "bought together", refer-a-friend, left-cart reminders, a bulk-buyer follow-up board.
