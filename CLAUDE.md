# Alpna Fruit online shop

Customer ordering app for Alpna Fruit, a fruit shop in Gujarat. The live billing app (POS) lives in a
DIFFERENT repo, `darshanrachchh-creator/alpna-fruit-pos`, which builds the Android APK used in the shop.
Nothing in this repo changes the live app.

## Three separate apps, one set of data

**Fresh start (owner's choice):** the new system runs on TWO NEW Firebase projects, the old billing project stays untouched:
a new BILLING project for the reworked POS (rules: `billing.rules`, Anonymous sign-in on) and a new SHOP project
(`firestore.rules`, Email/Password on). The POS repo branch builds a SEPARATE app, appId `com.alpnafruit.reworked`,
"Alpna POS Reworked" (artifact `Alpna-POS-Reworked-APK`), so the old live POS (`com.alpnafruit.pos`) keeps running beside
it until switch day. Nothing carries over; how old credit dues move is still to be decided (opening balances or collect in the old app).

1. **Customer app**: `index.html` (root). iPhone: Safari → Add to Home Screen. Android: APK from
   `.github/workflows/customer-apk.yml` (Capacitor wrapper in `apps/customer/`, appId `com.alpnafruit.shop`).
2. **POS** (counter, billing): the live POS repo `index.html`, APK `com.alpnafruit.reworked` (old live app: `com.alpnafruit.pos`). Keeps billing plus the counter
   helpers (strip, rate hints, Add customer). Its 🔑 Owner button (`#wsBtn`, was 🛍️) opens the owner app and links it to the shop: shop config + the **counter login**
   (a second shop user, `counter@alpnafruit.in`, UID in `firestore.rules` `counter()`) and this phone's look. All day it sends
   stock to `shop/stock` and moves accepted orders along. No backend inside, except **Wholesale**: the link sheet's
   "📒 Wholesale and chitthi" (or a wholesale customer's "📒 Chitthi" in the Add customer row, or the strip's past-due chip)
   opens `openWs()`: the backend panel locked to the Wholesale tab (`PWS`, no bottom bar), behind the POS admin password.
   Main way in: **📒 CHITTHI** in the payment bar next to CREDIT (`chitBtn()`/`chitGo()`). Customer first: with no
   customer chosen it opens the Add customer sheet ("Whose chitthi?", `CC.chit`) and carries on after the pick. A customer
   not on the wholesale list is added once (sheet with optional firm; pct 0, days 0). A wholesale customer's bill then
   saves in ONE tap (`chitSave()`: all on account through `wsBill`), the bill clears (`cartClear()`), and `chitBar()` offers
   the chitthi PDF / WhatsApp text. While billing, the rate hints show "<Name>'s rate" first for a chosen wholesale customer.
   An empty bill opens the Wholesale screen instead.
   The counter login may read/add/update `wholesale` and `rates` and get `private/wsrates`; only the owner removes one.
3. **Owner app** ("Alpna Owner"): the same POS file with `window.ALPNA_APP='owner'` set first. The block then hides the
   billing screens (`html.owner`) and shows only the backend, locked until the admin password; "Connect billing" pairs it
   with the billing cloud. In the POS repo `tools/make_owner.py` writes `owner.html` (commit it; GitHub Pages serves it for
   the iPhone) and `.github/workflows/build-owner-apk.yml` builds the APK `com.alpnafruit.owner`.
   Owner-only work (accept orders, auto prices, quick sales ending, wholesale, private data) runs only in the owner app.
   **Two apps to hand out (owner's choice):** the customer app, and the POS with the backend inside. On the POS, "🔑 Owner"
   (admin password needed to open the sheet, `lnkOpen()`) → "🔑 Open owner app" (`toOwner()`) sets `sessionStorage.alpna_mode='owner'`
   and reloads as the owner app (`window.ALPNA_SW=1`, header button "🧾 Billing" = `toBill()` goes back). One password covers
   both: see Locks below. That mode uses its own Firebase app name
   `webshop-owner`, so the owner signs in with the OWNER login there while the counter login stays on the POS side.
   The owner.html / owner APK still work for a phone that is only the owner's.
- The block reads `OWN` (owner app) everywhere: `listen()` skips owner-only collections on the POS, `mirror()` writes
  `shop/stock` in both, `openPanel()` on the POS opens the link sheet (`lnkOpen()`/`lnk()`) instead.
- The customer app takes stock from `shop/stock` over `shop/live` item `st` (`pubCat()` in `store.js`).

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
- `tests/`: `fake.js` (simulated Firebase), `e2e.js` (POS + shop together), `forecast.js` (daily summaries + forecasts), `chk.js` (recomputes analytics
  totals), `link.js`, `mkprev.py`, `mklink.py` (previews in `previews/`).
  `mkall.py` builds `previews/all/`: the customer app and the REAL POS (billing + 🔑 Owner) joined on sample data;
  `linkall.js` tests it (order, accept in the owner app, dispatch and bill at the separate POS, customer sees Completed).
  `e2e.js` runs the owner app (`pos` page, `ALPNA_APP='owner'`) and a separate counter POS (`ctr` page) on one fake cloud.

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
npm test               # delivery.js ("DELIVERY OK"), forecast.js ("FORECAST OK"), then e2e.js, must end with "ALL OK"
npm run previews       # backend preview + linked demo
npm run check-totals   # "independent totals match"
npm run check-linked   # "LINKED OK"
npm run check-all      # "ALL THREE LINKED OK": customer app + the real POS with its backend (previews/all)
npm run check-guess    # "GUESS OK": a new POS fruit gets the right picture (52 names, 83 pictures)
npm run check-pdf      # "PDF OK": bill PDF with no internet, POS not linked, iPhone vs Android share
npm run check-sweep    # clicks every screen of the three linked apps at 360 px and 1280 px: "errors 0"
npm run check-rules    # firestore.rules in Google's Firestore emulator (needs Java): 103 "ok" lines (78 shop + 25 for billing.rules), no FAIL
npm run check-ios      # "IOS OK": the three web apps in docs/ on an iPhone (name, icon, Add to Home Screen tip)
```

Run `npm run build` and `npm test` after every change.

## iPhone web apps (docs/)

- `npm run build` also runs `tools/site.py`, which writes `docs/`: the customer app at the root, `docs/pos/` (the POS) and
  `docs/owner/` (owner app), each with its own Home Screen name, icon (`tools/icons.py`: green shop, navy POS, gold owner
  with a key) and manifest; `pos/` and `owner/` carry `vendor/` so bill PDFs work offline. Their head gets status bar
  `default` and `viewport-fit=cover` (only in the hosted copy; billing code in `pos/index.html` is unchanged).
- Hosting: this repo is public; GitHub Pages serves `docs/` (Settings → Pages → Deploy from a branch → the branch, `/docs`),
  at `https://darshanrachchh-creator.github.io/Alpna-shop-/docs/` (+ `pos/`, `owner/`; Pages currently serves the repo root, so `docs/` is in the
  address). Set the backend's shop link (`shopUrl`) to it. The hosted POS and owner app fill in both clouds once per phone
  (`alpna_cfg_seeded`): the shop config from `src/template.html`, the billing project `billing-89af2` from `src/billing-config.json`.
  `docs/rules.html` shows both rules files with a Copy button. The hosted pages also set `window.ALPNA_SHOP_CFG`, so after an
  unlink the owner app's "Connect your shop" and the POS link sheet offer "Connect Alpna shop" in one tap (`bcfg()`, `cfgb`).
- Cloudflare (also hosts `docs/`): Workers app `alpna-fruit` linked to this repo (Workers Builds), builds from `main`
  (owner's choice: `main` is kept equal to `claude/happy-curie-halm6i`; push both after every change). `wrangler.jsonc` serves
  `docs/`; `build.py` exits at once on Cloudflare (`WORKERS_CI`), since `docs/` is committed ready-built.
- APKs: the POS repo's workflows run `tools/seed_clouds.py www/index.html` (configs in its `tools/clouds.json`), same once-per-phone filling.
- iPhone: Safari → Share → Add to Home Screen. The block's `iosApp()` (html.ios / html.iosapp) keeps the payment bar above
  the home bar and shows a one-time tip in Safari (`#awA2`, closed = `alpna_a2hs_pos`); the customer app has `AddHome`.

## Billing lock (shop code)

- Owner app → Settings → Shop → "Billing lock" (`lockCard()`): set a shop code (6+ characters). Batch write in the BILLING cloud:
  `aw_lock/code` {v}, `aw_lock/set` {at}, `aw_devices/{uid}` (this phone). `billing.rules`: once `aw_lock/set` exists only phones
  listed in `aw_devices` read or write POS data; a phone lets itself in with the right code (`pairGo()`, rule compares with
  `aw_lock/code`, which no app can read). Before a code is set, every signed-in phone gets in (so publishing the rules is safe).
- Every POS / owner app checks once after billing sign-in (`pairCheck()`); not in → full-screen "Shop code" (`#awPair`), then reload.
  The card lists phones that are in (Remove: two taps) and changes the code (phones already in stay in).

## Delivery: slots, pins, saved addresses, driver list

- **Slots** (`shop/live.settings.dl` = {slots:[{id,n,s,e,on,max}], ahead, cut, pin, maxKm}; default Morning 9–11, Afternoon 12–2,
  Evening 5–7, 2 days ahead, cut-off 30 min). Customer app (`dlSet`/`slotsOn`/`dlDays` in `store.js`): hides slots that started
  (less the cut-off), are off or are full (`shop/live.dlc` {date|sid: count}, written by the owner app `dlCount()`, counts only).
  Pickup needs no slot or address. Order fields: `sid`, `slot` (label), `date`, `lm`, `pin` {lat,lng}, `address` (text + landmark).
- **Pins**: Leaflet + OpenStreetMap tiles, loaded only when needed (`leaflet()`/`lfLoad()`: `vendor/leaflet/` first, then unpkg;
  `pos/vendor/leaflet` is copied to `docs/vendor/leaflet`, `docs/pos|owner/vendor/leaflet`). "Use my location" (geolocation, https only).
  Map fails → `mapState.ok=false`: typed address is enough, the order is never blocked. Distance from the shop pin; `maxKm` says
  "Too far for delivery, choose pickup".
- **Saved addresses**: `customers/{phone}.addr` (≤5, {id, lb, t, lm, lat, lng, used}), local `alpna_addr`; the last used is picked
  at checkout (`addrNow()`); Edit / Change pin / Delete (`Addrs`); saved after each delivery order (`addrPut`). Order again, `#add=`
  links reuse the address and the usual slot (`usualSid`). Every order keeps its own copy.
- **Owner app 🛵 Delivery** (`vDl()`, NAV `dl`, hideable): groups by date|slot (+ "All today"); `stopsAll()` = accepted online
  delivery orders (live listener `dlv`, date ≥ yesterday) + POS phone orders with `DELIVERY` in the note for a counter customer with
  an address (`fruit_customers.a`, set in the Add customer sheet `#awCa` or on the customer page). Route `routeOf()`: nearest first,
  farthest last, then 2-opt + move-one-stop until no gain; moved stops keep their place (`alpna_dlfix`). Stop cards: Call, Maps,
  WhatsApp "on the way", Rapido (copies the drop), DELIVERED (two taps → Cash / GPay / Already paid + note), Could not deliver
  (`dlNext()`: next slot, `dx`), Undo.
- **Delivered counts in every total**: `dlDone()` bills the order at the POS with the billing app's own
  `finalizeDispatchOrderCheckout` (CASH, or GPAY for GPay / Already paid) if the counter has not billed it, so it is in today's takings,
  Insights bills and Stock & credit; then `orders.dv` {at, m, a, n, ps} and status DONE (`all()` treats `dv` as DONE).
- **Send to driver**: drivers in `private/config.drivers`; `drvMsg()` (header, numbered stops, amount or PAID, pin links, Google Maps
  route links of 10 stops each = Part 1 / Part 2, reply line). What was sent: `private/dlsent` {date|sid: {d, at, ids, n}, ho:{date}};
  changes after sending → "Updated: x new, y removed" and `drvUpd()` sends only the changes and a fresh route.
- Late stops (slot ended) red, badge on the tab, Insights alert; day summary (cash / GPay / already paid, driver hands over).
- Rules: customers write `addr` on their own doc and `sid`/`lm`/`pin` only on their own new order; `dv`/`dx` owner only.
  `npm run check-rules`: 103 ok. Test: `tests/delivery.js` (in `npm test`, "DELIVERY OK").

## Forecasts and daily summaries

- **Daily summaries** (`daily/{YYYY-MM-DD}` in the SHOP cloud, owner only; block `dSum()`): `v` (version `DV`), `wd`, `n` bills, `t` takings,
  `cash`/`gpay`/`oth`, `cr` credit given, `pd`/`pn` pending, `ct` counter vs `od`/`ob` order bills (a line id `ordline-`; `web` = online orders,
  known from `shopOrders` `web-` ids), `c`/`ca` cost and the sales it covers (profit = `ca - c`, dated private costs via `costAt`), `hr` money per hour,
  `f` {fruitKey: [qty, money, cost or -1, bills, unit]}, `oc`/`om` online orders placed that day (from the loaded order history), `sg` customer
  groups (today only, every 10 min), `h` hash of the day's bills.
- The owner app writes them (`dTick()` from `mirror()`, once a minute): today and yesterday from the POS's own `syncedBills` (no reads, rewritten
  when the hash changes), then up to 2 missing past days (`dMissing()`: newest first; missing, older version, deleted-on-this-phone `alpna_ddirty`,
  "read again" `alpna_drb`, and days 2-7 back once a day `alpna_dver`). A past day = one `where('date','==',d)` query on `fruit_bills`
  (`dRead`, one read per bill). First bill: one `orderBy('date').limit(1)` read (`alpna_dfirst`). Budget `DBUD` 12,000 bill reads a day
  (`alpna_drd`). Settings → Check → "Daily summaries" (`dCard()`): Build history (`dbuild`, one day every 250 ms with progress), Stop,
  Read every day again (two taps).
- **Forecast** (Insights → Forecast, owner app only; `fcAll()` / `vFc()` / `fcAdvice()`): continuous day list `fcDays` (gap = not read yet,
  n 0 = closed). Weekday factors `fcWk` (each open day over its ±3 open days, last 12 weeks; a weekday shut 3 of 5 = shut), level `fcLvl`
  (deseasonalised, half-life 7 days, 6 weeks), trend `fcTr` (±1%/day max), same week last year `fcLY` (±3 days a year back, scaled by the last
  4 weeks vs the same weeks last year; weight .3, .6 near festivals `festOn`). Confidence from a 14-day backtest (`fcErr`).
  Fruit: own weekday factors shrunk to the shop's, buy = tomorrow + what still sells today − POS stock (`rupq`: kg to ½ kg), runs out at today's
  pace (hourly share `fcShare`), a fruit idle 10+ days uses last year (season coming back). Festivals `FEST` (Diwali, Navratri, Holi dates
  2023-2030) plus Uttarayan (Jan 12-15) and mango season (Apr 15-Jun 30); lift = window vs 2 weeks before.
- Days needed: tomorrow/week 14 (rough), 56 (sure); busy days 56; each fruit 40 days of its sales; trend 60; same week last year and festivals 365;
  online orders by weekday 56.
- Test: `tests/forecast.js` (120 days of bills: summaries equal the bills, budget, each day read once, changed day, weekday pattern, buy).

## Ready to open (Settings → Check)

- `launchCard()`: "Ready to open? x of 9": shop rules current (the `daily` listener works), billing lock set (`PLK.st`), admin password
  not the default on this phone (`adminDefault()`, "Change it" opens the POS's own change-password sheet, `admpw`), shop name/phone/address,
  shop link, 5+ priced fruit, POS stock counted, delivery pin, a driver. Phones, the APK signing key and old credit dues stay on the owner's list.
- Shop link fills itself in (`urlFix()` from `mirror()`, owner app): the hosted owner app at `…/owner/` or `…/pos/` sets
  `settings.shopUrl` to one folder up (`autoUrlOf`) when it is empty, and moves it once from github.io to a new address (Cloudflare)
  when the owner app is opened there. Not in the APKs or on http.
- The billing lock's state is `PLK` (the paste list keeps `PL`).

## Sell tab (backend)

- **Due to reorder**: people with orders on 2+ days whose usual gap has ended. WhatsApp message lists their usual
  fruit (in stock, today's price) and, if `shopUrl` is set, a link `#add=KEY*QTY,...&code=CODE` that fills the crate.
- **Groups**: best / regular / new / slipping (`late`) / lost / occasional (`some`) / never, set in `people()`.
  Wording and an optional code per group live in `private/config` (`msgs`, `mcode`); who was messaged in `private/contacted`.
- **Offers**: quick sale (item `was` + `until`, ends by itself), multi-buy deal (item `d:{b,g}`), offer codes.
  Codes in plain words are in `private/offers`; `shop/live.coupons` holds only `hc(code)` hashes (same function in
  `store.js` and the block). Field `code` there is set only for codes shown at checkout.
- In the POS order, free weight is a ₹0 line of the same fruit (stock stays right) and a code is a `DISCOUNT` minus line.

## Bulk tab (backend)

Follow-up board for hotels, caterers, weddings: collection `leads` (owner only). Stages new / quoted / talk / won / lost,
a call date (`next`), a quote (`lines` with fruit key, qty, rate; bulk discount off today's price; margin from private costs),
notes (`log`). WhatsApp sends the quote or a follow-up. "Won" adds the quote to the POS as an order (`bulk-…` id,
FUTURE or TODAYS) and keeps the history in `wl`. Calls due show as a badge on the tab and in Insights alerts.

## Backend layout

- Six places in a bottom bar (a side bar on a computer): Orders, Customers, Sell, Wholesale, Insights, Prices. Settings sit behind
  the gear in the header. Sell has sub-tabs: Reorder, Bulk, Left carts, Groups, Offers, Invites (`subNav()`, `SL.v`).
- Settings has sub-tabs (`vSet()`, `SET.v`): **Automations** (`vAuto()`: lists that fill themselves, fruit on Auto, prices that set
  themselves `apCard()`, today's list rate `settings.plRate`, quick sales, together, admin auto-lock, staff access), **This phone**
  (`vPhone()`: text size `alpna_ts` → CSS `--z` zoom, opening screen `alpna_home`, bottom bar items `alpna_nav`; Orders and Prices
  always stay), **Shop** (`vShopSet()`: the old settings) and **Check** (`testBox()`). Switches: `auSw()`; one-tap rows `.arow`.
- Readability: `#ws` base 16 px, darker `--mute`; chip rows wrap on Prices and Settings (`.pf`, `.px`, `.vs~.c`).
- `card(title, help, body)` hides long help text behind a "?" button. Keep new screens to cards, tiles (`.k`) and lists.

## Bought together, left carts, invites

- **Bought together**: `togetherMap()` finds fruit pairs bought together 3+ times and 1.2× more than chance. Once a day
  `pubTogether()` writes only fruit keys to `shop/live.together = {at, m:{key:[keys]}}`, never who bought them.
  The shop shows "Goes well with your crate" in the crate (`together()` in `store.js`). Switch: `settings.together`.
- **Left carts**: from `activity` (last 7 days): a crate filled and no order after it. WhatsApp message `msgs.cart`
  with the `#add=` link and an optional code (`mcode.cart`).
- **Invites**: `settings.refPetals` (0 = off). Each customer's code is `rc(phone)` = `R` + 5 letters of `hc('ref:'+phone)`.
  Shop link `#ref=CODE` is kept until sign-in and saved once as `customers.ref` on the new customer. The owner approves
  after the friend's first completed order: both get `bonus` petals (`refOk`, `refAt`). `bonus`/`refOk` are owner only
  in the rules. Warnings: unknown code, own code, same address or name, cancelled first order, more than 5 in 30 days.

## Wholesale tab (backend)

Regular wholesale customers ("chitthi" buyers) with their own rates, on credit. No minimum amount.
- `wholesale/{phone}` (owner, and the POS behind its admin password): name, firm, note, `pct` (discount off today's shop price, 0-50), `rates` {key: fixed rate},
  `days` (days to pay; 0 = any time), `cr` (may pay later online), `pays` log, `rem` reminder times, `st` statement sent.
  `rates/{phone}` holds only `pct`, `r`, `cr` and is readable by that customer, so the shop shows their rates.
- The money stays in the billing app's own credit book (`creditLedger`, `fruit_credits`); never a second ledger.
  A chitthi is a POS order made ready and checked out at once with the billing app's own `finalizeDispatchOrderCheckout`
  (CREDIT with paid-now, or CASH/GPAY if paid in full). A payment goes through `recordCreditSettlementPayment`,
  oldest chitthi first. Balance = open `remainingAmount` for their phone.
- PDFs (statement, chitthi, rate card, any single bill) use the jsPDF the POS already loads. `sharePdf()`: inside the
  APKs, Capacitor `Filesystem` (CACHE) + `Share` (plugins in the POS repo `package.json`); in a browser `navigator.share`
  with the file; else, or if the share sheet refuses, the PDF downloads.
  Single bill: `billPdf()` (A5), "📄 WhatsApp PDF" next to Copy in the POS bill history (`billBtn()`), and after a bill
  with a customer the `#awSend` bar (PDF, or WhatsApp text to their number) for 30 s (`sendBar()`). "Rs." in PDFs: the PDF fonts have no rupee sign. Reminders are WhatsApp text (wa.me).
- How they order: no special login. The owner adds them once (phone); then either the owner makes a chitthi in the
  backend, or they sign in to the shop app with that number and see their rates. "Send shop link" sends them the link.
- Chitthi now (billed at once) or for a later day (`wsBook`: a FUTURE/TODAYS POS order noted ON ACCOUNT). Orders of theirs
  not billed yet show under "Orders on the way"; when one is in Dispatch, "Bill on their account" checks it out on CREDIT.
- Chitthi list = credit entries + chitthis paid in full (`ch` log in `wholesale`, and their orders checked out by cash/GPay).
- Rate card PDF for the customer or for staff (staff phones cannot open the admin-only block).
- Past due = oldest open chitthi older than `days`: listed to remind, badge on the tab, alert in Insights.
- Online: a signed-in wholesale customer sees their rate (fixed, else discount, never above the shop price, no deals),
  no delivery minimum, and "Pay later" (`orders.credit`). `clean()` checks the same rate; at dispatch, check out on CREDIT.
- Tests serve jsPDF from `node_modules` (dev dependency), same versions as the POS.
- No internet when the POS opens: `pdfOK()`/`pdfLocal()` load jsPDF + autotable from `vendor/` (in the POS repo, copied into
  `www/` by both APK workflows; `pos/vendor/` here). The bill PDF works on a POS not linked to the shop (`live` may be null).
- iPhone (`IOS`): `navigator.share` gets the PDF alone, no text: WhatsApp on iOS drops a file sent with a message
  (capacitor-plugins #1418, #1521). Android: PDF + message.
- APK signing: both POS repo workflows and `customer-apk.yml` here use the secret `ANDROID_KEYSTORE_B64` (a fixed debug keystore) so each new APK
  installs over the old one; without it every build gets a random key (uninstall needed, phone data lost).
- Any customer can be made wholesale: "Make wholesale" on their Customers page, or pick them in the Wholesale "+ Add" form,
  or on the POS tick "Wholesale customer" in the Add customer sheet (admin password, POS linked with the counter login).
  POS adds (that tick box and CHITTHI's "Add to wholesale?") go through `wsQuick()`: it reads `wholesale/{phone}` first and never
  overwrites someone already there, then writes the record (pct 0, days 0, `cr` true) and `rates/{phone}`.
- Wholesale rate per fruit (Prices tab, private): `private/wsrates` {key: rate}. Order of rates: their own fixed rate,
  then this list (`lrate`), then their discount. `wpub` merges the list into each `rates/{phone}.r`; changing it republishes all.

## Customer app look

- Soothing palette: deep sage `--jamun:#26403F`, gold lines, ivory paper; shelves dusty plum / lavender / sage / apricot / cocoa
  (`SHELVES` in `store.js`), soft fruit tints and muted detail grounds (`tint`/`deep` in `build.py`).
- Random each visit (`SEED`, `shuffle()` in `app.jsx`): the sign-in ring shows 8 different fruit (in stock first, one per
  family) and the home slides 5 in-stock fruit (ones with a big picture, `BIG` in `build.py`, first).

## Fruit pictures (POS buttons and new fruit)

- 83 pictures (`assets/img`, 800 px) and shelf sprites (`assets/spr`), all drawn by `art/` (`fruits.js` holds each fruit's
  3D recipe; `cd art && node render.js 800 KEY` and `node sprite.js 480 KEY` write PNGs to `assets/raw/`, then save them as WebP:
  pictures quality 80 / alpha 90, sprites cropped to the fruit). Small berries use one berry as the sprite (`PICK` in `sprite.js`)
  and a size in `SIZE` (`app.jsx`), so the crate fills with several.
  Ready before they are sold: lemon, pomelo, nectarine, totapuri, rajapuri, papaya, coconut, jamun, ber, amla, raspberry,
  blackberry, mulberry, jackfruit, and Gujarat fruit: rayan, phalsa, karamda, kothu (wood apple), bili (bael), soursop
  (lakshman phal), tadgola (ice apple), sherdi (sugarcane), singoda (water chestnut).
- `GUESS` in `src/names.js`: a word in a POS fruit's code -> name, Gujarati, shelf, picture, for fruit not in `FRUITS`
  (longer names first: PINEAPPLE before APPLE, MANGOSTEEN before MANGO). The shop uses it in `info()` (`guessOf`);
  `npm run check-guess` tests it.
- POS (block, both looks): every fruit button shows its picture, plain name, Gujarati name and the POS code small
  (`fpCats`), sub-columns a small picture and plain name (`fpSubs`), a pop when picked. Data `FPX` sits between
  `/*FRUITPICS*/` markers, written by `tools/posfruit.py` (run by `npm run build`: 112 px pictures inlined, works offline).
  Bills, stock and search still use the POS codes.

## Add new fruit (Prices tab, owner app): one list for every phone

- The POS keeps its fruit list only on its own phone (`fruit_pos_custom_catalog_v5`); its own Add fruit button adds one fruit on
  that phone only. So the owner adds fruit in the owner app instead: Prices → "Add new fruit" (`afCard()`/`afOpen()`), several at
  once, one per line, "Rayan: loose, box" (`afRead()`/`afLine()`; English or Gujarati; no sub-columns = one named like the fruit;
  box / kerat / peti / plate / dabi / pcs make RAYAN-BOX, RAYAN (PCS)… so `detectDefaultUnit` picks the unit). "Pictures ready,
  not on your POS yet" chips add a line in one tap (`afReady()`).
- Check screen: one card per fruit with its picture (tap → picture chooser `afPicker()`, searchable in English and Gujarati,
  `picL()`), name customers see, Gujarati name, POS code, shelf; per sub-column: POS name, shop name, own picture (or the fruit's),
  optional price and stock. A fruit the POS already has adds only new sub-columns (its names stay). `afCheck()` stops codes that are
  not plain English letters, and a sub-column name another fruit already uses (the POS numbers PLU by sub-column name).
- Saved in `shop/live.fruits` {CODE: {n, g, c, k, s: {SUB: [name, pic]}, l: [SUB order], at, x}} (owner writes `shop/live`, no rules
  change). A price makes `items` on Auto; stock goes through `adminUpdateSubColumnStock`.
- Every phone: the `shop/live` listener runs `catSync()`: new fruit and sub-columns go into this POS's own list (in `at` order, so
  PLU numbers match across phones), `persistFruitCatalog` + re-render; cached in `alpna_fruits`. Only what a phone got from this
  list is ever taken off it again (`alpna_fruits_got`), never the POS's own fruit. `fpOf`/`fpSub` read the list first (names,
  Gujarati, pictures on the POS buttons). The customer app's `fruitOf()` (`store.js`) merges it over `FRUITS`/`GUESS`.
- "Fruit you added": Change (names, pictures, shelf, add or take off a sub-column; POS names stay) and Take off (two taps; `x:true`,
  its items hidden, past bills stay). "On this phone only" lists fruit added with the POS's own button (`afLocal()`) and shares
  them. The POS's own Add fruit sheet gets a note and "➕ Add on every phone" (`afPosNote()`, opens the owner app there, `alpna_af`).

## Prices: Auto / Always / Hidden

Every POS fruit already has its picture and sprite (`names.js`, `assets/`). Each item in `shop/live.items` has a mode:
Auto (`on:true, a:true`: shows only while POS stock `st` > 0), Always (`on:true`), Hidden (`on:false`). New prices start on Auto.
"Get every fruit ready" fills missing prices from last bills and puts every priced fruit on Auto (skips POS entries `AA`, `kerat`).
Same check in the shop (`shows()` in `store.js`) and the block (`modeOf`, `vis`).
Prices tab (`vItems()`): filter chips `PF` (all / on = showing / wait = Auto waiting for stock / none = no price / off = hidden, `pSt()`),
search (English, Gujarati, sub-column, own name), one group per fruit (`details.pg`, "x of y" showing). Each row (`prow()`, `.pr`):
picture, plain name (`.pna`), code and unit, a status pill, big Price and Stock boxes, a cost / profit / source line; "More"
(`PX[key]`, `pmore()`) holds mode, price source, name customers see, wholesale rate, cost, smallest weight, photo, quick sale, deal.

## Paste today's list (Prices tab, owner backend)

- WhatsApp groups cannot be read by the app (that needs the paid WhatsApp Business API and a server), so the owner copies the
  group's list and taps "📋 Paste today's list" (`plCard()`, top of Prices). `plParse()` reads one fruit per line in any order:
  name, price, stock; WhatsApp "[date] Name:" prefixes, Gujarati digits, ₹/rs/@/bhav, stock/st/qty, "/kg" (price), units
  (kg, box, peti, plate…: a unit on a number marks it as stock; box/peti/plate also pick that sub-column), weights like 125g stay in the name.
  Our cost too: a number after cost / our / kharid / purchase / landing / buy / cp / ખરીદ / પડતર ("Royal gala 220 stock 15 cost 170"); the check
  screen shows profit a unit and on the stock (`plMg()`), and `plApply()` saves a changed cost with `saveCost` (private, dated, so
  old sales keep their cost).
  `plMatch()` scores each POS fruit/sub-column by its code, customer name and Gujarati name (`fpOf`/`fpSub`).
- The check screen lists every line with its match (change or "Skip") and three equal boxes, Price / Stock / Our cost, with
  "now …" under each (`.pi3`, `.nw`); optional "Fruit NOT on this list:
  stock 0". `plApply()`: prices go to `shop/live.items` (typed, `lt` = list time, Auto unless Always; quick sales left alone),
  stock through the POS's own `adminUpdateSubColumnStock` (so `shop/stock` follows).
- POS: while billing, a fruit priced by today's list fills the empty rate box once (`rhint()`, `CB.afk`; not for a chosen
  wholesale customer; off when `settings.plRate===false`) and shows a "Today's list" chip.

## Locks (staff phones) and one password

- The POS's own add-on (`aeUnlockReportTabs`, original code) opens Past bills, PLU and Fruit history to staff. The block wraps
  `switchTab` again (`lockWrap()`, marked `__awLock`): those tabs (`LOCKT`) need the admin password unless the owner allows one under
  Settings → Automations → "Staff phones can open" (`settings.staff` {historical, plu, history}, `staffMay()`). Admin-only tabs
  (`ADMT`: future, credit, historical, plu, history) are hidden on staff phones (`tabVis()`, class `awHide`).
- Admin locks itself (`lockTick()` every second, `lockOn()`): after `localStorage.alpna_lock` minutes without using an admin screen
  (`admScreen()`; default 10 in the owner app, 2 on the POS; '0' = never; chips in Automations), and when the app was put away for
  over a minute. `lockNow()` leaves admin tabs and closes the owner sheet.
- Hand-over (`handOff()` / `takeHand()`): sessionStorage `alpna_unl` (valid 20 s, used once) and optional `alpna_tab` carry the unlock
  across the reload between the POS and the owner app, so the owner types the password once. After the password the sheet or owner
  app that asked for it opens by itself (`IDLE.go`, within 60 s).
- POS "🔑 Owner" sheet (`lnkOpen()`/`lnk()`): Owner app button, "Records on this POS" (`recBtns()`: Past bills, PLU report, Credit book,
  Future orders, Fruit history), then the shop link (counter login, Sign in `#lkGo`) and the look. The owner app shows the same
  records in Insights and This phone (`vIns()`, when `ALPNA_SW`).

## Prices that set themselves

Item field `ps`: typed (none/`m`), `b` follows the counter (most used rate in walk-in POS bills of the last 36 hours;
bills of online/bulk/wholesale orders and wholesale phones are left out), `c` cost + margin (private cost, `mg` or per-fruit `mgk`).
`autoPrices()` runs from `mirror()` once a minute while the owner's POS is open. Online over counter `bm` %, rounding `rnd`
(in `private/config`). A change over 40% is never applied by itself ("Needs a look"). Quick sales are left alone.
Typing a price switches the fruit back to typed. Changes are logged in `private/pricelog`.

## POS look and Stock & credit

- New look for the whole POS: `<style id="posLook">` at the top of the block, every rule under `html.aw` and colours
  only (navy, ivory, gold, the shop's green and red). Payment buttons keep their own colours. On by default;
  on the POS, 🔑 Owner → "Look on this phone" stores `alpna_pos_look=classic` per phone to switch it off (the owner app is always new).
- The new look also lays the POS out like the backend (all CSS under `html.aw`, same ids and buttons): navy top bar,
  gold-underlined tabs, white sheets, chip-style units, light keypad; on a phone the header shrinks to icons.
- **Tidy billing screen** (end of `posLook`, style only): one-line receipt header (number, staff, GST · C/N · CLEAR; role tag
  hidden), totals with TOTAL big on the right, voice entry as one compact row (hint hidden), the fruit → sub-column path on one
  slim line ("ACTIVE ENTRY" hidden), units in one sideways-scrolling row so the counter keypad fits, quiet step titles.
- **At the counter** (`cbar()`, `rhint()` in the block, new look only): a strip under the top bar (`#awBar`) replaces the
  POS alert banners: today's takings (admin), new online orders, to prepare, ready, tomorrow, running low / sold out,
  credit owed; a tap opens the POS tab (online orders: a note to use the owner app). While billing, chips under the
  rate (`#awRate`) offer the usual counter rate, the last rate and the online price (tap fills the rate), and stock left.
- **Customers at the counter** (`CC`, `ccRow()`, `ccOpen()`, `ccWrap()` in the block, both looks, every phone): "Add customer"
  at the top of the receipt picks or adds a walk-in (10-digit mobile + name). The list lives in the SHOP cloud (owner or counter login; the billing Firebase
  gets nothing new) `fruit_customers/{phone}` {n, p, f, u, c, s, v: {receiptNo: {r, ms, t, m, i}} newest 150} so linked staff phones share it (cached in
  localStorage `alpna_counter_dir`). `firestore.rules`: owner and counter only. Wrappers via `__AE_POS.set`: `createAndPersistBill` fills the bill's own
  `customerName`/`customerPhone` (through `queueCloudSet` and the local copy) and adds the visit; credit bills with a phone
  count too; `finalizeDispatchOrderCheckout` bills (orders) are left out. `openCreditSplitModal` and
  `openOrderCreationModal` are filled with the chosen customer. The choice clears after the bill. In the backend, `all()`
  adds these visits as `src:'Counter'`, so walk-ins appear in Customers, Groups and Reorder. `people()` also lists counter
  customers with no bill yet (`ctr`, "Added at the counter …, no bill yet") and wholesale customers with no order (group Never ordered).
  Not linked (no counter login, `ccRoot()` null): the sheet says so, the customer and their visits stay in localStorage and their
  phone goes in `alpna_counter_unsynced` (`CC.un`); once linked, `ccListen()` keeps those entries and `ccSync()` sends them up (merge).
  App customers at the counter: typing a full number looks it up with `ccApp()` (one `customers/{phone}` get; the rules let
  the counter `get` one customer, never list). They show as "App" / "has the app". Search by NAME uses `dir/{phone}` = {n, at} (name only): the customer app writes its
  own entry (`saveMe`), the owner app fills in older customers (`dirFill()`), and both apps listen to it (`CC.app`). Tapping a name in the list puts them on the bill at once; the form button only adds a new customer.
  Counter visits stay true to the bills: deleting a bill or line at the POS (`executeDeletionOfBillOrLine`, wrapped) fixes
  the visit (`ccFix`); the owner app checks visits against loaded bills (`ccBills`/`ccBillOf`: bill total, dropped if deleted
  on a past day that is loaded). A visit's total is the bill's `totalAmount` (discounts included).
  Visits are a MAP keyed by receipt number and written one key at a time (`ccPut`, merge), so two phones or an offline phone
  never overwrite each other; read them with `ccVs()`. Editing a pending bill keeps its customer (`replaceBillId`). The owner app joins app orders and counter
  visits by phone into ONE customer; `vWho()` shows 📱 App / 🏪 Counter tags and a "Where they buy" card.
- Insights → All shop bills → **Stock & credit** (`vHealth()`), shown before the 30 days are read too: today's drawer
  (cash, GPay, credit given, pending bills), stock on hand (worth at price and at cost, runs out soon, sold out but sells,
  slow stock) and the whole POS credit book (aging, who owes most, WhatsApp reminder). Reads only what the POS has.
- The live POS repo (`alpna-fruit-pos`) has the same billing code; its branch `claude/happy-curie-halm6i` holds the block.
  Update that branch whenever the block changes; merging into its `main` rebuilds the live APK (owner's say-so only).
