import { CATS, CURS, COUNTRIES, TEMPLATES } from "./data.js";
import * as C from "./core.js";
import * as A from "./api.js";
const { t, esc, uid, RM, RM2, fmtCur } = C;

/* ================= state ================= */
let S = C.loadLocal();
S.prefs = S.prefs || {};
const R = { user: null, sync: "off", shareView: null, dirty: new Set(), wx: {}, menu: false, map: null, mapDay: "all", todayIdx: null, online: navigator.onLine, files: {} };
C.setLang(S.prefs.lang || "ms");
applyTheme();
const T = () => R.shareView || S.trips.find(x => x.id === S.cur) || S.trips[0];
const RO = () => !!R.shareView || T()?.server?.role === "view";
const svg = (p, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  plus: '<path d="M12 5v14M5 12h14"/>', map: '<path d="M9 18 3 21V6l6-3 6 3 6-3v15l-6 3z"/><path d="M9 3v15M15 6v15"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M17 11a2.5 2.5 0 1 0 0-5M21 20a5 5 0 0 0-4-4.9"/>',
  plane: '<path d="M10.5 13.5 3 11l1.5-1.5 7 1L16 6c1-1 3-1.5 3.5-1S19 7.5 18 8.5L13.5 13l1 7L13 21.5z"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 8h.01M11 12h1v5h1"/>',
  grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', home: '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M10 21v-6h4v6"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  dots: '<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>', nav: '<path d="M3 11 21 3l-8 18-2-8z"/>',
  print: '<path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>', moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>', clip: '<path d="m21 11-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7"/>',
  today: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', sort: '<path d="M7 4v16M3 16l4 4 4-4M17 20V4M13 8l4-4 4 4"/>', pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  wallet: '<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 10h18M16 15h2"/>', list: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="m4 6 1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>'
};
const PALETTE = ["#2F6FDB", "#E8962E", "#8E4FD6", "#D6457A", "#0B7A6E", "#C2413A", "#1E8A4C", "#7A869C", "#B86A0C", "#3A9BC8"];
const dayColor = i => PALETTE[i % PALETTE.length];
const mapQ = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
const mapLL = (x, tr) => x.lat != null ? `https://www.google.com/maps/search/?api=1&query=${x.lat},${x.lng}` : mapQ((x.place || x.name || x.title) + (tr?.dest ? ", " + tr.dest : ""));
const navTo = x => x.lat != null ? `https://www.google.com/maps/dir/?api=1&destination=${x.lat},${x.lng}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(x.place || x.title)}`;
const STATUS = { none: ["Belum tempah", ""], booked: ["Dah tempah", "acc"], paid: ["Dah bayar", "ok"] };

/* ================= persist & sync ================= */
let saveTimer;
function touch(tr = T()) {
  if (R.shareView) return;
  tr.updated = Date.now(); delete tr.example; C.saveLocal(S);
  if (R.user && tr.server?.role !== "view") { R.dirty.add(tr.id); clearTimeout(saveTimer); saveTimer = setTimeout(pushDirty, 1200); setSync("busy"); }
}
function persist() { C.saveLocal(S); }
function setSync(s) { R.sync = s; const el = document.getElementById("syncDot"); if (el) { el.className = "sync " + s; el.title = { ok: t("Disegerakkan"), busy: t("Menyimpan…"), err: t("Gagal segerak, akan cuba lagi"), off: t("Disimpan dalam peranti ini") }[s] || ""; } }
function stripLocal(tr) { const c = C.clone(tr); delete c.server; delete c.example; return c; }
async function pushDirty() {
  if (!R.user) return;
  for (const id of [...R.dirty]) {
    const tr = S.trips.find(x => x.id === id); if (!tr) { R.dirty.delete(id); continue; }
    try {
      const res = await A.api("save", { id: tr.id, version: tr.server?.version || 0, data: stripLocal(tr) });
      tr.server = Object.assign(tr.server || {}, { version: res.version, role: res.role || tr.server?.role || "owner" }); R.dirty.delete(id);
    } catch (e) {
      if (e.status === 409 && e.data?.trip) { Object.assign(tr, C.migrate(e.data.trip.data), { server: { version: e.data.trip.version, role: e.data.trip.role } }); R.dirty.delete(id); toast(t("Trip dikemas kini oleh ahli lain. Versi terbaru dimuatkan.")); render(); }
      else if (e.status === 401) { R.user = null; setSync("off"); return; }
      else { setSync("err"); setTimeout(pushDirty, 15000); persist(); return; }
    }
  }
  persist(); setSync("ok");
}
async function pullAll(firstLogin) {
  if (!R.user) return;
  try {
    setSync("busy");
    const { trips } = await A.api("list");
    const serverIds = new Set(trips.map(x => x.id));
    for (const m of trips) {
      const loc = S.trips.find(x => x.id === m.id);
      if (!loc || (!R.dirty.has(m.id) && (loc.server?.version || 0) < m.version)) {
        const { trip } = await A.api("get&id=" + encodeURIComponent(m.id));
        const tr = C.migrate(trip.data); tr.id = m.id; tr.server = { version: trip.version, role: trip.role, owner: trip.owner, share: trip.share_token };
        if (loc) Object.assign(loc, tr); else S.trips.push(tr);
      } else if (loc) loc.server = Object.assign(loc.server || {}, { role: m.role, owner: m.owner, share: m.share_token });
    }
    // trip tempatan yang belum ada di server: muat naik (kecuali contoh yang belum diusik)
    for (const tr of S.trips) {
      if (!serverIds.has(tr.id)) {
        if (tr.server?.version) { // pernah ada di server tapi tiada lagi: akses dibuang
          tr.server = null; continue;
        }
        if (tr.example && !firstLogin) continue;
        if (tr.example) continue;
        R.dirty.add(tr.id);
      }
    }
    persist(); await pushDirty(); setSync("ok"); render();
  } catch (e) { if (e.offline) setSync("err"); else if (e.status === 401) { R.user = null; setSync("off"); } else setSync("err"); }
}
async function poll() {
  if (!R.user || document.hidden) return;
  const tr = T(); if (!tr?.server || R.dirty.has(tr.id)) return;
  try { const { version } = await A.api("ver&id=" + encodeURIComponent(tr.id)); if (version > (tr.server.version || 0)) { await pullAll(); toast(t("Trip dikemas kini")); } } catch (e) {}
}
setInterval(poll, 25000);

/* ================= render shell ================= */
const TABS = [["plan", "Itinerari", I.cal], ["map", "Peta", I.map], ["costs", "Kos & tempahan", I.home], ["spend", "Belanja & bahagi", I.wallet], ["prep", "Persediaan", I.list], ["info", "Info destinasi", I.globe], ["set", "Tetapan & kongsi", I.share]];
function render() {
  const tr = T(); if (!tr) return;
  document.body.classList.toggle("ro", RO());
  renderHeader(); renderBanner(); renderPass(); renderTabs(); renderView(); renderSide();
}
function renderHeader() {
  const sel = document.getElementById("tripSel");
  if (R.shareView) { sel.innerHTML = `<option>${esc(R.shareView.name)}</option>`; sel.disabled = true; }
  else { sel.disabled = false; sel.innerHTML = S.trips.map(x => `<option value="${x.id}"${x.id === S.cur ? " selected" : ""}>${esc(x.name)}</option>`).join(""); }
  const ac = document.getElementById("acctBtn");
  ac.innerHTML = R.user ? esc((R.user.name || R.user.email || "?").trim()[0].toUpperCase()) : svg(I.users);
  ac.title = R.user ? R.user.email : t("Log masuk / daftar");
  document.getElementById("newTripBtn").hidden = !!R.shareView;
  setSync(R.user ? R.sync === "off" ? "ok" : R.sync : "off");
}
function renderBanner() {
  const el = document.getElementById("banner"); const tr = T();
  if (R.shareView) { el.innerHTML = `<div class="banner"><span class="grow">${t("Anda melihat trip yang dikongsi (baca sahaja).")}</span><button class="btn sm primary" data-act="fork-share">${t("Salin ke trip saya")}</button><button class="btn sm" data-act="exit-share">${t("Tutup")}</button></div>`; return; }
  if (tr.server?.role === "view") { el.innerHTML = `<div class="banner"><span class="grow">${t("Anda ahli baca sahaja untuk trip ini.")}</span></div>`; return; }
  if (!R.online) { el.innerHTML = `<div class="banner"><span class="grow">${t("Tiada sambungan internet. Perubahan disimpan dalam telefon dan akan disegerakkan bila talian kembali.")}</span></div>`; return; }
  el.innerHTML = "";
}
function renderPass() {
  const tr = T(), tt = C.totals(tr), n = tr.days.length, c = COUNTRIES[tr.country];
  const s = C.dayDateObj(tr, 0), e = C.dayDateObj(tr, n - 1);
  document.getElementById("pass").innerHTML = `<div class="pass">
    <div class="pass-main">
      <div class="eyebrow">${t("Pas perjalanan")}${tr.type === "umrah" ? " · " + t("Umrah") : ""}</div>
      <h1>${esc(tr.name)}</h1>
      <div class="route"><span>${esc(tr.from || t("Dari"))}</span><span class="plane">${svg(I.plane)}</span><span>${esc(tr.dest || t("Destinasi"))}</span></div>
      <div class="chips">
        <span class="chip">${svg(I.cal)}${t("{n} hari {m} malam", { n, m: Math.max(0, n - 1) })}</span>
        ${s ? `<span class="chip">${C.fmtDate(s).split(", ")[1]} → ${C.fmtDate(e).split(", ")[1]}</span>` : ""}
        <span class="chip">${svg(I.users)}${t("{a} dewasa", { a: tr.adults })}${+tr.kids ? " · " + t("{k} kanak-kanak", { k: tr.kids }) : ""}</span>
        ${tr.cur !== "MYR" ? `<span class="chip num">1 ${tr.cur} = RM ${(+tr.rate).toLocaleString("en-MY", { maximumFractionDigits: 5 })}</span>` : ""}
        ${c && tr.tz && tr.country !== "MY" ? `<span class="chip">${svg(I.today)}${A.localTime(tr.tz)} ${t("waktu tempatan")}</span>` : ""}
        ${tr.example ? `<span class="chip example"><b>●</b> ${t("Contoh. Harga anggaran, ubah ikut trip anda")}</span>` : ""}
      </div>
    </div>
    <div class="pass-stub">
      <div class="eyebrow">${t("Anggaran kos")}</div>
      <div class="stub-total num">${RM(tt.total)}</div>
      <div class="stub-sub num">${RM(tt.total / C.pax(tr))} ${t("seorang")}</div>
      ${tt.actual ? `<div class="stub-sub num">${t("Sebenar")}: ${RM(tt.actual)}</div>` : ""}
    </div></div>`;
}
function renderTabs() {
  const tr = T(); const todo = pendingBookings(tr).length; const chk = tr.checklist.filter(x => !x.done).length;
  document.getElementById("tabs").innerHTML = TABS.filter(([k]) => !(R.shareView && (k === "set" || k === "spend"))).map(([k, n, ic]) =>
    `<button class="tab" role="tab" data-tab="${k}" aria-selected="${(S.tab || "plan") === k}">${svg(ic)}${t(n)}${k === "costs" && todo ? `<span class="cnt">${todo}</span>` : ""}${k === "prep" && chk && !R.shareView ? `<span class="cnt">${chk}</span>` : ""}</button>`).join("")
    + `<button class="tab" role="tab" data-tab="today" aria-selected="${S.tab === "today"}">${svg(I.today)}${t("Hari ini")}</button>`;
}
function renderView() {
  const v = document.getElementById("view"), tab = S.tab || "plan";
  if (tab !== "map" && R.map) { R.map.remove(); R.map = null; }
  const full = ["map", "info", "today", "prep", "set"].includes(tab);
  document.getElementById("grid").classList.toggle("full", full);
  document.getElementById("side").hidden = full;
  const fn = { plan: viewPlan, map: viewMap, costs: viewCosts, spend: viewSpend, prep: viewPrep, info: viewInfo, set: viewSet, today: viewToday }[tab] || viewPlan;
  v.innerHTML = fn();
  after[tab]?.();
}
const after = {};

/* ================= Itinerari ================= */
function pendingBookings(tr) {
  const out = [];
  tr.stays.forEach(s => { if (s.status === "none") out.push({ kind: "stay", x: s, title: s.name }); });
  tr.fixed.forEach(f => { if (f.status === "none" && (+f.amount)) out.push({ kind: "fixed", x: f, title: f.title }); });
  tr.days.forEach((d, i) => d.items.forEach(x => { if (x.status === "none" && (x.bookEarly)) out.push({ kind: "item", x, day: i, title: x.title }); }));
  return out;
}
function itemHTML(tr, x, di) {
  const c = CATS[x.cat] || CATS.other, v = C.lineRM(tr, x), st = STATUS[x.status] || STATUS.none;
  const local = C.lineLocal(tr, x);
  const childNote = x.per === "pax" && +tr.kids && x.amountChild !== "" && x.amountChild != null ? ` · ${t("budak")} ${fmtCur(x.amountChild, x.cur)}` : "";
  return `<li class="item${x.done ? " done" : ""}" data-act="edit-item" data-day="${di}" data-id="${x.id}" tabindex="0">
    <span class="grip edit-only" aria-hidden="true">${svg(I.grip)}</span>
    <span class="time num">${esc(x.time || "—")}</span><span class="dot" style="background:${c.c}"></span>
    <span class="what"><b>${esc(x.title)}</b><span class="meta">${t(c.n)}
      ${x.place || x.lat != null ? `· <a href="${mapLL(x, tr)}" target="_blank" rel="noopener" data-stop>${t("Peta")} ↗</a>` : ""}
      ${x.link ? `· <a href="${esc(x.link)}" target="_blank" rel="noopener" data-stop>${t("Pautan")} ↗</a>` : ""}
      ${x.status !== "none" ? `<span class="badge ${st[1]}">${t(st[0])}${x.ref ? " · " + esc(x.ref) : ""}</span>` : x.bookEarly ? `<span class="badge warn">${t("Tempah awal")}</span>` : ""}
      ${x.hours ? `<span class="badge">${svg(I.today, "icon")} ${esc(x.hours)}</span>` : ""}
      ${x.pay === "card" && v ? `<span class="badge">${t("Kad")}</span>` : ""}
      ${x.note ? `· ${esc(x.note)}` : ""}</span></span>
    <span class="amt num">${v ? RM(v) : `<span class="free">${t("Percuma")}</span>`}${v ? `<small>${x.cur === "MYR" && x.per !== "pax" ? "" : fmtCur(x.amount, x.cur) + (x.per === "pax" ? " × " + C.pax(tr) + " " + t("org") : "")}${childNote}</small>` : ""}</span></li>`;
}
function hopHTML(a, b) { const d = C.km(a, b); if (d == null || d < 0.05) return ""; return `<li class="hop" aria-hidden="true">${d < 1 ? Math.round(d * 1000) + " m" : d.toFixed(1) + " km"} · ${C.travelHint(d)}</li>`; }
function routeUrl(tr, d) {
  const p = d.items.filter(x => x.lat != null || x.place); if (p.length < 2) return null;
  const s = x => x.lat != null ? `${x.lat},${x.lng}` : x.place + (tr.dest ? ", " + tr.dest : "");
  const w = p.slice(1, -1).slice(0, 8).map(s).join("|");
  return "https://www.google.com/maps/dir/?api=1&travelmode=transit&origin=" + encodeURIComponent(s(p[0])) + "&destination=" + encodeURIComponent(s(p[p.length - 1])) + (w ? "&waypoints=" + encodeURIComponent(w) : "");
}
function wxFor(tr, i) { const w = R.wx[tr.id]; if (!w) return null; const d = C.dayDateObj(tr, i); if (!d) return null; const k = C.iso(d); return w.days.find(x => x.date.slice(5) === k.slice(5)); }
function viewPlan() {
  const tr = T(), tt = C.totals(tr), db = +tr.dailyBudget || 0;
  const days = tr.days.map((d, i) => {
    const r = routeUrl(tr, d), w = wxFor(tr, i), over = db && tt.days[i] > db;
    let list = ""; d.items.forEach((x, j) => { if (j) list += hopHTML(d.items[j - 1], x); list += itemHTML(tr, x, i); });
    return `<article class="day" id="day-${d.id}"><div class="day-h">
      <div class="daynum" style="background:${dayColor(i)}"><small>${t("HARI")}</small><b>${i + 1}</b></div>
      <div class="day-t"><input id="dt-${d.id}" value="${esc(d.title)}" data-act="day-title" data-day="${i}" aria-label="${t("Tajuk hari")} ${i + 1}" ${RO() ? "readonly" : ""}>
        <div class="day-date">${C.dayDate(tr, i)}${w ? `<span class="wxmini" title="${t(A.WX(w.code)[1])}">${A.WX(w.code)[0]} ${Math.round(w.min)}–${Math.round(w.max)}°</span>` : ""}</div></div>
      <div class="day-cost${over ? " over" : ""}"><b class="num">${RM(tt.days[i])}</b><span>${over ? t("Lebih bajet harian {x}", { x: RM(tt.days[i] - db) }) : t("{n} aktiviti", { n: d.items.length })}</span></div></div>
      <ul class="items" data-day="${i}">${list}</ul>
      ${d.items.length ? "" : `<div class="empty">${t("Belum ada aktiviti. Tambah tempat, makan atau tiket untuk hari ini.")}</div>`}
      <div class="day-f">
        <button class="btn sm primary edit-only" data-act="add-item" data-day="${i}">${svg(I.plus)}${t("Aktiviti")}</button>
        ${r ? `<a class="btn sm" href="${r}" target="_blank" rel="noopener">${svg(I.map)}${t("Laluan")}</a>` : ""}
        <span style="flex:1"></span>
        <button class="btn sm ghost edit-only" data-act="sort-day" data-day="${i}" title="${t("Susun ikut masa")}">${svg(I.sort)}<span class="hidden-sm">${t("Susun ikut masa")}</span></button>
        <button class="btn sm ghost edit-only" data-act="dup-day" data-day="${i}" title="${t("Salin hari")}">${svg(I.copy)}</button>
        <button class="btn sm ghost edit-only" data-act="day-up" data-day="${i}" aria-label="${t("Naikkan hari")}"${i === 0 ? " disabled" : ""}>↑</button>
        <button class="btn sm ghost edit-only" data-act="day-down" data-day="${i}" aria-label="${t("Turunkan hari")}"${i === tr.days.length - 1 ? " disabled" : ""}>↓</button>
        <button class="btn sm ghost danger edit-only" data-act="day-del" data-day="${i}">${t("Buang")}</button>
      </div></article>`;
  }).join("");
  return `<div class="tip edit-only">${svg(I.info)}<span>${t("Tekan aktiviti untuk ubah. Seret ⠿ untuk susun atau pindah ke hari lain. Harga <b>seorang</b> didarab ikut bilangan ahli; <b>sekumpulan</b> untuk kos dikongsi seperti tol dan minyak.")}</span></div>
    ${days}<button class="btn edit-only" data-act="add-day" style="width:100%;padding:12px">${svg(I.plus)}${t("Tambah hari")}</button>`;
}
after.plan = () => {
  if (RO() || !window.Sortable) return; const tr = T();
  document.querySelectorAll(".items").forEach(ul => new Sortable(ul, {
    group: "items", handle: ".grip", animation: 150, draggable: ".item", filter: ".hop",
    onEnd: ev => {
      const from = +ev.from.dataset.day, to = +ev.to.dataset.day, id = ev.item.dataset.id;
      const src = tr.days[from].items, idx = src.findIndex(x => x.id === id); const [it] = src.splice(idx, 1);
      const dest = tr.days[to].items; const sib = [...ev.to.querySelectorAll(".item")].map(el => el.dataset.id);
      const pos = sib.indexOf(id); const before = sib.slice(0, pos).filter(x => x !== id).length;
      dest.splice(before, 0, it); touch(); render(); if (from !== to) toast(t("Dipindah ke Hari {n}", { n: to + 1 }));
    }
  }));
  ensureWeather();
};

/* ================= Peta ================= */
function viewMap() {
  const tr = T(); const missing = tr.days.reduce((s, d) => s + d.items.filter(x => x.lat == null && (x.place || x.title)).length, 0) + tr.stays.filter(s => s.lat == null && (s.place || s.name)).length;
  return `<div class="mapwrap"><div class="map-bar"><div class="daychips">
      <button data-act="map-day" data-v="all" aria-pressed="${R.mapDay === "all"}">${t("Semua")}</button>
      ${tr.days.map((d, i) => `<button data-act="map-day" data-v="${i}" aria-pressed="${R.mapDay === String(i)}"><i style="background:${dayColor(i)}"></i>${t("Hari")} ${i + 1}</button>`).join("")}
    </div><span style="flex:1"></span>
    ${missing && !RO() ? `<button class="btn sm" data-act="geo-all" id="geoAll">${svg(I.pin)}${t("Cari lokasi {n} tempat", { n: missing })}</button>` : ""}
  </div><div id="map" role="region" aria-label="${t("Peta")}"></div></div>
  <p class="small muted">${t("Peta © penyumbang OpenStreetMap. Lokasi dicari melalui Nominatim; semak pin dan betulkan dalam editor aktiviti jika tersasar.")}</p>
  <div id="mapList"></div>`;
}
after.map = () => {
  if (!window.L) { document.getElementById("map").innerHTML = `<div class="empty">${t("Peta tidak dapat dimuatkan. Semak sambungan internet.")}</div>`; return; }
  const tr = T(); const m = L.map("map", { scrollWheelZoom: true }); R.map = m;
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(m);
  const pts = []; const icon = (bg, label, hotel) => L.divIcon({ className: "", html: `<div class="pin${hotel ? " hotel" : ""}" style="background:${bg}"><span>${label}</span></div>`, iconSize: [26, 26], iconAnchor: [13, 26], popupAnchor: [0, -24] });
  tr.days.forEach((d, i) => {
    if (R.mapDay !== "all" && R.mapDay !== String(i)) return;
    const line = []; let n = 0;
    d.items.forEach(x => { if (x.lat == null) return; n++; const ll = [x.lat, x.lng]; line.push(ll); pts.push(ll);
      L.marker(ll, { icon: icon(dayColor(i), n) }).addTo(m).bindPopup(`<b>${esc(x.title)}</b><br>${t("Hari")} ${i + 1}${x.time ? " · " + esc(x.time) : ""}<br><a href="${navTo(x)}" target="_blank" rel="noopener">${t("Navigasi")} ↗</a>`); });
    if (line.length > 1) L.polyline(line, { color: dayColor(i), weight: 3, opacity: .75, dashArray: "6 6" }).addTo(m);
  });
  tr.stays.forEach(s => { if (s.lat == null) return; const ll = [s.lat, s.lng]; pts.push(ll); L.marker(ll, { icon: icon("#14213D", "H", true) }).addTo(m).bindPopup(`<b>${esc(s.name)}</b><br>${t("Penginapan")} · ${s.nights} ${t("malam")}`); });
  if (pts.length) m.fitBounds(pts, { padding: [30, 30], maxZoom: 15 }); else if (tr.lat != null) m.setView([tr.lat, tr.lng], 11); else m.setView([3.139, 101.6869], 4);
  setTimeout(() => m.invalidateSize(), 60);
};
async function geoAll(btn) {
  const tr = T(); const near = tr.lat != null ? { lat: tr.lat, lng: tr.lng } : null;
  const jobs = []; tr.days.forEach(d => d.items.forEach(x => { if (x.lat == null && (x.place || x.title)) jobs.push(x); })); tr.stays.forEach(s => { if (s.lat == null && (s.place || s.name)) jobs.push(s); });
  let ok = 0, i = 0;
  for (const x of jobs) {
    i++; if (btn) btn.innerHTML = `<span class="spinner"></span> ${i}/${jobs.length}`;
    try { const q = (x.place || x.name || x.title) + (tr.dest ? ", " + tr.dest : ""); const r = await A.geocodePlace(q, near); if (r) { x.lat = r.lat; x.lng = r.lng; ok++; } } catch (e) {}
  }
  touch(); render(); toast(t("{a} daripada {b} lokasi dijumpai", { a: ok, b: jobs.length }));
}

/* ================= Kos & tempahan ================= */
function viewCosts() {
  const tr = T(), tt = C.totals(tr), todo = pendingBookings(tr);
  const st = x => { const s = STATUS[x.status] || STATUS.none; return `<span class="badge ${s[1]}">${t(s[0])}${x.ref ? " · " + esc(x.ref) : ""}</span>`; };
  const stays = tr.stays.map(s => `<div class="row" data-act="edit-stay" data-id="${s.id}" tabindex="0">
      <span class="ic" style="background:color-mix(in srgb,var(--c-stay) 15%,transparent);color:var(--c-stay)">${svg(CATS.stay.i)}</span>
      <span style="min-width:0"><b>${esc(s.name)}</b><span class="sub">${s.station ? `<span class="badge acc">${t("Dekat stesen")}</span>` : `<span class="badge warn">${t("Jauh dari stesen?")}</span>`}${st(s)}
        ${s.nights} ${t("malam")} × ${fmtCur(s.amount, s.cur)}${s.place || s.lat != null ? ` · <a href="${mapLL(s, tr)}" target="_blank" rel="noopener" data-stop>${t("Peta")} ↗</a>` : ""}${s.link ? ` · <a href="${esc(s.link)}" target="_blank" rel="noopener" data-stop>${t("Pautan")} ↗</a>` : ""}${s.note ? ` · ${esc(s.note)}` : ""}</span></span>
      <span class="amt num">${RM(C.stayRM(tr, s))}</span></div>`).join("");
  const fixed = tr.fixed.map(f => { const c = CATS[f.cat] || CATS.other; return `<div class="row" data-act="edit-fixed" data-id="${f.id}" tabindex="0">
      <span class="ic" style="background:color-mix(in srgb,${c.c} 15%,transparent);color:${c.c}">${svg(c.i)}</span>
      <span style="min-width:0"><b>${esc(f.title)}</b><span class="sub">${st(f)} ${t(c.n)}${f.link ? ` · <a href="${esc(f.link)}" target="_blank" rel="noopener" data-stop>${t("Pautan")} ↗</a>` : ""}${f.note ? ` · ${esc(f.note)}` : ""}</span></span>
      <span class="amt num">${RM(C.lineRM(tr, f))}<small>${fmtCur(f.amount, f.cur)}${f.per === "pax" ? " × " + C.pax(tr) + " " + t("org") : ""}</small></span></div>`; }).join("");
  const todoHTML = todo.length ? `<div class="rows">${todo.map(o => `<div class="row" data-act="${o.kind === "item" ? "edit-item" : "edit-" + o.kind}" data-id="${o.x.id}" ${o.kind === "item" ? `data-day="${o.day}"` : ""} tabindex="0">
      <span class="ic" style="background:var(--amber-soft);color:var(--amber)">${svg(I.cal)}</span><span style="min-width:0"><b>${esc(o.title)}</b><span class="sub">${o.kind === "item" ? t("Hari") + " " + (o.day + 1) + " · " + t("perlu tempah awal") : o.kind === "stay" ? t("Penginapan") : t("Kos besar")}</span></span><span class="badge warn">${t("Belum tempah")}</span></div>`).join("")}</div>`
    : `<div class="tip">${svg(I.info)}<span>${t("Semua tempahan penting sudah ditanda. Bagus!")}</span></div>`;
  return `<div class="tip edit-only">${svg(I.home)}<span>${t("<b>Mula dengan penginapan.</b> Pilih tempat dekat stesen tren supaya jimat masa dan tambang. Lepas itu baru susun aktiviti harian ikut kawasan.")}</span></div>
    <div class="section-h"><div><h2>${t("Penginapan")}</h2><p>${t("Jumlah")} <span class="num">${RM(tt.stays)}</span></p></div><button class="btn sm primary edit-only" data-act="add-stay">${svg(I.plus)}${t("Penginapan")}</button></div>
    <div class="rows">${stays || `<div class="empty">${t("Belum ada penginapan. Tambah hotel atau homestay dahulu.")}</div>`}</div>
    <div class="section-h"><div><h2>${t("Kos besar & tetap")}</h2><p>${t("Flight, sewa kereta, pas tren, insurans, eSIM, visa.")} ${t("Jumlah")} <span class="num">${RM(tt.fixed)}</span></p></div><button class="btn sm primary edit-only" data-act="add-fixed">${svg(I.plus)}${t("Kos")}</button></div>
    <div class="rows">${fixed || `<div class="empty">${t("Belum ada kos besar. Mulakan dengan tiket flight.")}</div>`}</div>
    <div class="section-h"><div><h2>${t("Senarai perlu ditempah")}</h2><p>${t("Penginapan, kos besar dan aktiviti bertanda 'tempah awal' yang belum ditempah.")}</p></div></div>${todoHTML}`;
}

/* ================= Belanja & bahagi ================= */
const memberName = (tr, id) => tr.members.find(m => m.id === id)?.name || "?";
const avatar = (tr, id) => { const i = tr.members.findIndex(m => m.id === id); return `<span class="av" style="background:${PALETTE[(i + 3) % PALETTE.length]}">${esc((memberName(tr, id)[0] || "?").toUpperCase())}</span>`; };
function viewSpend() {
  const tr = T(), tt = C.totals(tr), bal = C.balances(tr), st = C.settle(bal);
  const ex = [...tr.expenses].sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.created - a.created);
  const rows = ex.map(e => { const c = CATS[e.cat] || CATS.other; return `<div class="row" data-act="edit-exp" data-id="${e.id}" tabindex="0">
      <span class="ic" style="background:color-mix(in srgb,${c.c} 15%,transparent);color:${c.c}">${svg(c.i)}</span>
      <span style="min-width:0"><b>${esc(e.title)}</b><span class="sub">${e.date ? C.fmtDate(new Date(e.date + "T00:00:00"), false) + " · " : ""}${t("Dibayar oleh")} ${esc(memberName(tr, e.paidBy))}${e.split?.length && e.split.length < tr.members.length ? " · " + t("dibahagi {n} orang", { n: e.split.length }) : ""}${e.att ? ` · <a href="${A.API_BASE}?a=file&id=${encodeURIComponent(e.att)}" target="_blank" rel="noopener" data-stop>${svg(I.clip)}${t("Resit")}</a>` : ""}</span></span>
      <span class="amt num">${RM(C.toRM(tr, e.amount, e.cur))}<small>${fmtCur(e.amount, e.cur)}${e.pay === "card" ? " · " + t("kad") : ""}</small></span></div>`; }).join("");
  const cmp = Object.keys(CATS).map(k => [k, tt.cat[k], tt.actualCat[k]]).filter(r => r[1] || r[2]);
  return `<div class="section-h"><div><h2>${t("Ahli trip")}</h2><p>${t("Untuk bahagi kos. Tambah nama setiap orang yang berkongsi belanja.")}</p></div></div>
    <div class="card"><div class="members">${tr.members.map(m => `<span class="member">${avatar(tr, m.id)}${esc(m.name)}${tr.members.length > 1 ? `<button class="edit-only" data-act="del-member" data-id="${m.id}" aria-label="${t("Buang")} ${esc(m.name)}">${svg(I.x, "icon")}</button>` : ""}</span>`).join("")}
      <form class="inline edit-only" id="memberForm" style="flex:1;min-width:200px"><input id="memberName" placeholder="${t("Nama ahli baru")}" maxlength="40"><button class="btn sm">${svg(I.plus)}${t("Tambah")}</button></form></div></div>
    <div class="section-h"><div><h2>${t("Belanja sebenar")}</h2><p>${t("Rekod setiap belanja semasa trip. Jumlah")} <span class="num">${RM(tt.actual)}</span></p></div><button class="btn sm primary edit-only" data-act="add-exp">${svg(I.plus)}${t("Belanja")}</button></div>
    <div class="rows">${rows || `<div class="empty">${t("Belum ada rekod. Tekan + Belanja setiap kali bayar sesuatu semasa trip.")}</div>`}</div>
    <div class="info-grid" style="margin-top:14px">
      <div class="card"><h3>${t("Siapa hutang siapa")}</h3>
        ${tr.members.length < 2 ? `<p class="small muted">${t("Tambah sekurang-kurangnya 2 ahli untuk bahagi kos.")}</p>` :
          st.length ? st.map(s => `<div class="settle">${avatar(tr, s.from)}<b>${esc(memberName(tr, s.from))}</b><span class="muted">${t("bayar")}</span>${avatar(tr, s.to)}<b>${esc(memberName(tr, s.to))}</b><span style="flex:1"></span><b class="num">${RM2(Math.round(s.amt * 100) / 100)}</b></div>`).join("")
          + `<button class="btn sm" data-act="copy-settle" style="margin-top:10px">${svg(I.copy)}${t("Salin untuk WhatsApp")}</button>` : `<p class="small muted">${t("Semua seimbang. Tiada siapa berhutang.")}</p>`}
        ${tr.members.length > 1 ? `<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>${t("Ahli")}</th><th class="n">${t("Baki")}</th></tr></thead><tbody>${tr.members.map(m => `<tr><td>${esc(m.name)}</td><td class="n ${bal[m.id] < -0.5 ? "over" : bal[m.id] > 0.5 ? "ok" : ""}">${bal[m.id] >= 0 ? "+" : "−"}${RM2(Math.abs(Math.round(bal[m.id] * 100) / 100))}</td></tr>`).join("")}</tbody></table></div>` : ""}
      </div>
      <div class="card"><h3>${t("Anggaran lawan sebenar")}</h3>
        ${cmp.length ? `<div class="tbl-wrap"><table class="tbl"><thead><tr><th>${t("Kategori")}</th><th class="n">${t("Anggaran")}</th><th class="n">${t("Sebenar")}</th><th class="n">${t("Beza")}</th></tr></thead><tbody>
          ${cmp.map(([k, a, b]) => `<tr><td>${t(CATS[k].n)}</td><td class="n">${RM(a)}</td><td class="n">${RM(b)}</td><td class="n ${b > a ? "over" : "ok"}">${b > a ? "+" : "−"}${RM(Math.abs(b - a))}</td></tr>`).join("")}
          <tr><td><b>${t("Jumlah")}</b></td><td class="n"><b>${RM(tt.total)}</b></td><td class="n"><b>${RM(tt.actual)}</b></td><td class="n ${tt.actual > tt.total ? "over" : "ok"}"><b>${tt.actual > tt.total ? "+" : "−"}${RM(Math.abs(tt.actual - tt.total))}</b></td></tr></tbody></table></div>` : `<p class="small muted">${t("Tiada data lagi.")}</p>`}
      </div></div>`;
}
after.spend = () => {
  const f = document.getElementById("memberForm"); if (!f) return;
  f.addEventListener("submit", e => { e.preventDefault(); const v = document.getElementById("memberName").value.trim(); if (!v) return; T().members.push({ id: uid(), name: v }); touch(); render(); });
};

/* ================= Persediaan ================= */
function viewPrep() {
  const tr = T(), tt = C.totals(tr); const groups = {};
  tr.checklist.forEach(x => (groups[x.g] = groups[x.g] || []).push(x));
  const done = tr.checklist.filter(x => x.done).length, n = tr.checklist.length;
  const cashItems = []; tr.days.forEach(d => d.items.forEach(x => { if (x.pay !== "card" && x.cur !== "MYR" && C.lineLocal(tr, x)) cashItems.push(x); }));
  const cashLocal = tt.cashLocal, buffer = Math.round(cashLocal * 0.15);
  return `<div class="info-grid">
    <div class="card" style="grid-column:1/-1"><div class="section-h" style="margin:0 0 6px"><div><h2>${t("Senarai semak")}</h2><p>${t("Dokumen, kewangan, internet dan barang dalam beg.")}</p></div>
      <div class="edit-only" style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn sm" data-act="regen-check">${svg(I.sun)}${t("Tambah ikut cuaca & jenis trip")}</button></div></div>
      <div class="progress"><span class="num">${done}/${n}</span><div class="bar"><i style="width:${n ? done / n * 100 : 0}%;background:var(--ok)"></i></div><span class="num">${n ? Math.round(done / n * 100) : 0}%</span></div>
      <div style="columns:2 300px;column-gap:28px">${Object.entries(groups).map(([g, xs]) => `<div class="checkgrp" style="break-inside:avoid"><h4>${esc(t(g))}</h4>${xs.map(x => `<label class="checkrow${x.done ? " done" : ""}"><input type="checkbox" data-act="check" data-id="${x.id}" ${x.done ? "checked" : ""} ${RO() ? "disabled" : ""}><span>${esc(t(x.text))}</span><button class="x edit-only" data-act="del-check" data-id="${x.id}" aria-label="${t("Buang")}">${svg(I.x)}</button></label>`).join("")}</div>`).join("")}</div>
      <form class="inline edit-only" id="checkForm" style="margin-top:12px"><select id="checkGroup" style="max-width:170px">${[...new Set(tr.checklist.map(x => x.g).concat(["Lain-lain"]))].map(g => `<option value="${esc(g)}">${esc(t(g))}</option>`).join("")}</select><input id="checkText" placeholder="${t("Tambah perkara…")}"><button class="btn sm">${svg(I.plus)}</button></form>
    </div>
    <div class="card"><h3>${t("Duit tunai perlu dibawa")}</h3>
      ${tr.cur === "MYR" ? `<p class="small muted">${t("Trip dalam negara: tiada tukaran mata wang.")}</p>` : `
      <div class="kpis"><div class="kpi"><span>${t("Tunai (anggaran)")}</span><b class="num">${fmtCur(cashLocal, tr.cur)}</b></div><div class="kpi"><span>${t("+15% simpanan")}</span><b class="num">${fmtCur(cashLocal + buffer, tr.cur)}</b></div></div>
      <p class="small muted" style="margin:10px 0 0">${t("Bersamaan")} <b class="num">${RM(C.toRM(tr, cashLocal + buffer, tr.cur))}</b>. ${t("Dikira daripada aktiviti bertanda 'Tunai'. Bayaran kad: {x}.", { x: RM(tt.cardRM) })}</p>`}
    </div>
    <div class="card"><h3>${t("Belum ditempah")}</h3>${(() => { const p = pendingBookings(tr); return p.length ? `<div class="placelist">${p.slice(0, 8).map(o => `<a href="#" data-act="tab-costs"><b>${esc(o.title)}</b><span>${o.kind === "item" ? t("Hari") + " " + (o.day + 1) : t(o.kind === "stay" ? "Penginapan" : "Kos besar")}</span></a>`).join("")}</div>` : `<p class="small muted">${t("Semua sudah ditempah.")}</p>`; })()}</div>
  </div>`;
}
after.prep = () => {
  const f = document.getElementById("checkForm"); if (!f) return;
  f.addEventListener("submit", e => { e.preventDefault(); const v = document.getElementById("checkText").value.trim(); if (!v) return; T().checklist.push({ id: uid(), g: document.getElementById("checkGroup").value, text: v, done: false }); touch(); render(); setTimeout(() => document.getElementById("checkText")?.focus(), 0); });
};

/* ================= Info destinasi ================= */
async function ensureGeo(tr) {
  if (tr.lat != null || !tr.dest) return;
  try { const g = await A.geocodeCity(tr.dest); if (g) { tr.lat = g.lat; tr.lng = g.lng; if (!tr.tz) tr.tz = g.tz; if (!tr.country && COUNTRIES[g.cc]) tr.country = g.cc; touch(tr); } } catch (e) {}
}
async function ensureWeather(force) {
  const tr = T(); if (!tr.start) return; await ensureGeo(tr); if (tr.lat == null) return;
  if (R.wx[tr.id] && !force) return;
  try { R.wx[tr.id] = await A.fetchWeather(tr.lat, tr.lng, tr.start, tr.days.length); if (["plan", "info", "today"].includes(S.tab || "plan")) renderView(); } catch (e) { R.wx[tr.id] = R.wx[tr.id] || null; }
}
const prayerMethod = tr => S.prefs.prayer || (tr.country === "SA" ? 4 : tr.country === "MY" ? 17 : tr.country === "TR" ? 13 : tr.country === "SG" ? 11 : tr.country === "ID" ? 20 : 3);
function viewInfo() {
  const tr = T(), c = COUNTRIES[tr.country], off = tr.tz ? A.tzOffsetHours(tr.tz) : null, w = R.wx[tr.id];
  const anchors = [...tr.stays.filter(s => s.lat != null).map(s => ({ id: "s:" + s.id, name: s.name, lat: s.lat, lng: s.lng })), ...tr.days.flatMap((d, i) => d.items.filter(x => x.lat != null).map(x => ({ id: "i:" + x.id, name: `${t("Hari")} ${i + 1}: ${x.title}`, lat: x.lat, lng: x.lng })))];
  if (tr.lat != null) anchors.push({ id: "c", name: t("Pusat bandar") + " · " + (tr.dest || ""), lat: tr.lat, lng: tr.lng });
  R.halalAnchor = R.halalAnchor && anchors.find(a => a.id === R.halalAnchor) ? R.halalAnchor : anchors[0]?.id;
  const dayOpts = tr.days.map((d, i) => `<option value="${i}"${(R.prayerDay ?? 0) === i ? " selected" : ""}>${t("Hari")} ${i + 1} · ${C.dayDate(tr, i, false)}</option>`).join("");
  return `<div class="info-grid">
    <div class="card"><h3>${t("Masa tempatan")}</h3>${tr.tz ? `<div class="clock num" id="clock">${A.localTime(tr.tz)}</div><p class="small muted" style="margin:6px 0 0">${esc(tr.dest)} · ${off == null ? "" : off === 0 ? t("sama dengan Malaysia") : t("{h} jam {d} Malaysia", { h: Math.abs(off), d: off > 0 ? t("lebih awal daripada") : t("lewat daripada") })}</p>` : `<p class="small muted">${t("Isi destinasi dalam Tetapan untuk lihat masa tempatan.")}</p>`}</div>
    <div class="card"><h3>${t("Waktu solat")}</h3>
      <div class="form" style="margin-bottom:10px"><select id="prayerDay" aria-label="${t("Hari")}">${dayOpts}</select><select id="prayerMethod" aria-label="${t("Kaedah")}">${[[3, "Muslim World League"], [4, "Umm al-Qura (Makkah)"], [17, "JAKIM"], [11, "MUIS (Singapura)"], [20, "Kemenag (Indonesia)"], [13, "Diyanet (Turki)"], [2, "ISNA"], [5, "Mesir"]].map(([v, n]) => `<option value="${v}"${prayerMethod(tr) === v ? " selected" : ""}>${n}</option>`).join("")}</select></div>
      <div id="prayerBox"><div class="loading"><span class="spinner"></span>${t("Memuatkan…")}</div></div><p class="small muted" style="margin:8px 0 0">${t("Sumber: Aladhan. Semak dengan masjid tempatan.")}</p></div>
    <div class="card" style="grid-column:1/-1"><div class="section-h" style="margin:0 0 8px"><div><h2>${t("Cuaca")}</h2><p>${w ? (w.mode === "forecast" ? t("Ramalan Open-Meteo untuk tarikh trip.") : t("Trip masih jauh. Ini cuaca sebenar pada tarikh sama tahun {y} sebagai panduan.", { y: w.year })) : ""}</p></div><button class="btn sm" data-act="wx-refresh">${t("Muat semula")}</button></div>
      <div id="wxBox">${w ? wxHTML(tr, w) : `<div class="loading"><span class="spinner"></span>${t("Memuatkan cuaca…")}</div>`}</div></div>
    <div class="card" style="grid-column:1/-1"><div class="section-h" style="margin:0 0 8px"><div><h2>${t("Masjid & makanan halal berdekatan")}</h2><p>${t("Data OpenStreetMap dalam radius 1.5 km. Status halal tidak dijamin; semak logo atau tanya kedai.")}</p></div></div>
      ${anchors.length ? `<div class="form" style="margin-bottom:10px"><select id="halalAnchor" class="full" aria-label="${t("Berdekatan dengan")}">${anchors.map(a => `<option value="${a.id}"${a.id === R.halalAnchor ? " selected" : ""}>${esc(a.name)}</option>`).join("")}</select></div><div id="halalBox"><div class="loading"><span class="spinner"></span>${t("Mencari…")}</div></div>` : `<p class="small muted">${t("Tiada lokasi lagi. Pergi ke tab Peta dan tekan 'Cari lokasi'.")}</p>`}</div>
    ${c ? `<div class="card" style="grid-column:1/-1"><h3>${t("Info negara")}: ${esc(c.n)}</h3><dl class="kv">
      <dt>${t("Visa")}</dt><dd>${esc(c.visa)}${c.visaUrl ? ` <a href="${c.visaUrl}" target="_blank" rel="noopener">${t("Laman rasmi")} ↗</a>` : ""}</dd>
      <dt>${t("Plag & voltan")}</dt><dd>${esc(c.plug)}</dd><dt>${t("Kecemasan")}</dt><dd>${esc(c.emerg)}</dd><dt>${t("Tip")}</dt><dd>${esc(c.tip)}</dd>
      <dt>${t("Bahasa")}</dt><dd>${esc(c.lang)}</dd><dt>${t("Memandu")}</dt><dd>${esc(c.drive)}</dd>
      ${c.notes.length ? `<dt>${t("Petua")}</dt><dd><ul style="margin:0;padding-left:18px">${c.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul></dd>` : ""}</dl>
      <p class="small muted" style="margin:10px 0 0">${t("Maklumat visa ringkasan umum sahaja. Sentiasa semak laman rasmi kedutaan sebelum membeli tiket.")}</p></div>` : `<div class="card"><p class="small muted">${t("Pilih negara dalam Tetapan untuk lihat info visa, plag dan nombor kecemasan.")}</p></div>`}
  </div>`;
}
function wxHTML(tr, w) {
  if (!w.days?.length) return `<p class="small muted">${t("Tiada data cuaca.")}</p>`;
  return w.days.map((d, i) => { const [ic, lbl] = A.WX(d.code); return `<div class="wxrow"><span class="muted">${t("Hari")} ${i + 1}</span><span class="ic" aria-hidden="true">${ic}</span><span>${t(lbl)}${d.rain != null ? ` · ${t("hujan")} ${d.rain}%` : d.rainMm != null ? ` · ${d.rainMm} mm` : ""}</span><b class="num">${Math.round(d.min)}° – ${Math.round(d.max)}°C</b></div>`; }).join("");
}
after.info = async () => {
  const tr = T(); clearInterval(R.clockT); if (tr.tz) R.clockT = setInterval(() => { const el = document.getElementById("clock"); if (el) el.textContent = A.localTime(tr.tz); else clearInterval(R.clockT); }, 15000);
  const pd = document.getElementById("prayerDay"), pm = document.getElementById("prayerMethod"), ha = document.getElementById("halalAnchor");
  pd.onchange = () => { R.prayerDay = +pd.value; loadPrayer(); }; pm.onchange = () => { S.prefs.prayer = +pm.value; persist(); loadPrayer(); };
  if (ha) ha.onchange = () => { R.halalAnchor = ha.value; loadHalal(); };
  await ensureGeo(tr); loadPrayer(); loadHalal(); if (!R.wx[tr.id]) ensureWeather();
};
async function loadPrayer() {
  const tr = T(), box = document.getElementById("prayerBox"); if (!box) return;
  if (tr.lat == null) { box.innerHTML = `<p class="small muted">${t("Isi destinasi dalam Tetapan.")}</p>`; return; }
  const d = C.dayDateObj(tr, R.prayerDay ?? 0) || new Date();
  try {
    const p = await A.fetchPrayer(tr.lat, tr.lng, C.iso(d), prayerMethod(tr));
    box.innerHTML = `<div class="prayer">${["Subuh", "Syuruk", "Zohor", "Asar", "Maghrib", "Isyak"].map(k => `<div><span>${t(k)}</span><b class="num">${p[k]}</b></div>`).join("")}</div>${p.hijri ? `<p class="small muted" style="margin:8px 0 0">${esc(p.hijri)} H</p>` : ""}`;
  } catch (e) { box.innerHTML = `<p class="small muted">${t("Tidak dapat memuatkan waktu solat. Semak sambungan internet.")}</p>`; }
}
async function loadHalal() {
  const box = document.getElementById("halalBox"), sel = document.getElementById("halalAnchor"); if (!box || !sel) return;
  const tr = T(); const id = sel.value; let a;
  if (id === "c") a = { lat: tr.lat, lng: tr.lng }; else { const [k, x] = id.split(":"); a = k === "s" ? tr.stays.find(s => s.id === x) : tr.days.flatMap(d => d.items).find(i => i.id === x); }
  if (!a) return; box.innerHTML = `<div class="loading"><span class="spinner"></span>${t("Mencari…")}</div>`;
  try {
    const list = (await A.fetchHalal(a.lat, a.lng)).map(p => Object.assign(p, { d: C.km(a, p) })).sort((x, y) => x.d - y.d);
    const mq = list.filter(x => x.kind === "mosque").slice(0, 6), fd = list.filter(x => x.kind === "food").slice(0, 10);
    const li = p => `<a href="${mapLL(p)}" target="_blank" rel="noopener"><b>${esc(p.name)}${p.nameEn && p.nameEn !== p.name ? ` <span>(${esc(p.nameEn)})</span>` : ""}</b><span>${p.halal ? `<span class="badge ok">${t("Halal")}</span> ` : p.cuisine ? esc(p.cuisine.split(";")[0]) + " · " : ""}${p.d < 1 ? Math.round(p.d * 1000) + " m" : p.d.toFixed(1) + " km"}</span></a>`;
    box.innerHTML = `<div class="info-grid"><div><h4 class="eyebrow" style="margin:0 0 4px">${t("Masjid & surau")}</h4><div class="placelist">${mq.map(li).join("") || `<p class="small muted">${t("Tiada dalam radius ini.")}</p>`}</div></div>
      <div><h4 class="eyebrow" style="margin:0 0 4px">${t("Makanan halal / mesra Muslim")}</h4><div class="placelist">${fd.map(li).join("") || `<p class="small muted">${t("Tiada dalam radius ini.")}</p>`}</div></div></div>`;
  } catch (e) { box.innerHTML = `<p class="small muted">${t("Carian gagal (pelayan OSM sibuk). Cuba sebentar lagi.")}</p>`; }
}

/* ================= Hari ini ================= */
function currentDayIdx(tr) {
  const now = new Date(); now.setHours(0, 0, 0, 0);
  for (let i = 0; i < tr.days.length; i++) { const d = C.dayDateObj(tr, i); if (d && d.getTime() === now.getTime()) return i; }
  return null;
}
function viewToday() {
  const tr = T(), real = currentDayIdx(tr); const i = R.todayIdx ?? real ?? 0, d = tr.days[i]; if (!d) return `<div class="empty">${t("Tiada hari.")}</div>`;
  const now = new Date(), hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const nextIdx = real === i ? d.items.findIndex(x => !x.done && (!x.time || x.time >= hm)) : d.items.findIndex(x => !x.done);
  const nx = d.items[nextIdx];
  let cd = ""; if (nx?.time && real === i) { const [h, m] = nx.time.split(":").map(Number); const diff = h * 60 + m - (now.getHours() * 60 + now.getMinutes()); cd = diff > 0 ? (diff >= 60 ? t("dalam {h} jam {m} min", { h: Math.floor(diff / 60), m: diff % 60 }) : t("dalam {m} min", { m: diff })) : t("sekarang"); }
  const w = wxFor(tr, i);
  return `<div class="section-h" style="margin-top:0"><div><h2>${real === i ? t("Hari ini") : t("Pratonton")} · ${t("Hari")} ${i + 1}</h2><p>${C.dayDate(tr, i)}${real == null ? " · " + t("Trip belum bermula. Pilih hari untuk pratonton.") : ""}</p></div>
    <select id="todayPick" style="max-width:220px" aria-label="${t("Pilih hari")}">${tr.days.map((x, j) => `<option value="${j}"${j === i ? " selected" : ""}>${t("Hari")} ${j + 1} · ${esc(x.title)}</option>`).join("")}</select></div>
  ${nx ? `<div class="today-hero"><span class="eyebrow">${t("Seterusnya")}</span><h2>${esc(nx.title)}</h2><div class="when">${nx.time ? esc(nx.time) + " · " : ""}${esc(nx.place || "")}${nx.hours ? " · " + esc(nx.hours) : ""}</div>${cd ? `<span class="countdown">${cd}</span>` : ""}
    <div class="btns"><a class="btn primary" href="${navTo(nx)}" target="_blank" rel="noopener">${svg(I.nav)}${t("Navigasi")}</a><button class="btn edit-only" data-act="done-item" data-day="${i}" data-id="${nx.id}">${t("Tanda selesai")}</button><button class="btn edit-only" data-act="add-exp" data-title="${esc(nx.title)}" data-cat="${nx.cat}">${svg(I.wallet)}${t("Rekod belanja")}</button></div></div>`
    : `<div class="today-hero"><span class="eyebrow">${t("Hari ini")}</span><h2>${d.items.length ? t("Semua aktiviti selesai 🎉") : t("Tiada aktiviti dirancang")}</h2><div class="btns"><button class="btn edit-only" data-act="add-exp">${svg(I.wallet)}${t("Rekod belanja")}</button></div></div>`}
  <div class="info-grid" style="margin-top:14px">
    <div class="card"><h3>${t("Jadual")}</h3>${d.items.map(x => `<label class="checkrow${x.done ? " done" : ""}"><input type="checkbox" data-act="toggle-done" data-day="${i}" data-id="${x.id}" ${x.done ? "checked" : ""} ${RO() ? "disabled" : ""}><span><b class="num">${esc(x.time || "—")}</b> ${esc(x.title)}</span><a class="btn sm ghost" href="${navTo(x)}" target="_blank" rel="noopener" aria-label="${t("Navigasi")}">${svg(I.nav)}</a></label>`).join("") || `<p class="small muted">${t("Tiada aktiviti.")}</p>`}</div>
    <div class="card"><h3>${t("Info hari ini")}</h3>${w ? `<p style="margin:0 0 10px"><span style="font-size:22px">${A.WX(w.code)[0]}</span> ${t(A.WX(w.code)[1])} · <b class="num">${Math.round(w.min)}–${Math.round(w.max)}°C</b></p>` : ""}<div id="prayerBox"><div class="loading"><span class="spinner"></span></div></div>
      <p class="small muted" style="margin:10px 0 0">${t("Belanja hari ini")}: <b class="num">${RM((tr.expenses || []).filter(e => e.date === C.iso(C.dayDateObj(tr, i) || new Date())).reduce((s, e) => s + C.toRM(tr, e.amount, e.cur), 0))}</b> · ${t("anggaran")} <b class="num">${RM(C.totals(tr).days[i])}</b></p></div>
  </div>`;
}
after.today = async () => {
  const p = document.getElementById("todayPick"); p.onchange = () => { R.todayIdx = +p.value; renderView(); };
  const tr = T(); R.prayerDay = R.todayIdx ?? currentDayIdx(tr) ?? 0; await ensureGeo(tr); loadPrayer(); ensureWeather();
};

/* ================= Tetapan & kongsi ================= */
function viewSet() {
  const tr = T();
  const curOpts = `<option value="MYR"${tr.cur === "MYR" ? " selected" : ""}>MYR · Ringgit</option>` + Object.entries(CURS).map(([k, v]) => `<option value="${k}"${k === tr.cur ? " selected" : ""}>${k} · ${t(v[0])}</option>`).join("");
  const cOpts = `<option value="">—</option>` + Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}"${k === tr.country ? " selected" : ""}>${esc(v.n)}</option>`).join("");
  const isOwner = !tr.server || tr.server.role === "owner";
  return `<div class="card"><div class="form">
    <label class="f full">${t("Nama trip")}<input id="s-name" value="${esc(tr.name)}"></label>
    <label class="f">${t("Dari")}<input id="s-from" value="${esc(tr.from)}"></label>
    <label class="f">${t("Destinasi")}<input id="s-dest" value="${esc(tr.dest)}" placeholder="${t("cth. Tokyo, Jepun")}"></label>
    <label class="f">${t("Negara")}<select id="s-country">${cOpts}</select></label>
    <label class="f">${t("Jenis trip")}<select id="s-type">${[["leisure", "Percutian"], ["umrah", "Umrah / ibadah"], ["business", "Kerja"], ["backpack", "Backpacker"]].map(([v, n]) => `<option value="${v}"${tr.type === v ? " selected" : ""}>${t(n)}</option>`).join("")}</select></label>
    <label class="f">${t("Tarikh mula")}<input id="s-start" type="date" value="${esc(tr.start)}"></label>
    <label class="f">${t("Bajet keseluruhan (RM)")}<input id="s-budget" type="number" min="0" inputmode="decimal" value="${+tr.budget || ""}" placeholder="15000"></label>
    <label class="f">${t("Dewasa")}<input id="s-adults" type="number" min="0" value="${tr.adults}"></label>
    <label class="f">${t("Kanak-kanak")}<input id="s-kids" type="number" min="0" value="${tr.kids}"></label>
    <label class="f">${t("Bajet harian aktiviti (RM)")}<input id="s-daily" type="number" min="0" inputmode="decimal" value="${+tr.dailyBudget || ""}" placeholder="${t("pilihan")}"><small>${t("Amaran bila kos aktiviti sehari melebihi had ini.")}</small></label>
    <label class="f">${t("Mata wang destinasi")}<select id="s-cur">${curOpts}</select></label>
    <div class="f">${t("Kadar: 1 {c} = RM", { c: tr.cur })}<div class="inline"><input id="s-rate" type="number" step="any" min="0" value="${tr.rate}" ${tr.cur === "MYR" ? "disabled" : ""}><button type="button" class="btn sm" data-act="rate-auto" ${tr.cur === "MYR" ? "disabled" : ""}>${t("Kadar terkini")}</button></div><small id="rateNote">${tr.rateDate ? t("Dikemas kini {d}. Kadar money changer biasanya 1–3% lebih tinggi.", { d: esc(tr.rateDate) }) : t("Anggaran. Tekan 'Kadar terkini' atau isi kadar money changer.")}</small></div>
  </div></div>
  <div class="section-h"><div><h2>${t("Kongsi & kerjasama")}</h2><p>${R.user ? t("Trip disimpan dalam akaun anda dan disegerakkan antara peranti.") : t("Log masuk untuk simpan trip dalam akaun, guna di telefon & laptop, dan kongsi dengan keluarga.")}</p></div></div>
  <div class="card stack" id="shareCard">${R.user ? (tr.server?.version ? shareHTML(tr, isOwner) : `<div class="loading"><span class="spinner"></span>${t("Menyimpan ke akaun…")}</div>`) : `<button class="btn primary" data-act="account">${svg(I.users)}${t("Log masuk / daftar percuma")}</button>`}</div>
  ${R.user && tr.server?.version ? `<div class="section-h"><div><h2>${t("Lampiran")}</h2><p>${t("Tiket flight, baucar hotel, resit. PDF atau gambar, maksimum 8 MB.")}</p></div></div><div class="card" id="filesCard"><div class="loading"><span class="spinner"></span></div></div>` : ""}
  <div class="section-h"><div><h2>${t("Simpan, cetak & sandaran")}</h2><p>${R.user ? "" : t("Tanpa akaun, data hanya disimpan dalam pelayar ini.")}</p></div></div>
  <div class="card stack">
    <div class="actions"><button class="btn" data-act="copy-wa">${svg(I.copy)}${t("Salin ringkasan WhatsApp")}</button><button class="btn" data-act="print">${svg(I.print)}${t("Cetak / simpan PDF")}</button></div>
    <div class="actions"><button class="btn" data-act="copy-json">${t("Salin kod sandaran")}</button><button class="btn" data-act="dup">${t("Salin trip ini")}</button></div>
    <label class="f">${t("Tampal kod sandaran untuk import")}<textarea id="s-import" rows="3" placeholder='{"name": ...}'></textarea></label>
    <div class="actions"><button class="btn" data-act="import">${t("Import trip")}</button><button class="btn danger" data-act="del-trip">${isOwner ? t("Padam trip ini") : t("Keluar daripada trip ini")}</button></div>
  </div>`;
}
function shareHTML(tr, isOwner) {
  const link = tr.server?.share ? location.origin + location.pathname + "?s=" + tr.server.share : "";
  return `${isOwner ? `<div><b>${t("Pautan baca sahaja")}</b><p class="small muted" style="margin:2px 0 8px">${t("Sesiapa dengan pautan boleh lihat itinerari dan kos, tetapi tidak boleh ubah.")}</p>
    ${link ? `<div class="inline"><input readonly value="${esc(link)}" id="shareLink"><button class="btn sm" data-act="copy-link">${svg(I.copy)}${t("Salin")}</button><button class="btn sm danger" data-act="share-off">${t("Matikan")}</button></div>` : `<button class="btn" data-act="share-on">${svg(I.share)}${t("Cipta pautan kongsi")}</button>`}</div>
    <div><b>${t("Jemput untuk edit bersama")}</b><p class="small muted" style="margin:2px 0 8px">${t("Masukkan emel. Jika dia belum daftar, trip akan muncul selepas dia daftar dengan emel yang sama.")}</p>
    <form class="inline" id="inviteForm"><input id="inviteEmail" type="email" placeholder="email@contoh.com" required><select id="inviteRole" style="max-width:130px"><option value="edit">${t("Boleh edit")}</option><option value="view">${t("Lihat sahaja")}</option></select><button class="btn sm primary">${t("Jemput")}</button></form></div>` : `<p class="small muted">${t("Anda ahli trip ini ({r}).", { r: tr.server.role === "edit" ? t("boleh edit") : t("lihat sahaja") })}</p>`}
    <div id="memberList"><div class="loading"><span class="spinner"></span></div></div>`;
}
after.set = () => {
  const tr = T();
  const map = { "s-name": "name", "s-from": "from", "s-dest": "dest", "s-start": "start", "s-budget": "budget", "s-adults": "adults", "s-kids": "kids", "s-rate": "rate", "s-daily": "dailyBudget" };
  Object.entries(map).forEach(([id, k]) => { const el = document.getElementById(id); if (!el) return; el.addEventListener("input", () => {
    tr[k] = el.type === "number" ? (el.value === "" ? 0 : +el.value) : el.value;
    if (k === "dest") { tr.lat = null; tr.lng = null; delete R.wx[tr.id]; } if (k === "start") delete R.wx[tr.id];
    if (k === "rate") tr.rateDate = ""; touch(); renderHeader(); renderPass(); }); });
  document.getElementById("s-dest").addEventListener("change", () => ensureGeo(tr));
  document.getElementById("s-cur").addEventListener("change", e => {
    const old = tr.cur; tr.cur = e.target.value; tr.rate = tr.cur === "MYR" ? 1 : (CURS[tr.cur]?.[1] || 1); tr.rateDate = "";
    const swap = x => { if (x.cur === old) x.cur = tr.cur; }; tr.days.forEach(d => d.items.forEach(swap)); tr.fixed.forEach(swap); tr.stays.forEach(swap);
    touch(); render(); if (tr.cur !== "MYR") updateRate(true);
  });
  document.getElementById("s-country").addEventListener("change", e => { tr.country = e.target.value; const c = COUNTRIES[tr.country]; if (c) tr.tz = c.tz; touch(); renderPass(); });
  document.getElementById("s-type").addEventListener("change", e => { tr.type = e.target.value; touch(); renderPass(); });
  if (R.user && tr.server?.version) { loadMembers(); loadFiles(); const f = document.getElementById("inviteForm"); if (f) f.addEventListener("submit", async e => { e.preventDefault();
    try { const r = await A.api("invite", { id: tr.id, email: document.getElementById("inviteEmail").value.trim(), role: document.getElementById("inviteRole").value }); toast(r.pending ? t("Jemputan disimpan. Trip akan muncul bila dia daftar.") : t("Ahli ditambah")); loadMembers(); document.getElementById("inviteEmail").value = ""; }
    catch (er) { toast(er.message); } }); }
};
async function updateRate(silent) {
  const tr = T(); if (tr.cur === "MYR") return;
  try { const r = await A.fetchRate(tr.cur); tr.rate = +r.rate.toPrecision(5); tr.rateDate = `${r.date} · ${r.src}`; touch(); render(); if (!silent) toast(t("Kadar dikemas kini: 1 {c} = RM {r}", { c: tr.cur, r: tr.rate })); }
  catch (e) { if (!silent) toast(t("Tidak dapat ambil kadar terkini. Isi secara manual.")); }
}
async function loadMembers() {
  const box = document.getElementById("memberList"), tr = T(); if (!box) return;
  try { const { members, invites } = await A.api("members&id=" + encodeURIComponent(tr.id)); const isOwner = tr.server?.role === "owner";
    box.innerHTML = `<b>${t("Ahli")}</b><div class="members" style="margin-top:8px">${members.map(m => `<span class="member"><span class="av" style="background:var(--accent)">${esc((m.name || m.email)[0].toUpperCase())}</span>${esc(m.name || m.email)} <span class="badge">${t(m.role === "owner" ? "Pemilik" : m.role === "edit" ? "Edit" : "Lihat")}</span>${isOwner && m.role !== "owner" ? `<button data-act="kick" data-uid="${m.user_id}" aria-label="${t("Buang")}">${svg(I.x)}</button>` : ""}</span>`).join("")}
      ${invites.map(v => `<span class="member"><span class="av" style="background:var(--muted)">?</span>${esc(v.email)} <span class="badge warn">${t("Menunggu")}</span>${isOwner ? `<button data-act="uninvite" data-email="${esc(v.email)}" aria-label="${t("Buang")}">${svg(I.x)}</button>` : ""}</span>`).join("")}</div>`;
  } catch (e) { box.innerHTML = ""; }
}
async function loadFiles() {
  const box = document.getElementById("filesCard"), tr = T(); if (!box) return;
  try { const { files } = await A.api("files&id=" + encodeURIComponent(tr.id)); R.files[tr.id] = files;
    box.innerHTML = `${files.length ? `<div class="placelist">${files.map(f => `<a href="${A.API_BASE}?a=file&id=${f.id}" target="_blank" rel="noopener"><b>${svg(I.clip)} ${esc(f.name)}</b><span>${Math.round(f.size / 1024)} KB${!RO() ? ` · <button class="btn sm ghost danger" data-act="del-file" data-id="${f.id}" data-stop>${t("Padam")}</button>` : ""}</span></a>`).join("")}</div>` : `<p class="small muted" style="margin-top:0">${t("Belum ada lampiran.")}</p>`}
      <label class="btn edit-only" style="margin-top:10px">${svg(I.clip)}${t("Muat naik fail")}<input type="file" id="fileUp" accept=".pdf,image/*" hidden></label>`;
    const up = document.getElementById("fileUp"); if (up) up.onchange = async () => { const f = up.files[0]; if (!f) return; try { await uploadFile(tr, f); toast(t("Fail dimuat naik")); loadFiles(); } catch (e) { toast(e.message); } };
  } catch (e) { box.innerHTML = `<p class="small muted">${t("Tidak dapat memuatkan lampiran.")}</p>`; }
}
async function uploadFile(tr, f) {
  if (f.size > 8 * 1024 * 1024) throw new Error(t("Fail terlalu besar (maksimum 8 MB)."));
  const fd = new FormData(); fd.append("id", tr.id); fd.append("file", f); const r = await A.api("upload", fd); return r.file;
}

/* ================= Ringkasan sisi ================= */
function renderSide() {
  const side = document.getElementById("side"); if (side.hidden) return;
  const tr = T(), tt = C.totals(tr), P = C.pax(tr), n = Math.max(1, tr.days.length);
  const cats = Object.entries(tt.cat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const tot = tt.total || 1, b = +tr.budget || 0, left = b - tt.total, maxDay = Math.max(1, ...tt.days, +tr.dailyBudget || 0), db = +tr.dailyBudget || 0;
  side.innerHTML = `<div class="card"><h3>${t("Ringkasan kos")}</h3>
    <div class="kpis">
      <div class="kpi"><span>${t("Jumlah")}</span><b class="num">${RM(tt.total)}</b></div>
      <div class="kpi"><span>${t("Seorang ({p} org)", { p: P })}</span><b class="num">${RM(tt.total / P)}</b></div>
      <div class="kpi"><span>${t("Purata sehari")}</span><b class="num">${RM(tt.daySum / n)}</b></div>
      <div class="kpi"><span>${t("Kos besar + hotel")}</span><b class="num">${RM(tt.fixed + tt.stays)}</b></div>
    </div>
    ${b ? `<div class="budget"><div class="budget-top"><span>${t("Bajet")}</span><span class="num">${RM(tt.total)} / ${RM(b)}</span></div>
      <div class="bar"><i style="width:${Math.min(100, tt.total / b * 100)}%;background:${left < 0 ? "var(--danger)" : "var(--accent)"}"></i></div>
      <div class="budget-msg ${left < 0 ? "over" : "ok"} num">${left < 0 ? t("Lebih bajet {x}", { x: RM(-left) }) : t("Baki {x} ({p}%)", { x: RM(left), p: Math.round(left / b * 100) })}</div></div>`
      : `<p class="small muted" style="margin:12px 0 0">${t("Letak bajet dalam <b>Tetapan</b> untuk lihat baki.")}</p>`}
    <div class="bar" style="margin-top:16px;height:12px">${cats.map(([k, v]) => `<i style="width:${v / tot * 100}%;background:${CATS[k].c}" title="${t(CATS[k].n)}"></i>`).join("")}</div>
    <ul class="legend">${cats.map(([k, v]) => `<li><span class="sw" style="background:${CATS[k].c}"></span><span>${t(CATS[k].n)}</span><b class="num">${RM(v)}</b><span class="pc num">${Math.round(v / tot * 100)}%</span></li>`).join("") || `<li class="muted">${t("Belum ada kos.")}</li>`}</ul>
  </div>
  <div class="card"><h3>${t("Kos ikut hari")}</h3><div class="daybars">${tr.days.map((d, i) => `<div class="daybar"><span class="muted">${t("Hari")} ${i + 1}</span><span class="track"><i class="${db && tt.days[i] > db ? "over" : ""}" style="width:${tt.days[i] / maxDay * 100}%"></i></span><b class="num">${RM(tt.days[i])}</b></div>`).join("") || `<span class="muted small">${t("Tiada hari.")}</span>`}</div>
  <p class="small muted" style="margin:12px 0 0">${t("Tidak termasuk hotel ({a}) & kos besar ({b}).", { a: RM(tt.stays), b: RM(tt.fixed) })}</p></div>
  <div class="actions"><button class="btn" data-act="copy-wa">${svg(I.copy)}${t("WhatsApp")}</button><button class="btn" data-act="print">${svg(I.print)}${t("Cetak")}</button></div>`;
}

/* ================= Sheets / editors ================= */
function sheet(title, body, onSave, onDel, saveLabel) {
  const L = document.getElementById("layer"); const prevFocus = document.activeElement;
  L.innerHTML = `<div class="scrim"><form class="sheet" id="sheetForm" role="dialog" aria-modal="true" aria-label="${esc(title)}" novalidate>
    <div class="sheet-h"><h3>${esc(title)}</h3><button type="button" class="btn ghost sm" data-close aria-label="${t("Tutup")}">${svg(I.x)}</button></div>
    ${body}
    <div class="sheet-f">${onDel ? `<button type="button" class="btn danger" data-del>${t("Padam")}</button>` : ""}${onSave ? `<div class="r"><button type="button" class="btn" data-close>${t("Batal")}</button><button type="submit" class="btn primary">${saveLabel || t("Simpan")}</button></div>` : ""}</div>
  </form></div>`;
  const f = document.getElementById("sheetForm");
  const close = () => { L.innerHTML = ""; document.removeEventListener("keydown", k); prevFocus?.focus?.(); };
  const k = e => { if (e.key === "Escape") close(); }; document.addEventListener("keydown", k);
  L.querySelector(".scrim").addEventListener("mousedown", e => { if (e.target.classList.contains("scrim")) close(); });
  f.querySelectorAll("[data-close]").forEach(b => b.onclick = close);
  f.querySelectorAll(".seg,.catpick").forEach(g => g.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; g.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", x === b)); g.dataset.val = b.dataset.v; f.dispatchEvent(new Event("input")); }));
  const del = f.querySelector("[data-del]"); if (del) { let armed = false; del.onclick = () => { if (!armed) { armed = true; del.textContent = t("Tekan lagi untuk padam"); return; } onDel(); close(); touch(); render(); toast(t("Dipadam")); }; }
  f.addEventListener("submit", async e => { e.preventDefault(); const req = [...f.querySelectorAll("[required]")].find(x => !x.value.trim()); if (req) { req.focus(); req.style.borderColor = "var(--danger)"; return; }
    const r = await onSave(f); if (r !== false) { close(); if (r !== "norender") { touch(); render(); toast(t("Disimpan")); } } });
  setTimeout(() => { const first = f.querySelector("input:not([type=hidden]):not([readonly])"); first && first.focus(); }, 50);
  f.close = close; return f;
}
const segHTML = (id, val, opts) => `<div class="seg" id="${id}" data-val="${val}">${opts.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === val}">${t(l)}</button>`).join("")}</div>`;
const curOpts = tr => tr.cur === "MYR" ? [["MYR", "RM"]] : [[tr.cur, tr.cur], ["MYR", "RM"]];
const catPick = (val, skip) => `<div class="catpick" id="e-cat" data-val="${val}">${Object.entries(CATS).filter(([k]) => k !== skip).map(([k, c]) => `<button type="button" data-v="${k}" aria-pressed="${k === val}" style="color:${c.c}">${svg(c.i)}<span style="color:var(--ink)">${t(c.n)}</span></button>`).join("")}</div>`;
const v$ = (f, s) => f.querySelector(s);
function bookingFields(x) {
  return `<div class="f full">${t("Status tempahan")}${segHTML("e-status", x.status || "none", [["none", "Belum tempah"], ["booked", "Dah tempah"], ["paid", "Dah bayar"]])}</div>
    <label class="f">${t("No. tempahan")}<input id="e-ref" value="${esc(x.ref || "")}" placeholder="ABC123"></label>
    <label class="f">${t("Pautan tiket / tempahan")}<input id="e-link" type="url" value="${esc(x.link || "")}" placeholder="https://"></label>`;
}
function convLine(f, tr) {
  const a = +v$(f, "#e-amt").value || 0, cur = v$(f, "#e-cur").dataset.val, per = v$(f, "#e-per"), isPax = per && per.dataset.val === "pax";
  const ch = v$(f, "#e-child"), n = v$(f, "#e-nights");
  const x = { amount: a, amountChild: ch ? ch.value : "", per: isPax ? "pax" : "group", cur };
  let v = n ? C.toRM(tr, a, cur) * (+n.value || 0) : C.lineRM(tr, x);
  const childRow = v$(f, "#childRow"); if (childRow) childRow.hidden = !(isPax && +tr.kids);
  v$(f, "#e-conv").textContent = `= ${RM2(Math.round(v * 100) / 100)}${isPax ? " " + t("untuk {n} orang", { n: C.pax(tr) }) : ""}${n ? " " + t("untuk {n} malam", { n: +n.value || 0 }) : ""}`;
}
function placeField(x) {
  return `<label class="f full">${t("Tempat (untuk peta)")}<div class="inline"><input id="e-place" value="${esc(x.place || "")}" placeholder="${t("cth. Tokyo Skytree")}"><button type="button" class="btn sm" id="e-geo">${svg(I.pin)}${t("Cari")}</button></div><small id="e-geoNote">${x.lat != null ? t("Lokasi: {a}, {b}", { a: (+x.lat).toFixed(4), b: (+x.lng).toFixed(4) }) : t("Belum ada lokasi peta")}</small></label>`;
}
function bindGeo(f, tr, holder) {
  const b = v$(f, "#e-geo"), inp = v$(f, "#e-place"), note = v$(f, "#e-geoNote");
  inp.addEventListener("input", () => { holder.lat = null; holder.lng = null; note.textContent = t("Lokasi akan dicari semula"); });
  b.onclick = async () => {
    const q = inp.value.trim() || v$(f, "#e-title, #e-name")?.value; if (!q) return; b.innerHTML = `<span class="spinner"></span>`;
    try { const r = await A.geocodePlace(q + (tr.dest ? ", " + tr.dest : ""), tr.lat != null ? { lat: tr.lat, lng: tr.lng } : null) || await A.geocodePlace(q);
      if (r) { holder.lat = r.lat; holder.lng = r.lng; note.innerHTML = `${t("Dijumpai")}: ${esc(r.label.slice(0, 90))} · <a href="https://www.openstreetmap.org/?mlat=${r.lat}&mlon=${r.lng}#map=17/${r.lat}/${r.lng}" target="_blank" rel="noopener">${t("semak")} ↗</a>`; }
      else note.textContent = t("Tidak dijumpai. Cuba nama lain atau dalam Bahasa Inggeris."); }
    catch (e) { note.textContent = t("Carian gagal. Semak sambungan internet."); }
    b.innerHTML = `${svg(I.pin)}${t("Cari")}`;
  };
}
async function autoGeo(tr, x) {
  if (x.lat != null || !(x.place || x.title || x.name)) return;
  try { const r = await A.geocodePlace((x.place || x.name || x.title) + (tr.dest ? ", " + tr.dest : ""), tr.lat != null ? { lat: tr.lat, lng: tr.lng } : null); if (r) { x.lat = r.lat; x.lng = r.lng; touch(tr); if (S.tab === "plan" || S.tab === "map") renderView(); } } catch (e) {}
}
function editItem(di, id) {
  const tr = T(); if (RO()) return; const d = tr.days[di];
  const x = id ? d.items.find(i => i.id === id) : C.newItem({ cur: tr.cur });
  const hold = { lat: x.lat, lng: x.lng };
  const body = `<div class="form">
    <label class="f full">${t("Aktiviti")}<input id="e-title" required value="${esc(x.title)}" placeholder="${t("cth. Naik Skytree")}"></label>
    <label class="f">${t("Masa")}<input id="e-time" type="time" value="${esc(x.time)}"></label>
    <label class="f">${t("Hari")}<select id="e-day">${tr.days.map((dd, j) => `<option value="${j}"${j === di ? " selected" : ""}>${t("Hari")} ${j + 1} · ${esc(dd.title)}</option>`).join("")}</select></label>
    ${placeField(x)}
    <div class="f full">${t("Kategori")}${catPick(x.cat)}</div>
    <label class="f">${t("Harga")} <input id="e-amt" type="number" step="any" min="0" inputmode="decimal" value="${x.amount || ""}" placeholder="${t("0 = percuma")}"></label>
    <div class="f">${t("Mata wang")}${segHTML("e-cur", x.cur, curOpts(tr))}</div>
    <div class="f full">${t("Harga ini untuk")}${segHTML("e-per", x.per, [["pax", "Seorang"], ["group", "Sekumpulan"]])}<div class="conv num" id="e-conv"></div></div>
    <label class="f full" id="childRow">${t("Harga kanak-kanak (kosongkan jika sama)")}<input id="e-child" type="number" step="any" min="0" inputmode="decimal" value="${x.amountChild ?? ""}"></label>
    <div class="f full">${t("Cara bayar")}${segHTML("e-pay", x.pay || "cash", [["cash", "Tunai"], ["card", "Kad / e-wallet"]])}</div>
    <details class="more full"${x.status !== "none" || x.hours || x.bookEarly || x.link ? " open" : ""}><summary>${t("Tempahan, waktu buka & pautan")}</summary><div class="form">
      ${bookingFields(x)}
      <label class="f">${t("Waktu buka / slot")}<input id="e-hours" value="${esc(x.hours || "")}" placeholder="9:00–21:00"></label>
      <label class="chk" style="align-self:end;padding-bottom:10px"><input type="checkbox" id="e-early" ${x.bookEarly ? "checked" : ""}>${t("Perlu tempah awal")}</label>
    </div></details>
    <label class="f full">${t("Nota")}<input id="e-note" value="${esc(x.note)}" placeholder="${t("cth. Tempah online")}"></label>
    ${id ? `<div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" id="e-dupe">${svg(I.copy)}${t("Salin aktiviti")}</button><a class="btn sm" href="${navTo(x)}" target="_blank" rel="noopener">${svg(I.nav)}${t("Navigasi")}</a></div>` : ""}
  </div>`;
  const f = sheet(id ? t("Ubah aktiviti") : t("Aktiviti baru · Hari {n}", { n: di + 1 }), body, f => {
    Object.assign(x, { title: v$(f, "#e-title").value.trim(), time: v$(f, "#e-time").value, place: v$(f, "#e-place").value.trim(), lat: hold.lat, lng: hold.lng, cat: v$(f, "#e-cat").dataset.val,
      amount: +v$(f, "#e-amt").value || 0, amountChild: v$(f, "#e-child").value === "" ? "" : +v$(f, "#e-child").value, cur: v$(f, "#e-cur").dataset.val, per: v$(f, "#e-per").dataset.val, pay: v$(f, "#e-pay").dataset.val,
      status: v$(f, "#e-status").dataset.val, ref: v$(f, "#e-ref").value.trim(), link: v$(f, "#e-link").value.trim(), hours: v$(f, "#e-hours").value.trim(), bookEarly: v$(f, "#e-early").checked, note: v$(f, "#e-note").value.trim() });
    const nd = +v$(f, "#e-day").value;
    if (id && nd !== di) { d.items = d.items.filter(i => i.id !== id); }
    if (!id || nd !== di) insertByTime(tr.days[nd].items, x);
    setTimeout(() => autoGeo(tr, x), 100);
  }, id ? () => { d.items = d.items.filter(i => i.id !== id); } : null);
  bindGeo(f, tr, hold); f.addEventListener("input", () => convLine(f, tr)); convLine(f, tr);
  const dup = v$(f, "#e-dupe"); if (dup) dup.onclick = () => { const c = Object.assign(C.clone(x), { id: uid() }); insertByTime(d.items, c); f.close(); touch(); render(); toast(t("Aktiviti disalin")); };
}
function insertByTime(list, x) {
  if (!x.time) { list.push(x); return; }
  const i = list.findIndex(y => y.time && y.time > x.time); if (i < 0) list.push(x); else list.splice(i, 0, x);
}
function editFixed(id) {
  const tr = T(); if (RO()) return; const x = id ? tr.fixed.find(i => i.id === id) : { title: "", cat: "transport", amount: "", cur: "MYR", per: "pax", note: "", pay: "card", status: "none", ref: "", link: "", amountChild: "" };
  const body = `<div class="form">
    <label class="f full">${t("Perkara")}<input id="e-title" required value="${esc(x.title)}" placeholder="${t("cth. Tiket flight, JR Pass, visa")}"></label>
    <div class="f full">${t("Kategori")}${catPick(x.cat, "stay")}</div>
    <label class="f">${t("Harga")}<input id="e-amt" type="number" step="any" min="0" inputmode="decimal" value="${x.amount}"></label>
    <div class="f">${t("Mata wang")}${segHTML("e-cur", x.cur, curOpts(tr))}</div>
    <div class="f full">${t("Harga ini untuk")}${segHTML("e-per", x.per, [["pax", "Seorang"], ["group", "Sekumpulan"]])}<div class="conv num" id="e-conv"></div></div>
    <label class="f full" id="childRow">${t("Harga kanak-kanak (kosongkan jika sama)")}<input id="e-child" type="number" step="any" min="0" inputmode="decimal" value="${x.amountChild ?? ""}"></label>
    <div class="f full">${t("Cara bayar")}${segHTML("e-pay", x.pay || "card", [["cash", "Tunai"], ["card", "Kad / e-wallet"]])}</div>
    ${bookingFields(x)}
    <label class="f full">${t("Nota")}<input id="e-note" value="${esc(x.note)}"></label></div>`;
  const f = sheet(id ? t("Ubah kos") : t("Kos besar baru"), body, f => {
    Object.assign(x, { title: v$(f, "#e-title").value.trim(), cat: v$(f, "#e-cat").dataset.val, amount: +v$(f, "#e-amt").value || 0, amountChild: v$(f, "#e-child").value === "" ? "" : +v$(f, "#e-child").value, cur: v$(f, "#e-cur").dataset.val, per: v$(f, "#e-per").dataset.val,
      pay: v$(f, "#e-pay").dataset.val, status: v$(f, "#e-status").dataset.val, ref: v$(f, "#e-ref").value.trim(), link: v$(f, "#e-link").value.trim(), note: v$(f, "#e-note").value.trim() });
    if (!id) { x.id = uid(); tr.fixed.push(x); }
  }, id ? () => { tr.fixed = tr.fixed.filter(i => i.id !== id); } : null);
  f.addEventListener("input", () => convLine(f, tr)); convLine(f, tr);
}
function editStay(id) {
  const tr = T(); if (RO()) return; const x = id ? tr.stays.find(i => i.id === id) : { name: "", place: "", nights: Math.max(1, tr.days.length - 1), amount: "", cur: tr.cur, station: true, note: "", status: "none", ref: "", link: "", lat: null, lng: null };
  const hold = { lat: x.lat, lng: x.lng };
  const body = `<div class="form">
    <label class="f full">${t("Nama hotel / homestay")}<input id="e-name" required value="${esc(x.name)}"></label>
    ${placeField(x)}
    <label class="f">${t("Bilangan malam")}<input id="e-nights" type="number" min="0" value="${x.nights}"></label>
    <label class="f">${t("Harga semalam (semua bilik)")}<input id="e-amt" type="number" step="any" min="0" inputmode="decimal" value="${x.amount}"></label>
    <div class="f">${t("Mata wang")}${segHTML("e-cur", x.cur, curOpts(tr))}</div>
    <div class="f">${t("Dekat stesen tren?")}${segHTML("e-st", x.station ? "y" : "n", [["y", "Ya"], ["n", "Tidak"]])}</div>
    <div class="conv num full" id="e-conv"></div>
    ${bookingFields(x)}
    <label class="f full">${t("Nota")}<input id="e-note" value="${esc(x.note)}" placeholder="${t("cth. Check-in 3pm, ada dapur")}"></label></div>`;
  const f = sheet(id ? t("Ubah penginapan") : t("Penginapan baru"), body, f => {
    Object.assign(x, { name: v$(f, "#e-name").value.trim(), place: v$(f, "#e-place").value.trim(), lat: hold.lat, lng: hold.lng, nights: +v$(f, "#e-nights").value || 0, amount: +v$(f, "#e-amt").value || 0, cur: v$(f, "#e-cur").dataset.val,
      station: v$(f, "#e-st").dataset.val === "y", status: v$(f, "#e-status").dataset.val, ref: v$(f, "#e-ref").value.trim(), link: v$(f, "#e-link").value.trim(), note: v$(f, "#e-note").value.trim() });
    if (!id) { x.id = uid(); tr.stays.push(x); } setTimeout(() => autoGeo(tr, x), 100);
  }, id ? () => { tr.stays = tr.stays.filter(i => i.id !== id); } : null);
  bindGeo(f, tr, hold); f.addEventListener("input", () => convLine(f, tr)); convLine(f, tr);
}
function editExp(id, preset = {}) {
  const tr = T(); if (RO()) return;
  const real = currentDayIdx(tr); const defDate = C.iso(real != null ? new Date() : (C.dayDateObj(tr, 0) || new Date()));
  const x = id ? tr.expenses.find(e => e.id === id) : { title: preset.title || "", cat: preset.cat || "food", amount: "", cur: tr.cur, pay: "cash", paidBy: tr.members[0]?.id, split: tr.members.map(m => m.id), date: defDate, note: "", att: "" };
  const canUpload = R.user && tr.server?.version;
  const body = `<div class="form">
    <label class="f full">${t("Untuk apa")}<input id="e-title" required value="${esc(x.title)}" placeholder="${t("cth. Ramen tengah hari")}"></label>
    <label class="f">${t("Jumlah")}<input id="e-amt" type="number" step="any" min="0" inputmode="decimal" required value="${x.amount}"></label>
    <div class="f">${t("Mata wang")}${segHTML("e-cur", x.cur, curOpts(tr))}<div class="conv num" id="e-conv"></div></div>
    <label class="f">${t("Tarikh")}<input id="e-date" type="date" value="${esc(x.date)}"></label>
    <div class="f">${t("Cara bayar")}${segHTML("e-pay", x.pay || "cash", [["cash", "Tunai"], ["card", "Kad"]])}</div>
    <div class="f full">${t("Kategori")}${catPick(x.cat)}</div>
    <label class="f">${t("Dibayar oleh")}<select id="e-paid">${tr.members.map(m => `<option value="${m.id}"${m.id === x.paidBy ? " selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>
    <div class="f">${t("Dibahagi antara")}<div style="display:flex;flex-direction:column;gap:6px;padding-top:4px">${tr.members.map(m => `<label class="chk"><input type="checkbox" class="e-split" value="${m.id}" ${(!x.split?.length || x.split.includes(m.id)) ? "checked" : ""}>${esc(m.name)}</label>`).join("")}</div></div>
    <label class="f full">${t("Nota")}<input id="e-note" value="${esc(x.note || "")}"></label>
    ${canUpload ? `<label class="f full">${t("Gambar resit (pilihan)")}<input type="file" id="e-file" accept="image/*,.pdf">${x.att ? `<small>${t("Resit sudah dilampirkan. Pilih fail baru untuk ganti.")}</small>` : ""}</label>` : ""}
  </div>`;
  const f = sheet(id ? t("Ubah belanja") : t("Rekod belanja"), body, async f => {
    const split = [...f.querySelectorAll(".e-split:checked")].map(c => c.value);
    Object.assign(x, { title: v$(f, "#e-title").value.trim(), amount: +v$(f, "#e-amt").value || 0, cur: v$(f, "#e-cur").dataset.val, date: v$(f, "#e-date").value, pay: v$(f, "#e-pay").dataset.val, cat: v$(f, "#e-cat").dataset.val, paidBy: v$(f, "#e-paid").value, split, note: v$(f, "#e-note").value.trim() });
    const file = v$(f, "#e-file")?.files?.[0];
    if (file) { try { const r = await uploadFile(tr, file); x.att = r.id; } catch (e) { toast(e.message); return false; } }
    if (!id) { x.id = uid(); x.created = Date.now(); tr.expenses.push(x); }
  }, id ? () => { tr.expenses = tr.expenses.filter(e => e.id !== id); } : null);
  const conv = () => { const a = +v$(f, "#e-amt").value || 0; v$(f, "#e-conv").textContent = "= " + RM2(Math.round(C.toRM(tr, a, v$(f, "#e-cur").dataset.val) * 100) / 100); };
  f.addEventListener("input", conv); conv();
}
function newTrip() {
  const cOpts = Object.entries(COUNTRIES).map(([k, v]) => `<option value="${k}">${esc(v.n)}</option>`).join("");
  const body = `<div class="eyebrow" style="margin-bottom:8px">${t("Mula dengan template")}</div>
    <div class="tpl">${TEMPLATES.map(p => `<button type="button" data-tpl="${p.key}"><b>${esc(t(p.name))}</b><span>${esc(t(p.desc))}</span></button>`).join("")}</div>
    <div class="eyebrow" style="margin:18px 0 8px">${t("Atau trip kosong")}</div>
    <div class="form">
    <label class="f full">${t("Destinasi")}<input id="n-dest" required placeholder="${t("cth. Seoul, Korea")}"></label>
    <label class="f">${t("Negara")}<select id="n-country">${cOpts}</select></label>
    <label class="f">${t("Tarikh mula")}<input id="n-start" type="date"></label>
    <label class="f">${t("Berapa hari")}<input id="n-days" type="number" min="1" max="30" value="5"></label>
    <label class="f">${t("Bajet (RM)")}<input id="n-bud" type="number" min="0" placeholder="${t("pilihan")}"></label>
    <label class="f">${t("Dewasa")}<input id="n-ad" type="number" min="0" value="2"></label>
    <label class="f">${t("Kanak-kanak")}<input id="n-kid" type="number" min="0" value="0"></label></div>`;
  const f = sheet(t("Trip baru"), body, f => {
    const cc = v$(f, "#n-country").value, cur = COUNTRIES[cc]?.cur || "MYR";
    const tr = C.blankTrip({ dest: v$(f, "#n-dest").value.trim(), country: cc, start: v$(f, "#n-start").value, days: v$(f, "#n-days").value, adults: v$(f, "#n-ad").value, kids: v$(f, "#n-kid").value, cur, budget: v$(f, "#n-bud").value });
    S.trips.push(tr); S.cur = tr.id; S.tab = "costs"; setTimeout(() => { ensureGeo(tr); if (cur !== "MYR") updateRate(true); }, 50);
  }, null, t("Cipta trip"));
  const dest = v$(f, "#n-dest"), cs = v$(f, "#n-country");
  dest.addEventListener("change", async () => { try { const g = await A.geocodeCity(dest.value); if (g && COUNTRIES[g.cc]) cs.value = g.cc; } catch (e) {} });
  f.querySelectorAll("[data-tpl]").forEach(b => b.onclick = () => { const tr = C.fromTemplate(b.dataset.tpl); S.trips.push(tr); S.cur = tr.id; S.tab = "plan"; f.close(); touch(tr); tr.example = true; persist(); render(); toast(t("Template dimuatkan. Ubah harga ikut trip anda.")); });
}
function accountSheet(mode = "login") {
  if (R.user) {
    const body = `<p style="margin:0 0 6px"><b>${esc(R.user.name || "")}</b><br><span class="muted">${esc(R.user.email)}</span></p>
      <p class="small muted">${t("Trip anda disegerakkan ke akaun ini. Status:")} <span class="sync ${R.sync}" style="vertical-align:middle"></span> ${t({ ok: "Disegerakkan", busy: "Menyimpan…", err: "Gagal segerak", off: "Luar talian" }[R.sync] || "")}</p>
      <div class="actions"><button type="button" class="btn" data-act="sync-now">${t("Segerak sekarang")}</button><button type="button" class="btn danger" data-act="logout">${t("Log keluar")}</button></div>
      <details class="more" style="margin-top:14px"><summary>${t("Tukar kata laluan")}</summary><div class="form"><label class="f full">${t("Kata laluan semasa")}<input id="pw-old" type="password" autocomplete="current-password"></label><label class="f full">${t("Kata laluan baru (min 8 aksara)")}<input id="pw-new" type="password" autocomplete="new-password" minlength="8"></label><button type="button" class="btn full" id="pw-save">${t("Tukar")}</button></div></details>`;
    const f = sheet(t("Akaun"), body, null, null);
    v$(f, "#pw-save").onclick = async () => { try { await A.api("password", { old: v$(f, "#pw-old").value, new: v$(f, "#pw-new").value }); toast(t("Kata laluan ditukar")); f.close(); } catch (e) { toast(e.message); } };
    return;
  }
  const reg = mode === "register";
  const body = `<p class="small muted" style="margin-top:0">${reg ? t("Percuma. Simpan trip dalam akaun, guna di semua peranti dan kongsi dengan keluarga.") : t("Log masuk untuk segerak trip antara telefon dan laptop.")}</p>
    <div class="form">${reg ? `<label class="f full">${t("Nama")}<input id="a-name" autocomplete="name" required maxlength="60"></label>` : ""}
    <label class="f full">${t("Emel")}<input id="a-email" type="email" autocomplete="email" required></label>
    <label class="f full">${t("Kata laluan")}${reg ? " " + t("(min 8 aksara)") : ""}<input id="a-pass" type="password" autocomplete="${reg ? "new-password" : "current-password"}" required minlength="${reg ? 8 : 1}"></label>
    <p class="small full" id="a-err" style="color:var(--danger);margin:0" role="alert"></p>
    <p class="small full muted" style="margin:0">${reg ? t("Sudah ada akaun?") : t("Belum ada akaun?")} <a href="#" data-swap>${reg ? t("Log masuk") : t("Daftar percuma")}</a></p></div>`;
  const f = sheet(reg ? t("Daftar akaun") : t("Log masuk"), body, async f => {
    const err = v$(f, "#a-err"); err.textContent = "";
    try {
      const r = await A.api(reg ? "register" : "login", { name: reg ? v$(f, "#a-name").value.trim() : undefined, email: v$(f, "#a-email").value.trim(), password: v$(f, "#a-pass").value });
      R.user = r.user; toast(reg ? t("Akaun dicipta. Selamat datang!") : t("Selamat kembali, {n}", { n: r.user.name || "" }));
      setTimeout(() => pullAll(true), 10); render(); return "norender";
    } catch (e) { err.textContent = e.offline ? t("Tiada sambungan internet.") : e.message; return false; }
  }, null, reg ? t("Daftar") : t("Log masuk"));
  v$(f, "[data-swap]").onclick = e => { e.preventDefault(); f.close(); accountSheet(reg ? "login" : "register"); };
}

/* ================= kongsi teks & cetak ================= */
function waText() {
  const tr = T(), tt = C.totals(tr), L = [];
  L.push(`*${tr.name}*`); L.push(`${tr.from || ""} → ${tr.dest || ""} · ${tr.days.length}H${Math.max(0, tr.days.length - 1)}M · ${C.pax(tr)} ${t("orang")}`); L.push("");
  if (tr.stays.length) { L.push(`*${t("Penginapan")}*`); tr.stays.forEach(s => L.push(`• ${s.name} (${s.nights} ${t("malam")}) ${RM(C.stayRM(tr, s))}`)); L.push(""); }
  tr.days.forEach((d, i) => { L.push(`*${t("Hari")} ${i + 1}: ${d.title}*${tr.start ? " (" + C.dayDate(tr, i) + ")" : ""}`); d.items.forEach(x => { const v = C.lineRM(tr, x); L.push(`• ${x.time ? x.time + " " : ""}${x.title}${v ? " · " + RM(v) : ""}`); }); L.push(`_${t("Kos hari")}: ${RM(tt.days[i])}_`); L.push(""); });
  L.push(`*${t("Jumlah anggaran")}: ${RM(tt.total)}* (${RM(tt.total / C.pax(tr))} ${t("seorang")})`); if (tr.cur !== "MYR") L.push(`${t("Kadar")}: 1 ${tr.cur} = RM${tr.rate}`);
  if (tr.server?.share) L.push("", location.origin + location.pathname + "?s=" + tr.server.share);
  return L.join("\n");
}
function settleText() { const tr = T(), st = C.settle(C.balances(tr)); return `*${tr.name}: ${t("bahagi kos")}*\n` + st.map(s => `• ${memberName(tr, s.from)} → ${memberName(tr, s.to)}: ${RM2(Math.round(s.amt * 100) / 100)}`).join("\n"); }
async function copy(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg); }
  catch (e) { const f = sheet(t("Salin teks"), `<textarea id="cp" rows="10" readonly>${esc(text)}</textarea><p class="small muted">${t("Pilih semua teks di atas dan salin.")}</p>`, null, null); const ta = v$(f, "#cp"); ta.focus(); ta.select(); }
}
function doPrint() {
  const tr = T(), tt = C.totals(tr);
  document.getElementById("print").innerHTML = `<h1>${esc(tr.name)}</h1><p>${esc(tr.from)} → ${esc(tr.dest)} · ${C.dayDate(tr, 0)} – ${C.dayDate(tr, tr.days.length - 1)} · ${C.pax(tr)} ${t("orang")}</p>
    <h2>${t("Ringkasan kos")}</h2><table><tr><td>${t("Penginapan")}</td><td class="n">${RM(tt.stays)}</td></tr><tr><td>${t("Kos besar & tetap")}</td><td class="n">${RM(tt.fixed)}</td></tr><tr><td>${t("Aktiviti harian")}</td><td class="n">${RM(tt.daySum)}</td></tr><tr><td><b>${t("Jumlah")}</b></td><td class="n"><b>${RM(tt.total)}</b> (${RM(tt.total / C.pax(tr))} ${t("seorang")})</td></tr></table>
    ${tr.stays.length ? `<h2>${t("Penginapan")}</h2><table>${tr.stays.map(s => `<tr><td>${esc(s.name)}<br><small>${esc(s.place || "")} ${s.ref ? "· " + esc(s.ref) : ""}</small></td><td>${s.nights} ${t("malam")}</td><td class="n">${RM(C.stayRM(tr, s))}</td></tr>`).join("")}</table>` : ""}
    ${tr.fixed.length ? `<h2>${t("Kos besar & tetap")}</h2><table>${tr.fixed.map(f => `<tr><td>${esc(f.title)}${f.ref ? " · " + esc(f.ref) : ""}</td><td class="n">${RM(C.lineRM(tr, f))}</td></tr>`).join("")}</table>` : ""}
    ${tr.days.map((d, i) => `<div class="day"><h2>${t("Hari")} ${i + 1}: ${esc(d.title)} — ${C.dayDate(tr, i)}</h2><table>${d.items.map(x => `<tr><td style="width:50px">${esc(x.time || "")}</td><td>${esc(x.title)}${x.place ? `<br><small>${esc(x.place)}</small>` : ""}${x.ref ? `<br><small>${t("Tempahan")}: ${esc(x.ref)}</small>` : ""}${x.note ? `<br><small>${esc(x.note)}</small>` : ""}</td><td class="n">${C.lineRM(tr, x) ? RM(C.lineRM(tr, x)) : "—"}</td></tr>`).join("")}<tr><td></td><td><b>${t("Kos hari")}</b></td><td class="n"><b>${RM(tt.days[i])}</b></td></tr></table></div>`).join("")}
    <p style="margin-top:16pt;color:#666;font-size:9pt">JalanKira · travel.jagung.my</p>`;
  setTimeout(() => window.print(), 50);
}
let toastT; function toast(m) { clearTimeout(toastT); let el = document.querySelector(".toast"); if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); } el.textContent = m; toastT = setTimeout(() => el.remove(), 2600); }

/* ================= menu, tema, bahasa ================= */
function applyTheme() { const th = S.prefs.theme; if (th === "dark" || th === "light") document.documentElement.setAttribute("data-theme", th); else document.documentElement.removeAttribute("data-theme"); }
function toggleMenu(force) {
  const pop = document.getElementById("menuPop"); R.menu = force ?? !R.menu; pop.hidden = !R.menu;
  if (R.menu) pop.innerHTML = `<button data-act="lang">${svg(I.globe)}${S.prefs.lang === "en" ? "Bahasa Melayu" : "English"}</button>
    <button data-act="theme">${svg(I.moon)}${t("Tema")}: ${t({ light: "Terang", dark: "Gelap" }[S.prefs.theme] || "Ikut peranti")}</button>
    <button data-act="print">${svg(I.print)}${t("Cetak / simpan PDF")}</button><hr>
    <button data-act="install" ${R.installEvt ? "" : "hidden"}>${svg(I.plus)}${t("Pasang app di telefon")}</button>
    <button data-act="about">${svg(I.info)}${t("Tentang JalanKira")}</button>`;
}

/* ================= events ================= */
document.addEventListener("click", e => {
  if (e.target.closest("[data-stop]")) { if (e.target.closest("[data-act]")?.dataset.stop === undefined) return; }
  if (R.menu && !e.target.closest(".menu")) toggleMenu(false);
  const tab = e.target.closest("[data-tab]"); if (tab) { S.tab = tab.dataset.tab; persist(); render(); if (S.tab === "today") R.todayIdx = null; return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  const act = a.dataset.act, tr = T(), di = +a.dataset.day;
  if (["day-title", "check", "toggle-done"].includes(act)) return;
  if (a.tagName === "A" && act !== "tab-costs") return;
  if (act === "tab-costs") e.preventDefault();
  const ro = RO();
  const H = {
    "edit-item": () => editItem(di, a.dataset.id), "add-item": () => editItem(di),
    "add-day": () => { tr.days.push({ id: uid(), title: t("Hari") + " " + (tr.days.length + 1), items: [] }); touch(); render(); },
    "day-up": () => { if (di > 0) { [tr.days[di - 1], tr.days[di]] = [tr.days[di], tr.days[di - 1]]; touch(); render(); } },
    "day-down": () => { if (di < tr.days.length - 1) { [tr.days[di + 1], tr.days[di]] = [tr.days[di], tr.days[di + 1]]; touch(); render(); } },
    "day-del": () => { if (a.dataset.armed) { tr.days.splice(di, 1); touch(); render(); toast(t("Hari dibuang")); } else { a.dataset.armed = 1; a.textContent = t("Tekan lagi untuk buang"); } },
    "sort-day": () => { tr.days[di].items.sort((x, y) => (x.time || "99").localeCompare(y.time || "99")); touch(); render(); },
    "dup-day": () => { const c = C.clone(tr.days[di]); c.id = uid(); c.title += " " + t("(salinan)"); c.items.forEach(x => x.id = uid()); tr.days.splice(di + 1, 0, c); touch(); render(); toast(t("Hari disalin")); },
    "edit-stay": () => editStay(a.dataset.id), "add-stay": () => editStay(), "edit-fixed": () => editFixed(a.dataset.id), "add-fixed": () => editFixed(),
    "edit-exp": () => editExp(a.dataset.id), "add-exp": () => { if (S.tab !== "spend" && S.tab !== "today") { S.tab = "spend"; render(); } editExp(null, { title: a.dataset.title, cat: a.dataset.cat }); },
    "del-member": () => { if (tr.expenses.some(x => x.paidBy === a.dataset.id)) { toast(t("Ahli ini ada rekod belanja. Ubah rekod dahulu.")); return; } tr.members = tr.members.filter(m => m.id !== a.dataset.id); tr.expenses.forEach(x => x.split = (x.split || []).filter(i => i !== a.dataset.id)); touch(); render(); },
    "copy-settle": () => copy(settleText(), t("Disalin. Tampal dalam WhatsApp")),
    "del-check": () => { e.preventDefault(); tr.checklist = tr.checklist.filter(x => x.id !== a.dataset.id); touch(); render(); },
    "regen-check": async () => { await ensureWeather(); const w = R.wx[tr.id]; const sum = w?.days?.length ? { min: Math.min(...w.days.map(d => d.min)), max: Math.max(...w.days.map(d => d.max)), rain: Math.max(...w.days.map(d => d.rain ?? (d.rainMm > 2 ? 60 : 0))) } : null;
      const have = new Set(tr.checklist.map(x => x.text)); const add = C.checklistFor(tr, sum).filter(x => !have.has(x.text)); tr.checklist.push(...add); touch(); render(); toast(add.length ? t("{n} perkara ditambah", { n: add.length }) : t("Senarai sudah lengkap")); },
    "map-day": () => { R.mapDay = a.dataset.v; renderView(); }, "geo-all": () => geoAll(a),
    "tab-costs": () => { S.tab = "costs"; render(); },
    "wx-refresh": () => { delete R.wx[tr.id]; renderView(); ensureWeather(true); },
    "done-item": () => { const x = tr.days[di].items.find(i => i.id === a.dataset.id); if (x) { x.done = true; touch(); render(); } },
    "copy-wa": () => copy(waText(), t("Ringkasan disalin. Tampal dalam WhatsApp")), "copy-json": () => copy(JSON.stringify(stripLocal(tr)), t("Kod sandaran disalin")),
    "copy-link": () => copy(document.getElementById("shareLink").value, t("Pautan disalin")),
    "print": () => { toggleMenu(false); doPrint(); }, "rate-auto": () => updateRate(false),
    "import": () => { const v = document.getElementById("s-import").value.trim(); try { const p = JSON.parse(v); if (!p.days) throw 0; const n = C.migrate(Object.assign(p, { id: uid(), server: null })); S.trips.push(n); S.cur = n.id; S.tab = "plan"; touch(n); render(); toast(t("Trip diimport")); } catch (er) { toast(t("Kod tidak sah. Salin semula kod sandaran penuh.")); } },
    "dup": () => { const c = C.clone(stripLocal(tr)); c.id = uid(); c.name += " " + t("(salinan)"); S.trips.push(C.migrate(c)); S.cur = c.id; touch(S.trips[S.trips.length - 1]); render(); toast(t("Trip disalin")); },
    "del-trip": async () => { if (!a.dataset.armed) { a.dataset.armed = 1; a.textContent = t("Tekan lagi untuk sahkan"); return; }
      if (R.user && tr.server?.version) { try { await A.api(tr.server.role === "owner" ? "delete" : "leave", { id: tr.id }); } catch (er) { toast(er.message); return; } }
      S.trips = S.trips.filter(x => x.id !== tr.id); if (!S.trips.length) S.trips.push(C.fromTemplate("tokyo")); S.cur = S.trips[0].id; S.tab = "plan"; persist(); render(); toast(t("Trip dipadam")); },
    "account": () => accountSheet(), "logout": async () => { try { await A.api("logout", {}); } catch (er) {} R.user = null; document.getElementById("layer").innerHTML = ""; S.trips = S.trips.filter(x => !x.server); if (!S.trips.length) S.trips.push(C.fromTemplate("tokyo")); S.cur = S.trips[0].id; persist(); render(); toast(t("Anda telah log keluar")); },
    "sync-now": () => { pullAll(); toast(t("Menyegerak…")); },
    "share-on": async () => { try { const r = await A.api("share", { id: tr.id, on: true }); tr.server.share = r.token; persist(); renderView(); } catch (er) { toast(er.message); } },
    "share-off": async () => { try { await A.api("share", { id: tr.id, on: false }); tr.server.share = null; persist(); renderView(); toast(t("Pautan dimatikan")); } catch (er) { toast(er.message); } },
    "kick": async () => { try { await A.api("kick", { id: tr.id, user_id: +a.dataset.uid }); loadMembers(); } catch (er) { toast(er.message); } },
    "uninvite": async () => { try { await A.api("uninvite", { id: tr.id, email: a.dataset.email }); loadMembers(); } catch (er) { toast(er.message); } },
    "del-file": async () => { e.preventDefault(); try { await A.api("delfile", { id: a.dataset.id }); loadFiles(); } catch (er) { toast(er.message); } },
    "fork-share": () => { const c = C.migrate(Object.assign(C.clone(stripLocal(R.shareView)), { id: uid() })); R.shareView = null; history.replaceState(null, "", location.pathname); S.trips.push(c); S.cur = c.id; S.tab = "plan"; touch(c); render(); toast(t("Trip disalin ke senarai anda")); },
    "exit-share": () => { R.shareView = null; history.replaceState(null, "", location.pathname); S.tab = "plan"; render(); },
    "lang": () => { S.prefs.lang = S.prefs.lang === "en" ? "ms" : "en"; C.setLang(S.prefs.lang); persist(); toggleMenu(false); render(); },
    "theme": () => { S.prefs.theme = { undefined: "dark", "": "dark", dark: "light", light: "" }[S.prefs.theme ?? ""]; applyTheme(); persist(); toggleMenu(true); },
    "install": async () => { toggleMenu(false); if (R.installEvt) { R.installEvt.prompt(); R.installEvt = null; } },
    "about": () => { toggleMenu(false); sheet(t("Tentang JalanKira"), `<p>${t("Rancang trip DIY hari demi hari dan kira kos dalam RM. Percuma.")}</p><p class="small muted">${t("Data peta © OpenStreetMap. Cuaca: Open-Meteo. Waktu solat: Aladhan. Kadar tukaran: Frankfurter (ECB) / ExchangeRate-API. Semua harga dalam template ialah anggaran.")}</p><p class="small muted">${t("Pasang di telefon: buka menu pelayar dan pilih 'Tambah ke skrin utama'.")}</p>`, null, null); }
  };
  const editActs = ["edit-item", "add-item", "add-day", "day-up", "day-down", "day-del", "sort-day", "dup-day", "edit-stay", "add-stay", "edit-fixed", "add-fixed", "edit-exp", "add-exp", "del-member", "del-check", "regen-check", "geo-all", "done-item", "import", "rate-auto"];
  if (ro && editActs.includes(act)) return;
  H[act]?.();
});
document.addEventListener("change", e => {
  const a = e.target.dataset.act; if (!a || RO()) return; const tr = T();
  if (a === "day-title") { tr.days[+e.target.dataset.day].title = e.target.value; touch(); renderSide(); }
  if (a === "check") { const x = tr.checklist.find(c => c.id === e.target.dataset.id); if (x) { x.done = e.target.checked; touch(); render(); } }
  if (a === "toggle-done") { const x = tr.days[+e.target.dataset.day].items.find(i => i.id === e.target.dataset.id); if (x) { x.done = e.target.checked; touch(); render(); } }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches(".item,.row")) e.target.click(); });
document.getElementById("tripSel").onchange = e => { S.cur = e.target.value; R.todayIdx = null; persist(); render(); };
document.getElementById("newTripBtn").onclick = newTrip;
document.getElementById("acctBtn").onclick = () => accountSheet();
document.getElementById("menuBtn").onclick = e => { e.stopPropagation(); toggleMenu(); };
window.addEventListener("online", () => { R.online = true; renderBanner(); pushDirty(); });
window.addEventListener("offline", () => { R.online = false; renderBanner(); });
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); R.installEvt = e; });
document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });

/* ================= boot ================= */
async function boot() {
  const share = new URLSearchParams(location.search).get("s");
  if (share) { try { const { trip } = await A.api("public&token=" + encodeURIComponent(share)); R.shareView = C.migrate(trip.data); R.shareView.server = { role: "view" }; S.tab = "plan"; } catch (e) { toast(t("Pautan kongsi tidak sah atau sudah dimatikan.")); history.replaceState(null, "", location.pathname); } }
  render();
  try { const r = await A.api("me"); if (r.user) { R.user = r.user; renderHeader(); pullAll(); } } catch (e) { /* tiada backend / luar talian */ }
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
boot();
