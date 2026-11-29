import { CATS, CURS, COUNTRIES, TEMPLATES, REGIONS, DESTS, destFull } from "./data.js?v=14";
import * as C from "./core.js?v=14";
import * as A from "./api.js?v=14";
import * as Dk from "./docs.js?v=14";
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
// Modul utama ikut transkrip: Ringkasan, Penerbangan, Itinerari, Tiket, Kumpulan. Modul lain kekal di menu ⋯.
const TABS = [["summary", "Ringkasan", I.info], ["flights", "Penerbangan", I.plane], ["plan", "Itinerari", I.cal], ["tickets", "Tiket", I.clip], ["group", "Kumpulan", I.users], ["costs", "Kos & bajet", I.wallet], ["map", "Peta", I.map], ["prep", "Persediaan", I.list], ["info", "Info destinasi", I.globe], ["set", "Tetapan", I.share]];
const BNAV = [["summary", "Ringkasan", I.info], ["flights", "Penerbangan", I.plane], ["plan", "Itinerari", I.cal], ["tickets", "Tiket", I.clip], ["group", "Kumpulan", I.users]];
const TAB_ALIAS = { docs: "tickets", spend: "group" };
function render() {
  const tr = T(); if (!tr) return;
  if (TAB_ALIAS[S.tab]) S.tab = TAB_ALIAS[S.tab];
  document.body.classList.toggle("ro", RO());
  renderHeader(); renderBanner(); renderPass(); renderTabs(); pageHead(); renderView(); renderSide(); renderBnav();
}
function renderBnav() {
  const el = document.getElementById("bnav"); if (!el) return; const tab = S.tab || "summary";
  el.innerHTML = BNAV.filter(([k]) => !(R.shareView && k === "group")).map(([k, n, ic]) => `<button data-tab="${k}" aria-current="${tab === k}">${svg(ic)}<span>${t(n)}</span></button>`).join("");
  el.style.gridTemplateColumns = `repeat(${el.children.length},1fr)`;
  document.getElementById("fab").hidden = RO();
}
const moduleList = () => TABS.concat([["today", "Hari ini", I.today]]).filter(([k]) => !(R.shareView && (k === "set" || k === "group")));
function moreMenu() {
  sheet(t("Semua modul"), `<div class="morelist">${moduleList().map(([k, n, ic]) => `<button type="button" data-tab="${k}" aria-current="${(S.tab || "summary") === k}">${svg(ic)}<span>${t(n)}</span></button>`).join("")}</div>`, null, null);
}
function quickActions() {
  const tr = T(); const di = Math.min(tr.days.length - 1, Math.max(0, R.dayIdx ?? currentDayIdx(tr) ?? 0));
  sheet(t("Tindakan pantas"), `<div class="morelist">
    ${aiVisible() ? `<button type="button" class="ml-ai" data-act="ai-plan"><span class="spark">✦</span><span>${t("Rancang trip dengan AI")}</span></button><button type="button" class="ml-ai alt" data-act="ai-ask"><span class="spark">✦</span><span>${t("Tanya AI tentang trip ini")}</span></button>` : ""}
    <button type="button" data-act="add-item" data-day="${di}">${svg(I.cal)}<span>${t("Tambah aktiviti")}</span></button>
    <button type="button" data-act="add-exp">${svg(I.wallet)}<span>${t("Rekod belanja")}</span></button>
    <button type="button" data-act="import-doc">${svg(I.list)}<span>${t("Import PDF / Excel")}</span></button>
    <button type="button" data-act="upload-doc">${svg(I.clip)}<span>${t("Simpan tiket / dokumen")}</span></button>
    <button type="button" data-act="add-flight">${svg(I.plane)}<span>${t("Tambah penerbangan")}</span></button>
    <button type="button" data-act="edit-notes">${svg(I.pin)}<span>${t("Nota penting")}</span></button></div>`, null, null);
}
function tripDates(tr, short) {
  const n = tr.days.length, s = C.dayDateObj(tr, 0), e = C.dayDateObj(tr, n - 1); if (!s) return "";
  const a = C.fmtDate(s, false).split(", ")[1], b = C.fmtDate(e, false).split(", ")[1];
  return short ? `${a} – ${b}` : `${C.fmtDate(s)} – ${C.fmtDate(e)}`;
}
function renderHeader() {
  const tr = T();
  document.getElementById("tbName").textContent = tr.name;
  document.getElementById("tbSub").textContent = [tripDates(tr, true), `${C.pax(tr)} ${t("org")}`].filter(Boolean).join(" · ");
  const tb = document.getElementById("tripBtn"); tb.disabled = !!R.shareView;
  const ac = document.getElementById("acctBtn");
  ac.innerHTML = (R.user ? esc((R.user.name || R.user.email || "?").trim()[0].toUpperCase()) : svg(I.users)) + `<span id="syncDot" class="sync"></span>`;
  ac.title = R.user ? R.user.email : t("Log masuk / daftar");
  ac.classList.toggle("in", !!R.user);
  document.getElementById("newTripBtn").hidden = !!R.shareView;
  setSync(R.user ? R.sync === "off" ? "ok" : R.sync : "off");
}
const tripEnded = x => { const d = C.dayDateObj(x, x.days.length - 1); if (!d) return false; const n = new Date(); n.setHours(0, 0, 0, 0); return d < n; };
function tripSwitcher(showArch) {
  const act = S.trips.filter(x => !x.archived), arch = S.trips.filter(x => x.archived), ended = act.filter(tripEnded);
  const row = x => { const tt = C.totals(x), ro = x.server && x.server.role !== "owner";
    return `<div class="triprow${x.archived ? " arch" : ""}"><button type="button" class="tripitem" data-act="pick-trip" data-id="${x.id}" aria-current="${x.id === S.cur}">
      <span class="ti-ic">${svg(I.plane)}</span><span class="ti-t"><b>${esc(x.name)}</b><small>${esc(x.dest || "")}${tripDates(x, true) ? " · " + tripDates(x, true) : ""}${tripEnded(x) ? " · " + t("Sudah tamat") : ""}</small></span><span class="num ti-amt">${RM(tt.total)}</span></button>
      <div class="ti-acts">${x.archived ? `<button type="button" class="ti-b" data-act="unarch-trip" data-id="${x.id}" title="${t("Pulihkan")}" aria-label="${t("Pulihkan")} ${esc(x.name)}">↩</button>`
        : `<button type="button" class="ti-b" data-act="arch-trip" data-id="${x.id}" title="${t("Arkibkan")}" aria-label="${t("Arkibkan")} ${esc(x.name)}">${svg('<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v11a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8M10 12h4"/>')}</button>`}
        <button type="button" class="ti-b del" data-act="rm-trip" data-id="${x.id}" title="${ro ? t("Keluar daripada trip") : t("Padam")}" aria-label="${ro ? t("Keluar daripada trip") : t("Padam")} ${esc(x.name)}">${svg('<path d="M4 7h16M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12"/>')}</button></div></div>`; };
  const body = `<div class="triplist">${act.map(row).join("") || `<p class="small muted">${t("Tiada trip aktif. Buka trip diarkib atau buat trip baru.")}</p>`}</div>
    ${ended.length > 1 ? `<button type="button" class="btn sm ghost" data-act="arch-ended" style="margin-top:10px">${t("Arkibkan semua yang sudah tamat ({n})", { n: ended.length })}</button>` : ""}
    <button type="button" class="btn primary" data-act="new-trip" style="width:100%;margin-top:12px">${svg(I.plus)}${t("Trip baru")}</button>
    ${arch.length ? `<details class="archbox" ${showArch ? "open" : ""}><summary>${t("Diarkib")} (${arch.length})</summary><p class="small muted">${t("Trip diarkib disembunyikan daripada senarai tetapi tidak dipadam. Tekan ↩ untuk pulihkan.")}</p><div class="triplist">${arch.map(row).join("")}</div></details>` : ""}`;
  sheet(t("Trip saya"), body, null, null);
}
async function removeTrip(tr) {
  if (R.user && tr.server?.version) { await A.api(tr.server.role === "owner" ? "delete" : "leave", { id: tr.id }); }
  S.trips = S.trips.filter(x => x.id !== tr.id);
  if (!S.trips.length) S.trips.push(C.fromTemplate("tokyo"));
  if (!S.trips.some(x => x.id === S.cur)) { S.cur = (S.trips.find(x => !x.archived) || S.trips[0]).id; S.tab = "summary"; R.dayIdx = null; R.todayIdx = null; }
  persist();
}
function setArchived(list, on) {
  list.forEach(x => { x.archived = on; touch(x); });
  if (on && list.some(x => x.id === S.cur)) { const nx = S.trips.find(x => !x.archived); if (nx) { S.cur = nx.id; S.tab = "summary"; R.dayIdx = null; R.todayIdx = null; } }
  persist();
}
function renderBanner() {
  const el = document.getElementById("banner"); const tr = T();
  if (R.shareView) { el.innerHTML = `<div class="banner"><span class="grow">${t("Anda melihat trip yang dikongsi (baca sahaja).")}</span><button class="btn sm primary" data-act="fork-share">${t("Salin ke trip saya")}</button><button class="btn sm" data-act="exit-share">${t("Tutup")}</button></div>`; return; }
  if (tr.server?.role === "view") { el.innerHTML = `<div class="banner"><span class="grow">${t("Anda ahli baca sahaja untuk trip ini.")}</span></div>`; return; }
  if (tr.archived) { el.innerHTML = `<div class="banner"><span class="grow">${t("Trip ini diarkibkan. Ia tidak dipaparkan dalam senarai trip aktif.")}</span><button class="btn sm primary" data-act="unarch-trip" data-id="${tr.id}">${t("Pulihkan")}</button></div>`; return; }
  if (!R.online) { el.innerHTML = `<div class="banner"><span class="grow">${t("Tiada sambungan internet. Perubahan disimpan dalam telefon dan akan disegerakkan bila talian kembali.")}</span></div>`; return; }
  el.innerHTML = "";
}
function notesPill(tr, full) {
  if (tr.notes) return `<button class="notes${full ? "" : " clamp"}" data-act="edit-notes" title="${t("Ubah nota penting")}">${svg(I.pin)}<span><b>${t("Nota penting")}</b>${esc(tr.notes)}</span></button>`;
  return full ? `<button class="notes empty edit-only" data-act="edit-notes">${svg(I.pin)}<span>${t("Tambah nota penting: alamat hotel, nombor kecemasan, kod tempahan…")}</span></button>` : "";
}
// Kad pas perjalanan: hanya di Ringkasan (elak maklumat berulang di setiap modul)
const cityOf = tr => (tr.dest || "").split(/[,(]/)[0].trim() || t("Trip saya");
function coverPlaces(tr) {
  const seen = new Set(), out = [];
  tr.days.forEach(d => d.items.forEach(x => { const v = (x.place || "").split(",")[0].trim(); if (v && v.length < 26 && !seen.has(v.toLowerCase())) { seen.add(v.toLowerCase()); out.push(v); } }));
  return out.slice(0, 5);
}
function renderPass() {
  const el = document.getElementById("pass");
  if ((S.tab || "summary") !== "summary") { el.innerHTML = ""; return; }
  const tr = T(), tt = C.totals(tr), n = tr.days.length, c = COUNTRIES[tr.country], now = new Date();
  const s0 = C.dayDateObj(tr, 0), real = currentDayIdx(tr), startIn = s0 ? s0 - now : null;
  const status = real != null ? t("Hari {n} daripada {m}", { n: real + 1, m: n }) : startIn > 0 ? t("Bermula {x}", { x: untilText(startIn) }) : startIn != null ? t("Trip sudah tamat") : "";
  const mine = !tr.server || tr.server.role === "owner", myName = (S.prefs?.me || R.user?.name || "").trim();
  if (!tr.by && mine && myName && !R.shareView) tr.by = myName; // nama penyedia ikut trip (dipaparkan kepada ahli lain)
  const city = cityOf(tr), places = coverPlaces(tr), by = tr.by || (mine ? myName : "");
  const sub = [tr.adults + " " + t("dewasa") + (+tr.kids ? " · " + tr.kids + " " + t("budak") : ""), tr.type === "umrah" ? t("Umrah") : "", c && tr.country !== "MY" ? c.n : ""].filter(Boolean).join(" · ");
  const tags = [tr.type === "umrah" ? t("Ibadah & ziarah") : "", c && tr.country !== "MY" && tr.tz ? t("Waktu tempatan") + " " + A.localTime(tr.tz).split(" ").pop() : "", startIn > 0 ? "" : status].filter(Boolean);
  const days = startIn > 0 ? Math.floor(startIn / 864e5) : null;
  el.innerHTML = `<div class="cover">
    <div class="cover-bg" id="coverBg"></div>
    <div class="cover-bar"><div class="cover-code">${n}D${Math.max(0, n - 1)}N · ${esc(city.toUpperCase())}<small>${esc(sub)}</small></div>
      ${tripDates(tr, true) ? `<button class="gold-pill" data-tab="set" title="${t("Ubah tarikh")}">${esc(tripDates(tr, true).toUpperCase())}</button>` : ""}</div>
    <div class="cover-in">
      <div class="cover-eyebrow">✦ ${esc(t("Itinerari perjalanan"))} ✦</div>
      <h1>${esc(city)}</h1>
      <span class="gold-band">${esc(tr.name && tr.name.toLowerCase() !== city.toLowerCase() ? tr.name : t("Pelan perjalanan"))}</span>
      <div class="cover-dur">${esc(t("{n} hari {m} malam", { n, m: Math.max(0, n - 1) }))}</div>
      ${places.length ? `<div class="cover-places">${places.map(esc).join(" · ")}</div>` : ""}
      <div class="cover-count">
        ${days != null ? `<span><b class="num">${days}</b>${t("hari lagi")}</span>` : ""}
        <span><b class="num">${RM(tt.total)}</b>${t("anggaran kos")}</span>
        <span><b class="num">${RM(tt.total / C.pax(tr))}</b>${t("seorang")}</span>
        ${tt.actual ? `<span><b class="num">${RM(tt.actual)}</b>${t("sebenar")}</span>` : ""}
      </div>
      <div class="cover-foot"><div><small>${t("Disediakan oleh")}</small><b>${esc(by || "JalanBersama")}</b></div>${tags.length ? `<div class="cover-tags">${tags.map(esc).join("<br>")}</div>` : ""}</div>
      ${tr.example ? `<span class="ex">● ${t("Contoh. Harga anggaran, ubah ikut trip anda")}</span>` : ""}${tr.ai ? `<span class="ex">✦ ${t("Dirancang oleh AI. Harga ialah anggaran; semak sebelum menempah.")}</span>` : ""}
    </div></div>${notesPill(tr, true)}`;
  coverImage(tr, city);
}
// Gambar latar destinasi daripada Wikipedia (percuma, tanpa kunci)
async function coverImage(tr, city) {
  const q = tr.coverQ || city; if (!q) return;
  const url = await Dk.wikiThumb(q, 1280).catch(() => null);
  const bg = document.getElementById("coverBg"); if (!url || !bg || T() !== tr) return;
  const img = new Image(); img.onload = () => { bg.style.backgroundImage = `url("${url.replace(/"/g, "%22")}")`; requestAnimationFrame(() => bg.classList.add("on")); }; img.src = url;
}
function navCounts(tr) {
  return { tickets: pendingBookings(tr).length, group: C.settle(C.balances(tr)).length, prep: R.shareView ? 0 : tr.checklist.filter(x => !x.done).length };
}
function renderTabs() {
  const tr = T(), cnt = navCounts(tr), tab = S.tab || "summary";
  const list = moduleList();
  document.getElementById("tabs").innerHTML = list.map(([k, n, ic]) =>
    `<button class="tab" role="tab" data-tab="${k}" aria-selected="${tab === k}">${svg(ic)}${t(n)}${cnt[k] ? `<span class="cnt">${cnt[k]}</span>` : ""}</button>`).join("");
  const main = list.filter(([k]) => BNAV.some(([b]) => b === k)), rest = list.filter(([k]) => !BNAV.some(([b]) => b === k));
  const item = ([k, n, ic]) => `<button class="sn-item" data-tab="${k}" aria-current="${tab === k}">${svg(ic)}<span>${t(n)}</span>${cnt[k] ? `<span class="cnt">${cnt[k]}</span>` : ""}</button>`;
  document.getElementById("sidenav").innerHTML = `${aiVisible() ? `<button class="sn-ai" data-act="ai-plan"><span class="spark">✦</span><span><b>${t("Rancang dengan AI")}</b><small>${t("Trip baru dalam seminit")}</small></span></button><button class="sn-ask" data-act="ai-ask"><span class="spark">✦</span><span><b>${t("Tanya AI")}</b><small>${t("Ubah trip ini dengan arahan biasa")}</small></span></button>` : ""}<div class="sn-group">${main.map(item).join("")}</div><div class="sn-label">${t("Lain-lain")}</div><div class="sn-group">${rest.map(item).join("")}</div>`;
}
// Tajuk halaman setiap modul (kecuali Ringkasan)
function pageHead() {
  const el = document.getElementById("pagehead"), tab = S.tab || "summary", tr = T();
  if (tab === "summary") { el.innerHTML = ""; return; }
  const tt = C.totals(tr), fl = tr.flights || [], groups = typeof ticketGroups === "function" ? ticketGroups(tr) : [];
  const booked = groups.reduce((s, g) => s + g[3].filter(o => o.x.status && o.x.status !== "none").length, 0), all = groups.reduce((s, g) => s + g[3].length, 0);
  const H = {
    flights: [t("Penerbangan"), fl.length ? t("{n} penerbangan", { n: fl.length }) : t("Belum ada penerbangan"), `<button class="btn sm edit-only" data-act="import-doc">${svg(I.list)}${t("Import e-tiket")}</button><button class="btn sm primary edit-only" data-act="add-flight">${svg(I.plus)}${t("Tambah")}</button>`],
    plan: [t("Itinerari"), `${tripDates(tr, true)} · ${t("{n} hari", { n: tr.days.length })}`, `<button class="btn sm edit-only" data-act="import-doc">${svg(I.list)}${t("Import")}</button>`],
    tickets: [t("Tiket"), all ? t("{a}/{b} sudah ditempah atau dibayar", { a: booked, b: all }) : t("Belum ada tempahan"), `<button class="btn sm edit-only" data-act="import-doc">${svg(I.list)}${t("Import")}</button><button class="btn sm primary edit-only" data-act="upload-doc">${svg(I.clip)}${t("Simpan tiket")}</button>`],
    group: [t("Kumpulan"), tr.members.length > 1 ? t("{n} ahli · belanja {x}", { n: tr.members.length, x: RM(tt.actual) }) : t("Kongsi & bahagi kos"), `<button class="btn sm primary edit-only" data-act="add-exp">${svg(I.plus)}${t("Belanja")}</button>`],
    costs: [t("Kos & bajet"), `${RM(tt.total)} · ${RM(tt.total / C.pax(tr))} ${t("seorang")}`, ""],
    map: [t("Peta"), tr.dest || "", ""],
    prep: [t("Persediaan"), t("{a}/{b} selesai", { a: tr.checklist.filter(x => x.done).length, b: tr.checklist.length }), ""],
    info: [t("Info destinasi"), tr.dest || "", ""],
    set: [t("Tetapan"), tr.name, ""],
    today: [t("Hari ini"), "", ""]
  }[tab];
  const askBtn = aiVisible() && !RO() ? `<button class="btn sm askbtn" data-act="ai-ask"><span class="spark">✦</span>${t("Tanya AI")}</button>` : "";
  el.innerHTML = H ? `<div class="pagehead"><div><h1>${H[0]}</h1>${H[1] ? `<p>${esc(H[1])}</p>` : ""}</div><div class="ph-act">${askBtn}${H[2]}</div></div>` : "";
}
function renderView() {
  const v = document.getElementById("view"), tab = S.tab || "plan";
  if (tab !== "map" && R.map) { R.map.remove(); R.map = null; }
  if (tab !== "plan" && R.dayMap) { R.dayMap.remove(); R.dayMap = null; }
  const full = ["map", "info", "today", "prep", "set", "summary", "flights", "tickets"].includes(tab);
  document.getElementById("grid").classList.toggle("full", full);
  document.getElementById("side").hidden = full;
  const fn = { summary: viewSummary, flights: viewFlights, tickets: viewTickets, group: viewGroup, plan: viewPlan, map: viewMap, costs: viewCosts, prep: viewPrep, info: viewInfo, set: viewSet, today: viewToday }[tab] || viewSummary;
  v.innerHTML = fn();
  after[tab]?.();
}
const after = {};

/* ================= Ringkasan ================= */
const flightDT = (f, which) => { const d = which === "arr" ? f.arrDate : f.depDate, tm = which === "arr" ? f.arrTime : f.depTime; return d ? new Date(`${d}T${tm || "00:00"}:00`) : null; };
function untilText(ms) { const m = Math.round(ms / 60000); if (m < 60) return t("{m} min lagi", { m }); const h = Math.floor(m / 60); if (h < 48) return t("{h} jam lagi", { h }); return t("{d} hari lagi", { d: Math.floor(h / 24) }); }
function passCard(f, small) {
  const ap = c => Dk.AIRPORTS[c] || "";
  return `<div class="bpass${small ? " small" : ""}" data-act="edit-flight" data-id="${f.id}" tabindex="0">
    <div class="bp-top"><span>${svg(I.plane)} ${esc(f.airline || t("Penerbangan"))}</span><b class="num">${esc(f.no || "")}</b></div>
    <div class="bp-route"><div><b>${esc(f.from || "—")}</b><small>${esc(ap(f.from))}</small><span class="num">${esc(f.depTime || "")}</span></div>
      <div class="bp-line">${svg(I.plane)}</div>
      <div style="text-align:right"><b>${esc(f.to || "—")}</b><small>${esc(ap(f.to))}</small><span class="num">${esc(f.arrTime || "")}${f.arrDate && f.depDate && f.arrDate !== f.depDate ? " <sup>+1</sup>" : ""}</span></div></div>
    <div class="bp-foot">${f.depDate ? `<span><small>${t("Tarikh")}</small>${C.fmtDate(new Date(f.depDate + "T00:00:00"))}</span>` : ""}${f.pnr ? `<span><small>PNR</small><b class="num">${esc(f.pnr)}</b></span>` : ""}${f.terminal ? `<span><small>${t("Terminal")}</small>${esc(f.terminal)}</span>` : ""}${f.seat ? `<span><small>${t("Kerusi")}</small>${esc(f.seat)}</span>` : ""}${f.baggage ? `<span><small>${t("Bagasi")}</small>${esc(f.baggage)}</span>` : ""}</div>${small ? "" : `<div class="bp-docs">${docBtns("flight", f)}</div>`}</div>`;
}
function viewSummary() {
  const tr = T(), tt = C.totals(tr), now = new Date();
  const fl = [...(tr.flights || [])].sort((a, b) => (flightDT(a) || 0) - (flightDT(b) || 0));
  const next = fl.find(f => (flightDT(f) || 0) > now) || null;
  const real = currentDayIdx(tr), di = real ?? 0, d = tr.days[di];
  const left = (+tr.budget || 0) - tt.total;
  const owes = C.settle(C.balances(tr));
  const chkDone = tr.checklist.filter(x => x.done).length, todo = pendingBookings(tr);
  const s0 = C.dayDateObj(tr, 0); const startIn = s0 ? s0 - now : null;
  const aiCard = aiVisible() ? `<div class="aicard" style="grid-column:1/-1"><div><span class="eyebrow">✦ ${t("Baharu")}</span><h3>${t("Rancang trip seterusnya dengan AI")}</h3><p>${t("Isi destinasi, tarikh, berapa hari dan jenis trip. AI susun penginapan, kos dan aktiviti setiap hari untuk anda.")}</p></div><div class="aicard-btns"><button class="btn primary" data-act="ai-plan"><span class="spark">✦</span>${t("Rancang trip baru")}</button><button class="btn ghostw" data-act="ai-ask">${t("Tanya AI tentang trip ini")}</button></div></div>` : "";
  return `${dayStrip(tr)}<div class="sumgrid">${aiCard}
    <div class="card" style="grid-column:1/-1"><div class="qa edit-only"><button class="btn sm primary" data-act="add-exp">${svg(I.wallet)}${t("Rekod belanja")}</button><button class="btn sm" data-act="import-doc">${svg(I.list)}${t("Import PDF / Excel")}</button><button class="btn sm" data-act="upload-doc">${svg(I.clip)}${t("Simpan tiket")}</button></div><div class="modgrid">${moduleList().filter(([k]) => k !== "summary").map(([k, n, ic]) => {
      const sub = { flights: t("{n} penerbangan", { n: fl.length }), plan: t("{n} hari", { n: tr.days.length }), tickets: todo.length ? t("{n} belum ditempah", { n: todo.length }) : t("Semua ditempah"), group: tr.members.length > 1 ? t("{n} ahli", { n: tr.members.length }) + (owes.length ? " · " + t("{n} hutang", { n: owes.length }) : "") : t("Kongsi & bahagi kos"), costs: RM(tt.total), prep: `${chkDone}/${tr.checklist.length}` }[k] || "";
      return `<button class="mod" data-tab="${k}">${svg(ic)}<b>${t(n)}</b><small>${esc(sub)}</small></button>`; }).join("")}</div></div>
    <div class="card"><h3>${t("Penerbangan seterusnya")}</h3>${next ? passCard(next, true) + `<p class="small" style="margin:8px 0 0"><b>${untilText(flightDT(next) - now)}</b>${fl.length > 1 ? ` · <a href="#" data-tab="flights">${t("Semua penerbangan ({n})", { n: fl.length })}</a>` : ""}</p>` : `<p class="small muted">${fl.length ? t("Semua penerbangan sudah berlalu.") : t("Belum ada maklumat penerbangan.")}</p><button class="btn sm edit-only" data-act="import-doc">${svg(I.list)}${t("Import tiket PDF")}</button> <button class="btn sm edit-only" data-act="add-flight">${svg(I.plus)}${t("Isi manual")}</button>`}</div>
    <div class="card"><h3>${t("Penginapan")}</h3>${tr.stays.length ? `<div class="placelist">${tr.stays.map(s => `<a href="#" data-act="edit-stay" data-id="${s.id}"><b>${esc(s.name)}</b><span>${s.nights} ${t("malam")}${s.ref ? " · " + esc(s.ref) : ""} ${s.status !== "none" ? `<span class="badge ${STATUS[s.status][1]}">${t(STATUS[s.status][0])}</span>` : `<span class="badge warn">${t("Belum tempah")}</span>`}</span></a>`).join("")}</div>` : `<p class="small muted">${t("Belum ada penginapan.")}</p><button class="btn sm edit-only" data-act="add-stay">${svg(I.plus)}${t("Penginapan")}</button>`}</div>
    <div class="card"><h3>${t("Bajet")}</h3><div class="kpis"><div class="kpi"><span>${t("Anggaran")}</span><b class="num">${RM(tt.total)}</b></div><div class="kpi"><span>${t("Sebenar")}</span><b class="num">${RM(tt.actual)}</b></div></div>
      ${tr.budget ? `<div class="budget"><div class="bar"><i style="width:${Math.min(100, tt.total / tr.budget * 100)}%;background:${left < 0 ? "var(--danger)" : "var(--accent)"}"></i></div><div class="budget-msg ${left < 0 ? "over" : "ok"} num">${left < 0 ? t("Lebih bajet {x}", { x: RM(-left) }) : t("Baki {x} ({p}%)", { x: RM(left), p: Math.round(left / tr.budget * 100) })}</div></div>` : ""}
      <p class="small muted" style="margin:10px 0 0">${RM(tt.total / C.pax(tr))} ${t("seorang")} · <a href="#" data-tab="costs">${t("Butiran kos")}</a></p></div>
    <div class="card"><h3>${t("Bahagi kos")}</h3>${tr.members.length < 2 ? `<p class="small muted">${t("Tambah ahli trip untuk bahagi kos.")}</p>` : owes.length ? owes.slice(0, 4).map(s => `<div class="settle">${avatar(tr, s.from)}<b>${esc(memberName(tr, s.from))}</b><span class="muted">→</span>${avatar(tr, s.to)}<b>${esc(memberName(tr, s.to))}</b><span style="flex:1"></span><b class="num">${RM2(Math.round(s.amt * 100) / 100)}</b></div>`).join("") : `<p class="small ok">${t("Semua seimbang. Tiada siapa berhutang.")}</p>`}<a class="small" href="#" data-tab="group">${t("Buka Kumpulan")}</a></div>
    <div class="card"><h3>${t("Persediaan")}</h3><div class="progress"><span class="num">${chkDone}/${tr.checklist.length}</span><div class="bar"><i style="width:${tr.checklist.length ? chkDone / tr.checklist.length * 100 : 0}%;background:var(--ok)"></i></div></div>
      <p class="small muted" style="margin:10px 0 0">${todo.length ? t("{n} perkara belum ditempah", { n: todo.length }) : t("Semua sudah ditempah.")} · <a href="#" data-tab="prep">${t("Senarai semak")}</a></p></div>
  </div>${beforeGo(tr)}`;
}
const DOW = () => C.getLang() === "en" ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] : ["Ahd", "Isn", "Sel", "Rab", "Kha", "Jum", "Sab"];
const MON3 = () => C.getLang() === "en" ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] : ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
// Jalur hari: tekan untuk terus ke hari itu dalam Itinerari
function dayStrip(tr) {
  const real = currentDayIdx(tr), today = new Date(); today.setHours(0, 0, 0, 0);
  return `<div class="daystrip" role="list" aria-label="${t("Hari")}">${tr.days.map((d, i) => { const dt = C.dayDateObj(tr, i);
    const cls = i === real ? " now" : dt && dt >= today ? " future" : "";
    return `<button class="dcard${cls}" role="listitem" data-act="open-day" data-day="${i}"><small>D${i + 1}${dt ? " · " + DOW()[dt.getDay()] : ""}</small><b>${dt ? dt.getDate() : i + 1}</b><small>${dt ? MON3()[dt.getMonth()] : t("Hari")}</small><i>${esc(d.title || "")}</i></button>`; }).join("")}</div>`;
}
const GRP_IC = [[/dokumen|document|passport|pasport|visa/i, "🛂"], [/kewangan|wang|duit|money|cash|tunai/i, "💵"], [/internet|sim|telefon|elektronik|gajet|charger/i, "📶"], [/kesihatan|ubat|health|medic/i, "💊"], [/pakaian|beg|baju|cloth|packing/i, "🧳"], [/ibadah|umrah|solat|ihram/i, "🕋"], [/ai/i, "✦"], [/tempah|booking/i, "🎫"], [/cuaca|weather|sejuk|panas/i, "⛅"]];
const grpIcon = g => (GRP_IC.find(([r]) => r.test(g)) || [0, "📌"])[1];
// "Sebelum pergi": senarai semak dalam bentuk akordion yang boleh ditanda terus
function beforeGo(tr) {
  const groups = {}; tr.checklist.forEach(x => (groups[x.g] = groups[x.g] || []).push(x));
  const keys = Object.keys(groups); if (!keys.length) return "";
  return `<h2 class="sec-title">${t("Sebelum pergi")}</h2><div class="acc">${keys.map(g => { const xs = groups[g], dn = xs.filter(x => x.done).length;
    return `<details><summary><span class="ac-ic" aria-hidden="true">${grpIcon(g)}</span><span class="ac-t">${esc(t(g))}</span><span class="ac-n num">${dn}/${xs.length}</span></summary><div class="ac-body">${xs.map(x => `<label class="${x.done ? "done" : ""}"><input type="checkbox" data-act="check" data-id="${x.id}" ${x.done ? "checked" : ""} ${RO() ? "disabled" : ""}><span>${esc(t(x.text))}</span></label>`).join("")}</div></details>`; }).join("")}</div>`;
}

/* ================= Tiket & dokumen ================= */
// Dokumen dikaitkan pada penerbangan / penginapan / kos / aktiviti. Rujukan disimpan dalam data trip (ikut sync).
const entDocs = x => x?.docs || [];
function findEnt(tr, kind, id) { return kind === "flight" ? tr.flights.find(x => x.id === id) : kind === "stay" ? tr.stays.find(x => x.id === id) : kind === "fixed" ? tr.fixed.find(x => x.id === id) : tr.days.flatMap(d => d.items).find(x => x.id === id); }
async function attachDocTo(tr, ent, file, kind) { const d = await saveDocLocal(tr, file, kind); ent.docs = entDocs(ent).concat({ l: d.id, s: d.serverId || "", n: file.name }); return d; }
async function openRef(ref) {
  const d = ref.l ? await Dk.getDoc(ref.l).catch(() => null) : null;
  if (d) return openDoc(d.id, "local");
  if (ref.s && R.user) return openDoc(ref.s, "server");
  toast(t("Fail ini tiada dalam peranti ini. Log masuk untuk buka dari akaun."));
}
function docBtns(kind, ent) {
  const refs = entDocs(ent);
  return refs.map((r, i) => `<button class="btn sm doc" data-act="open-ref" data-kind="${kind}" data-id="${ent.id}" data-i="${i}" data-stop>${svg(I.clip)}${esc(r.n.length > 24 ? r.n.slice(0, 22) + "…" : r.n)}</button>`).join("")
    + `<button class="btn sm attach edit-only" data-act="attach-doc" data-kind="${kind}" data-id="${ent.id}" data-stop title="${t("Lampirkan tiket")}">${svg(I.clip)}${refs.length ? "+" : t("Lampir tiket")}</button>`;
}
function emptyState(ic, title, desc, actions) {
  return `<div class="emptystate"><span class="es-ic">${svg(ic)}</span><b>${title}</b><p>${desc}</p><div class="es-act">${actions || ""}</div></div>`;
}
function importZone(title, desc) {
  return `<div class="dropzone edit-only" id="dropZone"><div>${svg(I.list)}<b>${title}</b><span class="small muted">${desc}</span></div><button class="btn primary" data-act="import-doc">${t("Pilih fail")}</button></div>`;
}
function bindDrop() {
  const dz = document.getElementById("dropZone") || document.getElementById("view"); if (!dz || RO()) return;
  dz.addEventListener("dragover", e => { e.preventDefault(); dz.classList.add("over"); }); dz.addEventListener("dragleave", () => dz.classList.remove("over"));
  dz.addEventListener("drop", e => { e.preventDefault(); dz.classList.remove("over"); const f = e.dataTransfer.files[0]; if (f) importFile(f); });
}
const DOCKIND = { flight: ["Tiket flight", I.plane], hotel: ["Hotel", I.home], transport: ["Pengangkutan", I.map], ticket: ["Tiket aktiviti", I.cal], itinerary: ["Jadual", I.cal], other: ["Lain-lain", I.clip] };

/* ---------- Modul: Penerbangan ---------- */
function viewFlights() {
  const tr = T(), now = new Date(); const fl = [...(tr.flights || [])].sort((a, b) => (flightDT(a) || 0) - (flightDT(b) || 0));
  const next = fl.find(f => (flightDT(f) || 0) > now);
  return `${next ? `<div class="tip">${svg(I.plane)}<span>${t("Penerbangan seterusnya")}: <b>${esc(next.no)} ${esc(next.from)} → ${esc(next.to)}</b>, ${untilText(flightDT(next) - now)}.</span></div>` : ""}
    ${fl.length ? `<div class="bpgrid">${fl.map(f => passCard(f)).join("")}</div>` : emptyState(I.plane, t("Belum ada penerbangan"), t("Import PDF e-tiket dan app akan isi nombor flight, masa, PNR dan kerusi untuk anda."), `<button class="btn primary edit-only" data-act="import-doc">${svg(I.list)}${t("Import e-tiket")}</button><button class="btn edit-only" data-act="add-flight">${t("Isi manual")}</button>`)}`;
}
after.flights = () => bindDrop();

/* ---------- Modul: Tiket (yang sudah ditempah & dibeli) ---------- */
function ticketGroups(tr) {
  const day = x => { const i = tr.days.findIndex(d => d.items.includes(x)); return i < 0 ? "" : `${t("Hari")} ${i + 1}${C.dayDateObj(tr, i) ? " · " + C.fmtDate(C.dayDateObj(tr, i), false) : ""}`; };
  const items = tr.days.flatMap(d => d.items);
  const booked = x => x.status && x.status !== "none";
  return [
    ["hotel", t("Penginapan"), I.home, tr.stays.map(s => ({ kind: "stay", x: s, name: s.name, sub: `${s.nights} ${t("malam")}${s.place ? " · " + s.place : ""}` }))],
    ["transport", t("Pengangkutan"), I.map, [...tr.fixed.filter(f => f.cat === "transport").map(f => ({ kind: "fixed", x: f, name: f.title, sub: t("Kos besar") })), ...items.filter(x => x.cat === "transport" && (booked(x) || entDocs(x).length)).map(x => ({ kind: "item", x, name: x.title, sub: day(x) }))]],
    ["ticket", t("Tiket masuk & aktiviti"), I.cal, [...tr.fixed.filter(f => f.cat === "ticket").map(f => ({ kind: "fixed", x: f, name: f.title, sub: t("Kos besar") })), ...items.filter(x => x.cat === "ticket" && (booked(x) || x.bookEarly || entDocs(x).length)).map(x => ({ kind: "item", x, name: x.title, sub: day(x) + (x.time ? " · " + x.time : "") }))]],
    ["other", t("Lain-lain"), I.clip, [...tr.fixed.filter(f => !["transport", "ticket"].includes(f.cat) && (booked(f) || f.ref || entDocs(f).length)).map(f => ({ kind: "fixed", x: f, name: f.title, sub: t(CATS[f.cat]?.n || "Lain-lain") })), ...items.filter(x => !["transport", "ticket"].includes(x.cat) && (booked(x) || entDocs(x).length)).map(x => ({ kind: "item", x, name: x.title, sub: day(x) }))]]
  ].filter(g => g[3].length);
}
function ticketRow(tr, o) {
  const st = STATUS[o.x.status] || STATUS.none, di = o.kind === "item" ? tr.days.findIndex(d => d.items.includes(o.x)) : -1;
  const amt = o.kind === "stay" ? C.stayRM(tr, o.x) : C.lineRM(tr, o.x);
  return `<div class="row tk" data-act="edit-${o.kind}" data-id="${o.x.id}" ${di >= 0 ? `data-day="${di}"` : ""} tabindex="0">
    <span style="min-width:0;grid-column:1/3"><b>${esc(o.name)}</b><span class="sub">${esc(o.sub)} <span class="badge ${st[1] || "warn"}">${t(st[0])}</span>${o.x.ref ? `<span class="badge acc num">${esc(o.x.ref)}</span>` : ""}${o.x.link ? `<a href="${esc(o.x.link)}" target="_blank" rel="noopener" data-stop>${t("Pautan")} ↗</a>` : ""}</span>
      <span class="tk-docs">${docBtns(o.kind, o.x)}</span></span>
    <span class="amt num">${amt ? RM(amt) : ""}</span></div>`;
}
function viewTickets() {
  const tr = T(), groups = ticketGroups(tr), todo = pendingBookings(tr);
  const done = groups.reduce((s, g) => s + g[3].filter(o => o.x.status && o.x.status !== "none").length, 0), all = groups.reduce((s, g) => s + g[3].length, 0);
  return `${groups.map(([k, n, ic, list]) => `<h4 class="grp-h">${svg(ic)}${n}<span class="muted small">${list.length}</span></h4><div class="rows">${list.map(o => ticketRow(tr, o)).join("")}</div>`).join("") || emptyState(I.clip, t("Belum ada tempahan"), t("Import PDF tempahan hotel atau tiket, atau tambah penginapan dalam Kos & bajet."), `<button class="btn primary edit-only" data-act="import-doc">${svg(I.list)}${t("Import")}</button>`)}
    <div class="section-h"><div><h2>${t("Dokumen lain")}</h2><p>${R.user && tr.server?.version ? t("Disimpan dalam telefon ini (boleh dibuka tanpa internet) dan dalam akaun anda.") : t("Disimpan dalam telefon ini, boleh dibuka tanpa internet. Log masuk untuk simpan juga dalam akaun.")}</p></div></div>
    <div class="rows" id="docList"><div class="loading" style="padding:14px"><span class="spinner"></span></div></div>`;
}
after.tickets = async () => {
  bindDrop();
  const tr = T(), box = document.getElementById("docList"); if (!box) return;
  const linkedL = new Set(), linkedS = new Set();
  [...tr.flights, ...tr.stays, ...tr.fixed, ...tr.days.flatMap(d => d.items)].forEach(x => entDocs(x).forEach(r => { if (r.l) linkedL.add(r.l); if (r.s) linkedS.add(r.s); }));
  const all = await Dk.listDocs(tr.id), local = all.filter(d => !linkedL.has(d.id));
  let server = []; if (R.user && tr.server?.version) { try { server = (await A.api("files&id=" + encodeURIComponent(tr.id))).files; } catch (e) {} }
  const localServerIds = new Set(all.map(d => d.serverId).filter(Boolean));
  const rows = [...local.map(d => ({ id: d.id, name: d.name, size: d.size, kind: d.kind || "other", src: "local", sid: d.serverId })), ...server.filter(f => !localServerIds.has(f.id) && !linkedS.has(f.id)).map(f => ({ id: f.id, name: f.name, size: f.size, kind: "other", src: "server" }))];
  box.innerHTML = rows.map(d => { const k = DOCKIND[d.kind] || DOCKIND.other; return `<div class="row" data-act="open-doc" data-id="${d.id}" data-src="${d.src}" tabindex="0"><span class="ic" style="background:var(--surface-2)">${svg(k[1])}</span>
    <span style="min-width:0"><b>${esc(d.name)}</b><span class="sub">${t(k[0])} · ${Math.max(1, Math.round(d.size / 1024))} KB · ${d.src === "local" ? (d.sid ? t("telefon + akaun") : t("dalam telefon")) : t("dalam akaun")}</span></span>
    <span style="display:flex;gap:4px">${d.src === "local" && /\.(pdf|xlsx?|csv)$/i.test(d.name) ? `<button class="btn sm ghost edit-only" data-act="reparse-doc" data-id="${d.id}" title="${t("Baca semula")}">${svg(I.list)}</button>` : ""}<button class="btn sm ghost danger edit-only" data-act="del-doc" data-id="${d.id}" data-src="${d.src}" aria-label="${t("Padam")}">${svg(I.x)}</button></span></div>`; }).join("") || `<div class="empty">${t("Tiada dokumen lain. Dokumen yang dilampirkan pada tempahan dipaparkan di atas.")}</div>`;
};
function pickFile(accept, cb) { const i = document.createElement("input"); i.type = "file"; i.accept = accept; i.onchange = () => i.files[0] && cb(i.files[0]); i.click(); }
const loaded = {};
function loadScript(src) { return loaded[src] ||= new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => { delete loaded[src]; rej(new Error(t("Gagal memuatkan pembaca fail. Semak sambungan internet."))); }; document.head.appendChild(s); }); }
async function ensureReaders(name) {
  if (/\.pdf$/i.test(name)) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js");
  if (/\.(xlsx|xls|csv|ods)$/i.test(name)) await loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js");
}
async function saveDocLocal(tr, file, kind) {
  const d = { id: uid(), tripId: tr.id, name: file.name, type: file.type, size: file.size, kind, blob: file, created: Date.now() };
  if (R.user && tr.server?.version) { try { const r = await uploadFile(tr, file); d.serverId = r.id; } catch (e) { toast(e.message); } }
  await Dk.putDoc(d); return d;
}
async function importFile(file, existingDoc) {
  const tr = T(); if (RO()) return;
  toast(t("Membaca {f}…", { f: file.name }));
  let res; try { await ensureReaders(file.name); res = await Dk.analyse(file); } catch (e) { toast(e.message || t("Fail tidak dapat dibaca.")); return; }
  importReview(tr, file, res, existingDoc);
}
function importReview(tr, file, res, existingDoc) {
  const k = res.kind, startISO = tr.start;
  const fl = res.flights.map((f, i) => `<label class="chk imp"><input type="checkbox" class="imp-f" value="${i}" checked><span><b>${esc(f.no)} · ${esc(f.from)} → ${esc(f.to)}</b><small>${esc(f.airline)} · ${f.depDate ? C.fmtDate(new Date(f.depDate + "T00:00:00")) : t("tarikh tidak dikesan")} ${esc(f.depTime)}${f.arrTime ? "–" + esc(f.arrTime) : ""}${f.pnr ? " · PNR " + esc(f.pnr) : ""}${f.seat ? " · " + t("Kerusi") + " " + esc(f.seat) : ""}</small></span></label>`).join("");
  const ho = res.hotels.map((h, i) => `<label class="chk imp"><input type="checkbox" class="imp-h" value="${i}" checked><span><b>${esc(h.name || t("Penginapan"))}</b><small>${C.fmtDate(new Date(h.checkIn + "T00:00:00"))} → ${C.fmtDate(new Date(h.checkOut + "T00:00:00"))} · ${h.nights} ${t("malam")}${h.ref ? " · " + esc(h.ref) : ""}${h.total ? " · " + esc(h.totalCur) + " " + h.total.toLocaleString() : ""}</small></span></label>`).join("");
  const dy = res.days.map((d, i) => `<label class="chk imp"><input type="checkbox" class="imp-d" value="${i}" checked><span><b>${d.date ? C.fmtDate(new Date(d.date + "T00:00:00")) : esc(d.title || t("Hari") + " " + (i + 1))}</b><small>${d.items.slice(0, 4).map(x => (x.time ? x.time + " " : "") + esc(x.title)).join(" · ")}${d.items.length > 4 ? " · +" + (d.items.length - 4) : ""}</small></span></label>`).join("");
  const found = res.flights.length + res.hotels.length + res.days.length;
  const summary = found ? `<div class="tip">${svg(I.info)}<span><b>${t("Ringkasan automatik")}:</b> ${[res.flights.length && t("{n} penerbangan", { n: res.flights.length }), res.hotels.length && t("{n} penginapan", { n: res.hotels.length }), res.days.length && t("{n} hari jadual ({m} aktiviti)", { n: res.days.length, m: res.days.reduce((s, d) => s + d.items.length, 0) })].filter(Boolean).join(", ")}. ${t("Semak dan pilih yang mahu ditambah.")}</span></div>`
    : `<div class="tip warn">${svg(I.info)}<span>${res.lines.length ? t("Tiada penerbangan, hotel atau jadual yang dapat dikesan. Fail masih boleh disimpan sebagai dokumen.") : t("Fail ini tidak mengandungi teks yang boleh dibaca (mungkin gambar imbasan). Fail masih boleh disimpan sebagai dokumen.")}</span></div>`;
  const aiBtn = !found && res.kind !== "ai" && /\.(pdf|jpe?g|png|webp)$/i.test(file.name) ? (aiReady("extract") ? `<div class="aibox"><div><b>✦ ${t("Baca dengan AI")}</b><span class="small muted">${t("AI boleh membaca PDF imbasan dan gambar tiket. Hasilnya dipaparkan untuk anda semak dahulu.")}${R.ai?.left_today != null ? " " + t("Baki hari ini: {n}", { n: R.ai.left_today }) : ""}</span></div><button type="button" class="btn primary sm" id="imp-ai">${t("Baca dengan AI")}</button></div>` : aiNotice("extract")) : "";
  const aiSum = res.kind === "ai" && res.aiSummary ? `<p class="small" style="margin:0 0 10px"><b>✦ AI:</b> ${esc(res.aiSummary)}</p>` : "";
  const body = `<p class="small muted" style="margin-top:0">${esc(file.name)}</p>${aiSum}${summary}${aiBtn}
    ${fl ? `<h4 class="eyebrow">${t("Penerbangan")}</h4>${fl}` : ""}${ho ? `<h4 class="eyebrow">${t("Penginapan")}</h4>${ho}` : ""}
    ${dy ? `<h4 class="eyebrow">${t("Jadual")}</h4>${dy}<div class="f" style="margin-top:8px">${t("Masukkan jadual ke")}${segHTML("imp-mode", "merge", [["merge", "Gabung ikut tarikh/hari"], ["append", "Tambah sebagai hari baru"]])}</div>` : ""}
    ${!existingDoc ? `<label class="chk" style="margin-top:12px"><input type="checkbox" id="imp-keep" checked>${t("Simpan fail ini dalam Tiket & dokumen")}</label>` : ""}
    ${res.lines.length ? `<details class="more" style="margin-top:12px"><summary>${t("Lihat teks yang dibaca")}</summary><pre class="rawtext">${esc(res.lines.slice(0, 80).join("\n"))}</pre></details>` : ""}`;
  const rv = sheet(t("Ringkasan dokumen"), body, async f => {
    const pick = cls => [...f.querySelectorAll(cls + ":checked")].map(c => +c.value);
    let added = 0;
    let dup = 0; const linkTo = [];
    pick(".imp-f").forEach(i => { const x = res.flights[i];
      const ex = tr.flights.find(f => f.no === x.no && (!f.depDate || !x.depDate || f.depDate === x.depDate));
      if (ex) { Object.keys(x).forEach(k => { if (x[k]) ex[k] = x[k]; }); dup++; linkTo.push(ex); return; }
      const nf = Object.assign({ id: uid(), note: "" }, x); tr.flights.push(nf); linkTo.push(nf); added++;
      if ((!tr.start || tr.fresh) && x.depDate) { tr.start = x.depDate; delete tr.fresh; } });
    pick(".imp-h").forEach(i => { const h = res.hotels[i]; const ns = { id: uid(), name: h.name || t("Penginapan"), place: h.name || "", nights: h.nights, amount: h.total && h.nights ? Math.round(h.total / h.nights * 100) / 100 : 0, cur: /RM|MYR/i.test(h.totalCur) ? "MYR" : tr.cur, station: false, note: `${t("Check-in")} ${h.checkIn} · ${t("Check-out")} ${h.checkOut}`, status: "booked", ref: h.ref, link: "", lat: null, lng: null, pay: "card" }; tr.stays.push(ns); linkTo.push(ns); added++; });
    const ds = pick(".imp-d"); if (ds.length) {
      const mode = f.querySelector("#imp-mode")?.dataset.val || "merge";
      if (!tr.start || tr.fresh) { const first = res.days.filter(d => d.date).map(d => d.date).sort()[0]; if (first) tr.start = first; }
      if (tr.fresh && tr.days.length === 1 && !tr.days[0].items.length && !res.days.some(d => d.date)) tr.days = [];
      ds.forEach(i => { const d = res.days[i]; let idx = -1;
        if (mode === "merge") { if (d.date && tr.start) idx = Math.round((new Date(d.date + "T00:00:00") - new Date(tr.start + "T00:00:00")) / 864e5); else { const n = (d.key || "").match(/\d+/); if (n) idx = +n[0] - 1; } }
        if (idx < 0 || mode === "append") { tr.days.push({ id: uid(), title: d.title || t("Hari") + " " + (tr.days.length + 1), items: [] }); idx = tr.days.length - 1; }
        while (tr.days.length <= idx) tr.days.push({ id: uid(), title: t("Hari") + " " + (tr.days.length + 1), items: [] });
        d.items.forEach(x => { insertByTime(tr.days[idx].items, C.newItem({ time: x.time, title: x.title, place: x.place || "", amount: x.amount || 0, cur: tr.cur, per: "group", note: x.note || "" })); added++; });
      });
    }
    let doc = existingDoc || null;
    if (!existingDoc && f.querySelector("#imp-keep")?.checked) doc = await saveDocLocal(tr, file, res.kind === "other" ? "other" : res.kind);
    if (doc) linkTo.forEach(ent => { if (!entDocs(ent).some(r => r.l === doc.id)) ent.docs = entDocs(ent).concat({ l: doc.id, s: doc.serverId || "", n: doc.name }); });
    delete tr.fresh; if (!tr.days.length) tr.days.push({ id: uid(), title: t("Hari") + " 1", items: [] });
    touch(tr); render();
    toast([added && t("{n} perkara ditambah ke trip", { n: added }), dup && t("{n} penerbangan sedia ada dikemas kini", { n: dup })].filter(Boolean).join(" · ") || t("Disimpan"));
    return "norender";
  }, null, found ? t("Tambah ke trip") : t("Simpan"));
  rv.querySelector("#imp-ai")?.addEventListener("click", () => { rv.close(); aiExtract(file, existingDoc); });
}
function linkOptions(tr) {
  const o = [`<option value="">${t("— Tidak dikaitkan —")}</option>`];
  if (tr.flights.length) o.push(`<optgroup label="${t("Penerbangan")}">${tr.flights.map(f => `<option value="flight:${f.id}">${esc(f.no)} ${esc(f.from)} → ${esc(f.to)}</option>`).join("")}</optgroup>`);
  if (tr.stays.length) o.push(`<optgroup label="${t("Penginapan")}">${tr.stays.map(s => `<option value="stay:${s.id}">${esc(s.name)}</option>`).join("")}</optgroup>`);
  if (tr.fixed.length) o.push(`<optgroup label="${t("Kos besar")}">${tr.fixed.map(f => `<option value="fixed:${f.id}">${esc(f.title)}</option>`).join("")}</optgroup>`);
  const items = tr.days.flatMap((d, i) => d.items.filter(x => x.cat === "ticket" || x.cat === "transport" || x.status !== "none").map(x => [i, x]));
  if (items.length) o.push(`<optgroup label="${t("Aktiviti")}">${items.map(([i, x]) => `<option value="item:${x.id}">${t("Hari")} ${i + 1}: ${esc(x.title)}</option>`).join("")}</optgroup>`);
  return o.join("");
}
function uploadDocFlow(preLink) {
  const tr = T(); if (RO()) return;
  const body = `<div class="f">${t("Jenis dokumen")}${segHTML("doc-kind", preLink?.startsWith("stay") ? "hotel" : preLink?.startsWith("item") ? "ticket" : preLink?.startsWith("fixed") ? "transport" : "flight", [["flight", "Tiket flight"], ["hotel", "Hotel"], ["transport", "Pengangkutan"], ["ticket", "Tiket aktiviti"], ["other", "Lain-lain"]])}</div>
    <label class="f" style="margin-top:12px">${t("Fail (PDF atau gambar)")}<input type="file" id="doc-file" accept=".pdf,image/*,.xlsx,.xls,.csv" required></label>
    <label class="f" style="margin-top:12px">${t("Kaitkan dengan tempahan")}<select id="doc-link">${linkOptions(tr)}</select><small>${t("Fail akan dipaparkan pada kad tempahan itu supaya senang dibuka di kaunter.")}</small></label>
    <label class="chk" style="margin-top:12px"><input type="checkbox" id="doc-parse" checked>${t("Baca dan ringkaskan maklumat dalam fail ini")}</label>`;
  const sh = sheet(t("Simpan tiket / dokumen"), body, async f => {
    const file = f.querySelector("#doc-file").files[0]; if (!file) { toast(t("Pilih fail dahulu.")); return false; }
    const link = f.querySelector("#doc-link").value;
    const d = await saveDocLocal(tr, file, f.querySelector("#doc-kind").dataset.val);
    if (link) { const [k, id] = link.split(":"); const ent = findEnt(tr, k, id); if (ent) ent.docs = entDocs(ent).concat({ l: d.id, s: d.serverId || "", n: file.name }); }
    touch(tr);
    if (f.querySelector("#doc-parse").checked && /\.(pdf|xlsx?|csv)$/i.test(file.name)) setTimeout(() => importFile(file, d), 50);
    render(); toast(t("Dokumen disimpan")); return "norender";
  });
  if (preLink) sh.querySelector("#doc-link").value = preLink;
}
async function openDoc(id, src) {
  if (src === "server") { window.open(A.API_BASE + "?a=file&id=" + encodeURIComponent(id), "_blank", "noopener"); return; }
  const d = await Dk.getDoc(id); if (!d) return; const url = URL.createObjectURL(d.blob);
  const w = window.open(url, "_blank"); if (!w) location.href = url; setTimeout(() => URL.revokeObjectURL(url), 60000);
}
function editFlight(id) {
  const tr = T(); if (RO()) return; const x = id ? tr.flights.find(f => f.id === id) : { airline: "", no: "", from: "KUL", to: "", depDate: tr.start || "", depTime: "", arrDate: tr.start || "", arrTime: "", pnr: "", seat: "", terminal: "", baggage: "", note: "" };
  const body = `<div class="form">
    <label class="f">${t("Syarikat penerbangan")}<input id="f-air" value="${esc(x.airline)}" placeholder="Malaysia Airlines"></label>
    <label class="f">${t("No. penerbangan")}<input id="f-no" required value="${esc(x.no)}" placeholder="MH88" style="text-transform:uppercase"></label>
    <label class="f">${t("Dari (kod)")}<input id="f-from" value="${esc(x.from)}" maxlength="3" placeholder="KUL" style="text-transform:uppercase"></label>
    <label class="f">${t("Ke (kod)")}<input id="f-to" value="${esc(x.to)}" maxlength="3" placeholder="HND" style="text-transform:uppercase"></label>
    <label class="f">${t("Tarikh berlepas")}<input id="f-dd" type="date" value="${esc(x.depDate)}"></label><label class="f">${t("Masa berlepas")}<input id="f-dt" type="time" value="${esc(x.depTime)}"></label>
    <label class="f">${t("Tarikh tiba")}<input id="f-ad" type="date" value="${esc(x.arrDate)}"></label><label class="f">${t("Masa tiba")}<input id="f-at" type="time" value="${esc(x.arrTime)}"></label>
    <label class="f">PNR<input id="f-pnr" value="${esc(x.pnr)}" style="text-transform:uppercase"></label><label class="f">${t("Terminal")}<input id="f-term" value="${esc(x.terminal)}"></label>
    <label class="f">${t("Kerusi")}<input id="f-seat" value="${esc(x.seat)}"></label><label class="f">${t("Bagasi")}<input id="f-bag" value="${esc(x.baggage)}" placeholder="20 kg"></label>
    <label class="f full">${t("Nota")}<input id="f-note" value="${esc(x.note || "")}"></label></div>`;
  sheet(id ? t("Ubah penerbangan") : t("Penerbangan baru"), body, f => {
    const g = s => f.querySelector(s).value.trim();
    Object.assign(x, { airline: g("#f-air"), no: g("#f-no").toUpperCase().replace(/\s/g, ""), from: g("#f-from").toUpperCase(), to: g("#f-to").toUpperCase(), depDate: g("#f-dd"), depTime: g("#f-dt"), arrDate: g("#f-ad") || g("#f-dd"), arrTime: g("#f-at"), pnr: g("#f-pnr").toUpperCase(), terminal: g("#f-term"), seat: g("#f-seat").toUpperCase(), baggage: g("#f-bag"), note: g("#f-note") });
    if (!id) { x.id = uid(); tr.flights.push(x); }
  }, id ? () => { tr.flights = tr.flights.filter(f => f.id !== id); } : null);
}
function editNotes() {
  const tr = T(); if (RO()) return;
  sheet(t("Nota penting"), `<p class="small muted" style="margin-top:0">${t("Dipaparkan di bahagian atas trip untuk rujukan pantas: alamat hotel, nombor kecemasan, kod tempahan, peringatan.")}</p><textarea id="n-notes" rows="6" maxlength="1500">${esc(tr.notes || "")}</textarea>`, f => { tr.notes = f.querySelector("#n-notes").value.trim(); });
}

/* ================= Itinerari ================= */
function pendingBookings(tr) {
  const out = [];
  tr.stays.forEach(s => { if (s.status === "none") out.push({ kind: "stay", x: s, title: s.name }); });
  tr.fixed.forEach(f => { if (f.status === "none" && (+f.amount)) out.push({ kind: "fixed", x: f, title: f.title }); });
  tr.days.forEach((d, i) => d.items.forEach(x => { if (x.status === "none" && (x.bookEarly)) out.push({ kind: "item", x, day: i, title: x.title }); }));
  return out;
}
// Pautan rujukan (TikTok, Instagram, Threads…): ambil semua URL daripada teks yang ditampal
const urlsIn = txt => [...new Set((String(txt || "").match(/https?:\/\/[^\s<>"']+/gi) || []).map(u => u.replace(/[),.;!?]+$/, "")))].slice(0, 10);
const REF_SITES = [[/tiktok\.com/i, "TikTok", "#111"], [/instagram\.com|instagr\.am/i, "Instagram", "#C13584"], [/threads\.(net|com)/i, "Threads", "#111"], [/youtube\.com|youtu\.be/i, "YouTube", "#E62117"], [/facebook\.com|fb\.watch|fb\.com/i, "Facebook", "#1877F2"], [/(^|\.)x\.com|twitter\.com/i, "X", "#111"], [/xiaohongshu|xhslink/i, "RED", "#FF2442"], [/google\.[^/]+\/maps|maps\.app\.goo|goo\.gl\/maps/i, "Google Maps", "#1A73E8"]];
function refLabel(u) {
  let host = ""; try { host = new URL(u).hostname.replace(/^www\./, ""); } catch (e) { host = u.slice(0, 24); }
  const m = REF_SITES.find(([re]) => re.test(u)); return m ? { n: m[1], c: m[2] } : { n: host, c: "var(--muted)" };
}
const refChips = refs => (refs || []).length ? `<span class="refs">${refs.map(u => { const l = refLabel(u); return `<a class="refchip" href="${esc(u)}" target="_blank" rel="noopener" data-stop><i style="background:${l.c}"></i>${esc(l.n)} ↗</a>`; }).join("")}</span>` : "";
function itemHTML(tr, x, di) {
  const c = CATS[x.cat] || CATS.other, v = C.lineRM(tr, x), st = STATUS[x.status] || STATUS.none;
  const local = C.lineLocal(tr, x);
  const childNote = x.per === "pax" && +tr.kids && x.amountChild !== "" && x.amountChild != null ? ` · ${t("budak")} ${fmtCur(x.amountChild, x.cur)}` : "";
  const pic = R.planMode === "day" ? (x.img ? `<img class="thumb" src="${esc(x.img)}" alt="" loading="lazy">` : x.cat === "ticket" || x.cat === "shop" ? `<img class="thumb" data-wiki="${esc(x.place || x.title)}" alt="" hidden>` : "") : "";
  return `<li class="item${x.done ? " done" : ""}" data-act="edit-item" data-day="${di}" data-id="${x.id}" tabindex="0">
    <span class="grip edit-only" aria-hidden="true">${svg(I.grip)}</span>
    <span class="time num">${esc(x.time || "—")}</span><span class="dot" style="background:${c.c}"></span>
    <span class="what">${pic}<b>${esc(x.title)}</b><span class="meta">${t(c.n)}
      ${x.place || x.lat != null ? `· <a href="${mapLL(x, tr)}" target="_blank" rel="noopener" data-stop>${t("Peta")} ↗</a>` : ""}
      ${x.link ? `· <a href="${esc(x.link)}" target="_blank" rel="noopener" data-stop>${t("Pautan")} ↗</a>` : ""}
      ${x.status !== "none" ? `<span class="badge ${st[1]}">${t(st[0])}${x.ref ? " · " + esc(x.ref) : ""}</span>` : x.bookEarly ? `<span class="badge warn">${t("Tempah awal")}</span>` : ""}
      ${x.hours ? `<span class="badge">${svg(I.today, "icon")} ${esc(x.hours)}</span>` : ""}
      ${x.pay === "card" && v ? `<span class="badge">${t("Kad")}</span>` : ""}
      ${x.note ? `· ${esc(x.note)}` : ""}${refChips(x.refs)}</span></span>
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
function flightsOn(tr, i) { const d = C.dayDateObj(tr, i); if (!d) return []; const k = C.iso(d); return (tr.flights || []).filter(f => f.depDate === k || f.arrDate === k); }
function flightRow(f, k) {
  const dep = f.depDate === k, arr = f.arrDate === k && f.arrDate !== f.depDate;
  return `<li class="flightrow" data-act="edit-flight" data-id="${f.id}" tabindex="0"><span class="time num">${esc(dep ? f.depTime : f.arrTime) || "—"}</span>${svg(I.plane)}<span><b>${esc(f.no)} · ${esc(f.from)} → ${esc(f.to)}</b><span class="meta">${dep ? t("Berlepas") + " " + esc(f.depTime || "") + (f.arrTime ? " · " + t("tiba") + " " + esc(f.arrTime) + (f.arrDate !== f.depDate ? " (+1)" : "") : "") : t("Tiba") + " " + esc(f.arrTime || "")}${f.terminal ? " · T" + esc(f.terminal) : ""}${f.pnr ? " · " + esc(f.pnr) : ""}</span></span></li>`;
}
function dayCard(tr, d, i, tt, db) {
  const r = routeUrl(tr, d), w = wxFor(tr, i), over = db && tt.days[i] > db, k = C.dayDateObj(tr, i) ? C.iso(C.dayDateObj(tr, i)) : "";
  let list = flightsOn(tr, i).map(f => flightRow(f, k)).join(""); d.items.forEach((x, j) => { if (j) list += hopHTML(d.items[j - 1], x); list += itemHTML(tr, x, i); });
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
}
function viewPlan() {
  const tr = T(), tt = C.totals(tr), db = +tr.dailyBudget || 0;
  R.planMode = S.prefs.planMode || "day";
  const modeBar = `<div class="planbar"><div class="seg" style="max-width:260px"><button data-act="plan-mode" data-v="day" aria-pressed="${R.planMode === "day"}">${t("Harian")}</button><button data-act="plan-mode" data-v="list" aria-pressed="${R.planMode === "list"}">${t("Semua hari")}</button></div></div>${notesPill(tr, false)}`;
  if (R.planMode === "day") {
    const n = tr.days.length; if (!n) return modeBar + `<button class="btn edit-only" data-act="add-day" style="width:100%;padding:12px">${svg(I.plus)}${t("Tambah hari")}</button>`;
    const i = Math.min(n - 1, Math.max(0, R.dayIdx ?? currentDayIdx(tr) ?? 0)); R.dayIdx = i;
    const strip = tr.days.map((d, j) => { const dt = C.dayDateObj(tr, j); const lbl = dt ? C.fmtDate(dt, false).split(", ") : [t("Hari"), String(j + 1)];
      return `<button class="datechip" data-act="goto-day" data-day="${j}" aria-current="${j === i}"><small>${esc(lbl[0])}</small><b>${dt ? dt.getDate() : j + 1}</b><small>${dt ? esc(lbl[1].split(" ")[1]) : ""}</small></button>`; }).join("");
    return modeBar + `<div class="datestrip" id="dateStrip">${strip}</div>
      <div class="daypane" id="dayPane">
        <div class="daynav"><button class="btn sm ghost" data-act="goto-day" data-day="${i - 1}" ${i === 0 ? "disabled" : ""} aria-label="${t("Hari sebelum")}">‹ ${t("Sebelum")}</button><span class="small muted daynav-n">${t("Hari")} ${i + 1}/${n}</span><button class="btn sm ghost" data-act="goto-day" data-day="${i + 1}" ${i === n - 1 ? "disabled" : ""} aria-label="${t("Hari selepas")}">${t("Selepas")} ›</button></div>
        ${dayCard(tr, tr.days[i], i, tt, db)}
        ${tr.days[i].items.some(x => x.lat != null) ? `<div class="mapwrap"><div id="dayMap" style="height:260px"></div></div>` : ""}
      </div>`;
  }
  return modeBar + `<div class="tip edit-only">${svg(I.info)}<span>${t("Tekan aktiviti untuk ubah. Seret ⠿ untuk susun atau pindah ke hari lain. Harga <b>seorang</b> didarab ikut bilangan ahli; <b>sekumpulan</b> untuk kos dikongsi seperti tol dan minyak.")}</span></div>
    ${tr.days.map((d, i) => dayCard(tr, d, i, tt, db)).join("")}<button class="btn edit-only" data-act="add-day" style="width:100%;padding:12px">${svg(I.plus)}${t("Tambah hari")}</button>`;
}
function dayModeAfter(tr) {
  const pane = document.getElementById("dayPane"); if (!pane) return;
  document.querySelector('.datechip[aria-current="true"]')?.scrollIntoView({ inline: "center", block: "nearest" });
  let x0 = null, y0 = null;
  pane.addEventListener("touchstart", e => { if (e.target.closest(".mapwrap,.grip")) return; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  pane.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { const n = R.dayIdx + (dx < 0 ? 1 : -1); if (n >= 0 && n < tr.days.length) { R.dayIdx = n; renderView(); } } }, { passive: true });
  // gambar automatik daripada Wikipedia untuk tempat lawatan
  document.querySelectorAll("img[data-wiki]").forEach(async im => { const u = await Dk.wikiThumb(im.dataset.wiki + (tr.dest ? " " + tr.dest.split(",")[0] : "")); if (u) { im.src = u; im.hidden = false; } });
  const el = document.getElementById("dayMap"); if (el && window.L) {
    const d = tr.days[R.dayIdx], pts = d.items.filter(x => x.lat != null).map(x => [x.lat, x.lng]);
    R.dayMap = L.map(el, { scrollWheelZoom: false, dragging: !L.Browser.mobile, tap: false }); L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: "© OpenStreetMap" }).addTo(R.dayMap);
    let n = 0; d.items.forEach(x => { if (x.lat == null) return; n++; L.marker([x.lat, x.lng], { icon: L.divIcon({ className: "", html: `<div class="pin" style="background:${dayColor(R.dayIdx)}"><span>${n}</span></div>`, iconSize: [26, 26], iconAnchor: [13, 26] }) }).addTo(R.dayMap).bindPopup(esc(x.title)); });
    if (pts.length > 1) L.polyline(pts, { color: dayColor(R.dayIdx), weight: 3, dashArray: "6 6" }).addTo(R.dayMap);
    R.dayMap.fitBounds(pts, { padding: [24, 24], maxZoom: 15 });
  }
}
after.plan = () => {
  const tr = T(); if (R.dayMap) { R.dayMap.remove(); R.dayMap = null; }
  if (R.planMode === "day") dayModeAfter(tr);
  ensureWeather();
  if (RO() || !window.Sortable) return;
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
/* ---------- Modul: Kumpulan (kongsi + belanja bersama) ---------- */
function viewGroup() {
  const tr = T(), isOwner = !tr.server || tr.server.role === "owner";
  return `<div class="section-h" style="margin-top:0"><div><h2>${t("Kongsi dengan rakan musafir")}</h2><p>${R.user ? t("Semua ahli kumpulan nampak itinerari, tiket dan belanja yang sama, dan boleh kemas kini dari telefon masing-masing.") : t("Log masuk supaya rakan musafir boleh buka trip yang sama dari telefon mereka.")}</p></div></div>
    <div class="card stack" id="shareCard">${R.user ? (tr.server?.version ? shareHTML(tr, isOwner) : `<div class="loading"><span class="spinner"></span>${t("Menyimpan ke akaun…")}</div>`) : `<p class="small" style="margin:0">${t("Nak kawan edit trip ini bersama? Log masuk atau daftar dahulu (percuma). Selepas itu anda boleh cipta pautan edit dan hantar melalui WhatsApp.")}</p><div class="actions"><button class="btn primary" data-act="account">${svg(I.users)}${t("Log masuk / daftar percuma")}</button><button class="btn" data-act="copy-wa">${svg(I.copy)}${t("Kongsi ringkasan WhatsApp")}</button></div>`}</div>
    ${viewSpend()}`;
}
function bindShare() {
  const tr = T(); if (!(R.user && tr.server?.version)) return;
  loadMembers();
  const f = document.getElementById("inviteForm"); if (f) f.addEventListener("submit", async e => { e.preventDefault();
    try { const r = await A.api("invite", { id: tr.id, email: document.getElementById("inviteEmail").value.trim(), role: document.getElementById("inviteRole").value }); toast(r.pending ? t("Jemputan disimpan. Trip akan muncul bila dia daftar.") : t("Ahli ditambah")); loadMembers(); document.getElementById("inviteEmail").value = ""; }
    catch (er) { toast(er.message); } });
}
after.group = () => { bindShare(); after.spend(); };
function viewSpend() {
  const tr = T(), tt = C.totals(tr), bal = C.balances(tr), st = C.settle(bal);
  const ex = [...tr.expenses].sort((a, b) => (b.date || "").localeCompare(a.date || "") || b.created - a.created);
  const rows = ex.map(e => { if (e.type === "transfer") return `<div class="row" data-act="del-transfer" data-id="${e.id}" tabindex="0" title="${t("Tekan untuk batalkan")}"><span class="ic" style="background:var(--ok-soft);color:var(--ok)">✓</span><span style="min-width:0"><b>${esc(memberName(tr, e.paidBy))} → ${esc(memberName(tr, e.split?.[0]))}</b><span class="sub">${t("Sudah bayar balik")}${e.date ? " · " + C.fmtDate(new Date(e.date + "T00:00:00"), false) : ""}</span></span><span class="amt num">${RM2(+e.amount)}</span></div>`;
    const c = CATS[e.cat] || CATS.other; return `<div class="row" data-act="edit-exp" data-id="${e.id}" tabindex="0">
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
          st.length ? st.map(s => `<div class="settle">${avatar(tr, s.from)}<b>${esc(memberName(tr, s.from))}</b><span class="muted">${t("bayar")}</span>${avatar(tr, s.to)}<b>${esc(memberName(tr, s.to))}</b><span style="flex:1"></span><b class="num">${RM2(Math.round(s.amt * 100) / 100)}</b><button class="btn sm edit-only" data-act="mark-paid" data-from="${s.from}" data-to="${s.to}" data-amt="${Math.round(s.amt * 100) / 100}">${t("Tanda sudah bayar")}</button></div>`).join("")
          + `<button class="btn sm" data-act="copy-settle" style="margin-top:10px">${svg(I.copy)}${t("Salin untuk WhatsApp")}</button>` : `<p class="small muted">${t("Semua seimbang. Tiada siapa berhutang.")}</p>`}
        ${tr.members.length > 1 ? (() => { const bd = C.memberBreakdown(tr); return `<div class="tbl-wrap" style="margin-top:10px"><table class="tbl"><thead><tr><th>${t("Ahli")}</th><th class="n">${t("Dibayar")}</th><th class="n">${t("Bahagian")}</th><th class="n">${t("Baki")}</th></tr></thead><tbody>${tr.members.map(m => `<tr><td>${esc(m.name)}</td><td class="n">${RM(bd[m.id].paid)}</td><td class="n">${RM(bd[m.id].share)}</td><td class="n ${bal[m.id] < -0.5 ? "over" : bal[m.id] > 0.5 ? "ok" : ""}">${Math.abs(bal[m.id]) < 0.5 ? "✓" : (bal[m.id] > 0 ? "+" : "−") + RM2(Math.abs(Math.round(bal[m.id] * 100) / 100))}</td></tr>`).join("")}</tbody></table></div><p class="small muted" style="margin:8px 0 0">${t("+ bermaksud orang lain berhutang kepadanya; − bermaksud dia perlu bayar. Setiap belanja dibahagi sama rata antara ahli yang ditanda, jadi tiada siapa tercicir.")}</p>`; })() : ""}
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
  const cOpts = countryOpts(tr.country, true);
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
  <div class="section-h"><div><h2>${t("Akaun & kongsi")}</h2><p>${t("Kongsi trip, jemput rakan musafir dan bahagi kos kini dalam modul Kumpulan. Tiket dan lampiran dalam modul Tiket.")}</p></div></div>
  <div class="card actions"><button class="btn" data-tab="group">${svg(I.users)}${t("Buka Kumpulan")}</button><button class="btn" data-tab="tickets">${svg(I.clip)}${t("Buka Tiket")}</button>${R.user ? "" : `<button class="btn primary" data-act="account" style="grid-column:1/-1">${svg(I.users)}${t("Log masuk / daftar percuma")}</button>`}</div>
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
  return `${isOwner ? `<div class="joinbox" id="joinBox"><b>${t("Pautan untuk kawan edit bersama")}</b><div class="loading"><span class="spinner"></span></div></div>
    <div><b>${t("Pautan baca sahaja")}</b><p class="small muted" style="margin:2px 0 8px">${t("Sesiapa dengan pautan boleh lihat itinerari dan kos, tetapi tidak boleh ubah.")}</p>
    ${link ? `<div class="inline"><input readonly value="${esc(link)}" id="shareLink"><button class="btn sm" data-act="copy-link">${svg(I.copy)}${t("Salin")}</button><button class="btn sm danger" data-act="share-off">${t("Matikan")}</button></div>` : `<button class="btn" data-act="share-on">${svg(I.share)}${t("Cipta pautan kongsi")}</button>`}</div>
    <div><b>${t("Atau jemput melalui emel")}</b><p class="small muted" style="margin:2px 0 8px">${t("Masukkan emel. Jika dia belum daftar, trip akan muncul selepas dia daftar dengan emel yang sama.")}</p>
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
};
async function updateRate(silent) {
  const tr = T(); if (tr.cur === "MYR") return;
  try { const r = await A.fetchRate(tr.cur); tr.rate = +r.rate.toPrecision(5); tr.rateDate = `${r.date} · ${r.src}`; touch(); render(); if (!silent) toast(t("Kadar dikemas kini: 1 {c} = RM {r}", { c: tr.cur, r: tr.rate })); }
  catch (e) { if (!silent) toast(t("Tidak dapat ambil kadar terkini. Isi secara manual.")); }
}
const joinUrl = tok => location.origin + location.pathname + "?j=" + tok;
function drawJoin(tok) {
  const jb = document.getElementById("joinBox"); if (!jb) return;
  jb.innerHTML = `<b>${t("Pautan untuk kawan edit bersama")}</b><p class="small">${t("Hantar pautan ini kepada kawan atau keluarga. Selepas dia log masuk atau daftar (percuma), dia boleh ubah itinerari, kos dan senarai semak bersama anda. Perubahan disegerakkan automatik.")}</p>
    ${tok ? `<div class="inline"><input readonly value="${esc(joinUrl(tok))}" id="joinLink"><button class="btn sm" data-act="copy-join">${svg(I.copy)}${t("Salin")}</button></div>
      <div class="actions" style="margin-top:8px"><a class="btn sm primary" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t("Jom rancang trip \"{n}\" sama-sama. Buka pautan ini untuk edit:", { n: T().name }) + " " + joinUrl(tok))}">${t("Hantar melalui WhatsApp")}</a><button class="btn sm danger" data-act="join-off">${t("Matikan pautan")}</button></div>`
    : `<button class="btn primary" data-act="join-on">${svg(I.users)}${t("Cipta pautan edit")}</button>`}`;
}
async function loadMembers() {
  const box = document.getElementById("memberList"), tr = T(); if (!box) return;
  try { const { members, invites, edit_token } = await A.api("members&id=" + encodeURIComponent(tr.id)); const isOwner = tr.server?.role === "owner";
    drawJoin(edit_token);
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
    <label class="f full">${t("Pautan rujukan (TikTok, Instagram, Threads…)")}<textarea id="e-refs" rows="2" inputmode="url" placeholder="${t("Tampal pautan di sini. Satu pautan satu baris.")}">${esc((x.refs || []).join("\n"))}</textarea>
      <span class="refpaste"><button type="button" class="btn sm" id="e-refpaste">${svg(I.copy)}${t("Tampal pautan")}</button><small>${t("Simpan tips dari media sosial supaya senang dirujuk nanti.")}</small></span><span id="e-refprev">${refChips(x.refs)}</span></label>
    <div class="f full">${t("Gambar")}<div class="imgpick"><img id="e-imgprev" alt="" ${x.img ? `src="${esc(x.img)}"` : "hidden"}><div style="display:flex;gap:6px;flex-wrap:wrap"><label class="btn sm">${svg(I.clip)}${t("Muat naik")}<input type="file" id="e-imgfile" accept="image/*" hidden></label><button type="button" class="btn sm" id="e-imgwiki">${svg(I.globe)}${t("Cari automatik")}</button><button type="button" class="btn sm ghost danger" id="e-imgdel" ${x.img ? "" : "hidden"}>${t("Buang")}</button></div></div></div>
    ${id ? `<div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" id="e-dupe">${svg(I.copy)}${t("Salin aktiviti")}</button><a class="btn sm" href="${navTo(x)}" target="_blank" rel="noopener">${svg(I.nav)}${t("Navigasi")}</a></div>` : ""}
  </div>`;
  const f = sheet(id ? t("Ubah aktiviti") : t("Aktiviti baru · Hari {n}", { n: di + 1 }), body, f => {
    Object.assign(x, { title: v$(f, "#e-title").value.trim(), time: v$(f, "#e-time").value, place: v$(f, "#e-place").value.trim(), lat: hold.lat, lng: hold.lng, cat: v$(f, "#e-cat").dataset.val,
      amount: +v$(f, "#e-amt").value || 0, amountChild: v$(f, "#e-child").value === "" ? "" : +v$(f, "#e-child").value, cur: v$(f, "#e-cur").dataset.val, per: v$(f, "#e-per").dataset.val, pay: v$(f, "#e-pay").dataset.val,
      status: v$(f, "#e-status").dataset.val, ref: v$(f, "#e-ref").value.trim(), link: v$(f, "#e-link").value.trim(), hours: v$(f, "#e-hours").value.trim(), bookEarly: v$(f, "#e-early").checked, note: v$(f, "#e-note").value.trim(), img: hold.img || "", refs: urlsIn(v$(f, "#e-refs").value) });
    const nd = +v$(f, "#e-day").value;
    if (id && nd !== di) { d.items = d.items.filter(i => i.id !== id); }
    if (!id || nd !== di) insertByTime(tr.days[nd].items, x);
    setTimeout(() => autoGeo(tr, x), 100);
  }, id ? () => { d.items = d.items.filter(i => i.id !== id); } : null);
  bindGeo(f, tr, hold); f.addEventListener("input", () => convLine(f, tr)); convLine(f, tr);
  hold.img = x.img || "";
  const rta = v$(f, "#e-refs"), rpv = v$(f, "#e-refprev"), drawRefs = () => { rpv.innerHTML = refChips(urlsIn(rta.value)); };
  rta.addEventListener("input", drawRefs);
  v$(f, "#e-refpaste").onclick = async () => {
    try { const txt = await navigator.clipboard.readText(); const u = urlsIn(txt);
      if (!u.length) { toast(t("Tiada pautan dalam clipboard. Salin pautan dahulu.")); return; }
      rta.value = urlsIn(rta.value + "\n" + u.join("\n")).join("\n"); drawRefs(); toast(t("Pautan ditambah"));
    } catch (e) { rta.focus(); toast(t("Tekan lama dalam kotak dan pilih Tampal.")); }
  };
  const prev = v$(f, "#e-imgprev"), del = v$(f, "#e-imgdel"), setImg = u => { hold.img = u; prev.hidden = !u; del.hidden = !u; if (u) prev.src = u; else prev.removeAttribute("src"); };
  v$(f, "#e-imgfile").onchange = async e => { const fl = e.target.files[0]; if (!fl) return; try { setImg(await Dk.shrinkImage(fl)); } catch (er) { toast(t("Gambar tidak dapat dibaca.")); } };
  v$(f, "#e-imgwiki").onclick = async () => { const q = (v$(f, "#e-place").value || v$(f, "#e-title").value).trim(); if (!q) return; const u = await Dk.wikiThumb(q + (tr.dest ? " " + tr.dest.split(",")[0] : "")) || await Dk.wikiThumb(q); if (u) setImg(u); else toast(t("Tiada gambar dijumpai. Cuba muat naik sendiri.")); };
  del.onclick = () => setImg("");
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
const AI_STYLES = ["Keluarga", "Umrah / ibadah", "Bajet / backpacker", "Selesa", "Mewah", "Bulan madu", "Rombongan pejabat", "Alam semula jadi", "Makan-makan", "Membeli-belah", "Sejarah & budaya"];
function aiNotice(feature) {
  const a = R.ai;
  if (!R.user && !(a && a.guest)) return `<div class="tip">${svg(I.users)}<span>${t("Log masuk untuk guna AI. Akaun percuma.")}</span><button type="button" class="btn sm primary" data-act="account" style="margin-left:auto">${t("Log masuk")}</button></div>`;
  if (!a || !a.available) return `<div class="tip warn">${svg(I.info)}<span>${esc(a?.reason || t("Ciri AI belum tersedia."))}</span></div>`;
  if (!a.features?.[feature]) return `<div class="tip warn">${svg(I.info)}<span>${t("Ciri AI ini tidak diaktifkan oleh pentadbir.")}</span></div>`;
  return "";
}
const aiReady = feature => !!(R.ai?.available && R.ai.features?.[feature] && (R.user || R.ai.guest));
function planToTrip(plan, m, cc) {
  const c = COUNTRIES[cc], cur = m.cur;
  const tr = C.migrate({
    id: uid(), ai: true, name: plan.name || t("Trip ke ") + m.dest, dest: m.dest, country: cc, from: m.from, start: m.start || C.iso(new Date(Date.now() + 30 * 864e5)),
    adults: m.adults, kids: m.kids, cur, rate: cur === "MYR" ? 1 : (CURS[cur]?.[1] || 1), budget: +m.budget || 0, type: /umrah/i.test(m.style) ? "umrah" : "leisure", tz: c?.tz || "", notes: plan.notes || "",
    stays: (plan.stays || []).map(s => ({ id: uid(), name: s.name, place: s.place, nights: +s.nights || 1, amount: +s.price_per_night || 0, cur: s.currency || cur, station: !!s.near_station, note: s.note || "", status: "none", ref: "", link: "", lat: null, lng: null, pay: "card" })),
    fixed: (plan.fixed || []).map(f => ({ id: uid(), title: f.title, cat: f.cat === "stay" ? "other" : f.cat, amount: +f.amount || 0, cur: f.currency || "MYR", per: f.per === "group" ? "group" : "pax", note: f.note || "", pay: "card", status: "none", ref: "", link: "", amountChild: "" })),
    days: (plan.days || []).map(d => ({ id: uid(), title: d.title, items: (d.items || []).map(x => C.newItem({ time: x.time || "", title: x.title, place: x.place || "", cat: x.cat || "ticket", amount: +x.amount || 0, cur: x.currency || cur, per: x.per === "group" ? "group" : "pax", bookEarly: !!x.book_early, hours: x.hours || "", note: x.note || "" })) }))
  });
  (plan.tips || []).forEach(tx => tr.checklist.push({ id: uid(), g: "Petua AI", text: tx, done: false }));
  return tr;
}
/* ---------- Kalendar julat tarikh (pergi → balik) ---------- */
const DAY_MS = 864e5;
const isoD = d => C.iso(d);
const parseD = s => s ? new Date(s + "T00:00:00") : null;
function calHTML(st) {
  const M = C.getLang() === "en" ? ["January","February","March","April","May","June","July","August","September","October","November","December"] : ["Januari","Februari","Mac","April","Mei","Jun","Julai","Ogos","September","Oktober","November","Disember"];
  const D = C.getLang() === "en" ? ["Mo","Tu","We","Th","Fr","Sa","Su"] : ["Is","Se","Ra","Kh","Ju","Sa","Ah"];
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const view = st.view, y = view.getFullYear(), m = view.getMonth();
  const first = new Date(y, m, 1), lead = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate();
  const s = parseD(st.start), e = parseD(st.end);
  let cells = "";
  for (let i = 0; i < lead; i++) cells += `<span class="cd empty"></span>`;
  for (let d = 1; d <= days; d++) {
    const dt = new Date(y, m, d), k = isoD(dt), past = !st.allowPast && dt < today;
    const isS = s && dt.getTime() === s.getTime(), isE = e && dt.getTime() === e.getTime(), inR = s && e && dt > s && dt < e;
    const tooLong = s && !e && dt > s && (dt - s) / DAY_MS + 1 > (st.maxDays || 21);
    cells += `<button type="button" class="cd${isS ? " s" : ""}${isE ? " e" : ""}${inR ? " r" : ""}${isS && e ? " hasr" : ""}${dt.getTime() === today.getTime() ? " today" : ""}" data-d="${k}" ${past || tooLong ? "disabled" : ""}>${d}</button>`;
  }
  const canPrev = st.allowPast || new Date(y, m, 1) > new Date(today.getFullYear(), today.getMonth(), 1);
  return `<div class="cal"><div class="cal-h"><button type="button" class="cal-nav" data-nav="-1" ${canPrev ? "" : "disabled"} aria-label="${t("Bulan sebelum")}">‹</button><b>${M[m]} ${y}</b>${st.allowPast ? `<select class="cal-y" aria-label="${t("Tahun")}">${Array.from({ length: 13 }, (_, i) => today.getFullYear() + 2 - i).map(v => `<option${v === y ? " selected" : ""}>${v}</option>`).join("")}</select>` : ""}<button type="button" class="cal-nav" data-nav="1" aria-label="${t("Bulan selepas")}">›</button></div>
    <div class="cal-w">${D.map(x => `<span>${x}</span>`).join("")}</div><div class="cal-g">${cells}</div></div>`;
}
function nightsText(start, end) {
  const n = Math.round((parseD(end) - parseD(start)) / DAY_MS) + 1;
  return t("{n} hari {m} malam", { n, m: Math.max(0, n - 1) });
}
const shortDate = s => { const d = parseD(s); return d ? C.fmtDate(d) : ""; };

/* ---------- Wizard AI: AI bertanya, pengguna menjawab ---------- */
/* Pilihan negara & destinasi ikut benua */
const countryOpts = (sel, blank) => (blank ? `<option value="">—</option>` : "") + REGIONS.map(r => `<optgroup label="${esc(t(r.n))}">${r.cc.map(c => `<option value="${c}"${c === sel ? " selected" : ""}>${esc(COUNTRIES[c].n)}</option>`).join("")}</optgroup>`).join("");
const DEST_TABS = [["pop", "Popular"]].concat(REGIONS.map(r => [r.k, r.n]));
const ALL_DESTS = Object.values(DESTS).flat();
const findDest = v => { v = (v || "").trim().toLowerCase(); return ALL_DESTS.find(d => d[0].toLowerCase() === v || destFull(d).toLowerCase() === v); };
// st: { region, dest } — pemilih destinasi berpetak ikut benua
function destPickerHTML(st) {
  const reg = st.region || "pop";
  return `<div class="dpick"><div class="dtabs" role="tablist">${DEST_TABS.map(([k, n]) => `<button type="button" role="tab" class="dtab${k === reg ? " on" : ""}" aria-selected="${k === reg}" data-region="${k}">${esc(t(n))}</button>`).join("")}</div>
    <div class="chipset">${DESTS[reg].map(d => `<button type="button" class="pill${st.dest === destFull(d) ? " on" : ""}" data-dpick="${esc(reg + ":" + DESTS[reg].indexOf(d))}">${esc(t(d[0]))}</button>`).join("")}</div></div>`;
}
const destDatalist = () => `<datalist id="dest-list">${[...new Set(ALL_DESTS.map(destFull))].map(v => `<option value="${esc(v)}">`).join("")}</datalist>`;
const showTab = box => { const a = box.querySelector(".dtab.on"), bar = a?.parentElement; if (bar) bar.scrollLeft = a.offsetLeft - (bar.clientWidth - a.offsetWidth) / 2; };
const pickedDest = key => { const [r, i] = key.split(":"); return DESTS[r][+i]; };
const AI_BUDGET = [["Jimat", "Paling jimat: hostel/hotel bajet, makan kedai biasa, pengangkutan awam"], ["Sederhana", "Hotel 3 bintang dekat stesen, campuran aktiviti percuma & berbayar"], ["Selesa", "Hotel 4 bintang, lebih banyak teksi dan aktiviti berbayar"], ["Mewah", "Hotel 5 bintang, pengalaman premium"]];
/* ---------- Persona wizard: balasan mesra tanpa panggilan API (percuma, segera) ---------- */
const DEST_TALK = {
  "Umrah": "Masya-Allah, semoga dipermudahkan perjalanan ke Tanah Suci. Saya akan susun masa ibadah di Masjidil Haram dan Masjid Nabawi, ziarah, serta masa rehat supaya tak terlalu penat.",
  "Tokyo": "Tokyo! Bandar yang tak pernah tidur, dari Shibuya Crossing sampai Asakusa. Saya akan kumpul tempat ikut kawasan supaya jimat masa naik tren.",
  "Osaka & Kyoto": "Osaka untuk makan, Kyoto untuk kuil dan suasana Jepun lama. Gabungan yang sangat best!",
  "Hokkaido": "Hokkaido! Salji, ladang bunga dan makanan laut yang segar. Pengangkutan di sana jauh-jauh, jadi saya akan rancang laluan dengan teliti.",
  "Seoul": "Seoul! Istana, kafe comel, shopping di Myeongdong. Banyak restoran mesra Muslim di sekitar Itaewon juga.",
  "Jeju": "Jeju, pulau cantik dengan pantai dan gunung berapi. Sewa kereta paling senang di sana.",
  "Bangkok": "Bangkok memang syurga makan dan shopping, harga pun mesra poket. Saya elakkan jadual yang terlalu padat sebab trafiknya.",
  "Hatyai": "Hatyai, dekat dan mudah. Sesuai untuk trip pendek makan-makan dan shopping.",
  "Bali": "Bali! Pantai, sawah padi bertingkat dan matahari terbenam yang cantik. Saya akan bahagikan ikut kawasan sebab jarak di Bali agak jauh.",
  "Bandung": "Bandung, kegemaran ramai orang Malaysia. Udara sejuk, factory outlet dan kebun teh!",
  "Istanbul": "Istanbul, di mana Eropah bertemu Asia. Masjid Biru, Hagia Sophia dan Bosphorus memang wajib.",
  "Cappadocia": "Cappadocia! Belon udara panas waktu subuh memang pengalaman sekali seumur hidup.",
  "Taipei": "Taipei selamat, bersih dan pasar malamnya meriah. Banyak juga restoran mesra Muslim.",
  "Singapura": "Singapura, dekat dan senang. Sesuai untuk trip pendek bersama keluarga.",
  "Hanoi": "Hanoi, bandar lama yang penuh warna. Dari sini boleh juga ke Ha Long Bay.",
  "Paris": "Paris! Menara Eiffel, Louvre dan kafe tepi jalan. Saya akan pastikan tiket tarikan utama ditanda untuk tempah awal.",
  "London": "London, penuh muzium percuma dan sejarah. Pengangkutan awamnya pun mudah.",
  "Dubai": "Dubai, bandar serba moden: Burj Khalifa, safari padang pasir dan pusat beli-belah gergasi.",
  "Kaherah": "Kaherah! Piramid Giza dan sejarah ribuan tahun sedang menanti.",
  "Kashmir": "Kashmir, syurga di bumi. Gunung bersalji dan tasik Dal yang tenang.",
  "Maldives": "Maldives, air biru jernih dan resort atas air. Sesuai sangat untuk bulan madu!",
  "Zurich & Interlaken": "Switzerland! Pergunungan Alps memang cantik, tapi kosnya tinggi. Saya akan cari cara jimat seperti pas tren.",
  "Sydney": "Sydney, Opera House dan pantai Bondi. Musim di sana terbalik dengan hemisfera utara."
};
const REGION_TALK = {
  sea: "Dekat dengan Malaysia, jadi tiket flight biasanya berpatutan.",
  east: "Asia Timur memang popular. Saya akan pilih tempat makan yang mesra Muslim.",
  south: "Pilihan menarik! Budaya dan pemandangannya sangat berbeza.",
  me: "Timur Tengah kaya dengan sejarah Islam. Saya akan masukkan tempat bersejarah yang bermakna.",
  eu: "Destinasi Eropah yang menarik. Saya akan susun laluan perjalanan supaya cekap dan jimat masa.",
  af: "Afrika, destinasi yang jarang orang pilih. Mesti pengalaman yang luar biasa.",
  am: "Jauh tapi berbaloi! Saya akan pastikan jadual hari pertama ringan untuk lawan jet lag.",
  oc: "Oseania, alam semula jadi yang memukau. Ingat peraturan biosekuriti yang ketat ya."
};
const STYLE_TALK = {
  "Keluarga": "jadual santai dengan tempat mesra kanak-kanak",
  "Umrah / ibadah": "keutamaan pada ibadah dan masa solat",
  "Bajet / backpacker": "pengangkutan awam dan makanan murah tapi sedap",
  "Selesa": "hotel yang selesa dekat stesen",
  "Mewah": "pengalaman premium dan hotel terbaik",
  "Bulan madu": "tempat romantik dan suasana tenang",
  "Rombongan pejabat": "aktiviti berkumpulan dan pengangkutan sewa",
  "Alam semula jadi": "taman, gunung dan pemandangan cantik",
  "Makan-makan": "senarai tempat makan yang wajib cuba",
  "Membeli-belah": "pusat beli-belah dan pasar terbaik",
  "Sejarah & budaya": "muzium dan tempat bersejarah"
};
const SOUTH = ["AU", "NZ", "FJ", "ZA", "AR", "BR", "PE", "MU"], TROPIC = ["MY", "SG", "ID", "TH", "VN", "PH", "KH", "LA", "MM", "BN", "MV", "LK"];
function seasonTalk(cc, start) {
  const d = parseD(start); if (!d || !cc) return "";
  const m = d.getMonth();
  if (TROPIC.includes(cc)) return m >= 10 || m <= 1 ? t("Musim tengkujuh mungkin ada hujan, jadi saya akan sediakan aktiviti pilihan dalam bangunan.") : t("Cuaca panas lembap, jangan lupa sunblock dan air.");
  if (["SA", "AE", "QA", "OM", "EG", "JO"].includes(cc)) return m >= 4 && m <= 8 ? t("Musim panas di sana sangat terik, saya akan elakkan aktiviti luar waktu tengah hari.") : t("Cuaca lebih nyaman pada bulan ini, sesuai untuk berjalan.");
  let s = m <= 1 || m === 11 ? 0 : m <= 4 ? 1 : m <= 7 ? 2 : 3; if (SOUTH.includes(cc)) s = (s + 2) % 4;
  return [t("Waktu itu musim sejuk di sana. Bawa jaket tebal, dan saya akan selitkan aktiviti dalam bangunan."), t("Musim bunga, cuaca nyaman dan bunga mula mekar!"), t("Musim panas, siang panjang jadi banyak masa untuk berjalan."), t("Musim luruh, daun bertukar warna. Antara masa paling cantik!")][s];
}
function aiWizard(host, sheetForm) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const W = { step: 0, region: "pop", dest: "", cc: "", start: "", end: "", adults: 2, kids: 0, styles: [], budgetLevel: "", budget: 0, interests: "", halal: true, view: new Date(today.getFullYear(), today.getMonth(), 1), busy: false, plan: null, meta: null, editing: null };
  const styleText = () => W.styles.map(s => t(s)).join(", ");
  const known = (S.prefs?.me || R.user?.name || "").trim().split(/\s+/)[0] || "";
  W.name = known;
  const nm = () => W.name ? esc(W.name) : "";
  const hi = x => W.name ? `${nm()}, ${x.charAt(0).toLowerCase() + x.slice(1)}` : x;
  const Q = [
    ...(known ? [] : [{ k: "name", q: () => t("Assalamualaikum! Saya pembantu trip JalanBersama ✦. Sebelum kita mula, boleh saya tahu nama anda?"), a: () => W.name,
      r: () => t("Selamat berkenalan, {n}! Saya akan bantu rancang trip anda dari A sampai Z. Jom mula!", { n: nm() }) }]),
    { k: "dest", q: () => known ? t("Assalamualaikum {n}! Seronok jumpa lagi. Nak pergi mana kali ni?", { n: nm() }) : hi(t("Nak pergi mana kali ni?")), a: () => W.dest,
      r: () => { const hit = findDest(W.dest), reg = hit ? REGIONS.find(r => r.cc.includes(hit[1]))?.k : REGIONS.find(r => r.cc.includes(W.cc))?.k;
        const talk = (hit && DEST_TALK[hit[0]]) || (reg && REGION_TALK[reg]) || t("Pilihan yang menarik! Saya akan cari tempat-tempat terbaik di sana.");
        return `${hit && DEST_TALK[hit[0]] ? "" : esc(W.dest.split(",")[0]) + "! "}${esc(t(talk))}`; } },
    { k: "date", q: () => hi(t("Bila nak pergi, dan bila balik?")), a: () => W.start && W.end ? `${shortDate(W.start)} → ${shortDate(W.end)} · ${nightsText(W.start, W.end)}` : "",
      r: () => { const n = Math.round((parseD(W.end) - parseD(W.start)) / DAY_MS) + 1;
        const len = n <= 3 ? t("Trip pendek tapi padat, saya akan fokus pada yang paling penting.") : n <= 7 ? t("Tempoh yang ngam untuk merasa suasana di sana tanpa tergesa-gesa.") : t("Trip panjang, best! Saya akan selitkan hari rehat supaya tak penat.");
        return `${nightsText(W.start, W.end)}. ${len} ${seasonTalk(W.cc, W.start)}`; } },
    { k: "pax", q: () => hi(t("Siapa yang ikut?")), a: () => t("{a} dewasa", { a: W.adults }) + (W.kids ? ", " + t("{k} kanak-kanak", { k: W.kids }) : ""),
      r: () => W.kids ? t("Bawa si kecil, mesti meriah! Saya akan pilih tempat mesra kanak-kanak dan jadual yang tak terlalu padat.")
        : W.adults === 1 ? t("Solo travel, bebas ikut rentak sendiri! Saya akan pilih kawasan penginapan yang selamat dan mudah.")
        : W.adults === 2 ? t("Berdua, seronok! Senang nak bergerak ke mana-mana.")
        : W.adults >= 5 ? t("Ramai-ramai lagi meriah! Kos teksi atau van sewa boleh dikongsi, jadi lebih jimat seorang.") : t("Geng kecil yang best. Saya akan kira kos kongsi supaya adil.") },
    { k: "style", q: () => hi(t("Trip macam mana yang anda mahu? Boleh pilih lebih dari satu.")), a: () => styleText(),
      r: () => { const bits = W.styles.map(x => STYLE_TALK[x]).filter(Boolean).map(x => t(x)); return bits.length ? t("Noted! Saya akan utamakan {x}.", { x: bits.length > 1 ? bits.slice(0, -1).join(", ") + " " + t("dan") + " " + bits[bits.length - 1] : bits[0] }) : t("Baik, noted!"); } },
    { k: "budget", q: () => hi(t("Berapa bajet lebih kurang?")), a: () => W.budgetLevel ? t(W.budgetLevel) + (W.budget ? ` · RM ${W.budget.toLocaleString("en-MY")}` : "") : "",
      r: () => { const pax = W.adults + W.kids, per = W.budget ? ` ${t("Lebih kurang {x} seorang.", { x: RM(W.budget / Math.max(1, pax)) })}` : "";
        return ({ Jimat: t("Jimat tapi tetap best, saya suka cabaran ni!"), Sederhana: t("Seimbang antara selesa dan jimat, pilihan paling popular."), Selesa: t("Selesa, kurang penat. Saya akan pilih hotel dan pengangkutan yang memudahkan."), Mewah: t("Sekali-sekala manjakan diri, kenapa tidak!") }[W.budgetLevel] || t("Baik, saya akan cuba kekalkan dalam bajet ini.")) + per; } },
    { k: "extra", q: () => hi(t("Ada apa-apa permintaan khas? Boleh langkau kalau tiada.")), a: () => [W.interests, W.halal ? t("Utamakan halal & masa solat") : ""].filter(Boolean).join(" · ") || t("Tiada"),
      r: () => W.interests ? t("Baik, saya ambil kira: {x}.", { x: esc(W.interests) }) : t("Okey, tiada masalah.") }
  ];
  const QK = k => Q.find(x => x.k === k);
  const SUM = Q.length, DRAFT = Q.length + 1;
  const bot = q => `<div class="bub bot"><span class="bav">✦</span><p>${q}</p></div>`;
  const nav = (nextKey, enabled = true, label) => `<div class="wz-nav">${W.step > 0 ? `<button type="button" class="btn ghost sm" data-back>← ${t("Kembali")}</button>` : "<span></span>"}${nextKey ? `<button type="button" class="btn primary" data-next="${nextKey}" ${enabled ? "" : "disabled"}>${label || t("Seterusnya")} →</button>` : ""}</div>`;
  function inputFor(k) {
    if (k === "name") return `<div class="wz-in"><input id="wz-name" maxlength="40" placeholder="${t("Nama anda, cth. Nurul")}" value="${esc(W.name)}" autocomplete="given-name">${nav("name")}</div>`;
    if (k === "dest") return `<div class="wz-in">${destPickerHTML(W)}
      <input id="wz-dest" list="dest-list" placeholder="${t("Atau taip destinasi, cth. Hanoi")}" value="${esc(W.dest)}" autocomplete="off">${destDatalist()}${nav("dest")}</div>`;
    if (k === "date") return `<div class="wz-in">${calHTML(W)}<p class="wz-hint" id="wz-dhint">${W.start && W.end ? `<b>${nightsText(W.start, W.end)}</b> · ${shortDate(W.start)} → ${shortDate(W.end)}` : W.start ? t("Sekarang tekan tarikh balik.") : t("Tekan tarikh pergi.")}</p>
      ${W.start ? `<div style="text-align:center"><button type="button" class="btn ghost sm" data-clear="date">${t("Pilih semula tarikh")}</button></div>` : ""}${nav("date", !!(W.start && W.end))}</div>`;
    if (k === "pax") return `<div class="wz-in"><div class="stepper"><span><b>${t("Dewasa")}</b><small>${t("12 tahun ke atas")}</small></span><div><button type="button" data-pax="adults:-1" aria-label="${t("Kurang")}">−</button><output>${W.adults}</output><button type="button" data-pax="adults:1" aria-label="${t("Tambah")}">+</button></div></div>
      <div class="stepper"><span><b>${t("Kanak-kanak")}</b><small>${t("Bawah 12 tahun")}</small></span><div><button type="button" data-pax="kids:-1" aria-label="${t("Kurang")}">−</button><output>${W.kids}</output><button type="button" data-pax="kids:1" aria-label="${t("Tambah")}">+</button></div></div>${nav("pax")}</div>`;
    if (k === "style") return `<div class="wz-in"><div class="chipset">${AI_STYLES.map(s => `<button type="button" class="pill${W.styles.includes(s) ? " on" : ""}" data-style="${esc(s)}" aria-pressed="${W.styles.includes(s)}">${W.styles.includes(s) ? "✓ " : ""}${esc(t(s))}</button>`).join("")}</div>
      <p class="wz-hint">${W.styles.length ? t("{n} dipilih", { n: W.styles.length }) : t("Pilih satu atau lebih.")}</p>${nav("style", W.styles.length > 0)}</div>`;
    if (k === "budget") return `<div class="wz-in"><div class="optlist">${AI_BUDGET.map(([l, d]) => `<button type="button" class="opt${W.budgetLevel === l ? " on" : ""}" data-blevel="${l}"><b>${W.budgetLevel === l ? "✓ " : ""}${t(l)}</b><small>${t(d)}</small></button>`).join("")}</div>
      <input id="wz-bud" type="number" min="0" inputmode="numeric" placeholder="${t("Jumlah bajet RM (pilihan)")}" value="${W.budget || ""}">${nav("budget", !!(W.budgetLevel || W.budget))}</div>`;
    if (k === "extra") return `<div class="wz-in"><div class="chipset">${["Kurang berjalan", "Suka pantai", "Tempat bergambar", "Membeli-belah", "Makanan tempatan", "Muzium & sejarah", "Taman tema"].map(s => `<button type="button" class="pill${W.interests.includes(t(s)) ? " on" : ""}" data-int="${esc(t(s))}">${esc(t(s))}</button>`).join("")}</div>
      <textarea id="wz-int" rows="2" maxlength="400" placeholder="${t("Tulis apa-apa lagi, cth. ada warga emas, nak hotel ada dapur")}">${esc(W.interests)}</textarea>
      <label class="chk"><input type="checkbox" id="wz-halal" ${W.halal ? "checked" : ""}>${t("Utamakan makanan halal & masa solat")}</label>${nav("extra")}</div>`;
    return "";
  }
  function summaryHTML() {
    const c = COUNTRIES[W.cc];
    return `${bot(W.name ? t("Baik {n}! Ini yang saya akan rancang untuk anda:", { n: nm() }) : t("Baik! Ini yang saya akan rancang:"))}<div class="wz-sum">
      <div><span>${t("Destinasi")}</span><b>${esc(W.dest)}${c && !W.dest.includes(c.n) ? ` <small>· ${esc(c.n)}</small>` : ""}</b></div>
      <div><span>${t("Tarikh")}</span><b>${shortDate(W.start)} → ${shortDate(W.end)}</b><small>${nightsText(W.start, W.end)}</small></div>
      <div><span>${t("Ahli")}</span><b>${QK("pax").a()}</b></div><div><span>${t("Jenis trip")}</span><b>${esc(styleText())}</b></div>
      <div><span>${t("Bajet")}</span><b>${esc(QK("budget").a())}</b></div><div><span>${t("Permintaan")}</span><b>${esc(QK("extra").a())}</b></div></div>
      ${aiNotice("plan")}
      ${R.ai?.left_today != null && aiReady("plan") ? `<p class="small muted" style="margin:8px 0 0">${t("Baki AI hari ini: {n}", { n: R.ai.left_today })}${!R.user ? " · " + t("log masuk untuk had lebih tinggi") : ""}</p>` : ""}
      <p class="err small" id="wz-err" style="color:var(--danger);margin:8px 0 0" role="alert"></p>
      <button type="button" class="btn primary wz-go" data-go ${aiReady("plan") && !W.busy ? "" : "disabled"}>${W.busy ? `<span class="spinner"></span> ${t("AI sedang merancang… (15–40 saat)")}` : `<span class="spark">✦</span> ${t("Rancang sekarang")}`}</button>
      ${W.busy ? "" : nav(null)}`;
  }
  /* ---- draf: hasil AI boleh diedit sebelum disimpan ---- */
  const curOf = () => COUNTRIES[W.cc]?.cur || "MYR";
  const money = (a, c) => (+a || 0) ? fmtCur(+a, c || curOf()) : `<span class="free">${t("Percuma")}</span>`;
  function editRow(kind, di, ii, o) {
    const id = `${kind}:${di}:${ii}`, ed = W.editing === id;
    const title = kind === "stay" ? o.name : o.title, amt = kind === "stay" ? o.price_per_night : o.amount;
    if (ed) return `<div class="dr edit" data-row="${id}">
      ${kind === "item" ? `<input class="dr-time" type="time" value="${esc(o.time)}" aria-label="${t("Masa")}">` : ""}
      <input class="dr-title" value="${esc(title)}" aria-label="${t("Nama")}">
      ${kind === "item" ? `<input class="dr-place" value="${esc(o.place)}" placeholder="${t("Tempat")}" aria-label="${t("Tempat")}">` : ""}
      <div class="dr-amt"><input type="number" min="0" step="any" value="${+amt || 0}" aria-label="${t("Harga")}"><span>${esc(o.currency || curOf())}${kind === "stay" ? " / " + t("malam") : ""}</span>${kind === "stay" ? `<input class="dr-n" type="number" min="1" value="${o.nights}" aria-label="${t("Malam")}"><span>${t("malam")}</span>` : ""}</div>
      <div class="dr-btns"><button type="button" class="btn sm primary" data-save="${id}">${t("Simpan")}</button><button type="button" class="btn sm ghost" data-cancel>${t("Batal")}</button></div></div>`;
    return `<div class="dr" data-row="${id}">${kind === "item" ? `<span class="dr-t num">${esc(o.time || "—")}</span>` : ""}<span class="dr-m"><b>${esc(title)}</b>${kind === "item" && o.place ? `<small>${esc(o.place)}</small>` : kind === "stay" ? `<small>${o.nights} ${t("malam")}</small>` : ""}</span>
      <span class="dr-p num">${money(amt, o.currency)}</span><button type="button" class="ib" data-edit-row="${id}" aria-label="${t("Ubah")}">✎</button><button type="button" class="ib del" data-del-row="${id}" aria-label="${t("Buang")}">✕</button></div>`;
  }
  function draftHTML() {
    const p = W.plan, tr = planToTrip(p, W.meta, W.cc), tt = C.totals(tr);
    return `${bot((W.name ? t("Siap, {n}!", { n: nm() }) + " " : t("Siap!") + " ") + t("Ini draf trip anda. Semak dan ubah apa yang perlu sebelum simpan. Tekan ✎ untuk ubah, ✕ untuk buang."))}
      <div class="draft">
        <div class="draft-h"><div><span class="eyebrow">${t("Draf")}</span><input class="draft-name" id="dr-name" value="${esc(p.name)}" aria-label="${t("Nama trip")}"></div><div class="draft-tot"><small>${t("Anggaran")}</small><b class="num">${RM(tt.total)}</b><small>${RM(tt.total / C.pax(tr))} ${t("seorang")}</small></div></div>
        ${p.stays?.length ? `<h4 class="eyebrow">${t("Penginapan")}</h4>${p.stays.map((s, i) => editRow("stay", 0, i, s)).join("")}` : ""}
        ${p.fixed?.length ? `<h4 class="eyebrow">${t("Kos besar")}</h4>${p.fixed.map((f, i) => editRow("fixed", 0, i, f)).join("")}` : ""}
        ${(p.days || []).map((d, di) => `<details class="dday" ${di < 2 ? "open" : ""}><summary><span class="dnum">${di + 1}</span><span>${esc(d.title)}<small>${C.fmtDate(new Date(parseD(W.start).getTime() + di * DAY_MS), false)} · ${d.items.length} ${t("aktiviti")}</small></span></summary>
          ${d.items.map((x, ii) => editRow("item", di, ii, x)).join("") || `<p class="small muted">${t("Tiada aktiviti.")}</p>`}
          <button type="button" class="btn sm ghost" data-add-item="${di}">+ ${t("Aktiviti")}</button></details>`).join("")}
        ${p.notes ? `<p class="small" style="margin:10px 0 0"><b>${t("Nota")}:</b> ${esc(p.notes)}</p>` : ""}
      </div>
      <p class="err small" id="wz-err" style="color:var(--danger);margin:8px 0 0" role="alert"></p>
      <button type="button" class="btn primary wz-go" data-save-trip>✓ ${t("Simpan trip ini")}</button>
      <div class="wz-nav"><button type="button" class="btn ghost sm" data-back>← ${t("Ubah jawapan")}</button><button type="button" class="btn sm" data-regen ${aiReady("plan") ? "" : "disabled"}>↻ ${t("Jana semula")}</button></div>`;
  }
  function render() {
    let h = "";
    const upto = Math.min(W.step, Q.length);
    for (let i = 0; i < Q.length; i++) {
      if (i < upto) { h += `${bot(Q[i].q())}<button type="button" class="bub me" data-edit="${i}" title="${t("Tekan untuk ubah")}"><p>${esc(Q[i].a())}</p><span class="ed">${t("Ubah")}</span></button>`; const rr = Q[i].r?.(); if (rr) h += bot(rr); }
      else if (i === W.step) { h += bot(Q[i].q()) + inputFor(Q[i].k); break; }
    }
    if (W.step === SUM) h += summaryHTML();
    if (W.step === DRAFT && W.plan) h += draftHTML();
    host.innerHTML = `<div class="wz">${h}</div>`; showTab(host);
    bind();
    const last = host.querySelector(".wz > :last-child"); last?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const inp = host.querySelector("#wz-dest"); if (inp && !W.dest) setTimeout(() => inp.focus(), 60);
  }
  const advance = () => { W.step++; render(); };
  const back = () => { W.editing = null; W.step = Math.max(0, W.step === DRAFT ? SUM : W.step - 1); render(); };
  const rowOf = id => { const [k, di, ii] = id.split(":"); return k === "item" ? [W.plan.days[+di].items, +ii] : k === "stay" ? [W.plan.stays, +ii] : [W.plan.fixed, +ii]; };
  function bind() {
    host.querySelectorAll("[data-back]").forEach(b => b.onclick = back);
    host.querySelectorAll("[data-edit]").forEach(b => b.onclick = () => { W.step = +b.dataset.edit; render(); });
    host.querySelectorAll("[data-region]").forEach(b => b.onclick = () => { W.region = b.dataset.region; const v = host.querySelector("#wz-dest")?.value; render(); const inp = host.querySelector("#wz-dest"); if (inp && v != null) inp.value = v; });
    host.querySelectorAll("[data-dpick]").forEach(b => b.onclick = () => { const d = pickedDest(b.dataset.dpick); W.dest = destFull(d); W.cc = d[1]; if (d[2] && !W.styles.includes(d[2])) W.styles.push(d[2]); advance(); });
    const ni = host.querySelector("#wz-name"); if (ni) { setTimeout(() => ni.focus(), 60); ni.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); host.querySelector('[data-next="name"]').click(); } }); }
    const di = host.querySelector("#wz-dest");
    if (di) di.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); host.querySelector('[data-next="dest"]').click(); } });
    host.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => { W.view = new Date(W.view.getFullYear(), W.view.getMonth() + +b.dataset.nav, 1); render(); });
    host.querySelectorAll(".cal-g [data-d]").forEach(b => b.onclick = () => { const k = b.dataset.d; if (!W.start || W.end || k < W.start) { W.start = k; W.end = ""; } else W.end = k; render(); });
    host.querySelector('[data-clear="date"]')?.addEventListener("click", () => { W.start = W.end = ""; render(); });
    host.querySelectorAll("[data-pax]").forEach(b => b.onclick = () => { const [k, d] = b.dataset.pax.split(":"); W[k] = Math.max(k === "adults" ? 1 : 0, Math.min(30, W[k] + +d)); render(); });
    host.querySelectorAll("[data-style]").forEach(b => b.onclick = () => { const s = b.dataset.style, i = W.styles.indexOf(s); if (i >= 0) W.styles.splice(i, 1); else W.styles.push(s); render(); });
    host.querySelectorAll("[data-blevel]").forEach(b => b.onclick = () => { W.budgetLevel = W.budgetLevel === b.dataset.blevel ? "" : b.dataset.blevel; W.budget = +(host.querySelector("#wz-bud")?.value || 0); render(); });
    const bi = host.querySelector("#wz-bud"); if (bi) bi.addEventListener("input", () => { W.budget = +bi.value || 0; host.querySelector('[data-next="budget"]').disabled = !(W.budgetLevel || W.budget); });
    host.querySelectorAll("[data-int]").forEach(b => b.onclick = () => { const ta = host.querySelector("#wz-int"), v = b.dataset.int; const parts = ta.value.split(/,\s*/).filter(Boolean); const i = parts.indexOf(v); if (i >= 0) parts.splice(i, 1); else parts.push(v); ta.value = parts.join(", "); b.classList.toggle("on", i < 0); });
    host.querySelectorAll("[data-next]").forEach(b => b.onclick = async () => {
      const k = b.dataset.next;
      if (k === "name") { const v = host.querySelector("#wz-name").value.trim().replace(/\s+/g, " "); if (!v) { host.querySelector("#wz-name").focus(); return; } W.name = v.split(" ")[0]; S.prefs = S.prefs || {}; S.prefs.me = v; persist(); }
      if (k === "dest") {
        const v = host.querySelector("#wz-dest").value.trim(); if (!v) { host.querySelector("#wz-dest").focus(); return; }
        if (v !== W.dest) { W.dest = v; W.cc = ""; const hit = findDest(v); if (hit) { W.dest = destFull(hit); W.cc = hit[1]; if (hit[2] && !W.styles.includes(hit[2])) W.styles.push(hit[2]); } }
        if (/umrah|makkah|mekah|madinah/i.test(v)) { W.cc = "SA"; if (!W.styles.includes("Umrah / ibadah")) W.styles.push("Umrah / ibadah"); }
        if (!W.cc) { b.disabled = true; try { const g = await A.geocodeCity(W.dest); if (g && COUNTRIES[g.cc]) W.cc = g.cc; } catch (e) {} b.disabled = false; }
      }
      if (k === "budget") { W.budget = +(host.querySelector("#wz-bud").value || 0); if (!W.budgetLevel) W.budgetLevel = "Sederhana"; }
      if (k === "extra") { W.interests = host.querySelector("#wz-int").value.trim(); W.halal = host.querySelector("#wz-halal").checked; }
      advance();
    });
    host.querySelector("[data-go]")?.addEventListener("click", go);
    host.querySelector("[data-regen]")?.addEventListener("click", go);
    // draf
    const nm = host.querySelector("#dr-name"); if (nm) nm.addEventListener("input", () => { W.plan.name = nm.value; });
    host.querySelectorAll("[data-edit-row]").forEach(b => b.onclick = () => { W.editing = b.dataset.editRow; render(); host.querySelector(".dr.edit .dr-title")?.focus(); });
    host.querySelectorAll("[data-cancel]").forEach(b => b.onclick = () => { W.editing = null; render(); });
    host.querySelectorAll("[data-del-row]").forEach(b => b.onclick = () => { const [arr, i] = rowOf(b.dataset.delRow); arr.splice(i, 1); W.editing = null; render(); });
    host.querySelectorAll("[data-save]").forEach(b => b.onclick = () => {
      const id = b.dataset.save, row = host.querySelector(`.dr.edit[data-row="${id}"]`), [arr, i] = rowOf(id), o = arr[i], kind = id.split(":")[0];
      const v = s => row.querySelector(s)?.value;
      if (kind === "stay") { o.name = v(".dr-title") || o.name; o.price_per_night = +v(".dr-amt input") || 0; o.nights = Math.max(1, +v(".dr-n") || o.nights); }
      else { o.title = v(".dr-title") || o.title; o.amount = +v(".dr-amt input") || 0; if (kind === "item") { o.time = v(".dr-time") || ""; o.place = v(".dr-place") || ""; arr.sort((a, b) => (a.time || "99").localeCompare(b.time || "99")); } }
      W.editing = null; render();
    });
    host.querySelectorAll("[data-add-item]").forEach(b => b.onclick = () => { const d = W.plan.days[+b.dataset.addItem]; d.items.push({ time: "", title: t("Aktiviti baru"), place: "", cat: "ticket", amount: 0, currency: curOf(), per: "pax", book_early: false, hours: "", note: "" }); W.editing = `item:${b.dataset.addItem}:${d.items.length - 1}`; render(); host.querySelector(".dr.edit .dr-title")?.select(); });
    host.querySelector("[data-save-trip]")?.addEventListener("click", saveTrip);
  }
  async function go() {
    if (W.busy) return;
    if (!aiReady("plan")) { const e = host.querySelector("#wz-err"); if (e) e.textContent = R.ai?.reason || t("Ciri AI belum tersedia."); return; }
    W.busy = true; W.step = SUM; render();
    const cur = curOf(), days = Math.round((parseD(W.end) - parseD(W.start)) / DAY_MS) + 1;
    try {
      const r = await A.api("ai_plan", { dest: W.dest, start: W.start, end: W.end, days, adults: W.adults, kids: W.kids, cur, style: W.styles.join(", "), budget_level: W.budgetLevel, budget: W.budget, interests: W.interests, halal: W.halal, from: "Kuala Lumpur" });
      W.plan = r.plan; W.meta = Object.assign({}, r.meta, { start: W.start, style: W.styles.join(", ") }); W.busy = false; W.step = DRAFT; W.editing = null; refreshAI(); render();
    } catch (e) { W.busy = false; render(); const el = host.querySelector("#wz-err"); if (el) el.textContent = e.offline ? t("Tiada sambungan internet.") : e.message; refreshAI(); }
  }
  function saveTrip() {
    const tr = planToTrip(W.plan, W.meta, W.cc || "");
    S.trips.push(tr); S.cur = tr.id; S.tab = "plan"; R.dayIdx = 0; touch(tr);
    setTimeout(() => { ensureGeo(tr); if (curOf() !== "MYR") updateRate(true); }, 50);
    sheetForm.close(); renderAll(); toast(t("Trip disimpan. Semua masih boleh diubah: tekan mana-mana aktiviti, atau guna Tanya AI."));
  }
  render();
}
const renderAll = () => render();

function newTrip(mode) {
  mode = mode || (aiVisible() ? "ai" : "tpl");
  const cOpts = countryOpts("", true);
  const body = `<div class="seg ntseg" id="nt-mode" data-val="${mode}">${[["ai", "✦ " + t("Rancang dengan AI")], ["tpl", t("Template")], ["blank", t("Trip kosong")], ["xl", t("Trip lama / Excel")]].map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${v === mode}">${l}</button>`).join("")}</div>
    <div id="nt-ai" ${mode === "ai" ? "" : "hidden"}></div>
    <div id="nt-tpl" ${mode === "tpl" ? "" : "hidden"}><div class="tpl" style="margin-top:14px">${TEMPLATES.map(p => `<button type="button" data-tpl="${p.key}"><b>${esc(t(p.name))}</b><span>${esc(t(p.desc))}</span></button>`).join("")}</div></div>
    <div id="nt-blank" ${mode === "blank" ? "" : "hidden"}>
      <div class="form pair" style="margin-top:14px">
        <div class="f full">${t("Pilih destinasi")}<div id="n-pick"></div></div>
        <label class="f full">${t("Destinasi")}<input id="n-dest" list="dest-list" placeholder="${t("cth. Seoul, Korea")}" autocomplete="off">${destDatalist()}</label>
        <label class="f">${t("Negara")}<select id="n-country">${cOpts}</select></label>
        <label class="f">${t("Bajet (RM)")}<input id="n-bud" type="number" min="0" placeholder="${t("pilihan")}"></label>
        <div class="f full">${t("Tarikh pergi & balik")}<div id="n-cal"></div></div>
        <label class="f">${t("Dewasa")}<input id="n-ad" type="number" min="1" value="2"></label>
        <label class="f">${t("Kanak-kanak")}<input id="n-kid" type="number" min="0" value="0"></label>
      </div>
      <p class="err small" id="n-err" style="color:var(--danger);margin:10px 0 0" role="alert"></p>
    </div>
    <div id="nt-xl" ${mode === "xl" ? "" : "hidden"}>
      <p class="small muted" style="margin:14px 0 0">${t("Ada itinerari lama dalam Excel? Masukkan di sini sebagai trip baru supaya senang dirujuk. Tarikh lepas pun boleh.")}</p>
      <label class="f full" style="margin-top:10px">${t("Nama trip (pilihan)")}<input id="x-name" placeholder="${t("cth. Jepun Disember 2025")}"></label>
      <div class="xlpick" id="x-drop"><b>${t("Pilih fail Excel, CSV atau PDF")}</b><span class="small muted">${t("Atau seret fail ke sini")}</span><button type="button" class="btn primary" id="x-pick">${svg(I.list)}${t("Pilih fail")}</button></div>
      <div class="xlhelp">${t("Lajur yang dikenal pasti")}: <code>${t("Tarikh")}</code> ${t("atau")} <code>${t("Hari")}</code>, <code>${t("Masa")}</code>, <code>${t("Aktiviti")}</code>, <code>${t("Tempat")}</code>, <code>${t("Kos")}</code>, <code>${t("Nota")}</code>. ${t("Satu baris satu aktiviti.")} <a href="#" id="x-tpl">${t("Muat turun contoh templat")}</a></div>
    </div>`;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const B = { region: "pop", dest: "", start: "", end: "", view: new Date(today.getFullYear(), today.getMonth(), 1), allowPast: true, maxDays: 60 };
  const f = sheet(t("Trip baru"), body, async f => {
    if (v$(f, "#nt-mode").dataset.val !== "blank") return false;
    const err = v$(f, "#n-err"); err.textContent = "";
    const dest = v$(f, "#n-dest").value.trim(); if (!dest) { err.textContent = t("Sila isi destinasi."); v$(f, "#n-dest").focus(); return false; }
    if (!B.start || !B.end) { err.textContent = t("Pilih tarikh pergi dan balik pada kalendar."); return false; }
    const cc = v$(f, "#n-country").value, cur = COUNTRIES[cc]?.cur || "MYR";
    const days = Math.round((parseD(B.end) - parseD(B.start)) / DAY_MS) + 1;
    const tr = C.blankTrip({ dest, country: cc, cur, start: B.start, days, adults: Math.max(1, +v$(f, "#n-ad").value || 1), kids: Math.max(0, +v$(f, "#n-kid").value || 0), budget: +v$(f, "#n-bud").value || 0 });
    S.trips.push(tr); S.cur = tr.id; S.tab = "summary"; setTimeout(() => { ensureGeo(tr); if (cur !== "MYR") updateRate(true); }, 50);
  }, null, t("Cipta trip"));
  const sub = f.querySelector('button[type="submit"]'), modeSeg = v$(f, "#nt-mode");
  let wizStarted = false;
  const apply = m => {
    ["ai", "tpl", "blank", "xl"].forEach(k => v$(f, "#nt-" + k).hidden = k !== m);
    sub.hidden = m !== "blank";
    if (m === "ai" && !wizStarted) { wizStarted = true; aiWizard(v$(f, "#nt-ai"), f); }
  };
  modeSeg.addEventListener("click", () => setTimeout(() => apply(modeSeg.dataset.val)));
  // kalendar untuk trip kosong
  const calBox = v$(f, "#n-cal");
  const drawCal = () => {
    calBox.innerHTML = calHTML(B) + `<p class="wz-hint">${B.start && B.end ? `<b>${nightsText(B.start, B.end)}</b> · ${shortDate(B.start)} → ${shortDate(B.end)}` : B.start ? t("Sekarang tekan tarikh balik.") : t("Tekan tarikh pergi.")}</p>
      <div class="calquick"><label>${t("Atau taip tarikh pergi")}<input type="date" id="n-s" value="${B.start}"></label><label>${t("Tarikh balik")}<input type="date" id="n-e" value="${B.end}"></label></div>`;
    calBox.querySelectorAll("[data-nav]").forEach(b => b.onclick = () => { B.view = new Date(B.view.getFullYear(), B.view.getMonth() + +b.dataset.nav, 1); drawCal(); });
    const ys = calBox.querySelector(".cal-y"); if (ys) ys.onchange = () => { B.view = new Date(+ys.value, B.view.getMonth(), 1); drawCal(); };
    const qs = calBox.querySelector("#n-s"), qe = calBox.querySelector("#n-e");
    qs.onchange = () => { B.start = qs.value; if (B.end && B.end < B.start) B.end = ""; if (B.start) B.view = new Date(parseD(B.start).getFullYear(), parseD(B.start).getMonth(), 1); drawCal(); };
    qe.onchange = () => { if (!B.start || qe.value >= B.start) B.end = qe.value; drawCal(); };
    calBox.querySelectorAll("[data-d]").forEach(b => b.onclick = () => { const k = b.dataset.d; if (!B.start || B.end || k < B.start) { B.start = k; B.end = ""; } else B.end = k; drawCal(); });
  };
  drawCal();
  apply(mode);
  const dest = v$(f, "#n-dest"), cs = v$(f, "#n-country");
  const pickBox = v$(f, "#n-pick");
  const drawPick = () => {
    pickBox.innerHTML = destPickerHTML(B); showTab(pickBox);
    pickBox.querySelectorAll("[data-region]").forEach(b => b.onclick = () => { B.region = b.dataset.region; drawPick(); });
    pickBox.querySelectorAll("[data-dpick]").forEach(b => b.onclick = () => { const d = pickedDest(b.dataset.dpick); B.dest = dest.value = destFull(d); cs.value = d[1]; drawPick(); });
  };
  drawPick();
  dest.addEventListener("change", async () => { B.dest = dest.value; const hit = findDest(dest.value); if (hit) { dest.value = B.dest = destFull(hit); cs.value = hit[1]; drawPick(); return; } try { const g = await A.geocodeCity(dest.value); if (g && COUNTRIES[g.cc]) cs.value = g.cc; } catch (e) {} });
  const xlGo = file => {
    if (!/\.(xlsx|xls|csv|ods|pdf|txt)$/i.test(file.name)) { toast(t("Pilih fail Excel, CSV atau PDF.")); return; }
    const nm = v$(f, "#x-name").value.trim() || file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim();
    const tr = C.blankTrip({ name: nm, dest: nm, days: 1 }); tr.fresh = true; tr.days[0].title = t("Hari") + " 1";
    S.trips.push(tr); S.cur = tr.id; S.tab = "plan"; R.dayIdx = 0; f.close(); touch(tr); render();
    importFile(file);
  };
  v$(f, "#x-pick").onclick = () => pickFile(".xlsx,.xls,.csv,.ods,.pdf,.txt", xlGo);
  const xd = v$(f, "#x-drop");
  xd.addEventListener("dragover", e => { e.preventDefault(); xd.classList.add("over"); }); xd.addEventListener("dragleave", () => xd.classList.remove("over"));
  xd.addEventListener("drop", e => { e.preventDefault(); xd.classList.remove("over"); const fl = e.dataTransfer.files[0]; if (fl) xlGo(fl); });
  v$(f, "#x-tpl").onclick = e => { e.preventDefault();
    const rows = [["Tarikh", "Masa", "Aktiviti", "Tempat", "Kos", "Nota"], ["2025-12-14", "09:00", "Tiba di lapangan terbang", "Narita", "0", ""], ["2025-12-14", "14:00", "Daftar masuk hotel", "Asakusa", "450", "2 malam"], ["2025-12-15", "08:30", "Tokyo Skytree", "Sumida", "120", "Tiket online"]];
    const csv = "\ufeff" + rows.map(r => r.map(c => /[",\n]/.test(c) ? `"${c.replace(/"/g, '""')}"` : c).join(",")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "templat-itinerari-jalanbersama.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  f.querySelectorAll("[data-tpl]").forEach(b => b.onclick = () => { const tr = C.fromTemplate(b.dataset.tpl); S.trips.push(tr); S.cur = tr.id; S.tab = "summary"; f.close(); touch(tr); tr.example = true; persist(); render(); toast(t("Template dimuatkan. Ubah harga ikut trip anda.")); });
}
/* ---------- Pembantu AI: guna AI untuk apa jua dalam trip ---------- */
const AI_TIPS = {
  summary: ["Ringkaskan trip ini untuk saya", "Semak sama ada bajet cukup", "Apa yang saya terlupa untuk trip ini?"],
  plan: ["Tambah makan malam halal setiap hari", "Susun semula hari 2 supaya tak berulang-alik", "Cadangkan aktiviti sesuai untuk kanak-kanak", "Tambah satu hari bebas untuk membeli-belah"],
  flights: ["Bila saya patut bertolak ke lapangan terbang?", "Tambah pengangkutan dari lapangan terbang ke hotel"],
  tickets: ["Apa yang perlu ditempah awal?", "Tambah tiket masuk untuk tarikan utama"],
  group: ["Ali bayar teksi RM45, bahagi semua", "Siapa hutang siapa sekarang?", "Tambah ahli: Ali, Siti dan Abu"],
  costs: ["Macam mana nak jimatkan kos trip ini?", "Tambah insurans perjalanan dan eSIM"],
  prep: ["Buat senarai barang untuk dibawa", "Tambah dokumen yang perlu disediakan"],
  info: ["Apa adab dan petua penting di destinasi ini?", "Cadangkan masjid dan kedai makan halal"],
  map: ["Susun aktiviti ikut kawasan supaya dekat-dekat"], today: ["Apa aktiviti seterusnya hari ini?", "Cadangkan tempat makan berdekatan"], set: ["Tukar nama trip ini"]
};
function compactTrip(tr) {
  const tt = C.totals(tr), name = id => tr.members.find(m => m.id === id)?.name || "";
  return {
    name: tr.name, dest: tr.dest, country: tr.country, cur: tr.cur, rate_to_myr: tr.rate, start: tr.start, adults: tr.adults, kids: tr.kids, type: tr.type,
    budget_rm: tr.budget, daily_budget_rm: tr.dailyBudget, notes: tr.notes, members: tr.members.map(m => m.name),
    totals_rm: { total: Math.round(tt.total), per_person: Math.round(tt.total / C.pax(tr)), stays: Math.round(tt.stays), fixed: Math.round(tt.fixed), days: tt.days.map(Math.round), actual_spent: Math.round(tt.actual) },
    days: tr.days.map((d, i) => ({ day: i + 1, date: C.dayDateObj(tr, i) ? C.iso(C.dayDateObj(tr, i)) : "", title: d.title, items: d.items.map(x => ({ id: x.id, time: x.time, title: x.title, place: x.place, cat: x.cat, amount: x.amount, currency: x.cur, per: x.per, status: x.status, note: x.note })) })),
    stays: tr.stays.map(s => ({ id: s.id, name: s.name, place: s.place, nights: s.nights, price_per_night: s.amount, currency: s.cur, status: s.status })),
    fixed: tr.fixed.map(f => ({ id: f.id, title: f.title, cat: f.cat, amount: f.amount, currency: f.cur, per: f.per, status: f.status })),
    flights: (tr.flights || []).map(f => ({ no: f.no, from: f.from, to: f.to, depDate: f.depDate, depTime: f.depTime, arrTime: f.arrTime })),
    expenses: (tr.expenses || []).slice(-40).map(e => ({ title: e.title, amount: e.amount, currency: e.cur, type: e.type || "expense", paid_by: name(e.paidBy), split: (e.split || []).map(name), date: e.date })),
    settle: C.settle(C.balances(tr)).map(s => ({ from: name(s.from), to: name(s.to), rm: Math.round(s.amt * 100) / 100 })),
    checklist: { done: tr.checklist.filter(x => x.done).length, total: tr.checklist.length, open: tr.checklist.filter(x => !x.done).slice(0, 40).map(x => x.text) }
  };
}
function findItem(tr, id) { for (let i = 0; i < tr.days.length; i++) { const j = tr.days[i].items.findIndex(x => x.id === id); if (j >= 0) return { day: i, idx: j, x: tr.days[i].items[j] }; } return null; }
function memberByName(tr, n, create) {
  n = String(n || "").trim(); if (!n) return null;
  let m = tr.members.find(x => x.name.toLowerCase() === n.toLowerCase()) || tr.members.find(x => x.name.toLowerCase().startsWith(n.toLowerCase()));
  if (!m && create) { m = { id: uid(), name: n }; tr.members.push(m); }
  return m;
}
const CAT_OK = c => CATS[c] ? c : "";
function describeAction(tr, a) {
  const money = () => a.amount > 0 ? ` · ${fmtCur(a.amount, a.currency || tr.cur)}${a.per === "pax" ? " " + t("seorang") : ""}` : "";
  const it = a.id ? findItem(tr, a.id) : null;
  switch (a.type) {
    case "add_item": return `${t("Tambah")} “${a.title}” → ${t("Hari")} ${a.day}${a.time ? ", " + a.time : ""}${money()}`;
    case "update_item": return `${t("Ubah")} “${it?.x.title || a.id}”${a.title ? " → " + a.title : ""}${a.time ? ", " + a.time : ""}${a.amount >= 0 && a.amount !== -1 ? money() : ""}`;
    case "remove_item": return `${t("Buang")} “${it?.x.title || a.id}”`;
    case "move_item": return `${t("Pindah")} “${it?.x.title || a.id}” → ${t("Hari")} ${a.day}`;
    case "add_day": return `${t("Tambah hari")}: ${a.title}`;
    case "remove_day": return `${t("Buang")} ${t("Hari")} ${a.day}`;
    case "rename_day": return `${t("Hari")} ${a.day} → “${a.title}”`;
    case "add_stay": return `${t("Tambah penginapan")}: ${a.title}${a.nights ? ` · ${a.nights} ${t("malam")}` : ""}${money()}`;
    case "add_fixed": return `${t("Tambah kos besar")}: ${a.title}${money()}`;
    case "add_expense": return `${t("Rekod belanja")}: ${a.title} · ${fmtCur(a.amount, a.currency || tr.cur)}${a.paid_by ? " · " + t("dibayar oleh") + " " + a.paid_by : ""}${a.split?.length ? " · " + t("dibahagi") + " " + a.split.join(", ") : ""}`;
    case "add_member": return `${t("Tambah ahli")}: ${a.title}`;
    case "add_checklist": return `${t("Senarai semak")}: ${a.title}${a.note ? " (" + a.note + ")" : ""}`;
    case "set_notes": return `${t("Nota penting")}: ${a.note.slice(0, 80)}${a.note.length > 80 ? "…" : ""}`;
    case "set_budget": return `${t("Bajet")}: ${RM(a.amount)}`;
    case "rename_trip": return `${t("Nama trip")} → “${a.title}”`;
  }
  return a.type;
}
function applyActions(tr, acts) {
  let n = 0; const dayAt = d => tr.days[Math.max(0, Math.min(tr.days.length - 1, (d || 1) - 1))];
  for (const a of acts) {
    const cur = a.currency || tr.cur, per = a.per === "group" ? "group" : "pax";
    try {
      switch (a.type) {
        case "add_item": {
          while (a.day > tr.days.length && a.day <= tr.days.length + 1) tr.days.push({ id: uid(), title: t("Hari") + " " + (tr.days.length + 1), items: [] });
          insertByTime(dayAt(a.day).items, C.newItem({ time: a.time || "", title: a.title, place: a.place || "", cat: CAT_OK(a.cat) || "ticket", amount: Math.max(0, +a.amount || 0), cur, per, note: a.note || "" })); n++; break; }
        case "update_item": { const f = findItem(tr, a.id); if (!f) break; const x = f.x;
          if (a.title) x.title = a.title; if (a.time) x.time = a.time; if (a.place) { x.place = a.place; x.lat = x.lng = null; } if (CAT_OK(a.cat)) x.cat = a.cat; if (a.note) x.note = a.note;
          if (+a.amount >= 0 && a.amount !== -1) { x.amount = +a.amount; x.cur = cur; if (a.per) x.per = per; } n++; break; }
        case "remove_item": { const f = findItem(tr, a.id); if (f) { tr.days[f.day].items.splice(f.idx, 1); n++; } break; }
        case "move_item": { const f = findItem(tr, a.id); if (f && a.day >= 1 && a.day <= tr.days.length) { const [x] = tr.days[f.day].items.splice(f.idx, 1); insertByTime(tr.days[a.day - 1].items, x); n++; } break; }
        case "add_day": { const d = { id: uid(), title: a.title || t("Hari") + " " + (tr.days.length + 1), items: [] }; if (a.day >= 1 && a.day <= tr.days.length) tr.days.splice(a.day, 0, d); else tr.days.push(d); n++; break; }
        case "remove_day": if (a.day >= 1 && a.day <= tr.days.length && tr.days.length > 1) { tr.days.splice(a.day - 1, 1); n++; } break;
        case "rename_day": if (a.day >= 1 && a.day <= tr.days.length && a.title) { tr.days[a.day - 1].title = a.title; n++; } break;
        case "add_stay": tr.stays.push({ id: uid(), name: a.title, place: a.place || "", nights: Math.max(1, +a.nights || 1), amount: Math.max(0, +a.amount || 0), cur, station: false, note: a.note || "", status: "none", ref: "", link: "", lat: null, lng: null, pay: "card" }); n++; break;
        case "add_fixed": tr.fixed.push({ id: uid(), title: a.title, cat: CAT_OK(a.cat) && a.cat !== "stay" ? a.cat : "other", amount: Math.max(0, +a.amount || 0), cur, per, note: a.note || "", pay: "card", status: "none", ref: "", link: "", amountChild: "" }); n++; break;
        case "add_expense": {
          const payer = memberByName(tr, a.paid_by, true) || tr.members[0];
          const split = (a.split || []).map(s => memberByName(tr, s, true)?.id).filter(Boolean);
          tr.expenses.push({ id: uid(), title: a.title, amount: Math.max(0, +a.amount || 0), cur, pay: "cash", cat: CAT_OK(a.cat) || "other", paidBy: payer.id, split: split.length ? split : tr.members.map(m => m.id), date: /^\d{4}-\d{2}-\d{2}$/.test(a.date) ? a.date : C.iso(new Date()), note: a.note || "", created: Date.now() }); n++; break; }
        case "add_member": (a.title || "").split(/,|\bdan\b/).map(s => s.trim()).filter(Boolean).forEach(nm => { if (!memberByName(tr, nm)) { tr.members.push({ id: uid(), name: nm }); n++; } }); break;
        case "add_checklist": if (a.title && !tr.checklist.some(x => x.text === a.title)) { tr.checklist.push({ id: uid(), g: a.note || "Lain-lain", text: a.title, done: false }); n++; } break;
        case "set_notes": tr.notes = a.note || ""; n++; break;
        case "set_budget": if (+a.amount > 0) { tr.budget = +a.amount; n++; } break;
        case "rename_trip": if (a.title) { tr.name = a.title; n++; } break;
      }
    } catch (e) { /* abaikan tindakan yang rosak */ }
  }
  return n;
}
function openAssistant(seed) {
  const tr = T(); if (RO()) { toast(t("Trip ini baca sahaja.")); return; }
  R.chat = R.chat || {}; const log = R.chat[tr.id] = R.chat[tr.id] || [];
  const tips = AI_TIPS[S.tab || "summary"] || AI_TIPS.summary;
  const f = sheet("✦ " + t("Tanya AI"), `<div class="as-wrap"><div class="as-log" id="as-log"></div>
    <div class="as-tips" id="as-tips"><button type="button" class="pill ai" data-plan>✦ ${t("Rancang trip baru")}</button>${tips.map(x => `<button type="button" class="pill" data-tip="${esc(t(x))}">${esc(t(x))}</button>`).join("")}</div>
    ${aiNotice("assist")}
    <div class="as-in"><textarea id="as-q" rows="2" maxlength="800" placeholder="${t("Minta apa sahaja, cth. tambah makan malam halal hari 2 pukul 8")}"></textarea><button type="button" class="btn primary" id="as-send" aria-label="${t("Hantar")}">${svg('<path d="M4 12 20 4l-6 16-2.5-6.5z"/>')}</button></div>
    <p class="small muted" style="margin:6px 0 0">${t("AI hanya mencadangkan. Tiada perubahan sehingga anda tekan Terima.")}${R.ai?.left_today != null ? " " + t("Baki AI hari ini: {n}", { n: R.ai.left_today }) : ""}</p></div>`, null, null);
  const logEl = v$(f, "#as-log"), q = v$(f, "#as-q"), send = v$(f, "#as-send");
  // medan yang boleh diubah ikut jenis cadangan
  const EDF = { add_item: ["day", "time", "title", "place", "amount"], update_item: ["time", "title", "place", "amount"], move_item: ["day"], add_day: ["title"], rename_day: ["day", "title"],
    add_stay: ["title", "place", "nights", "amount"], add_fixed: ["title", "amount"], add_expense: ["title", "amount", "paid_by", "date"], add_member: ["title"], add_checklist: ["title"], set_notes: ["note"], set_budget: ["amount"], rename_trip: ["title"] };
  const LBL = { day: "Hari", time: "Masa", title: "Nama", place: "Tempat", amount: "Harga", nights: "Malam", paid_by: "Dibayar oleh", date: "Tarikh", note: "Nota" };
  const actOkLabel = m => { const n = m.actions.filter((_, j) => m.sel[j] !== false).length; return n === m.actions.length ? t("Terima") : t("Terima {n} dipilih", { n }); };
  const fieldHTML = (a, k) => { const typ = k === "day" || k === "nights" || k === "amount" ? "number" : k === "time" ? "time" : k === "date" ? "date" : "text";
    let v = a[k] ?? ""; if (k === "amount" && +v < 0) v = "";
    return `<label class="${k === "title" || k === "place" || k === "note" ? "w" : ""}">${t(LBL[k])}${k === "amount" ? ` (${esc(a.currency || tr.cur)})` : ""}<input data-f="${k}" type="${typ}" ${typ === "number" ? 'min="0" step="any"' : ""} value="${esc(v)}"></label>`; };
  function saveEdit(m) {
    const row = logEl.querySelector(`.act-form[data-af="${log.indexOf(m)}:${m.edit}"]`), a = m.actions[m.edit];
    if (row) row.querySelectorAll("[data-f]").forEach(inp => { const k = inp.dataset.f, v = inp.value.trim();
      if (k === "day" || k === "nights") { if (v) a[k] = Math.max(1, Math.round(+v)); }
      else if (k === "amount") a[k] = v === "" ? (a.type === "update_item" ? -1 : 0) : Math.max(0, +v);
      else a[k] = v; });
    m.edit = null;
  }
  function actsHTML(m, i) {
    m.sel = m.sel || [];
    const head = m.state === "done" ? t("Perubahan diterima") : m.state === "no" ? t("Perubahan diabaikan") : t("Cadangan perubahan") + ` <small class="muted">· ${t("tanda atau ubah dahulu")}</small>`;
    const li = (a, j) => {
      if (m.state) return m.sel[j] === false ? "" : `<li>${esc(describeAction(tr, a))}</li>`;
      const on = m.sel[j] !== false, ed = m.edit === j, fl = EDF[a.type];
      return `<li class="${on ? "" : "off"}"><label class="act"><input type="checkbox" data-sel="${i}:${j}" ${on ? "checked" : ""}><span>${esc(describeAction(tr, a))}</span></label>
        ${fl ? `<button type="button" class="act-ed" data-aed="${i}:${j}" ${ed ? "data-open=1" : ""}>${ed ? "✓ " + t("Siap") : "✎ " + t("Ubah")}</button>` : ""}
        ${ed ? `<div class="act-form" data-af="${i}:${j}">${fl.map(k => fieldHTML(a, k)).join("")}</div>` : ""}</li>`;
    };
    return `<div class="as-acts${m.state ? " " + m.state : ""}"><b>${head}</b><ul>${m.actions.map(li).join("")}</ul>
      ${m.state ? "" : `<div class="as-btns"><button type="button" class="btn sm primary" data-ok="${i}">${actOkLabel(m)}</button><button type="button" class="btn sm" data-no="${i}">${t("Abaikan")}</button></div>`}</div>`;
  }
  const draw = () => {
    logEl.innerHTML = log.length ? log.map((m, i) => m.role === "user" ? `<div class="bub me"><p>${esc(m.text)}</p></div>` :
      `<div class="bub bot"><span class="bav">✦</span><div><p>${esc(m.text)}</p>${m.actions?.length ? actsHTML(m, i) : ""}</div></div>`).join("")
      : `<div class="bub bot"><span class="bav">✦</span><p>${t("Saya boleh bantu apa sahaja untuk trip ini: tambah atau susun aktiviti, rekod belanja, semak bajet, buat senarai bawa, atau jawab soalan. Apa yang anda perlukan?")}</p></div>`;
    logEl.querySelectorAll("[data-ok]").forEach(b => b.onclick = () => {
      const m = log[+b.dataset.ok]; if (m.edit != null) saveEdit(m);
      const pick = m.actions.filter((_, j) => m.sel[j] !== false); if (!pick.length) { toast(t("Tiada cadangan ditanda.")); return; }
      const n = applyActions(T(), pick); m.state = "done"; touch(); render(); draw(); toast(t("{n} perubahan dibuat", { n }));
    });
    logEl.querySelectorAll("[data-sel]").forEach(c => c.onchange = () => { const [i, j] = c.dataset.sel.split(":").map(Number), m = log[i]; m.sel[j] = c.checked; c.closest("li").classList.toggle("off", !c.checked); const ok = logEl.querySelector(`[data-ok="${i}"]`); if (ok) ok.textContent = actOkLabel(m); });
    logEl.querySelectorAll("[data-aed]").forEach(b => b.onclick = () => { const [i, j] = b.dataset.aed.split(":").map(Number), m = log[i], was = m.edit; if (was != null) saveEdit(m); m.edit = was === j ? null : j; draw(); });
    logEl.querySelectorAll("[data-no]").forEach(b => b.onclick = () => { log[+b.dataset.no].state = "no"; draw(); });
    logEl.scrollTop = logEl.scrollHeight;
  };
  const ask = async text => {
    text = (text || "").trim(); if (!text) return;
    if (!aiReady("assist")) { toast(R.ai?.reason || t("Ciri AI belum tersedia.")); return; }
    log.push({ role: "user", text }); q.value = ""; draw();
    logEl.insertAdjacentHTML("beforeend", `<div class="bub bot" id="as-wait"><span class="bav">✦</span><p><span class="spinner"></span> ${t("Sedang berfikir…")}</p></div>`); logEl.scrollTop = logEl.scrollHeight;
    send.disabled = true;
    try {
      const hist = log.slice(-7, -1).map(m => ({ role: m.role, text: m.text + (m.actions?.length ? " [" + m.actions.length + " cadangan, " + (m.state === "done" ? "diterima" : m.state === "no" ? "diabaikan" : "belum dijawab") + "]" : "") }));
      const r = await A.api("ai_assist", { message: text, trip: compactTrip(T()), history: hist, halal: true });
      log.push({ role: "ai", text: r.reply || t("Baik."), actions: (r.actions || []).filter(a => a && a.type) });
    } catch (e) { log.push({ role: "ai", text: e.offline ? t("Tiada sambungan internet.") : e.message }); }
    send.disabled = false; refreshAI(); draw(); q.focus();
  };
  send.onclick = () => ask(q.value);
  q.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(q.value); } });
  f.querySelectorAll("[data-tip]").forEach(b => b.onclick = () => ask(b.dataset.tip));
  v$(f, "[data-plan]").onclick = () => { f.close(); newTrip("ai"); };
  draw(); if (seed) ask(seed); else setTimeout(() => q.focus(), 80);
}
const aiVisible = () => !R.shareView && (!!(R.ai?.available && (R.ai.features?.plan || R.ai.features?.assist) && (R.user || R.ai.guest)) || R.user?.role === "superadmin");
async function refreshAI() { try { R.ai = await A.api("ai_status"); } catch (e) { R.ai = null; } syncAIEntry(); }
function syncAIEntry() {
  const b = document.getElementById("aiBtn"); if (b) b.hidden = !aiVisible();
  if (!document.getElementById("sidenav")) return; renderTabs(); pageHead();
  if ((S.tab || "summary") === "summary") renderView();
}
async function aiExtract(file, existingDoc) {
  const tr = T();
  if (file.size > 10 * 1024 * 1024) { toast(t("Fail terlalu besar untuk AI (maksimum 10 MB).")); return; }
  const fd = new FormData(); fd.append("file", file);
  toast(t("AI sedang membaca {f}…", { f: file.name }));
  try {
    const { result } = await A.api("ai_extract", fd);
    const res = { kind: "ai", lines: [], aiSummary: result.summary || "", flights: result.flights || [], hotels: (result.hotels || []).filter(h => h.checkIn && h.checkOut), days: (result.days || []).map(d => Object.assign({ key: d.date || d.title }, d)) };
    refreshAI(); importReview(tr, file, res, existingDoc);
  } catch (e) { toast(e.offline ? t("Tiada sambungan internet.") : e.message); refreshAI(); }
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
    ${reg ? `<p class="small full muted" style="margin:0">${t("Dengan mendaftar, anda bersetuju dengan")} <a href="../terma.html" target="_blank" rel="noopener">${t("Terma Perkhidmatan")}</a> ${t("dan")} <a href="../privasi.html" target="_blank" rel="noopener">${t("Dasar Privasi")}</a>.</p>` : ""}
    <p class="small full muted" style="margin:0">${reg ? t("Sudah ada akaun?") : t("Belum ada akaun?")} <a href="#" data-swap>${reg ? t("Log masuk") : t("Daftar percuma")}</a></p></div>`;
  const f = sheet(reg ? t("Daftar akaun") : t("Log masuk"), body, async f => {
    const err = v$(f, "#a-err"); err.textContent = "";
    try {
      const r = await A.api(reg ? "register" : "login", { name: reg ? v$(f, "#a-name").value.trim() : undefined, email: v$(f, "#a-email").value.trim(), password: v$(f, "#a-pass").value });
      R.user = r.user; toast(reg ? t("Akaun dicipta. Selamat datang!") : t("Selamat kembali, {n}", { n: r.user.name || "" }));
      if (sessionStorage.getItem("jk.join")) { refreshAI(); setTimeout(doJoin, 10); return "norender"; }
      setTimeout(() => pullAll(true), 10); refreshAI(); render(); return "norender";
    } catch (e) { err.textContent = e.offline ? t("Tiada sambungan internet.") : e.message; return false; }
  }, null, reg ? t("Daftar") : t("Log masuk"));
  v$(f, "[data-swap]").onclick = e => { e.preventDefault(); f.close(); accountSheet(reg ? "login" : "register"); };
}

/* ================= kongsi teks & cetak ================= */
function waText() {
  const tr = T(), tt = C.totals(tr), L = [];
  L.push(`*${tr.name}*`); L.push(`${tr.from || ""} → ${tr.dest || ""} · ${tr.days.length}H${Math.max(0, tr.days.length - 1)}M · ${C.pax(tr)} ${t("orang")}`); L.push("");
  if (tr.flights?.length) { L.push(`*${t("Penerbangan")}*`); tr.flights.forEach(f => L.push(`✈ ${f.no} ${f.from}→${f.to} · ${f.depDate ? C.fmtDate(new Date(f.depDate + "T00:00:00"), false) : ""} ${f.depTime}${f.arrTime ? "–" + f.arrTime : ""}${f.pnr ? " · PNR " + f.pnr : ""}`)); L.push(""); }
  if (tr.notes) { L.push(`📌 ${tr.notes}`, ""); }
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
    ${tr.notes ? `<h2>${t("Nota penting")}</h2><p>${esc(tr.notes)}</p>` : ""}
    ${tr.flights?.length ? `<h2>${t("Penerbangan")}</h2><table>${tr.flights.map(f => `<tr><td>${esc(f.no)}</td><td>${esc(f.from)} → ${esc(f.to)}</td><td>${f.depDate ? C.fmtDate(new Date(f.depDate + "T00:00:00")) : ""} ${esc(f.depTime)}${f.arrTime ? "–" + esc(f.arrTime) : ""}</td><td>${f.pnr ? "PNR " + esc(f.pnr) : ""}${f.seat ? " · " + esc(f.seat) : ""}</td></tr>`).join("")}</table>` : ""}
    ${tr.stays.length ? `<h2>${t("Penginapan")}</h2><table>${tr.stays.map(s => `<tr><td>${esc(s.name)}<br><small>${esc(s.place || "")} ${s.ref ? "· " + esc(s.ref) : ""}</small></td><td>${s.nights} ${t("malam")}</td><td class="n">${RM(C.stayRM(tr, s))}</td></tr>`).join("")}</table>` : ""}
    ${tr.fixed.length ? `<h2>${t("Kos besar & tetap")}</h2><table>${tr.fixed.map(f => `<tr><td>${esc(f.title)}${f.ref ? " · " + esc(f.ref) : ""}</td><td class="n">${RM(C.lineRM(tr, f))}</td></tr>`).join("")}</table>` : ""}
    ${tr.days.map((d, i) => `<div class="day"><h2>${t("Hari")} ${i + 1}: ${esc(d.title)} — ${C.dayDate(tr, i)}</h2><table>${d.items.map(x => `<tr><td style="width:50px">${esc(x.time || "")}</td><td>${esc(x.title)}${x.place ? `<br><small>${esc(x.place)}</small>` : ""}${x.ref ? `<br><small>${t("Tempahan")}: ${esc(x.ref)}</small>` : ""}${x.note ? `<br><small>${esc(x.note)}</small>` : ""}</td><td class="n">${C.lineRM(tr, x) ? RM(C.lineRM(tr, x)) : "—"}</td></tr>`).join("")}<tr><td></td><td><b>${t("Kos hari")}</b></td><td class="n"><b>${RM(tt.days[i])}</b></td></tr></table></div>`).join("")}
    <p style="margin-top:16pt;color:#666;font-size:9pt">JalanBersama · jalanbersama.jagung.my</p>`;
  setTimeout(() => window.print(), 50);
}
let toastT; function toast(m) { clearTimeout(toastT); let el = document.querySelector(".toast"); if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); } el.textContent = m; toastT = setTimeout(() => el.remove(), 2600); }
function toastUndo(m, undo) { toast(m); const el = document.querySelector(".toast"); clearTimeout(toastT); const b = document.createElement("button"); b.type = "button"; b.className = "toast-undo"; b.textContent = t("Batal"); b.onclick = () => { clearTimeout(toastT); el.remove(); undo(); }; el.append(" ", b); toastT = setTimeout(() => el.remove(), 6000); }
const inSwitcher = () => !!document.querySelector("#sheetForm .triplist");

/* ================= menu, tema, bahasa ================= */
function applyTheme() { const th = S.prefs.theme; if (th === "dark" || th === "light") document.documentElement.setAttribute("data-theme", th); else document.documentElement.removeAttribute("data-theme"); }
function toggleMenu(force) {
  const pop = document.getElementById("menuPop"); R.menu = force ?? !R.menu; pop.hidden = !R.menu;
  if (R.menu) pop.innerHTML = `<button data-act="more-menu">${svg(I.list)}${t("Semua modul")}</button><hr><button data-act="lang">${svg(I.globe)}${S.prefs.lang === "en" ? "Bahasa Melayu" : "English"}</button>
    <button data-act="theme">${svg(I.moon)}${t("Tema")}: ${t({ light: "Terang", dark: "Gelap" }[S.prefs.theme] || "Ikut peranti")}</button>
    <button data-act="print">${svg(I.print)}${t("Cetak / simpan PDF")}</button><hr>
    <button data-act="install" ${R.installEvt ? "" : "hidden"}>${svg(I.plus)}${t("Pasang app di telefon")}</button>
    <button data-act="about">${svg(I.info)}${t("Tentang JalanBersama")}</button>`;
}

/* ================= events ================= */
document.addEventListener("click", e => {
  if (e.target.closest("[data-stop]")) { if (e.target.closest("[data-act]")?.dataset.stop === undefined) return; }
  if (R.menu && !e.target.closest(".menu")) toggleMenu(false);
  const tab = e.target.closest("[data-tab]"); if (tab) { e.preventDefault(); document.getElementById("layer").innerHTML = ""; S.tab = tab.dataset.tab; if (S.tab === "today") R.todayIdx = null; persist(); render(); scrollTo({ top: 0 }); return; }
  const a = e.target.closest("[data-act]"); if (!a) return;
  const act = a.dataset.act, tr = T(), di = +a.dataset.day;
  if (["day-title", "check", "toggle-done"].includes(act)) return;
  if (a.tagName === "A") { if (a.getAttribute("href") !== "#") return; e.preventDefault(); }
  if (a.closest(".sheet") && ["add-item", "add-exp", "import-doc", "upload-doc", "add-flight", "edit-notes"].includes(act)) document.getElementById("layer").innerHTML = "";
  const ro = RO();
  const H = {
    "edit-item": () => editItem(di, a.dataset.id), "add-item": () => editItem(di),
    "add-day": () => { tr.days.push({ id: uid(), title: t("Hari") + " " + (tr.days.length + 1), items: [] }); touch(); render(); },
    "day-up": () => { if (di > 0) { [tr.days[di - 1], tr.days[di]] = [tr.days[di], tr.days[di - 1]]; touch(); render(); } },
    "day-down": () => { if (di < tr.days.length - 1) { [tr.days[di + 1], tr.days[di]] = [tr.days[di], tr.days[di + 1]]; touch(); render(); } },
    "day-del": () => { if (a.dataset.armed) { tr.days.splice(di, 1); touch(); render(); toast(t("Hari dibuang")); } else { a.dataset.armed = 1; a.textContent = t("Tekan lagi untuk buang"); } },
    "sort-day": () => { tr.days[di].items.sort((x, y) => (x.time || "99").localeCompare(y.time || "99")); touch(); render(); },
    "dup-day": () => { const c = C.clone(tr.days[di]); c.id = uid(); c.title += " " + t("(salinan)"); c.items.forEach(x => x.id = uid()); tr.days.splice(di + 1, 0, c); touch(); render(); toast(t("Hari disalin")); },
    "plan-mode": () => { S.prefs.planMode = a.dataset.v; persist(); renderView(); },
    "goto-day": () => { R.dayIdx = di; renderView(); },
    "open-ref": () => { const ent = findEnt(tr, a.dataset.kind, a.dataset.id); const r = entDocs(ent)[+a.dataset.i]; if (r) openRef(r); },
    "attach-doc": () => uploadDocFlow(a.dataset.kind + ":" + a.dataset.id),
    "pick-trip": () => { document.getElementById("layer").innerHTML = ""; S.cur = a.dataset.id; R.todayIdx = null; R.dayIdx = null; persist(); render(); scrollTo({ top: 0 }); },
    "new-trip": () => { document.getElementById("layer").innerHTML = ""; newTrip(); },
    "open-day": () => { S.tab = "plan"; R.dayIdx = +a.dataset.day; persist(); render(); scrollTo({ top: 0 }); },
    "ai-plan": () => { document.getElementById("layer").innerHTML = ""; newTrip("ai"); },
    "ai-ask": () => { document.getElementById("layer").innerHTML = ""; openAssistant(); },
    "more-menu": () => { toggleMenu(false); moreMenu(); }, "edit-flight": () => editFlight(a.dataset.id), "add-flight": () => editFlight(), "edit-notes": () => editNotes(),
    "import-doc": () => pickFile(".pdf,.xlsx,.xls,.csv,.ods,.txt,image/*", f => importFile(f)), "upload-doc": () => uploadDocFlow(),
    "open-doc": () => openDoc(a.dataset.id, a.dataset.src),
    "del-doc": async () => { e.stopPropagation(); if (!a.dataset.armed) { a.dataset.armed = 1; a.textContent = t("Pasti?"); return; }
      if (a.dataset.src === "server") { try { await A.api("delfile", { id: a.dataset.id }); } catch (er) { toast(er.message); return; } }
      else { const d = await Dk.getDoc(a.dataset.id); if (d?.serverId && R.user) { try { await A.api("delfile", { id: d.serverId }); } catch (er) {} } await Dk.delDoc(a.dataset.id); }
      toast(t("Dipadam")); renderView(); },
    "reparse-doc": async () => { e.stopPropagation(); const d = await Dk.getDoc(a.dataset.id); if (d) importFile(new File([d.blob], d.name, { type: d.type }), d); },
    "mark-paid": () => { tr.expenses.push({ id: uid(), type: "transfer", title: t("Bayar balik"), amount: +a.dataset.amt, cur: "MYR", paidBy: a.dataset.from, split: [a.dataset.to], cat: "other", date: C.iso(new Date()), created: Date.now() }); touch(); render(); toast(t("Ditanda sudah bayar")); },
    "del-transfer": () => { if (!a.dataset.armed) { a.dataset.armed = 1; toast(t("Tekan sekali lagi untuk batalkan rekod bayaran ini")); return; } tr.expenses = tr.expenses.filter(x => x.id !== a.dataset.id); touch(); render(); },
    "edit-stay": () => editStay(a.dataset.id), "add-stay": () => editStay(), "edit-fixed": () => editFixed(a.dataset.id), "add-fixed": () => editFixed(),
    "edit-exp": () => editExp(a.dataset.id), "add-exp": () => { if (S.tab !== "group" && S.tab !== "today" && S.tab !== "summary") { S.tab = "group"; render(); } editExp(null, { title: a.dataset.title, cat: a.dataset.cat }); },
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
      try { await removeTrip(tr); } catch (er) { toast(er.message); return; } render(); toast(t("Trip dipadam")); },
    "arch-trip": () => { const x = S.trips.find(y => y.id === a.dataset.id); if (!x) return; setArchived([x], true); render(); tripSwitcher(); toastUndo(t("“{n}” diarkibkan", { n: x.name }), () => { setArchived([x], false); render(); tripSwitcher(); }); },
    "unarch-trip": () => { const x = S.trips.find(y => y.id === a.dataset.id); if (!x) return; setArchived([x], false); render(); if (inSwitcher()) tripSwitcher(true); toast(t("“{n}” dipulihkan", { n: x.name })); },
    "arch-ended": () => { const list = S.trips.filter(x => !x.archived && tripEnded(x)); setArchived(list, true); render(); tripSwitcher(true); toast(t("{n} trip diarkibkan", { n: list.length })); },
    "rm-trip": async () => { const x = S.trips.find(y => y.id === a.dataset.id); if (!x) return;
      if (!a.dataset.armed) { a.dataset.armed = 1; a.classList.add("armed"); a.innerHTML = t("Padam?"); setTimeout(() => { if (a.isConnected && a.dataset.armed) { delete a.dataset.armed; a.classList.remove("armed"); tripSwitcher(x.archived); } }, 4000); return; }
      const wasArch = x.archived; try { await removeTrip(x); } catch (er) { toast(er.message); return; } render(); tripSwitcher(wasArch); toast(t("Trip dipadam")); },
    "account": () => accountSheet(), "logout": async () => { try { await A.api("logout", {}); } catch (er) {} R.user = null; document.getElementById("layer").innerHTML = ""; S.trips = S.trips.filter(x => !x.server); if (!S.trips.length) S.trips.push(C.fromTemplate("tokyo")); S.cur = S.trips[0].id; persist(); render(); refreshAI(); toast(t("Anda telah log keluar")); },
    "sync-now": () => { pullAll(); toast(t("Menyegerak…")); },
    "share-on": async () => { try { const r = await A.api("share", { id: tr.id, on: true }); tr.server.share = r.token; persist(); renderView(); } catch (er) { toast(er.message); } },
    "share-off": async () => { try { await A.api("share", { id: tr.id, on: false }); tr.server.share = null; persist(); renderView(); toast(t("Pautan dimatikan")); } catch (er) { toast(er.message); } },
    "join-on": async () => { try { const r = await A.api("joinlink", { id: tr.id, on: true }); drawJoin(r.token); } catch (er) { toast(er.message); } },
    "join-off": async () => { try { await A.api("joinlink", { id: tr.id, on: false }); drawJoin(null); toast(t("Pautan edit dimatikan. Ahli sedia ada masih boleh edit.")); } catch (er) { toast(er.message); } },
    "copy-join": () => copy(document.getElementById("joinLink").value, t("Pautan disalin")),
    "kick": async () => { try { await A.api("kick", { id: tr.id, user_id: +a.dataset.uid }); loadMembers(); } catch (er) { toast(er.message); } },
    "uninvite": async () => { try { await A.api("uninvite", { id: tr.id, email: a.dataset.email }); loadMembers(); } catch (er) { toast(er.message); } },
    "del-file": async () => { e.preventDefault(); try { await A.api("delfile", { id: a.dataset.id }); loadFiles(); } catch (er) { toast(er.message); } },
    "fork-share": () => { const c = C.migrate(Object.assign(C.clone(stripLocal(R.shareView)), { id: uid() })); R.shareView = null; history.replaceState(null, "", location.pathname); S.trips.push(c); S.cur = c.id; S.tab = "plan"; touch(c); render(); toast(t("Trip disalin ke senarai anda")); },
    "exit-share": () => { R.shareView = null; history.replaceState(null, "", location.pathname); S.tab = "plan"; render(); },
    "lang": () => { S.prefs.lang = S.prefs.lang === "en" ? "ms" : "en"; C.setLang(S.prefs.lang); persist(); toggleMenu(false); render(); },
    "theme": () => { S.prefs.theme = { undefined: "dark", "": "dark", dark: "light", light: "" }[S.prefs.theme ?? ""]; applyTheme(); persist(); toggleMenu(true); },
    "install": async () => { toggleMenu(false); if (R.installEvt) { R.installEvt.prompt(); R.installEvt = null; } },
    "about": () => { toggleMenu(false); sheet(t("Tentang JalanBersama"), `<p>${t("Rancang trip DIY hari demi hari dan kira kos dalam RM. Percuma.")}</p><p class="small muted">${t("Data peta © OpenStreetMap. Cuaca: Open-Meteo. Waktu solat: Aladhan. Kadar tukaran: Frankfurter (ECB) / ExchangeRate-API. Semua harga dalam template ialah anggaran.")}</p><p class="small muted">${t("Pasang di telefon: buka menu pelayar dan pilih 'Tambah ke skrin utama'.")}</p><p class="small"><a href="../terma.html" target="_blank" rel="noopener">${t("Terma Perkhidmatan")}</a> · <a href="../privasi.html" target="_blank" rel="noopener">${t("Dasar Privasi")}</a> · <a href="../" target="_blank" rel="noopener">${t("Laman utama")}</a></p><p class="small muted">Taqwa Mission Ventures · support@jagung.my</p>`, null, null); }
  };
  const editActs = ["edit-item", "add-item", "add-day", "day-up", "day-down", "day-del", "sort-day", "dup-day", "edit-stay", "add-stay", "edit-fixed", "add-fixed", "edit-exp", "add-exp", "del-member", "del-check", "regen-check", "geo-all", "done-item", "import", "rate-auto", "edit-flight", "add-flight", "edit-notes", "import-doc", "upload-doc", "del-doc", "reparse-doc", "mark-paid", "del-transfer", "attach-doc"];
  if (ro && editActs.includes(act)) return;
  H[act]?.();
});
document.addEventListener("change", e => {
  const a = e.target.dataset.act; if (!a || RO()) return; const tr = T();
  if (a === "day-title") { tr.days[+e.target.dataset.day].title = e.target.value; touch(); renderSide(); }
  if (a === "check") { const x = tr.checklist.find(c => c.id === e.target.dataset.id); if (x) { x.done = e.target.checked; touch(); const acc = e.target.closest(".acc details"); if (acc) { e.target.parentElement.classList.toggle("done", x.done); const xs = tr.checklist.filter(c => c.g === x.g); acc.querySelector(".ac-n").textContent = xs.filter(c => c.done).length + "/" + xs.length; } else render(); } }
  if (a === "toggle-done") { const x = tr.days[+e.target.dataset.day].items.find(i => i.id === e.target.dataset.id); if (x) { x.done = e.target.checked; touch(); render(); } }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches(".item,.row")) e.target.click(); });
document.getElementById("tripBtn").onclick = () => tripSwitcher();
document.getElementById("newTripBtn").onclick = () => newTrip();
document.getElementById("aiBtn").onclick = () => openAssistant();
document.getElementById("acctBtn").onclick = () => accountSheet();
document.getElementById("menuBtn").onclick = e => { e.stopPropagation(); toggleMenu(); };
document.getElementById("fab").onclick = () => quickActions();
let wasNarrow = innerWidth < 760; addEventListener("resize", () => { const n = innerWidth < 760; if (n !== wasNarrow) { wasNarrow = n; renderPass(); } });
window.addEventListener("online", () => { R.online = true; renderBanner(); pushDirty(); });
window.addEventListener("offline", () => { R.online = false; renderBanner(); });
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); R.installEvt = e; });
document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });

/* ================= boot ================= */
// Terima trip yang dipindahkan dari travel.jagung.my (dibawa dalam #import=, tidak dihantar ke pelayan)
async function importFromHash() {
  const m = location.hash.match(/^#import=([A-Za-z0-9_-]+)$/); if (!m) return;
  history.replaceState(null, "", location.pathname + location.search);
  try {
    const bin = Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
    const json = await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"))).text();
    const data = JSON.parse(json); let n = 0;
    (data.trips || []).forEach(tr => { if (!tr || !tr.days || S.trips.some(x => x.id === tr.id)) return; S.trips.push(C.migrate(tr)); n++; });
    if (data.cur && S.trips.some(x => x.id === data.cur)) S.cur = data.cur;
    S.trips = S.trips.filter(x => !(x.example && x.template && S.trips.some(y => y !== x && !y.example)) || x.id === S.cur);
    persist();
    if (n) setTimeout(() => toast(t("{n} trip dipindahkan dari travel.jagung.my", { n })), 600);
  } catch (e) { setTimeout(() => toast(t("Pemindahan trip tidak berjaya. Gunakan kod sandaran di domain lama.")), 600); }
}
// Pautan jemputan edit (?j=token)
async function doJoin() {
  const tok = sessionStorage.getItem("jk.join"); if (!tok || !R.user) return;
  try {
    const r = await A.api("join", { token: tok }); sessionStorage.removeItem("jk.join");
    await pullAll(true);
    if (S.trips.some(x => x.id === r.id)) { S.cur = r.id; S.tab = "summary"; R.dayIdx = null; persist(); }
    render(); toast(r.role === "owner" ? t("Ini trip anda sendiri.") : t("Anda kini boleh edit trip ini bersama."));
  } catch (e) { sessionStorage.removeItem("jk.join"); toast(e.message || t("Pautan jemputan tidak sah.")); pullAll(true); }
}
async function joinInvite() {
  const tok = sessionStorage.getItem("jk.join"); if (!tok) return;
  if (R.user) return doJoin();
  let info = null; try { info = await A.api("joinpeek&token=" + encodeURIComponent(tok)); } catch (e) { sessionStorage.removeItem("jk.join"); toast(e.message || t("Pautan jemputan tidak sah atau sudah dimatikan.")); return; }
  const tp = info.trip;
  const f = sheet(t("Jemputan edit trip"), `<div class="joinbox"><p style="margin:0"><b>${esc(info.owner || t("Rakan anda"))}</b> ${t("menjemput anda merancang trip ini bersama:")}</p><p style="margin:8px 0 0;font-size:18px"><b>${esc(tp.name || tp.dest)}</b></p><p class="small muted" style="margin:2px 0 0">${esc(tp.dest)}${tp.start ? " · " + shortDate(tp.start) : ""} · ${t("{n} hari", { n: tp.days })}</p></div>
    <p class="small" style="margin:12px 0 0">${t("Daftar atau log masuk (percuma) untuk sertai. Selepas itu anda boleh ubah itinerari, kos dan senarai semak bersama.")}</p>
    <div class="actions" style="margin-top:12px"><button type="button" class="btn primary" id="jn-reg">${t("Daftar percuma")}</button><button type="button" class="btn" id="jn-log">${t("Saya sudah ada akaun")}</button></div>`, null, null);
  v$(f, "#jn-reg").onclick = () => { f.close(); accountSheet("register"); };
  v$(f, "#jn-log").onclick = () => { f.close(); accountSheet("login"); };
}
async function boot() {
  await importFromHash();
  const jtok = new URLSearchParams(location.search).get("j");
  if (jtok) { sessionStorage.setItem("jk.join", jtok); history.replaceState(null, "", location.pathname); }
  const share = new URLSearchParams(location.search).get("s");
  if (share) { try { const { trip } = await A.api("public&token=" + encodeURIComponent(share)); R.shareView = C.migrate(trip.data); R.shareView.server = { role: "view" }; S.tab = "plan"; } catch (e) { toast(t("Pautan kongsi tidak sah atau sudah dimatikan.")); history.replaceState(null, "", location.pathname); } }
  render();
  try { const r = await A.api("me"); if (r.user) { R.user = r.user; renderHeader(); if (!sessionStorage.getItem("jk.join")) pullAll(); } } catch (e) { /* tiada backend / luar talian */ }
  joinInvite();
  refreshAI();
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => {});
}
boot();
