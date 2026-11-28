// Ruang superadmin JalanBersama
const API = "../api/";
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const svg = p => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M17 11a2.5 2.5 0 1 0 0-5M21 20a5 5 0 0 0-4-4.9"/>',
  trip: '<path d="M10.5 13.5 3 11l1.5-1.5 7 1L16 6c1-1 3-1.5 3.5-1S19 7.5 18 8.5L13.5 13l1 7L13 21.5z"/>',
  ai: '<path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/><circle cx="12" cy="12" r="3.5"/>',
  log: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  sys: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>'
};
const TABS = [["dash", "Papan pemuka", I.dash], ["users", "Pengguna", I.users], ["trips", "Trip", I.trip], ["ai", "AI", I.ai], ["log", "Log admin", I.log], ["sys", "Sistem", I.sys]];
const S = { tab: location.hash.slice(1) || "dash", me: null, q: { users: "", trips: "" }, page: { users: 0, trips: 0 } };

async function api(a, body) {
  const opt = { method: body ? "POST" : "GET", credentials: "same-origin", headers: { "X-Requested-With": "JalanKira" } };
  if (body) { opt.body = JSON.stringify(body); opt.headers["Content-Type"] = "application/json"; }
  const r = await fetch(API + "?a=" + a, opt); let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const e = new Error(j?.error || "Ralat " + r.status); e.status = r.status; throw e; }
  return j;
}
const fmtDT = ts => ts ? new Date(ts * 1000).toLocaleString("ms-MY", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";
const fmtD = ts => ts ? new Date(ts * 1000).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" }) : "—";
const kb = b => b > 1048576 ? (b / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
const usd = v => "$" + (+v || 0).toFixed((+v || 0) < 1 ? 4 : 2);
let toastT; function toast(m) { clearTimeout(toastT); let el = $(".toast"); if (!el) { el = document.createElement("div"); el.className = "toast"; el.setAttribute("role", "status"); document.body.appendChild(el); } el.textContent = m; toastT = setTimeout(() => el.remove(), 3200); }

function sheet(title, body, onOk, okLabel = "Sahkan", danger = false) {
  const L = $("#layer");
  L.innerHTML = `<div class="scrim"><form class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet-h"><h3>${esc(title)}</h3><button type="button" class="btn ghost sm" data-x aria-label="Tutup">✕</button></div>${body}<p class="err" id="sheetErr"></p>
    <div class="sheet-f"><div class="r"><button type="button" class="btn" data-x>Batal</button>${onOk ? `<button class="btn ${danger ? "danger" : "primary"}">${esc(okLabel)}</button>` : ""}</div></div></form></div>`;
  const f = L.querySelector("form"), close = () => L.innerHTML = "";
  f.querySelectorAll("[data-x]").forEach(b => b.onclick = close);
  L.querySelector(".scrim").addEventListener("mousedown", e => { if (e.target.classList.contains("scrim")) close(); });
  f.addEventListener("submit", async e => { e.preventDefault(); if (!onOk) return; try { const r = await onOk(f); if (r !== false) close(); } catch (er) { $("#sheetErr").textContent = er.message; } });
  setTimeout(() => f.querySelector("input")?.focus(), 30);
  return f;
}

/* ---------- auth ---------- */
async function boot() {
  let st; try { st = await api("admin_status"); } catch (e) { $("#view").innerHTML = `<div class="auth"><div class="card"><h1>Tidak dapat disambung</h1><p class="muted">${esc(e.message)}</p></div></div>`; return; }
  if (!st.hasAdmin) return viewSetup();
  if (!st.user) return viewLogin();
  if (st.user.role !== "superadmin") return viewLogin("Akaun " + st.user.email + " bukan superadmin. Log masuk dengan akaun superadmin.");
  S.me = st.user; shell(); go(S.tab);
}
function viewLogin(msg) {
  $("#sidenav").hidden = true; $("#tabs").hidden = true; $("#logoutBtn").hidden = !msg; $("#who").textContent = "";
  $("#view").innerHTML = `<div class="auth"><div class="card"><span class="eyebrow">Superadmin</span><h1>Log masuk pentadbir</h1><p class="muted small">Ruang ini hanya untuk pengurusan sistem JalanBersama.</p>
    <form id="lf"><label class="f">Emel<input id="le" type="email" autocomplete="username" required></label><label class="f">Kata laluan<input id="lp" type="password" autocomplete="current-password" required></label>
    <p class="err" id="lerr">${esc(msg || "")}</p><button class="btn primary">Log masuk</button></form></div></div>`;
  $("#lf").onsubmit = async e => { e.preventDefault(); $("#lerr").textContent = "";
    try { const r = await api("login", { email: $("#le").value.trim(), password: $("#lp").value });
      if (r.user.role !== "superadmin") { await api("logout", {}); $("#lerr").textContent = "Akaun ini bukan superadmin."; return; }
      boot(); } catch (er) { $("#lerr").textContent = er.message; } };
}
function viewSetup() {
  $("#view").innerHTML = `<div class="auth"><div class="card"><span class="eyebrow">Persediaan pertama</span><h1>Cipta superadmin</h1>
    <p class="muted small">Masukkan kod persediaan sekali guna yang diberikan oleh pembangun. Selepas superadmin pertama dicipta, kod ini tidak lagi berfungsi.</p>
    <form id="sf"><label class="f">Kod persediaan<input id="sc" required autocomplete="off" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX" style="text-transform:uppercase"></label>
    <label class="f">Nama<input id="sn" autocomplete="name"></label><label class="f">Emel<input id="se" type="email" autocomplete="username" required></label>
    <label class="f">Kata laluan (min 10 aksara)<input id="sp" type="password" autocomplete="new-password" minlength="10" required></label>
    <p class="small muted" style="margin:0">Jika emel ini sudah berdaftar dalam app, masukkan kata laluan akaun itu dan ia akan dijadikan superadmin.</p>
    <p class="err" id="serr"></p><button class="btn primary">Cipta superadmin</button></form></div></div>`;
  $("#sf").onsubmit = async e => { e.preventDefault(); $("#serr").textContent = "";
    try { await api("admin_setup", { code: $("#sc").value, name: $("#sn").value.trim(), email: $("#se").value.trim(), password: $("#sp").value }); toast("Superadmin dicipta"); boot(); }
    catch (er) { $("#serr").textContent = er.message; } };
}
$("#logoutBtn").onclick = async () => { try { await api("logout", {}); } catch (e) {} S.me = null; boot(); };

/* ---------- shell ---------- */
function shell() {
  $("#who").textContent = S.me.email; $("#logoutBtn").hidden = false;
  const nav = TABS.map(([k, n, ic]) => `<button class="sn-item" data-tab="${k}" aria-current="${S.tab === k}">${svg(ic)}<span>${n}</span></button>`).join("");
  $("#sidenav").innerHTML = `<div class="sn-group">${nav}</div><div class="sn-label">Pautan</div><div class="sn-group"><a class="sn-item" href="../app/">${svg(I.trip)}<span>Buka app</span></a><a class="sn-item" href="../">${svg(I.dash)}<span>Landing page</span></a></div>`;
  $("#tabs").innerHTML = TABS.map(([k, n, ic]) => `<button class="tab" data-tab="${k}" aria-selected="${S.tab === k}">${svg(ic)}${n}</button>`).join("");
  $("#sidenav").hidden = false; $("#tabs").hidden = false;
}
function go(tab) {
  clearInterval(S.liveT); S.liveT = null;
  S.tab = tab; history.replaceState(null, "", "#" + tab);
  document.querySelectorAll("[data-tab]").forEach(b => { b.setAttribute("aria-current", b.dataset.tab === tab); b.setAttribute("aria-selected", b.dataset.tab === tab); });
  $("#view").innerHTML = `<div class="loading"><span class="spinner"></span>Memuatkan…</div>`;
  ({ dash: viewDash, users: viewUsers, trips: viewTrips, ai: viewAI, log: viewLog, sys: viewSys }[tab] || viewDash)().catch(e => { if (e.status === 401 || e.status === 403) return boot(); $("#view").innerHTML = `<div class="emptystate"><b>Ralat</b><p>${esc(e.message)}</p></div>`; });
}
addEventListener("hashchange", () => { const h = location.hash.slice(1); if (S.me && h && h !== S.tab && TABS.some(([k]) => k === h)) go(h); });
document.addEventListener("click", e => { const t = e.target.closest("[data-tab]"); if (t) { e.preventDefault(); go(t.dataset.tab); scrollTo({ top: 0 }); } });
const head = (t, p, act = "") => `<div class="pagehead"><div><h1>${t}</h1>${p ? `<p>${p}</p>` : ""}</div><div class="ph-act">${act}</div></div>`;

/* ---------- papan pemuka ---------- */
async function viewDash() {
  const d = await api("admin_stats"), s = d.stats;
  const sig = Object.entries(d.signups), max = Math.max(1, ...sig.map(([, v]) => v));
  const dest = Object.entries(d.destinations), dmax = Math.max(1, ...dest.map(([, v]) => v));
  $("#view").innerHTML = head("Papan pemuka", "Gambaran keseluruhan JalanBersama") + `
    <div class="kgrid">
      <div class="kcard"><span>Pengguna</span><b class="num">${s.users}</b><small>+${s.users_new7} dalam 7 hari</small></div>
      <div class="kcard"><span>Aktif 7 hari</span><b class="num">${s.users_active7}</b><small>${s.users_active30} dalam 30 hari</small></div>
      <div class="kcard"><span>Trip dalam akaun</span><b class="num">${s.trips}</b><small>${s.trips_updated7} dikemas kini 7 hari</small></div>
      <div class="kcard"><span>Pautan kongsi aktif</span><b class="num">${s.trips_shared}</b><small>${s.members} ahli · ${s.invites} jemputan</small></div>
      <div class="kcard"><span>Lampiran</span><b class="num">${s.files}</b><small>${kb(s.files_bytes)}</small></div>
      <div class="kcard"><span>Superadmin</span><b class="num">${s.superadmins}</b><small>${s.users_disabled} akaun digantung</small></div>
    </div>
    <div class="two">
      <div class="card"><h3>Pendaftaran 14 hari</h3><div class="bars">${sig.map(([k, v]) => `<div title="${k}: ${v}"><em>${v || ""}</em><i style="height:${v / max * 100}%"></i><small>${k.slice(8)}</small></div>`).join("")}</div></div>
      <div class="card"><h3>Destinasi popular</h3>${dest.length ? dest.map(([k, v]) => `<div class="daybar" style="grid-template-columns:minmax(0,1fr) 90px 28px"><span>${esc(k)}</span><span class="track"><i style="width:${v / dmax * 100}%"></i></span><b class="num">${v}</b></div>`).join("") : `<p class="small muted">Belum ada trip dalam akaun.</p>`}</div>
    </div>
    <div class="card" style="margin-top:14px"><h3>Tindakan admin terkini</h3>${logTable(d.log)}</div>`;
}
function logTable(rows) {
  if (!rows.length) return `<p class="small muted">Tiada rekod.</p>`;
  const L = { setup: "Persediaan superadmin", user_disable: "Gantung pengguna", user_enable: "Aktifkan pengguna", admin_add: "Tambah superadmin", admin_remove: "Buang superadmin", user_reset_password: "Set semula kata laluan", user_logout_all: "Log keluar semua sesi", user_delete: "Padam pengguna", trip_unshare: "Matikan pautan kongsi", trip_delete: "Padam trip", ai_settings: "Tetapan AI", ai_test: "Uji kunci AI" };
  return `<div class="tbl-card" style="box-shadow:none;outline:0"><table class="adm"><thead><tr><th>Masa</th><th>Admin</th><th>Tindakan</th><th>Sasaran</th></tr></thead><tbody>${rows.map(r => `<tr><td>${fmtDT(+r.ts)}</td><td>${esc(r.admin || "—")}</td><td>${esc(L[r.action] || r.action)}</td><td>${esc(r.target)}${r.detail ? `<small>${esc(r.detail)}</small>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
}

/* ---------- pengguna ---------- */
async function viewUsers() {
  const d = await api("admin_users&q=" + encodeURIComponent(S.q.users) + "&page=" + S.page.users);
  $("#view").innerHTML = head("Pengguna", `${d.total} akaun`) + `
    <form class="toolbar" id="uq"><input id="uqi" type="search" placeholder="Cari nama atau emel" value="${esc(S.q.users)}"><button class="btn sm">Cari</button></form>
    <div class="tbl-card"><table class="adm"><thead><tr><th>Pengguna</th><th>Peranan</th><th>Daftar</th><th>Log masuk terakhir</th><th class="n">Trip</th><th class="n">Ahli</th><th class="n">Fail</th><th></th></tr></thead><tbody>
    ${d.users.map(u => `<tr><td><b>${esc(u.name || "—")}</b><small>${esc(u.email)}</small></td>
      <td>${u.role === "superadmin" ? `<span class="badge warn">Superadmin</span>` : `<span class="badge">Pengguna</span>`} ${u.disabled ? `<span class="badge bad">Digantung</span>` : ""}</td>
      <td>${fmtD(u.created_at)}</td><td>${fmtDT(u.last_login)}</td><td class="n">${u.trips}</td><td class="n">${u.member_of}</td><td class="n">${u.files}</td>
      <td><div class="acts"><button class="btn sm" data-u="${u.id}" data-email="${esc(u.email)}" data-role="${u.role}" data-dis="${u.disabled}">Urus</button></div></td></tr>`).join("") || `<tr><td colspan="8" class="muted">Tiada pengguna.</td></tr>`}
    </tbody></table></div>${pager(d, "users")}`;
  $("#uq").onsubmit = e => { e.preventDefault(); S.q.users = $("#uqi").value.trim(); S.page.users = 0; go("users"); };
  document.querySelectorAll("[data-u]").forEach(b => b.onclick = () => manageUser(+b.dataset.u, b.dataset.email, b.dataset.role, +b.dataset.dis));
}
function pager(d, k) {
  const pages = Math.ceil(d.total / d.per); if (pages <= 1) return "";
  setTimeout(() => document.querySelectorAll("[data-pg]").forEach(b => b.onclick = () => { S.page[k] += +b.dataset.pg; go(k); }));
  return `<div class="pager"><button class="btn sm" data-pg="-1" ${d.page === 0 ? "disabled" : ""}>‹ Sebelum</button><span>Halaman ${d.page + 1}/${pages}</span><button class="btn sm" data-pg="1" ${d.page >= pages - 1 ? "disabled" : ""}>Selepas ›</button></div>`;
}
function manageUser(id, email, role, dis) {
  const self = S.me && S.me.email === email;
  const act = (op, label, cls = "") => `<button type="button" class="btn ${cls}" data-op="${op}" style="justify-content:flex-start">${label}</button>`;
  const f = sheet("Urus pengguna", `<p style="margin-top:0"><b>${esc(email)}</b></p><div style="display:grid;gap:8px">
    ${dis ? act("enable", "Aktifkan semula akaun") : self ? "" : act("disable", "Gantung akaun (log keluar serta-merta)")}
    ${role === "superadmin" ? (self ? "" : act("remove_admin", "Buang peranan superadmin")) : act("make_admin", "Jadikan superadmin")}
    ${act("reset_password", "Set semula kata laluan (jana kata laluan sementara)")}
    ${act("logout_all", "Log keluar dari semua peranti")}
    ${self || role === "superadmin" ? "" : act("delete", "Padam akaun & semua trip miliknya", "danger")}</div>`, null);
  f.querySelectorAll("[data-op]").forEach(b => b.onclick = async () => {
    const op = b.dataset.op;
    if (op === "delete") return confirmDelete(id, email);
    if (op === "make_admin" && !confirm2(b, "Tekan lagi: beri akses superadmin penuh kepada akaun ini")) return;
    if (op === "disable" && !confirm2(b, "Tekan lagi untuk gantung")) return;
    try { const r = await api("admin_user", { op, user_id: id });
      if (op === "reset_password") { sheet("Kata laluan sementara", `<p class="small muted" style="margin-top:0">Berikan kata laluan ini kepada <b>${esc(email)}</b> secara peribadi. Minta dia tukar selepas log masuk (Akaun → Tukar kata laluan).</p><div class="codebox">${esc(r.temp_password)}</div>`, null); }
      else { $("#layer").innerHTML = ""; toast("Selesai"); }
      go("users"); } catch (er) { toast(er.message); }
  });
}
function confirm2(btn, msg) { if (btn.dataset.armed) return true; btn.dataset.armed = 1; btn.textContent = msg; return false; }
function confirmDelete(id, email) {
  sheet("Padam akaun", `<p style="margin-top:0">Ini akan memadam akaun <b>${esc(email)}</b>, semua trip miliknya, lampiran dan keahlian. Tindakan ini <b>tidak boleh dibatalkan</b>.</p>
    <label class="f">Taip emel pengguna untuk sahkan<input id="cfe" autocomplete="off"></label>`, async f => {
    await api("admin_user", { op: "delete", user_id: id, confirm: f.querySelector("#cfe").value.trim() }); toast("Akaun dipadam"); go("users");
  }, "Padam kekal", true);
}

/* ---------- trip ---------- */
async function viewTrips() {
  const d = await api("admin_trips&q=" + encodeURIComponent(S.q.trips) + "&page=" + S.page.trips);
  $("#view").innerHTML = head("Trip", `${d.total} trip dalam akaun pengguna`) + `
    <form class="toolbar" id="tq"><input id="tqi" type="search" placeholder="Cari nama trip, destinasi atau emel pemilik" value="${esc(S.q.trips)}"><button class="btn sm">Cari</button></form>
    <div class="tbl-card"><table class="adm"><thead><tr><th>Trip</th><th>Pemilik</th><th class="n">Hari</th><th class="n">Aktiviti</th><th class="n">Ahli</th><th class="n">Fail</th><th>Dikemas kini</th><th></th></tr></thead><tbody>
    ${d.trips.map(t => `<tr><td><b>${esc(t.name || "(tanpa nama)")}</b><small>${esc(t.dest)}${t.start ? " · " + esc(t.start) : ""}${t.shared ? ` · <span class="badge acc">Dikongsi</span>` : ""}</small></td><td>${esc(t.owner || "—")}</td>
      <td class="n">${t.days}</td><td class="n">${t.items}</td><td class="n">${t.members}</td><td class="n">${t.files}</td><td>${fmtDT(t.updated)}<small>v${t.version} · ${kb(t.bytes)}</small></td>
      <td><div class="acts">${t.shared ? `<button class="btn sm" data-unshare="${esc(t.id)}">Matikan pautan</button>` : ""}<button class="btn sm danger" data-del="${esc(t.id)}" data-name="${esc(t.name)}">Padam</button></div></td></tr>`).join("") || `<tr><td colspan="8" class="muted">Tiada trip.</td></tr>`}
    </tbody></table></div>${pager(d, "trips")}`;
  $("#tq").onsubmit = e => { e.preventDefault(); S.q.trips = $("#tqi").value.trim(); S.page.trips = 0; go("trips"); };
  document.querySelectorAll("[data-unshare]").forEach(b => b.onclick = async () => { try { await api("admin_trip", { op: "unshare", id: b.dataset.unshare }); toast("Pautan kongsi dimatikan"); go("trips"); } catch (e) { toast(e.message); } });
  document.querySelectorAll("[data-del]").forEach(b => b.onclick = () => sheet("Padam trip", `<p style="margin-top:0">Padam trip <b>${esc(b.dataset.name)}</b> bersama semua lampiran dan keahliannya? Tindakan ini tidak boleh dibatalkan.</p>`,
    async () => { await api("admin_trip", { op: "delete", id: b.dataset.del }); toast("Trip dipadam"); go("trips"); }, "Padam kekal", true));
}


/* ---------- kos AI langsung ---------- */
let usdMyr = null;
async function getUsdMyr() {
  if (usdMyr) return usdMyr;
  try { const j = await (await fetch("https://api.frankfurter.app/latest?from=USD&to=MYR")).json(); usdMyr = { r: j.rates.MYR, src: "ECB " + j.date }; }
  catch (e) { usdMyr = { r: 4.3, src: "anggaran" }; }
  return usdMyr;
}
const rmOf = (v, fx) => "≈ RM " + ((+v || 0) * fx.r).toLocaleString("ms-MY", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ago = ts => { const s = Math.max(0, Math.round(Date.now() / 1000 - ts)); return s < 60 ? s + " saat lalu" : s < 3600 ? Math.round(s / 60) + " min lalu" : s < 86400 ? Math.round(s / 3600) + " jam lalu" : fmtD(ts); };
function liveHTML(d, fx) {
  const u = d.usage, c = d.cfg, k = d.by_kind || {};
  const KL = { plan: "Perancang trip", extract: "Baca dokumen", assist: "Pembantu AI" };
  return `<div class="card live"><div class="live-h"><h3>Kos AI langsung</h3><span class="live-dot">● Live · dikemas kini ${new Date().toLocaleTimeString("ms-MY", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span></div>
    <div class="kgrid">
      <div class="kcard"><span>Hari ini</span><b class="num">${usd(u.today_usd)}</b><small>${rmOf(u.today_usd, fx)} · ${u.total_today} panggilan</small></div>
      <div class="kcard"><span>Bulan ini</span><b class="num">${usd(u.month_usd)}</b><small>${rmOf(u.month_usd, fx)} · ${u.month_calls} panggilan</small></div>
      <div class="kcard"><span>Baki had bulanan</span><b class="num">${usd(Math.max(0, c.month_usd - u.month_usd))}</b><small>daripada ${usd(c.month_usd)}</small></div>
      ${Object.entries(KL).map(([kk, l]) => `<div class="kcard"><span>${l}</span><b class="num">${usd(k[kk]?.cost || 0)}</b><small>${k[kk]?.calls || 0} panggilan bulan ini</small></div>`).join("")}
    </div>
    <h4 class="sub-h">Kos ikut pengguna (bulan ini)</h4>
    ${d.per_user.length ? `<div class="tbl-card" style="box-shadow:none;outline:0"><table class="adm"><thead><tr><th>Pengguna</th><th class="n">Hari ini</th><th class="n">Panggilan</th><th class="n">Token masuk / keluar</th><th class="n">Kos bulan ini</th><th>Terakhir</th></tr></thead><tbody>
      ${d.per_user.map(r => `<tr><td>${r.user_id ? `<b>${esc(r.name || r.email)}</b><small>${esc(r.email || "")}</small>` : `<b>Tetamu</b><small>${esc(r.ip)}</small>`}</td>
        <td class="n">${usd(r.cost_today)}<small>${r.calls_today} kali</small></td><td class="n">${r.ok_calls}${r.calls > r.ok_calls ? `<small>${r.calls - r.ok_calls} gagal</small>` : ""}</td>
        <td class="n">${r.tokens_in.toLocaleString()} / ${r.tokens_out.toLocaleString()}</td><td class="n"><b>${usd(r.cost)}</b><small>${rmOf(r.cost, fx)}</small></td><td>${ago(r.last)}</td></tr>`).join("")}
    </tbody></table></div>` : `<p class="small muted">Belum ada penggunaan bulan ini.</p>`}
    <p class="small muted" style="margin:10px 0 0">Kos dikira daripada token sebenar setiap panggilan (Haiku 5.5: $0.10 masuk / $0.50 keluar setiap 1 juta token). Kadar RM: ${esc(fx.src)}. Jumlah rasmi rujuk console.anthropic.com.</p></div>`;
}
async function refreshLive() {
  if (S.tab !== "ai" || document.hidden) return;
  const box = $("#live"); if (!box) return;
  try { const [d, fx] = await Promise.all([api("admin_ai_get"), getUsdMyr()]); box.innerHTML = liveHTML(d, fx); } catch (e) {}
}

/* ---------- AI ---------- */
async function viewAI() {
  const d = await api("admin_ai_get"), c = d.cfg, u = d.usage;
  const pct = c.month_usd ? Math.min(100, u.month_usd / c.month_usd * 100) : 0;
  const state = c.paused ? `<span class="status-pill warn">Dijeda</span>` : c.enabled && c.has_key ? `<span class="status-pill on">● Aktif</span>` : `<span class="status-pill off">Tidak aktif</span>`;
  $("#view").innerHTML = head("AI (Claude)", "Kunci API, had penggunaan dan kos", state) + `
    ${c.paused ? `<div class="tip warn">${svg(I.ai)}<span><b>AI dijeda automatik:</b> ${esc(c.paused)}. Semak akaun di console.anthropic.com, kemudian tekan Sambung semula.</span><button class="btn sm" id="resume" style="margin-left:auto">Sambung semula</button></div>` : ""}
    <div class="kgrid">
      <div class="kcard"><span>Kos bulan ini</span><b class="num">${usd(u.month_usd)}</b><small>had ${usd(c.month_usd)}</small><div class="meter"><i class="${pct > 85 ? "hi" : ""}" style="width:${pct}%"></i></div></div>
      <div class="kcard"><span>Panggilan bulan ini</span><b class="num">${u.month_calls}</b><small>hari ini ${u.total_today} / ${c.total_day}</small></div>
      <div class="kcard"><span>Model</span><b style="font-size:19px">${esc(d.models[c.model])}</b><small>$0.10 / $0.50 setiap 1J token</small></div>
    </div>
    <div id="live" style="margin-top:14px"></div>
    <div class="two">
      <form class="card" id="aif"><h3>Tetapan</h3>
        <div class="switch"><div><b>Aktifkan AI</b><small>Kunci API ini digunakan untuk semua pengguna app.</small></div><label class="tog"><input type="checkbox" id="ai-en" ${c.enabled ? "checked" : ""}><span></span></label></div>
        <div class="switch"><div><b>Benarkan tanpa log masuk</b><small>Sesiapa yang buka app boleh guna AI, dihadkan ikut peranti/IP sehari. Jika dimatikan, hanya pengguna berdaftar.</small></div><label class="tog"><input type="checkbox" id="ai-guest" ${c.guest ? "checked" : ""}><span></span></label></div>
        <div class="switch"><div><b>Baca PDF imbasan & gambar tiket</b><small>Untuk fail yang tidak dapat dibaca secara automatik.</small></div><label class="tog"><input type="checkbox" id="ai-fx" ${c.features.extract ? "checked" : ""}><span></span></label></div>
        <div class="switch"><div><b>Pembantu AI (Tanya AI)</b><small>Pengguna minta AI tambah aktiviti, rekod belanja, semak bajet, buat senarai bawa dan lain-lain. Perubahan perlu diterima pengguna dahulu.</small></div><label class="tog"><input type="checkbox" id="ai-fa" ${c.features.assist ? "checked" : ""}><span></span></label></div>
        <div class="switch"><div><b>Perancang trip AI</b><small>Pengguna isi destinasi, tarikh, jenis trip dan hari; AI rancang semuanya.</small></div><label class="tog"><input type="checkbox" id="ai-fp" ${c.features.plan ? "checked" : ""}><span></span></label></div>
        <div class="formgrid" style="margin-top:14px">
          <label class="f">Had pengguna berdaftar sehari<input id="ai-pu" type="number" min="0" value="${c.per_user_day}"></label>
          <label class="f">Had tetamu sehari (setiap IP)<input id="ai-pi" type="number" min="0" value="${c.per_ip_day}"></label>
          <label class="f">Had keseluruhan sehari<input id="ai-td" type="number" min="0" value="${c.total_day}"></label>
          <label class="f">Had kos bulanan (USD)<input id="ai-mu" type="number" step="0.5" min="0" value="${c.month_usd}"><small>AI berhenti bila had dicapai.</small></label>
          <label class="f">Model<select id="ai-model">${Object.entries(d.models).map(([k, n]) => `<option value="${k}"${k === c.model ? " selected" : ""}>${n}</option>`).join("")}</select></label>
        </div>
        <button class="btn primary" style="margin-top:14px">Simpan tetapan</button></form>
      <div class="card"><h3>Kunci API Anthropic</h3>
        <p class="small muted" style="margin-top:0">Dapatkan kunci di console.anthropic.com → API Keys. Kunci disimpan tersulit di pelayan dan tidak pernah dihantar ke pelayar pengguna.</p>
        <p>${c.has_key ? `Kunci semasa: <b class="num">sk-ant-${esc(c.key_hint)}</b>` : `<span class="muted">Belum ada kunci.</span>`}</p>
        <form id="kf" style="display:flex;flex-direction:column;gap:10px"><label class="f">${c.has_key ? "Ganti kunci" : "Masukkan kunci"}<input id="ai-key" type="password" autocomplete="off" placeholder="sk-ant-..."></label>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary">Simpan kunci</button>${c.has_key ? `<button type="button" class="btn" id="kt">Uji kunci (percuma)</button><button type="button" class="btn danger" id="kc">Buang kunci</button>` : ""}</div></form>
        <p class="small muted">Butang Uji kunci hanya mengira token dan tidak menggunakan kredit. Jika API melaporkan kredit habis atau had kadar, AI akan dijeda automatik.</p></div>
    </div>
    <div class="card" style="margin-top:14px"><h3>Penggunaan terkini</h3>${d.recent.length ? `<div class="tbl-card" style="box-shadow:none;outline:0"><table class="adm"><thead><tr><th>Masa</th><th>Pengguna</th><th>Ciri</th><th class="n">Token masuk</th><th class="n">Token keluar</th><th class="n">Kos</th><th>Status</th></tr></thead><tbody>
      ${d.recent.map(r => `<tr><td>${fmtDT(+r.ts)}</td><td>${r.email ? esc(r.email) : `Tetamu<small>${esc(r.ip || "")}</small>`}</td><td>${({ plan: "Perancang trip", extract: "Baca dokumen", assist: "Pembantu AI" })[r.kind] || esc(r.kind)}</td><td class="n">${(+r.input_tokens).toLocaleString()}</td><td class="n">${(+r.output_tokens).toLocaleString()}</td><td class="n">${usd(r.cost_usd)}</td><td>${+r.ok ? `<span class="badge ok">OK</span>` : `<span class="badge bad">${esc(r.error)}</span>`}</td></tr>`).join("")}</tbody></table></div>` : `<p class="small muted">Belum ada penggunaan.</p>`}</div>`;
  getUsdMyr().then(fx => { if ($("#live")) $("#live").innerHTML = liveHTML(d, fx); });
  S.liveT = setInterval(refreshLive, 10000);
  $("#aif").onsubmit = async e => { e.preventDefault();
    try { await api("admin_ai_set", { enabled: $("#ai-en").checked, guest: $("#ai-guest").checked, per_ip_day: +$("#ai-pi").value, f_extract: $("#ai-fx").checked, f_plan: $("#ai-fp").checked, f_assist: $("#ai-fa").checked, per_user_day: +$("#ai-pu").value, total_day: +$("#ai-td").value, month_usd: +$("#ai-mu").value, model: $("#ai-model").value }); toast("Tetapan AI disimpan"); go("ai"); } catch (er) { toast(er.message); } };
  $("#kf").onsubmit = async e => { e.preventDefault(); const k = $("#ai-key").value.trim(); if (!k) return;
    try { await api("admin_ai_set", { api_key: k }); toast("Kunci disimpan"); go("ai"); } catch (er) { toast(er.message); } };
  $("#kt")?.addEventListener("click", async () => { const b = $("#kt"); b.disabled = true; b.textContent = "Menguji…";
    try { const r = await api("admin_ai_test", {}); toast(r.message); } catch (er) { toast(er.message); } b.disabled = false; b.textContent = "Uji kunci (percuma)"; });
  $("#kc")?.addEventListener("click", async e => { if (!confirm2(e.target, "Tekan lagi untuk buang kunci")) return; try { await api("admin_ai_set", { api_key: "" }); toast("Kunci dibuang"); go("ai"); } catch (er) { toast(er.message); } });
  $("#resume")?.addEventListener("click", async () => { try { await api("admin_ai_set", { resume: true }); toast("AI disambung semula"); go("ai"); } catch (er) { toast(er.message); } });
}

/* ---------- log & sistem ---------- */
async function viewLog() { const d = await api("admin_log"); $("#view").innerHTML = head("Log admin", "200 tindakan terakhir") + `<div class="card">${logTable(d.log)}</div>`; }
async function viewSys() {
  const d = await api("admin_system");
  $("#view").innerHTML = head("Sistem", "Pelayan, sandaran dan storan") + `
    <div class="kgrid"><div class="kcard"><span>PHP</span><b style="font-size:20px">${esc(d.php)}</b><small>Pangkalan data: ${esc(d.db)}</small></div>
      <div class="kcard"><span>Sesi aktif</span><b class="num">${d.sessions}</b><small>log masuk yang masih sah</small></div>
      <div class="kcard"><span>Storan lampiran</span><b class="num">${kb(d.uploads_bytes)}</b><small>di luar folder awam</small></div></div>
    <div class="card" style="margin-top:14px"><h3>Sandaran harian</h3><p class="small muted" style="margin-top:0">Dicipta automatik setiap hari, 14 terakhir disimpan di <code>travel_data/backups</code>. Muat turun melalui Fail dalam hPanel.</p>
      ${d.backups.length ? `<div class="tbl-card" style="box-shadow:none;outline:0"><table class="adm"><thead><tr><th>Fail</th><th class="n">Saiz</th><th>Masa</th></tr></thead><tbody>${d.backups.map(b => `<tr><td>${esc(b.name)}</td><td class="n">${kb(b.size)}</td><td>${fmtDT(b.time)}</td></tr>`).join("")}</tbody></table></div>` : `<p class="small muted">Belum ada sandaran.</p>`}</div>
    <p class="small muted">Waktu pelayan: ${esc(d.server_time)}</p>`;
}

boot();
