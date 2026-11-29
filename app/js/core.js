import { CURS, COUNTRIES, TEMPLATES, CHECK_BASE, PACK } from "./data.js?v=14";

export const uid = () => Math.random().toString(36).slice(2, 10);
export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export const clone = o => JSON.parse(JSON.stringify(o));

/* ---------- i18n: kunci = teks BM ---------- */
import { EN } from "./i18n.js?v=14";
let LANG = "ms";
export const setLang = l => { LANG = l === "en" ? "en" : "ms"; document.documentElement.lang = LANG; };
export const getLang = () => LANG;
export function t(s, v) {
  let r = LANG === "en" && EN[s] ? EN[s] : s;
  if (v) for (const k in v) r = r.split("{" + k + "}").join(v[k]);
  return r;
}

/* ---------- format ---------- */
export const RM = v => "RM " + Math.round(v || 0).toLocaleString("en-MY");
export const RM2 = v => "RM " + (v || 0).toLocaleString("en-MY", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
export const sym = c => c === "MYR" ? "RM" : (CURS[c] ? CURS[c][2] : c);
export const fmtCur = (amt, cur) => cur === "MYR" ? RM2(+amt || 0) : sym(cur) + " " + (+amt || 0).toLocaleString("en-MY", { maximumFractionDigits: 2 });

const MS_M = ["Jan","Feb","Mac","Apr","Mei","Jun","Jul","Ogo","Sep","Okt","Nov","Dis"], EN_M = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const MS_D = ["Ahd","Isn","Sel","Rab","Kha","Jum","Sab"], EN_D = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
export function dayDateObj(trip, i) { if (!trip.start) return null; const d = new Date(trip.start + "T00:00:00"); if (isNaN(d)) return null; d.setDate(d.getDate() + i); return d; }
export function fmtDate(d, withYear = true) { if (!d) return ""; const M = LANG === "en" ? EN_M : MS_M, D = LANG === "en" ? EN_D : MS_D; return `${D[d.getDay()]}, ${d.getDate()} ${M[d.getMonth()]}${withYear ? " " + d.getFullYear() : ""}`; }
export const dayDate = (trip, i, y = true) => fmtDate(dayDateObj(trip, i), y);
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/* ---------- duit ---------- */
export const pax = t => Math.max(1, (+t.adults || 0) + (+t.kids || 0));
export const toRM = (t, amt, cur) => (+amt || 0) * (cur === "MYR" ? 1 : (+t.rate || 0));
export function lineLocal(t, x) { // jumlah dalam mata wang item
  if (x.per !== "pax") return +x.amount || 0;
  const a = +x.amount || 0, c = x.amountChild === "" || x.amountChild == null ? a : +x.amountChild;
  const ad = +t.adults || 0, k = +t.kids || 0;
  return ad + k === 0 ? a : a * ad + c * k;
}
export const lineRM = (t, x) => toRM(t, lineLocal(t, x), x.cur);
export const stayRM = (t, s) => toRM(t, s.amount, s.cur) * (+s.nights || 0);
export function totals(t) {
  const cat = { transport:0, food:0, ticket:0, shop:0, stay:0, other:0 };
  let cashLocal = 0, cardRM = 0, cashRM = 0;
  const addPay = (x, v) => { if (x.pay === "card") cardRM += v; else { cashRM += v; if (x.cur !== "MYR") cashLocal += lineLocal(t, x); } };
  const days = t.days.map(d => d.items.reduce((s, x) => { const v = lineRM(t, x); cat[x.cat] = (cat[x.cat] || 0) + v; addPay(x, v); return s + v; }, 0));
  let stays = 0; t.stays.forEach(s => { const v = stayRM(t, s); stays += v; cat.stay += v; });
  let fixed = 0; t.fixed.forEach(f => { const v = lineRM(t, f); fixed += v; cat[f.cat] = (cat[f.cat] || 0) + v; });
  const daySum = days.reduce((a, b) => a + b, 0);
  const actualCat = { transport:0, food:0, ticket:0, shop:0, stay:0, other:0 }; let actual = 0;
  (t.expenses || []).forEach(e => { if (e.type === "transfer") return; const v = toRM(t, e.amount, e.cur); actual += v; actualCat[e.cat] = (actualCat[e.cat] || 0) + v; });
  return { cat, days, stays, fixed, daySum, total: daySum + stays + fixed, cashLocal, cashRM, cardRM, actual, actualCat };
}

/* ---------- split bill ---------- */
// Pecahan setiap ahli: dibayar, bahagian, baki (rekod "sudah bayar" = transfer, tidak dikira sebagai belanja)
export function memberBreakdown(t) {
  const out = {}; (t.members || []).forEach(m => out[m.id] = { paid: 0, share: 0, sent: 0, recv: 0 });
  (t.expenses || []).forEach(e => {
    const v = toRM(t, e.amount, e.cur);
    if (e.type === "transfer") { const to = e.split?.[0]; if (out[e.paidBy]) out[e.paidBy].sent += v; if (out[to]) out[to].recv += v; return; }
    const among = (e.split && e.split.length ? e.split : Object.keys(out)).filter(id => id in out);
    if (out[e.paidBy]) out[e.paidBy].paid += v; among.forEach(id => out[id].share += v / (among.length || 1));
  });
  return out;
}
export function balances(t) {
  const bal = {}; (t.members || []).forEach(m => bal[m.id] = 0);
  (t.expenses || []).forEach(e => {
    const v = toRM(t, e.amount, e.cur); const among = (e.split && e.split.length ? e.split : Object.keys(bal)).filter(id => id in bal);
    if (!(e.paidBy in bal) || !among.length) return;
    bal[e.paidBy] += v; const share = v / among.length; among.forEach(id => bal[id] -= share);
  });
  return bal;
}
export function settle(bal) {
  const cred = [], debt = [];
  Object.entries(bal).forEach(([id, v]) => { if (v > 0.5) cred.push([id, v]); else if (v < -0.5) debt.push([id, -v]); });
  cred.sort((a, b) => b[1] - a[1]); debt.sort((a, b) => b[1] - a[1]);
  const out = []; let i = 0, j = 0;
  while (i < debt.length && j < cred.length) {
    const p = Math.min(debt[i][1], cred[j][1]); out.push({ from: debt[i][0], to: cred[j][0], amt: p });
    debt[i][1] -= p; cred[j][1] -= p; if (debt[i][1] < 0.5) i++; if (cred[j][1] < 0.5) j++;
  }
  return out;
}

/* ---------- jarak ---------- */
export function km(a, b) {
  if (a?.lat == null || b?.lat == null) return null;
  const R = 6371, r = x => x * Math.PI / 180, dLa = r(b.lat - a.lat), dLo = r(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export function travelHint(d) { // anggaran kasar
  if (d == null) return "";
  if (d < 1.2) return t("~{m} min jalan kaki", { m: Math.max(2, Math.round(d / 4.5 * 60)) });
  if (d < 25) return t("~{m} min tren/teksi", { m: Math.round(8 + d / 22 * 60) });
  return t("~{h} jam perjalanan", { h: (d / 60 + .3).toFixed(1) });
}

/* ---------- trip ---------- */
export function newItem(o = {}) { return Object.assign({ id: uid(), time: "", title: "", place: "", lat: null, lng: null, cat: "ticket", amount: 0, amountChild: "", cur: "MYR", per: "pax", pay: "cash", status: "none", ref: "", link: "", hours: "", bookEarly: false, note: "", refs: [] }, o); }
export function checklistFor(t, weather) {
  const L = []; const add = (g, text) => L.push({ id: uid(), g, text, done: false });
  CHECK_BASE.forEach(([g, x]) => add(g, x));
  const c = COUNTRIES[t.country]; if (c && t.country !== "MY") add("Dokumen", "Visa / kebenaran masuk: " + c.n);
  if (c) add("Telefon & internet", "Adaptor plag " + c.plug);
  PACK.base.forEach(([g, x]) => add(g, x));
  if (+t.kids) PACK.kids.forEach(([g, x]) => add(g, x));
  if (t.type === "umrah") PACK.umrah.forEach(([g, x]) => add(g, x));
  if (weather) { if (weather.min < 12) PACK.cold.forEach(([g, x]) => add(g, x)); if (weather.max > 27) PACK.hot.forEach(([g, x]) => add(g, x)); if (weather.rain > 30) PACK.rain.forEach(([g, x]) => add(g, x)); }
  return L;
}
export function migrate(tr) {
  const t = Object.assign({ v: 2, country: "", type: "leisure", dailyBudget: 0, members: [], expenses: [], checklist: [], flights: [], notes: "", stays: [], fixed: [], days: [], from: "Kuala Lumpur", adults: 2, kids: 0, cur: "MYR", rate: 1, budget: 0, lat: null, lng: null, tz: "", rateAuto: false, rateDate: "", updated: Date.now() }, tr);
  t.days.forEach(d => d.items = (d.items || []).map(x => newItem(Object.assign({}, x, { per: x.per === "group" ? "group" : (x.per || "pax") }))));
  t.fixed = t.fixed.map(f => Object.assign({ pay: "card", status: "none", ref: "", link: "", amountChild: "" }, f, { per: f.per === "group" ? "group" : "pax" }));
  t.stays = t.stays.map(s => Object.assign({ status: "none", ref: "", link: "", lat: null, lng: null, pay: "card" }, s));
  if (!t.members.length) t.members = [{ id: uid(), name: t.ownerName || "Saya" }];
  if (!t.checklist.length) t.checklist = checklistFor(t);
  if (!t.country) { const hit = Object.entries(COUNTRIES).find(([, c]) => c.cur === t.cur); if (hit) t.country = hit[0]; }
  t.v = 2; return t;
}
export function fromTemplate(key, startISO) {
  const p = TEMPLATES.find(x => x.key === key); if (!p) return null;
  const st = startISO || (() => { const d = new Date(); d.setMonth(d.getMonth() + 3); d.setDate(10); return iso(d); })();
  const c = COUNTRIES[p.country];
  const t = {
    id: uid(), example: true, template: key, name: p.name, dest: p.dest, country: p.country, from: "Kuala Lumpur", start: st, adults: p.adults, kids: p.kids,
    cur: p.cur, rate: CURS[p.cur]?.[1] || 1, budget: p.budget, dailyBudget: 0, type: p.type || "leisure", lat: p.lat, lng: p.lng, tz: c?.tz || "",
    stays: p.stays.map(([name, place, nights, amount, station, lat, lng, note]) => ({ id: uid(), name, place, nights, amount, cur: p.cur, station, lat, lng, note: note || "", status: "none", ref: "", link: "", pay: "card" })),
    fixed: p.fixed.map(([title, cat, amount, cur, per]) => ({ id: uid(), title, cat, amount, cur, per: per === "p" ? "pax" : "group", note: "", pay: "card", status: "none", ref: "", link: "", amountChild: "" })),
    days: p.days.map(([title, items]) => ({ id: uid(), title, items: items.map(([time, title, place, cat, amount, per, lat, lng, note]) => newItem({ time, title, place, cat, amount, cur: p.cur, per: per === "p" ? "pax" : "group", lat, lng, note: note || "", pay: cat === "shop" || cat === "food" ? "cash" : "cash" })) })),
    members: [], expenses: [], checklist: [], notes: p.notes || "",
    flights: (p.flights || []).map(([airline, no, from, to, dOff, depTime, aOff, arrTime]) => { const d = n => { const x = new Date(st + "T00:00:00"); x.setDate(x.getDate() + n); return iso(x); }; return { id: uid(), airline, no, from, to, depDate: d(dOff), depTime, arrDate: d(aOff), arrTime, pnr: "", seat: "", terminal: "", baggage: "", note: "" }; })
  };
  return migrate(t);
}
export function blankTrip(o) {
  const cur = o.cur || "MYR", n = Math.max(1, Math.min(30, +o.days || 4)); const c = COUNTRIES[o.country];
  return migrate({ id: uid(), name: o.name || (t("Trip ke ") + (o.dest || "…")), dest: o.dest || "", country: o.country || "", start: o.start || iso(new Date()),
    adults: +o.adults || 1, kids: +o.kids || 0, cur, rate: cur === "MYR" ? 1 : (CURS[cur]?.[1] || 1), budget: +o.budget || 0, type: o.type || "leisure", tz: c?.tz || "",
    days: Array.from({ length: n }, (_, i) => ({ id: uid(), title: i === 0 ? t("Tiba") : (i === n - 1 ? t("Pulang") : t("Hari") + " " + (i + 1)), items: [] })) });
}

/* ---------- storan tempatan ---------- */
const KEY = "jalankira.v1";
export function loadLocal() {
  try { const r = localStorage.getItem(KEY); if (r) { const p = JSON.parse(r); if (p && p.trips && p.trips.length) { p.trips = p.trips.map(migrate); return p; } } } catch (e) {}
  const tr = fromTemplate("tokyo"); return { trips: [tr], cur: tr.id, tab: "summary", prefs: {} };
}
export function saveLocal(S) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
