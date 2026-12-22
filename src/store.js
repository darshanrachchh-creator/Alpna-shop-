import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
const { FRUITS, IMG, TINT, DEEP, BIG, SPR, WOOD } = window.ALPNA;
export { FRUITS, IMG, BIG, SPR, WOOD };
export const demo = !window.SHOP_FIREBASE_CONFIG;
/* each shelf is its own place: name, chip name, chip fruit, ground colour */
export const SHELVES = [['exotic','Exotic','Exotic','dragonred','#6B4256'],['daily','Everyday','Everyday','applekashmir',''],['berry','Berries & stone fruit','Berries','blueberry','#4D4A6B'],['mango','Mangoes','Mangoes','hafus','#3E5B49'],['citrus','Citrus','Citrus','orange','#E8D3A0'],['date','Dates & figs','Dates','datemedjool','#5B4337']];
export const STATUS = { NEW:'Sent', ACCEPTED:'Confirmed', READY:'Ready', DONE:'Completed', CANCELLED:'Cancelled', DECLINED:'Not accepted' };
const ORDER = ['ANAR','KIWI','APPLE','DRAGON','BLUE BERRY','HAFUS','GRAPES','AVACADO','STRAWBERRY','ORANGE','KHAREK','IMPORTED FRUITS','PEAR','KESAR','CHERRY','SITAFAL','PINEAPPLE','SANTRA','ANJIR','JAMFAI','PLUM','WATERMELON','MOSAMBI','LICHI','TETI','MALTA','PEACH','LALBAAG','CHIKU','BADAM','SHERONI','APRICOT','mix fruit','AMBLI','JUICE'];
export const r2 = n => Math.round((Number(n) || 0) * 100) / 100;
export const inr = n => { n = r2(n); return '₹' + n.toLocaleString('en-IN', n % 1 ? { minimumFractionDigits:2, maximumFractionDigits:2 } : {}) };
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('alpna_' + k)); return v == null ? d : v } catch { return d } };
const save = (k, v) => { try { localStorage.setItem('alpna_' + k, JSON.stringify(v)) } catch {} };
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const buzz = n => { try { navigator.vibrate && navigator.vibrate(n) } catch {} };
export const iso = n => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') };
export const dayName = s => s === iso(0) ? 'Today' : s === iso(1) ? 'Tomorrow' : new Date(s + 'T12:00').toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short' });

/* ---------- state ---------- */
const P = demo ? 'demo_' : '';
/* prices come from shop/live; stock left comes from shop/stock, which the counter POS keeps up to date */
let liveCat = null, stockM = null;
const pubCat = () => { if (!liveCat) return; const items = {}; Object.entries(liveCat.items || {}).forEach(([k, i]) => { items[k] = stockM && k in stockM ? { ...i, st:stockM[k] } : i }); const cat = { ...liveCat, items }; save('cat', cat); set({ cat, fail:false }) };
export const S = { addr: load('addr', []), cat: demo ? null : load('cat', null), ws: demo ? null : load('ws', null), cart: load('cart', {}), who: load('who', {}), orders: load(P + 'orders', []), me: load(P + 'me', null), favs: load('favs', []), seen: load('seen', {}), claimed: load('claimed', 0), bonus: load('bonus', 0),
  photos: {}, fail: false, tab: 'shop', fruit: null, variety: null, sheet: null, fresh: null, toast: null, q: '',
  form: { mode:'delivery', date: iso(0), slot:'', sid:'', aid:'', na:{ lb:'Home', t:'', lm:'' }, note:'', reward:false, code:'' }, sending:false, err:'', gate:{ step:'phone', phone:'' }, asked:false };
let ver = 0; const subs = new Set();
export const emit = () => { ver++; subs.forEach(f => f()) };
export const set = o => { Object.assign(S, typeof o === 'function' ? o(S) : o); emit() };
export const useStore = () => { useSyncExternalStore(f => { subs.add(f); return () => subs.delete(f) }, () => ver); return S };
export const settings = () => (S.cat && S.cat.settings) || {};

/* ---------- delivery: time slots, pins, saved addresses ---------- */
export const DSL = [{ id:'m', n:'Morning', s:'09:00', e:'11:00' }, { id:'a', n:'Afternoon', s:'12:00', e:'14:00' }, { id:'e', n:'Evening', s:'17:00', e:'19:00' }];
export const okPin = p => !!p && typeof p.lat === 'number' && typeof p.lng === 'number' && isFinite(p.lat) && isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180 && !(p.lat === 0 && p.lng === 0);
export const dlSet = () => { const d = settings().dl || {}; return { slots:Array.isArray(d.slots) && d.slots.length ? d.slots : DSL, ahead:Math.max(0, Math.min(6, d.ahead == null || d.ahead === '' ? 2 : Number(d.ahead) || 0)), cut:d.cut == null || d.cut === '' ? 30 : Math.max(0, Number(d.cut) || 0), pin:okPin(d.pin) ? d.pin : null, maxKm:Number(d.maxKm) > 0 ? Number(d.maxKm) : 0 } };
export const hm = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(t || ''); return m ? m[1] * 60 + Number(m[2]) : 0 };
const h12 = t => { const v = hm(t), h = Math.floor(v / 60) % 12 || 12, m = v % 60; return h + (m ? ':' + String(m).padStart(2, '0') : '') };
export const slotLabel = x => `${x.n} ${h12(x.s)}–${h12(x.e)}`;
/* the slots a customer may still pick on a day: on, not started (less the cut-off), not full */
export function slotsOn(date) { const D = dlSet(), c = (S.cat && S.cat.dlc) || {}, now = new Date(), mins = now.getHours() * 60 + now.getMinutes(), today = iso(0);
  return D.slots.filter(x => x && x.id && x.on !== false).map(x => ({ ...x, label:slotLabel(x) })).filter(x => !(date === today && mins >= hm(x.s) - D.cut) && !(Number(x.max) > 0 && (Number(c[date + '|' + x.id]) || 0) >= Number(x.max))) }
export const dlDays = del => { const D = dlSet(); return Array.from({ length:D.ahead + 1 }, (_, i) => iso(i)).filter(d => !del || slotsOn(d).length) };
export const km = (a, b) => { const r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lng - a.lng), h = Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(h))) };
export const fromShop = p => { const D = dlSet(); return D.pin && okPin(p) ? km(D.pin, p) : null };
export const usualSid = () => most(S.orders.filter(o => o.mode === 'delivery' && o.sid).map(o => o.sid));
const most = l => { const m = {}; let b = null; l.forEach(x => { m[x] = (m[x] || 0) + 1; if (b == null || m[x] > m[b]) b = x }); return b };
export const addrText = a => a ? (String(a.t || '').trim() + (String(a.lm || '').trim() ? ', near ' + String(a.lm).trim() : '')).slice(0, 300) : '';
const cleanAddr = a => ({ id:String(a.id || rid()).slice(0, 12), lb:['Home','Work','Other'].includes(a.lb) ? a.lb : 'Other', t:String(a.t || '').trim().slice(0, 240), lm:String(a.lm || '').trim().slice(0, 50), ...(okPin(a) ? { lat:+Number(a.lat).toFixed(6), lng:+Number(a.lng).toFixed(6) } : {}), used:Number(a.used) || 0 });
export function addrPut(a) { const x = cleanAddr(a), l = [x, ...S.addr.filter(y => y.id !== x.id)].sort((p, q) => (q.used || 0) - (p.used || 0)).slice(0, 5); save('addr', l); set({ addr:l }); saveMe(); return x }
export function addrDel(id) { const l = S.addr.filter(y => y.id !== id); save('addr', l); set({ addr:l, form:{ ...S.form, aid:S.form.aid === id ? '' : S.form.aid } }); saveMe() }
/* which address the order goes to: the one picked, or the new one being typed */
export const addrNow = () => S.form.aid && S.form.aid !== 'new' ? S.addr.find(a => a.id === S.form.aid) || null : S.form.aid === 'new' || !S.addr.length ? S.form.na : null;
/* the map: Leaflet + OpenStreetMap tiles, loaded only when a pin is needed. No paid map service. */
let lf = null; export const mapState = { ok:null };
export function leaflet() { if (!lf) lf = (async () => { if (window.L && window.L.map) return window.L; for (const b of ['vendor/leaflet/', 'https://unpkg.com/leaflet@1.9.4/dist/']) { try { await Promise.race([js(b + 'leaflet.js'), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 9000))]); if (window.L && window.L.map) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = b + 'leaflet.css'; document.head.appendChild(l); return window.L } } catch {} } throw new Error('no map') })(); lf.catch(() => { lf = null }); return lf }

/* ---------- navigation, with the phone's back button ---------- */
let depth = 0, shopY = 0; const shape = () => ({ tab:S.tab, fruit:S.fruit, variety:S.variety, sheet:S.sheet });
export function morph(fn) { if (document.startViewTransition && !calm()) { try { return document.startViewTransition(() => flushSync(fn)) } catch {} } fn() }
export function go(o) { if (S.tab === 'shop' && !S.fruit) shopY = scrollY; const was = S.tab, to = { ...shape(), fruit:null, variety:null, sheet:null, ...o }; morph(() => { set({ ...(o.tab ? { fresh:null } : {}), ...to }); if (S.tab !== was) scrollTo(0, S.tab === 'shop' ? shopY : 0) }); try { history.pushState({ a:to }, ''); depth++ } catch {} }
export function back() { if (depth > 0) history.back(); else morph(() => set({ fruit:null, sheet:null })) }
addEventListener('popstate', e => { depth = Math.max(0, depth - 1); const a = (e.state && e.state.a) || { tab:'shop', fruit:null, variety:null, sheet:null }, was = S.tab; if (S.tab === 'shop' && !S.fruit) shopY = scrollY; morph(() => { set({ ...a, fresh:null }); if (a.tab !== was) scrollTo(0, a.tab === 'shop' ? shopY : 0) }) });
let tt; export const toast = m => { clearTimeout(tt); set({ toast:m }); tt = setTimeout(() => set({ toast:null }), 2400) };

/* ---------- catalogue ---------- */
const guessOf = c => { const g = window.guessFruit && window.guessFruit(c); return g && IMG[g.k] ? g : null };
const tidy = s => { s = String(s).replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1) };
/* a quick sale keeps the normal price in 'was' and ends by itself after 'until' */
const priceOf = it => Number(it.was) > 0 && it.until && it.until < iso(0) ? Number(it.was) : Number(it.p) || 0;
/* a wholesale customer's own rate (set by the shop): a fixed rate, or a discount off the shop price, never above it. No deals on top. */
const wsRate = (key, b) => { const w = S.ws; if (!w || !(b > 0)) return 0; const f = w.r && Number(w.r[key]) > 0 ? Math.round(Number(w.r[key]) * 100) / 100 : Number(w.pct) > 0 ? Math.round(b * (1 - Math.min(50, Number(w.pct)) / 100)) : b; return Math.min(b, f) };
/* fruit the owner added (shop/live.fruits): their names, shelf and pictures, over the built-in list */
const SHELF = ['exotic','daily','berry','mango','citrus','date'];
function fruitOf(c) { const b = FRUITS[c] || guessOf(c) || { n:tidy(c), g:'', c:'daily', k:'mixfruit', s:{} }, x = S.cat && S.cat.fruits && S.cat.fruits[c];
  if (!x || typeof x !== 'object' || x.x) return b;
  return { n:x.n || b.n, g:x.g || b.g, c:SHELF.includes(x.c) ? x.c : b.c, k:IMG[x.k] ? x.k : b.k, s:Object.assign({}, b.s, x.s && typeof x.s === 'object' ? x.s : {}) } }
function info(key, it) { const f = fruitOf(it.f), s = f.s[it.s] || (FRUITS[it.f] && guessOf(it.s) ? [tidy(it.s), guessOf(it.s).k] : [tidy(it.s)]), shop = priceOf(it), wr = wsRate(key, shop), price = wr || shop, sale = !wr && Number(it.was) > price;
  const d = !wr && it.d && Number(it.d.b) > 0 && Number(it.d.g) > 0 ? { b:Number(it.d.b), g:Number(it.d.g) } : null;
  const name = it.n || s[0] || tidy(it.s); return { key, fruit:it.f, f, sub:it.s, name, full: name.indexOf(f.n) === 0 || f.n.indexOf(name) === 0 ? name : f.n + ', ' + name, kind:s[1] && IMG[s[1]] ? s[1] : f.k, unit:it.u || 'Kg', price, was:sale ? Number(it.was) : 0, until:sale ? String(it.until || '') : '', deal:d, ws:wr > 0 && wr < shop ? shop : 0, stock:typeof it.st === 'number' ? it.st : null, ph:it.ph || 0, mn:Number(it.mn) || Number(s[2]) || 0 } }
/* the shop sets each fruit to Always, Hidden or Auto; Auto fruit shows only while the shop's stock for it is above 0 */
const shows = i => !!i && i.on && Number(i.p) > 0 && (!i.a || (typeof i.st === 'number' && i.st > 0));
export const items = () => !S.cat || !S.cat.items ? [] : Object.keys(S.cat.items).map(k => { const i = S.cat.items[k]; return shows(i) && i.f && i.s ? info(k, i) : null }).filter(Boolean);
export const find = k => { const i = S.cat && S.cat.items && S.cat.items[k]; return shows(i) ? info(k, i) : null };
export const findAny = k => { const i = S.cat && S.cat.items && S.cat.items[k]; return i && i.f && i.s ? info(k, i) : null };
/* weight moves in 50 g steps from a smallest order: the shop's own setting, or a sensible size for big whole fruit */
export const stepOf = p => p.unit === 'Kg' ? .05 : 1;
export const minOf = p => p.unit !== 'Kg' ? 1 : p.mn > 0 ? Math.max(.05, Math.round(p.mn / .05) * .05) : ({ watermelon:1, teti:.5, pineapple:.5 })[p.kind] || .1;
export const quick = p => p.unit === 'Kg' ? r2(Math.max(.5, minOf(p))) : 1;
export const maxOf = p => { const s = stepOf(p); const top = p.unit === 'Kg' ? 25 : 30, m = p.stock == null ? top : r2(Math.min(top, Math.floor(p.stock / s + 1e-6) * s)); return m + 1e-6 < minOf(p) ? 0 : m };
export const soldOut = p => maxOf(p) <= 0;
export const unit = p => ({ Kg:'kg', Pcs:'pack', Kerat:'crate', Dabi:'small pack' })[p.unit] || String(p.unit).toLowerCase();
export const qty = (q, p) => p.unit === 'Kg' ? (q < 1 ? Math.round(q * 1000) + ' g' : r2(q) + ' kg') : q + ' ' + unit(p) + (q > 1 && !/x$/.test(unit(p)) ? 's' : q > 1 ? 'es' : '');
export const tint = p => TINT[p.kind] || '#DDE2D6';
export const deep = p => DEEP[p.kind] || '#26403F';
export function groups() { const m = {}, out = []; items().forEach(p => { if (!m[p.fruit]) { m[p.fruit] = { f:p.f, fruit:p.fruit, list:[] }; out.push(m[p.fruit]) } m[p.fruit].list.push(p) });
  out.forEach(g => { g.list.sort((a, b) => (soldOut(a) - soldOut(b)) || ((a.unit !== 'Kg') - (b.unit !== 'Kg')) || a.price - b.price); g.out = g.list.every(soldOut); const same = g.list.filter(i => !soldOut(i) && i.unit === g.list[0].unit); g.low = same.length ? Math.min(...same.map(i => i.price)) : 0; g.many = g.list.filter(i => !soldOut(i)).length > 1; g.sale = g.list.some(i => i.was && !soldOut(i)); g.deal = g.list.some(i => i.deal && !soldOut(i)) });
  return out.sort((a, b) => (a.out - b.out) || ((ORDER.indexOf(a.fruit) + 1 || 99) - (ORDER.indexOf(b.fruit) + 1 || 99))) }
export const search = t => { t = t.trim().toLowerCase(); return groups().filter(x => [x.fruit, x.f.n, x.f.g, ...x.list.map(p => p.name + ' ' + p.sub + ' ' + p.kind)].join(' ').toLowerCase().includes(t)) };

/* ---------- what this customer looks at: one small note a day, readable only by the shop ---------- */
let act = null, at; const dev = load('dev', null) || Math.random().toString(36).slice(2, 7); save('dev', dev);
function note() { const d = iso(0); if (!act) act = load('act', null); if (!act || act.date !== d || act.phone !== (S.me && S.me.phone)) act = { phone:S.me ? S.me.phone : '', date:d, v:{}, a:{}, m:[], co:false, ord:0 }; return act }
export function track(k, x) { if (demo || !S.me) return; const n = note(); if (k === 'v' && Object.keys(n.v).length < 40) n.v[x] = (n.v[x] || 0) + 1; if (k === 'a' && x && Object.keys(n.a).length < 60) n.a[x] = 1; if (k === 'm') { x = String(x).trim().toLowerCase().slice(0, 30); if (x.length > 2 && !n.m.includes(x) && n.m.length < 10) n.m.push(x) } if (k === 'co') n.co = true; if (k === 'ord') n.ord++; save('act', n); clearTimeout(at); at = setTimeout(flush, k === 'ord' ? 300 : 6000) }
function flush() { clearTimeout(at); at = 0; if (demo || !S.me || !auth || !auth.currentUser || !act || act.phone !== S.me.phone) return; db.collection('activity').doc(act.phone + '_' + act.date + '_' + dev).set({ ...act, t:Date.now(), cart:S.cart }).catch(console.warn) }
document.addEventListener('visibilitychange', () => { if (document.hidden && at) flush() });

/* ---------- basket ---------- */
/* "buy 2 kg, get 250 g free": the free part never goes past the stock */
export const freeOf = (p, q) => p.deal ? r2(Math.max(0, Math.min(Math.floor(q / p.deal.b + 1e-6) * p.deal.g, p.stock == null ? 1e9 : p.stock - q))) : 0;
export const dealTxt = p => `Buy ${qty(p.deal.b, p)}, get ${qty(p.deal.g, p)} free`;
export const lines = () => Object.keys(S.cart).map(k => { const p = find(k); if (!p) return null; const q = Math.min(S.cart[k], maxOf(p)); return q > 0 ? { p, q, fq:freeOf(p, q), amt:r2(q * p.price) } : null }).filter(Boolean);
/* offer codes: the shop list holds only a scrambled form of each code, so nobody can read the codes off it */
export function hc(c) { c = String(c || '').trim().toUpperCase(); let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < c.length; i++) { const h = c.charCodeAt(i); a = Math.imul(a ^ h, 2654435761); b = Math.imul(b ^ h, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return 'h' + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36) }
const coupon = c => { const x = S.cat && S.cat.coupons && S.cat.coupons[hc(c)]; return x && x.on !== false ? x : null };
export const cpTxt = c => (c.t === 'pct' ? c.v + '% off' : inr(c.v) + ' off') + (Number(c.min) > 0 ? ' on orders of ' + inr(c.min) + ' or more' : '');
export const shownCodes = () => Object.values((S.cat && S.cat.coupons) || {}).filter(c => c && c.on !== false && c.code && !(c.until && c.until < iso(0)));
export function totals() { const l = lines(), sub = r2(l.reduce((s, x) => s + x.amt, 0)), st = settings(); let fee = 0; if (S.form.mode === 'delivery' && l.length) { fee = Number(st.fee) || 0; if (Number(st.freeAbove) > 0 && sub >= Number(st.freeAbove)) fee = 0 }
  const code = String(S.form.code || '').trim().toUpperCase(), c = code && coupon(code); let off = 0, cerr = '';
  if (code) { if (!c) cerr = 'That code isn’t valid.'; else if (c.until && c.until < iso(0)) cerr = 'That code has ended.'; else if (c.once && S.orders.some(o => String(o.cp || '').toUpperCase() === code && !/CANCELLED|DECLINED/.test(o.status))) cerr = 'You have already used this code.';
    else if (sub < (Number(c.min) || 0)) cerr = `This code works on orders of ${inr(c.min)} or more. Add ${inr(Number(c.min) - sub)} more.`;
    else off = c.t === 'pct' ? Math.round(sub * Math.min(90, Number(c.v) || 0) / 100) : Math.min(sub, Math.max(0, r2(c.v))) }
  return { l, sub, fee, off, cp:off ? code : '', cerr, total:r2(sub + fee - off) } }
export function setQty(k, q) { const p = find(k); if (!p) return; q = r2(Math.max(0, Math.min(q, maxOf(p)))); const c = { ...S.cart }; if (q) c[k] = q; else delete c[k]; save('cart', c); set({ cart:c }); track('a', q ? k : '') }
/* crate buttons go to the next 250 g; going under the smallest order takes the fruit out */
export function bump(p, d) { const q = S.cart[p.key] || 0; let v = p.unit === 'Kg' ? r2((d > 0 ? Math.floor(q / .25 + 1.001) : Math.ceil(q / .25 - 1.001)) * .25) : q + d; if (d < 0 && v < minOf(p) - 1e-6) v = q > minOf(p) + 1e-6 ? minOf(p) : 0; setQty(p.key, v); buzz(8) }
export function drop(p) { setQty(p.key, (S.cart[p.key] || 0) + Math.min(quick(p), maxOf(p))); buzz(8) }
export function fav(k, on) { const f = S.favs.filter(x => x !== k); if (on) f.unshift(k); save('favs', f.slice(0, 60)); set({ favs:f.slice(0, 60) }); saveMe() }
export function taste(fruit, v) { const s = { ...S.seen }; if (v == null) delete s[fruit]; else s[fruit] = v; save('seen', s); set({ seen:s }) }
export const resetTaste = () => { save('seen', {}); set({ seen:{} }) };
export function usual() { const m = {}; if (S.me) S.orders.forEach(o => { if (!/CANCELLED|DECLINED/.test(o.status)) o.items.forEach(i => { m[i.k] = (m[i.k] || 0) + 1 }) }); return Object.keys(m).map(find).filter(p => p && !soldOut(p)).sort((a, b) => m[b.key] - m[a.key]).slice(0, 8) }

/* ---------- a box picked from what is in stock, never over budget ---------- */
export const WHO = { me:['Just me',4,.5,{ daily:3, exotic:2, berry:2, citrus:2, mango:2, date:1 }], family:['Family',7,1,{ daily:4, citrus:3, mango:3, exotic:1, berry:1, date:1 }], kids:['Kids',5,.5,{ daily:3, berry:3, citrus:2, mango:2, exotic:.6, date:.3 }], gift:['A gift',6,.5,{ exotic:5, berry:4, date:3, mango:2, citrus:1, daily:1 }] };
export function makeBox(who, budget, seed) { let s = seed * 7919 + 13; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }; R(); const [, n, size, w] = WHO[who];
  const pool = groups().filter(g => !g.out).map(g => { const c = g.list.filter(p => !soldOut(p) && /Kg|Plate|Dabi|Pcs/.test(p.unit) && p.price * quick(p) <= budget * .45 && !/juice/.test(p.kind)); if (!c.length) return null; const liked = c.find(p => S.favs.includes(p.key)); return { p: liked || c[Math.floor(R() * c.length)], w:(w[g.f.c] || 1) * (liked ? 2.5 : 1) * (.25 + R()) } }).filter(Boolean).sort((a, b) => b.w - a.w);
  const out = []; let left = budget; for (const { p } of pool) { if (out.length >= n) break; const q = Math.min(p.unit === 'Kg' ? Math.max(size, minOf(p)) : 1, maxOf(p)), c = r2(q * p.price); if (c <= left && c <= budget * .5) { out.push({ p, q, amt:c }); left -= c } }
  for (let i = 0; i < 30 && out.length; i++) { const x = out[i % out.length], st = x.p.unit === 'Kg' ? .5 : 1, c = st * x.p.price; if (c <= left && x.q + st <= Math.min(maxOf(x.p), size * 4)) { x.q = r2(x.q + st); x.amt = r2(x.q * x.p.price); left -= c } }
  return out }
export const addAll = l => { const c = { ...S.cart }; l.forEach(x => { c[x.p.key] = Math.min(maxOf(x.p), r2((c[x.p.key] || 0) + x.q)) }); save('cart', c); set({ cart:c }); l.forEach(x => track('a', x.p.key)) };

/* ---------- reward: one petal per completed order ---------- */
export function reward() { const n = Math.round(Number(settings().rewardEvery) || 0); if (!(n >= 3 && n <= 20) || !settings().rewardText) return null; const done = S.orders.filter(o => o.status === 'DONE').sort((a, b) => a.createdAtMs - b.createdAtMs);
  /* petals from invited friends sit alongside the ones from orders */
  const ks = done.map(o => { const p = o.items[0] && findAny(o.items[0].k); return p ? p.kind : 'anar' }).concat(Array(Math.max(0, Math.min(60, Number(S.bonus) || 0))).fill('strawberry')), c = ks.length, ready = Math.max(0, Math.floor(c / n) - (Number(S.claimed) || 0)), at = c % n;
  return { n, at: ready && !at ? n : at, ready, text:settings().rewardText, petals:at || !ready ? ks.slice(c - at) : ks.slice(-n) } }
/* ---------- invite a friend: a short code per number; the shop approves the petals after the friend's first completed order ---------- */
export const rc = p => 'R' + hc('ref:' + p).slice(1, 6).toUpperCase();
{ const r = (new URLSearchParams(location.hash.slice(1)).get('ref') || '').toUpperCase(); if (/^R[A-Z0-9]{5}$/.test(r) && !load('me', null)) save('ref', r) }
export const inviteLink = () => S.me ? location.origin + location.pathname + '#ref=' + rc(S.me.phone) : '';
/* ---------- bought together: pairs the shop worked out from its own orders ---------- */
export function together() { const t = S.cat && S.cat.together, m = t && t.m; if (!m || settings().together === false) return []; const sc = {}; Object.keys(S.cart).forEach(k => (Array.isArray(m[k]) ? m[k] : []).forEach((x, i) => { if (!S.cart[x]) sc[x] = (sc[x] || 0) + 3 - i }));
  return Object.keys(sc).map(find).filter(p => p && !soldOut(p)).sort((a, b) => sc[b.key] - sc[a.key]).slice(0, 3) }

/* ---------- ordering ---------- */
let db = null, auth = null, unsub = null;
const timed = (p, ms) => new Promise((ok, no) => { const t = setTimeout(() => no(new Error('timeout')), ms); p.then(v => { clearTimeout(t); ok(v) }, e => { clearTimeout(t); no(e) }) });
const rid = () => { const a = new Uint8Array(15), c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; crypto.getRandomValues(a); return [...a].map(x => c[x % 32]).join('') };
export const keepWho = o => { const w = { ...S.who, ...o }; save('who', w); set({ who:w }) };
export const setForm = o => set({ form:{ ...S.form, ...o }, err:'' });
export async function place() { if (S.sending) return; if (!S.me) { set({ asked:true, gate:{ step:'phone', phone:'' } }); return }
  const name = (S.who.name || '').trim(), F = S.form, del = F.mode === 'delivery', A = del ? addrNow() : null, addr = addrText(A), bad = (err, at) => { set({ err }); const e = document.getElementById(at); if (e) e.focus() }, sl = del ? slotsOn(F.date).find(x => x.id === F.sid) : null, far = del && fromShop(A), mx = dlSet().maxKm;
  if (!name) return bad('Enter your name.', 'fn'); if (totals().cerr) return bad(totals().cerr + ' Fix it, or clear the code.', 'fc');
  if (del && !sl) return bad('Pick a delivery time slot.', 'slot'); if (del && (!A || String(A.t || '').trim().length < 8)) return bad('Enter your full delivery address: house or flat, street and area.', 'fa');
  if (del && !okPin(A) && mapState.ok !== false) return bad('Drop a pin on the map at your door, or tap Use my location.', 'pin'); if (del && mx && far > mx) return bad(`Too far for delivery (${far.toFixed(1)} km, we deliver up to ${mx} km). Choose pickup at the shop.`, 'pin');
  if (Object.keys(S.cart).some(k => { const p = find(k); return !p || S.cart[k] > maxOf(p) })) { const c = {}; lines().forEach(x => { c[x.p.key] = x.q }); save('cart', c); set({ cart:c }); return bad('Stock changed while you were shopping. We updated your crate, so please check it and order again.') }
  saveMe(); const t = totals(), draft = load('draft', null) || { id:rid() }, rw = reward(); save('draft', draft);
  let o = { no:'A-' + draft.id.slice(0, 5), name, phone:S.me.phone, mode:F.mode, address:del ? addr : '', date:F.date, slot:del ? sl.label : '', ...(del ? { sid:sl.id, lm:String(A.lm || '').trim().slice(0, 50), ...(okPin(A) ? { pin:{ lat:+Number(A.lat).toFixed(6), lng:+Number(A.lng).toFixed(6) } } : {}) } : {}), note:((F.reward && rw && rw.ready ? 'USE REWARD. ' : '') + F.note.trim()).slice(0, 200), fee:t.fee, total:t.total, status:'NEW', createdAtMs:Date.now(), items:t.l.map(x => ({ k:x.p.key, label:x.p.full, q:x.q, u:x.p.unit, r:x.p.price, ...(x.fq ? { fq:x.fq } : {}) })), ...(t.off ? { cp:t.cp, off:t.off } : {}), ...(S.ws && S.ws.cr !== false && F.credit ? { credit:true } : {}) };
  const keep = () => { if (del) { const x = addrPut({ ...A, id:A.id || rid(), used:Date.now() }); S.form = { ...S.form, aid:x.id, na:{ lb:'Home', t:'', lm:'' } } } };
  if (demo) { keep(); return done({ id:draft.id, ...o }) }
  set({ sending:true, err:'' });
  try { if (!auth || !auth.currentUser) throw { code:'login' }; o.uid = auth.currentUser.uid; const ref = db.collection('orders').doc(draft.id);
    try { await timed(ref.set(o), 15000) } catch (e) { if (!e || e.code !== 'permission-denied') throw e; const s = await ref.get().catch(() => null); if (s && s.exists) o = s.data(); else throw e }
    keep(); done({ id:draft.id, ...o }) } catch (e) { console.warn(e); set({ sending:false }); bad(e && e.code === 'permission-denied' ? 'The shop could not accept this order. Please call the shop.' : 'We couldn’t confirm your order. Check your internet and tap again. It won’t be sent twice.') } }
function done(o) { const orders = [o, ...S.orders.filter(x => x.id !== o.id)]; save(P + 'orders', orders); save('cart', {}); save('draft', null); S.cart = {}; track('ord'); buzz([20, 60, 20]); morph(() => { set({ orders, cart:{}, sending:false, fresh:o.id, tab:'you', fruit:null, sheet:null, form:{ ...S.form, note:'', reward:false, code:'' } }); scrollTo(0, 0) }); try { history.pushState({ a:{ tab:'you', fruit:null, variety:null, sheet:null } }, ''); depth++ } catch {} }
export async function cancel(id) { const put = () => { const orders = S.orders.map(o => o.id === id ? { ...o, status:'CANCELLED' } : o); save(P + 'orders', orders); set({ orders }) }; if (demo) return put(); try { await timed(db.collection('orders').doc(id).update({ status:'CANCELLED' }), 12000); put() } catch { toast('Could not cancel here. Please call the shop.') } }
export function redo(o) { addAll(o.items.map(i => ({ p:find(i.k), q:Number(i.q) || 0 })).filter(x => x.p && !soldOut(x.p))); const a = o.mode === 'delivery' && S.addr.find(x => addrText(x) === o.address); set({ form:{ ...S.form, mode:o.mode === 'pickup' ? 'pickup' : 'delivery', ...(a ? { aid:a.id } : {}), ...(o.sid ? { sid:o.sid } : {}) } }); go({ tab:'box' }) }
/* preview only: lets the owner see the stamp card fill */
export function demoComplete(id) { const orders = S.orders.map(o => o.id === id ? { ...o, status:'DONE' } : o); save(P + 'orders', orders); set({ orders }) }

/* ---------- sign in: phone number + a PIN the customer chooses, no SMS ----------
   Firebase keeps it as an email login: <phone>-<version>@example.com. The version changes when the shop resets a PIN. */
let ready; const sdk = new Promise(ok => { ready = ok });
export const locked = () => S.gate.step === 'name' || (!S.me && (S.asked || settings().gate !== 'order'));
export const G = o => set({ gate:{ ...S.gate, ...o } });
const mail = (p, v) => p + '-' + v + '@example.com', pass = (p, pin) => 'alpna-' + pin + '-' + p;
const easy = (pin, p) => /^(\d)\1{5}$/.test(pin) || '01234567890'.includes(pin) || '09876543210'.includes(pin) || p.endsWith(pin) || p.startsWith(pin);
export async function checkPin(pin) { if (S.gate.busy) return; const p = S.gate.phone; G({ busy:true, err:'' }); if (demo) { G({ pin }); return setTimeout(() => signedIn({ uid:'demo', email:mail(p, 0) }), 350) }
  try { await timed(sdk, 20000); const r = await timed(db.collection('pins').doc(p).get(), 15000), v = r.exists ? r.data().v : 0;
    try { await timed(auth.signInWithEmailAndPassword(mail(p, v), pass(p, pin)), 20000) } catch (e) { if (!/invalid-credential|login-credentials|user-not-found|wrong-password|internal-error/.test((e && e.code) || '')) throw e; if (r.exists) throw { code:'wrong' };
      /* not a known login: either a first visit or a wrong PIN. Creating the account tells us which. */
      if (easy(pin, p)) throw { code:'easy' }; try { G({ pin }); await timed(auth.createUserWithEmailAndPassword(mail(p, 0), pass(p, pin)), 20000) } catch (x) { G({ pin:'' }); throw /already-in-use/.test((x && x.code) || '') ? { code:'wrong' } : x } } }
  catch (e) { console.warn(e); const c = (e && e.code) || ''; G({ busy:false, n:(S.gate.n || 0) + 1, err:c === 'wrong' ? 'That PIN doesn’t match this number. Try again.' : c === 'easy' ? 'That PIN isn’t right, or is too easy to guess. New here? Choose a different one.' : /too-many/.test(c) ? 'Too many tries. Please wait a few minutes.' : /not-allowed/.test(c) ? 'Sign-in isn’t set up fully yet. Please call the shop.' : 'We couldn’t sign you in. Check your internet and try again.' }) } }
export const finishName = n => { keepWho({ name:n }); saveMe(); set({ gate:{ step:'phone', phone:'' }, asked:false }) };
function forget() { act = null; clearTimeout(at); at = 0; ['act','orders','demo_orders','cart','who','draft','favs','seen','claimed','bonus','ws','addr'].forEach(k => save(k, null)); if (unsub) { unsub(); unsub = null } Object.assign(S, { orders:[], cart:{}, who:{}, favs:[], seen:{}, claimed:0, bonus:0, addr:[] }) }
async function signedIn(u) { const ph = u.email.slice(0, 10); if (load('last', ph) !== ph) forget(); save('last', ph); const me = { uid:u.uid, phone:ph }; save(P + 'me', me); set({ me, asked:false }); track('open'); const end = () => set({ gate:{ step:S.who.name ? 'phone' : 'name', phone:'', pin:S.gate.pin } });
  if (demo) return end(); watch(); const ref = db.collection('customers').doc(ph);
  try { const s = await timed(ref.get(), 12000), d = s.exists ? s.data() : {}; const w = { ...S.who, name:S.who.name || d.name || '', address:S.who.address || d.address || '' }; save('who', w); const favs = [...new Set([...S.favs, ...(Array.isArray(d.favs) ? d.favs : [])])].slice(0, 60); save('favs', favs); { const m = {}; [...(Array.isArray(d.addr) ? d.addr : []), ...S.addr].forEach(a => { if (a && a.id && String(a.t || '').trim()) m[a.id] = cleanAddr(a) }); let l = Object.values(m); if (!l.length && String(d.address || w.address || '').trim().length >= 8) l = [cleanAddr({ id:rid(), lb:'Home', t:d.address || w.address })]; l = l.sort((p, q) => (q.used || 0) - (p.used || 0)).slice(0, 5); save('addr', l); S.addr = l } save('claimed', d.claimed || 0); save('bonus', d.bonus || 0); set({ who:w, favs, claimed:d.claimed || 0, bonus:d.bonus || 0 }); db.collection('rates').doc(ph).get().then(r => { const w = r.exists ? r.data() : null; save('ws', w); set({ ws:w }) }).catch(() => {}); const inv = load('ref', ''); ref.set({ phone:ph, lastSeenMs:Date.now(), ...(s.exists ? {} : { createdAtMs:Date.now(), ...(/^R[A-Z0-9]{5}$/.test(inv) && inv !== rc(ph) ? { ref:inv } : {}) }) }, { merge:true }).then(() => save('ref', null)).catch(console.warn); end() } catch (e) { console.warn(e); if (e && e.code === 'permission-denied') { signOut(); G({ err:'Please sign in again. Your PIN may have been reset by the shop.' }) } else set({ gate:{ step:'phone', phone:'' } }) } }
let st; function saveMe() { if (demo || !S.me || !auth || !auth.currentUser) return; clearTimeout(st); st = setTimeout(() => { if (S.me) db.collection('customers').doc(S.me.phone).set({ phone:S.me.phone, name:(S.who.name || '').trim().slice(0, 60), address:addrText(S.addr[0]) || (S.who.address || '').trim().slice(0, 300), addr:S.addr.slice(0, 5), favs:S.favs, lastSeenMs:Date.now() }, { merge:true }).catch(console.warn); if ((S.who.name || '').trim()) db.collection('dir').doc(S.me.phone).set({ n:S.who.name.trim().slice(0, 60), at:Date.now() }).catch(console.warn) }, 700) }
export function signOut() { forget(); save(P + 'me', null); set({ me:null, ws:null, fresh:null, tab:'shop', gate:{ step:'phone', phone:'' } }); if (auth) auth.signOut() }
function watch() { if (unsub || !auth.currentUser) return; unsub = db.collection('orders').where('phone', '==', S.me.phone).onSnapshot(s => { if (s.metadata && s.metadata.fromCache) return; const a = []; s.forEach(d => a.push({ ...d.data(), id:d.id })); a.sort((x, y) => y.createdAtMs - x.createdAtMs); save('orders', a); set({ orders:a }) }, () => { unsub = null }) }

/* ---------- a link from the shop's WhatsApp message: puts the customer's usual in the crate, and fills in a code ---------- */
let linked = false; function fromLink() { if (linked || !S.cat) return; linked = true; const h = location.hash.slice(1); if (!/(^|&)(add|code)=/.test(h)) return; const q = new URLSearchParams(h), add = q.get('add') || '', code = (q.get('code') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
  try { history.replaceState(history.state, '', location.pathname + location.search) } catch {}
  const l = add.split(',').slice(0, 20).map(s => { const i = s.lastIndexOf('*'), p = i > 0 && find(s.slice(0, i)), n = Number(s.slice(i + 1)); if (!p || soldOut(p) || !(n > 0)) return null; const st = stepOf(p); return { p, q:r2(Math.max(minOf(p), Math.min(maxOf(p), Math.round(n / st) * st))) } }).filter(Boolean);
  set({ form:{ ...S.form, ...(code ? { code } : {}), ...(S.addr[0] ? { aid:S.addr[0].id } : {}), ...(usualSid() ? { sid:usualSid() } : {}) } }); if (l.length) { const c = { ...S.cart }; l.forEach(x => { c[x.p.key] = x.q }); save('cart', c); set({ cart:c, tab:'box', fruit:null, sheet:null }); l.forEach(x => track('a', x.p.key)) }
  if (l.length || code) toast(l.length ? 'Your usual is in your crate' + (code ? ', with code ' + code : '') : 'Code ' + code + ' is ready at checkout') }

/* ---------- the shop's own photos, fetched once ---------- */
const got = {}; function getPhotos() { items().filter(p => p.ph && got[p.key] !== p.ph).forEach(p => { got[p.key] = p.ph; const url = 'https://photo.local/' + encodeURIComponent(p.key) + '/' + p.ph, put = d => { if (/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(d || '')) set({ photos:{ ...S.photos, [p.key]:d } }) };
  const net = c => db.collection('photos').doc(encodeURIComponent(p.key)).get().then(s => { if (s.exists) { put(s.data().d); if (c) c.put(url, new Response(s.data().d)).catch(() => {}) } }).catch(() => {});
  if (window.caches) caches.open('alpna-photos').then(c => c.match(url).then(r => r ? r.text().then(put) : net(c))).catch(() => net()); else net() });
  const gone = Object.keys(S.photos).filter(k => !(S.cat.items[k] && S.cat.items[k].ph)); if (gone.length) { const ph = { ...S.photos }; gone.forEach(k => { delete ph[k]; delete got[k] }); set({ photos:ph }) } }
const js = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = no; document.head.appendChild(s) });
export async function start() { if (demo) { const rate = { Kg:[90,140,180,240,320], Box:[650,900,1200], Kerat:[800,1100], Peti:[1400], Plate:[150,220], Dabi:[180], Can:[60], Pcs:[280] }; let n = 0; const cat = { settings:{ name:'Alpna', fee:40, freeAbove:800, min:200, open:true, dl:{ pin:{ lat:22.3039, lng:70.8022 }, maxKm:12 }, rewardEvery:8, rewardText:'500 g of seasonal fruit, free' }, items:{} };
    const un = s => { s = s.toUpperCase(); return /BOX/.test(s) ? 'Box' : /KER[AE]T/.test(s) ? 'Kerat' : /PETI/.test(s) ? 'Peti' : /PLATE/.test(s) ? 'Plate' : /DABI/.test(s) ? 'Dabi' : /CAN/.test(s) ? 'Can' : /PCS/.test(s) ? 'Pcs' : 'Kg' };
    Object.keys(FRUITS).forEach(f => Object.keys(FRUITS[f].s).forEach(s => { const u = un(s); n++; cat.items[f + '::' + s] = { f, s, u, p:rate[u][n * 7 % rate[u].length], on:true, st:f === 'APRICOT' ? 0 : n % 9 === 4 ? 3 : null } }));
    /* sample offers: a quick sale, a multi-buy deal and a code shown at checkout */
    Object.keys(cat.items).forEach(k => { const i = cat.items[k]; if (i.f === 'STRAWBERRY' && i.u === 'Kg' || i.f === 'CHIKU') { i.was = i.p; i.p = Math.round(i.p * .85); i.until = iso(1) } if (i.f === 'ORANGE' || i.f === 'KIWI' && i.u === 'Kg') i.d = { b:2, g:.25 } });
    cat.coupons = { [hc('FRESH10')]:{ t:'pct', v:10, min:500, once:true, on:true, code:'FRESH10' } }; cat.settings.refPetals = 2;
    cat.together = { at:iso(0), m:{ 'KIWI::KV-GOLD':['DRAGON::DG-RED','BLUE BERRY::BLUEBERRY'], 'KIWI::KV-GREEN':['DRAGON::DG-RED','ANAR::ANAR'], 'ORANGE::ORANGE':['SANTRA::SANTRA','ANAR::ANAR'], 'ANAR::ANAR':['KIWI::KV-GREEN','APPLE::AP-DILLISAN'] } }; set({ cat }); fromLink(); return }
  const b = 'https://www.gstatic.com/firebasejs/10.12.5/firebase-';
  try { if (!window.firebase) { await js(b + 'app-compat.js'); await Promise.all([js(b + 'auth-compat.js'), js(b + 'firestore-compat.js')]) } const fb = window.firebase; fb.initializeApp(window.SHOP_FIREBASE_CONFIG); db = fb.firestore(); auth = fb.auth(); ready();
    auth.onAuthStateChanged(u => { if (u && /^\d{10}-\d+@example\.com$/.test(u.email || '')) signedIn(u); else if (S.me) { forget(); save('me', null); set({ me:null, ws:null }) } });
    db.collection('shop').doc('live').onSnapshot(s => { if (!s.exists && s.metadata && s.metadata.fromCache) { if (!S.cat) set({ fail:true }); return } liveCat = s.exists ? s.data() : { items:{}, settings:{} }; pubCat(); getPhotos(); fromLink() }, e => { console.warn(e); set({ fail:true }) });
    db.collection('shop').doc('stock').onSnapshot(s => { stockM = s.exists ? (s.data().m || {}) : null; pubCat() }, e => console.warn(e))
  } catch (e) { console.warn(e); set({ fail:true }) } }
