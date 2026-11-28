// Dokumen & tiket: storan tempatan (IndexedDB) + pembaca PDF/Excel/CSV + pengesan flight/hotel/jadual.
// Semua diproses dalam pelayar. Tiada AI atau API berbayar.

/* ---------- IndexedDB ---------- */
const DBN = "jalankira-docs";
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => { const s = r.result.createObjectStore("docs", { keyPath: "id" }); s.createIndex("trip", "tripId"); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(mode, fn) { const db = await idb(); return new Promise((res, rej) => { const t = db.transaction("docs", mode); const st = t.objectStore("docs"); const out = fn(st); t.oncomplete = () => res(out?.result ?? out); t.onerror = () => rej(t.error); }); }
export async function listDocs(tripId) {
  try { const db = await idb(); return await new Promise((res, rej) => { const q = db.transaction("docs").objectStore("docs").index("trip").getAll(tripId); q.onsuccess = () => res(q.result.sort((a, b) => b.created - a.created)); q.onerror = () => rej(q.error); }); }
  catch (e) { return []; }
}
export const putDoc = d => tx("readwrite", st => st.put(d));
export const delDoc = id => tx("readwrite", st => st.delete(id));
export async function getDoc(id) { const db = await idb(); return new Promise((res, rej) => { const q = db.transaction("docs").objectStore("docs").get(id); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); }

/* ---------- baca fail ---------- */
async function pdfText(file) {
  const lib = window.pdfjsLib; if (!lib) throw new Error("Pembaca PDF belum dimuatkan. Semak sambungan internet.");
  lib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  const pdf = await lib.getDocument({ data: await file.arrayBuffer() }).promise; const lines = [];
  for (let p = 1; p <= Math.min(pdf.numPages, 30); p++) {
    const tc = await (await pdf.getPage(p)).getTextContent(); const rows = new Map();
    tc.items.forEach(it => { const y = Math.round(it.transform[5] / 3); const r = rows.get(y) || []; r.push([it.transform[4], it.str]); rows.set(y, r); });
    [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, r]) => { const s = r.sort((a, b) => a[0] - b[0]).map(x => x[1]).join(" ").replace(/\s+/g, " ").trim(); if (s) lines.push(s); });
  }
  return lines;
}
async function sheetRows(file) {
  const X = window.XLSX; if (!X) throw new Error("Pembaca Excel belum dimuatkan. Semak sambungan internet.");
  const isCsv = /\.csv$/i.test(file.name);
  const wb = X.read(await file.arrayBuffer(), { type: "array", cellDates: true, raw: isCsv }); // CSV: kekalkan teks asal
  const ws = wb.Sheets[wb.SheetNames[0]];
  const conv = c => {
    if (c instanceof Date) { if (c.getFullYear() < 1901) return `${pad(c.getHours())}:${pad(c.getMinutes())}`; return `${c.getFullYear()}-${pad(c.getMonth() + 1)}-${pad(c.getDate())}`; }
    if (typeof c === "number" && c > 0 && c < 1) { const m = Math.round(c * 1440); return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`; } // masa Excel
    return String(c ?? "");
  };
  return X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: "" }).map(r => r.map(conv)).filter(r => r.some(c => String(c).trim()));
}

/* ---------- tarikh & masa ---------- */
const MON = { jan: 1, feb: 2, mar: 3, mac: 3, apr: 4, may: 5, mei: 5, jun: 6, jul: 7, aug: 8, ogo: 8, sep: 9, oct: 10, okt: 10, nov: 11, dec: 12, dis: 12 };
const pad = n => String(n).padStart(2, "0");
export function findDates(s) {
  const out = []; let m;
  const add = (y, mo, d, i) => { y = +y < 100 ? 2000 + +y : +y; if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31 && y > 2000 && y < 2100) out.push({ iso: `${y}-${pad(mo)}-${pad(d)}`, i }); };
  const r1 = /\b(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})\b/g; while ((m = r1.exec(s))) add(m[1], +m[2], +m[3], m.index);
  const r2 = /\b(\d{1,2})[\s-]*(jan|feb|mar|mac|apr|may|mei|jun|jul|aug|ogo|sep|oct|okt|nov|dec|dis)[a-z]*[\s,-]*'?(\d{2,4})\b/gi; while ((m = r2.exec(s))) add(m[3], MON[m[2].toLowerCase().slice(0, 3)], +m[1], m.index);
  const r3 = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+(\d{1,2}),?\s+(20\d{2})\b/gi; while ((m = r3.exec(s))) add(m[3], MON[m[1].toLowerCase()], +m[2], m.index);
  const r4 = /\b(\d{1,2})[/.](\d{1,2})[/.](20\d{2}|\d{2})\b/g; while ((m = r4.exec(s))) add(m[3], +m[2], +m[1], m.index);
  return out.sort((a, b) => a.i - b.i);
}
export function findTimes(s) { const out = []; let m; const r = /\b([01]?\d|2[0-3])[:.h]([0-5]\d)\s*(am|pm|AM|PM)?\b/g; while ((m = r.exec(s))) { let h = +m[1]; if (/pm/i.test(m[3] || "") && h < 12) h += 12; if (/am/i.test(m[3] || "") && h === 12) h = 0; out.push({ t: `${pad(h)}:${m[2]}`, i: m.index }); } return out; }

/* ---------- lapangan terbang & syarikat penerbangan ---------- */
export const AIRPORTS = { KUL: "Kuala Lumpur", PEN: "Pulau Pinang", BKI: "Kota Kinabalu", KCH: "Kuching", JHB: "Johor Bahru", LGK: "Langkawi", KBR: "Kota Bharu", KUA: "Kuantan", TGG: "Kuala Terengganu", SZB: "Subang", HND: "Tokyo Haneda", NRT: "Tokyo Narita", KIX: "Osaka Kansai", ITM: "Osaka Itami", NGO: "Nagoya", FUK: "Fukuoka", CTS: "Sapporo", OKA: "Okinawa", ICN: "Seoul Incheon", GMP: "Seoul Gimpo", PUS: "Busan", CJU: "Jeju", BKK: "Bangkok Suvarnabhumi", DMK: "Bangkok Don Mueang", HKT: "Phuket", CNX: "Chiang Mai", HDY: "Hat Yai", DPS: "Bali", CGK: "Jakarta", BDO: "Bandung", KJT: "Kertajati", SUB: "Surabaya", JOG: "Yogyakarta", YIA: "Yogyakarta", KNO: "Medan", LOP: "Lombok", IST: "Istanbul", SAW: "Istanbul Sabiha", TPE: "Taipei Taoyuan", TSA: "Taipei Songshan", KHH: "Kaohsiung", JED: "Jeddah", MED: "Madinah", RUH: "Riyadh", TIF: "Taif", SIN: "Singapura", HKG: "Hong Kong", MFM: "Macau", PVG: "Shanghai", PEK: "Beijing", PKX: "Beijing Daxing", CAN: "Guangzhou", SZX: "Shenzhen", CTU: "Chengdu", KMG: "Kunming", SGN: "Ho Chi Minh", HAN: "Hanoi", DAD: "Da Nang", MNL: "Manila", CEB: "Cebu", DXB: "Dubai", AUH: "Abu Dhabi", DOH: "Doha", CAI: "Kaherah", AMM: "Amman", LHR: "London Heathrow", LGW: "London Gatwick", CDG: "Paris", FRA: "Frankfurt", AMS: "Amsterdam", MUC: "Munich", ZRH: "Zurich", FCO: "Rom", MAD: "Madrid", BCN: "Barcelona", SYD: "Sydney", MEL: "Melbourne", PER: "Perth", AKL: "Auckland", DEL: "Delhi", BOM: "Mumbai", MLE: "Male", CMB: "Colombo", KTM: "Kathmandu", DAC: "Dhaka", LAX: "Los Angeles", JFK: "New York", SFO: "San Francisco" };
const AIRLINES = { MH: "Malaysia Airlines", AK: "AirAsia", D7: "AirAsia X", FD: "Thai AirAsia", QZ: "Indonesia AirAsia", Z2: "Philippines AirAsia", OD: "Batik Air Malaysia", ID: "Batik Air", JT: "Lion Air", FY: "Firefly", MXD: "Batik Air", SQ: "Singapore Airlines", TR: "Scoot", "3K": "Jetstar Asia", JL: "Japan Airlines", NH: "ANA", MM: "Peach", GK: "Jetstar Japan", KE: "Korean Air", OZ: "Asiana", "7C": "Jeju Air", LJ: "Jin Air", TW: "T'way", TG: "Thai Airways", WE: "Thai Smile", SL: "Thai Lion Air", GA: "Garuda Indonesia", TK: "Turkish Airlines", PC: "Pegasus", EK: "Emirates", QR: "Qatar Airways", EY: "Etihad", SV: "Saudia", XY: "flynas", F3: "flyadeal", CX: "Cathay Pacific", CI: "China Airlines", BR: "EVA Air", IT: "Tigerair Taiwan", VN: "Vietnam Airlines", VJ: "VietJet", MU: "China Eastern", CZ: "China Southern", CA: "Air China", PR: "Philippine Airlines", "5J": "Cebu Pacific", BA: "British Airways", AF: "Air France", KL: "KLM", LH: "Lufthansa", QF: "Qantas", JQ: "Jetstar", NZ: "Air New Zealand", UL: "SriLankan", AI: "Air India", "6E": "IndiGo", WY: "Oman Air", MS: "EgyptAir", RJ: "Royal Jordanian" };
const AL_RE = new RegExp("\\b(" + Object.keys(AIRLINES).sort((a, b) => b.length - a.length).join("|") + ")\\s?-?(\\d{1,4})\\b", "g");

/* ---------- pengesan ---------- */
function detectFlights(lines) {
  const text = lines.join("\n"), flights = [], seen = new Set(); let m;
  const pnr = (text.match(/(?:booking\s*(?:ref(?:erence)?|code|no\.?|number)|pnr|kod\s*tempahan|reservation\s*(?:code|number)|confirmation\s*(?:code|number)|nombor\s*tempahan)\s*[:#]?\s*([A-Z0-9]{5,8})\b/i) || [])[1] || "";
  AL_RE.lastIndex = 0;
  const hits = []; while ((m = AL_RE.exec(text))) hits.push({ code: m[1], num: m[2], i: m.index });
  for (let h = 0; h < hits.length; h++) {
    const { code, num, i } = hits[h], no = code + num; if (seen.has(no)) continue;
    // Tetingkap: dari nombor penerbangan ini hingga nombor seterusnya (elak bercampur dengan penerbangan lain)
    const end = Math.min(hits[h + 1]?.i ?? text.length, i + 480);
    let win = text.slice(i, end);
    const apIn = w => [...new Set([...w.matchAll(/\b([A-Z]{3})\b/g)].map(x => x[1]).filter(c => AIRPORTS[c]))];
    let uniq = apIn(win);
    if (uniq.length < 2 || !findDates(win).length) { win = text.slice(Math.max(hits[h - 1] ? hits[h - 1].i + 6 : 0, i - 220), end); uniq = apIn(win); }
    if (uniq.length < 2) continue; // bukan nombor penerbangan sebenar
    seen.add(no);
    const ds = findDates(win), ts = findTimes(win);
    const dep = ds[0]?.iso || "", arrD = ds[1]?.iso || dep;
    const seat = (win.match(/\bseat\s*[:#]?\s*(\d{1,2}[A-K])\b/i) || [])[1] || "";
    const term = (win.match(/\bterminal\s*[:#]?\s*([A-Z0-9]{1,3})\b/i) || [])[1] || "";
    const bag = (win.match(/(\d{1,2})\s?kg/i) || [])[1];
    flights.push({ airline: AIRLINES[code] || code, no, from: uniq[0], to: uniq[1], depDate: dep, depTime: ts[0]?.t || "", arrDate: arrD, arrTime: ts[1]?.t || "", pnr, seat, terminal: term, baggage: bag ? bag + " kg" : "" });
  }
  return flights;
}
function detectHotels(lines) {
  const text = lines.join("\n"); const out = [];
  const ci = text.match(/check[\s-]?in[^\n\d]{0,40}([^\n]{0,40})/i), co = text.match(/check[\s-]?out[^\n\d]{0,40}([^\n]{0,40})/i);
  if (!ci || !co) return out;
  const d1 = findDates(ci[1])[0]?.iso || findDates(text.slice(ci.index, ci.index + 200))[0]?.iso, d2 = findDates(co[1])[0]?.iso || findDates(text.slice(co.index, co.index + 200))[0]?.iso;
  if (!d1 || !d2) return out;
  const nights = Math.max(1, Math.round((new Date(d2) - new Date(d1)) / 864e5));
  const nameLine = lines.find(l => /\b(hotel|inn|resort|hostel|apartment|residence|suites?|ryokan|villa|homestay|guesthouse)\b/i.test(l) && l.length < 90 && !/check/i.test(l)) || "";
  const ref = (text.match(/(?:booking|confirmation|reservation|itinerary)\s*(?:id|no\.?|number|code|#)?\s*[:#]?\s*((?=[A-Z0-9-]*\d)[A-Z0-9-]{6,14})\b/i) || [])[1] || "";
  const tot = text.match(/(?:total(?:\s+price)?|jumlah|amount paid|grand total)\s*(?:\([^)]*\))?\s*[:\-]?\s*([A-Z]{3}|RM|¥|₩|\$|€|£|฿)?\s?([\d,]+(?:\.\d{1,2})?)/i);
  out.push({ name: nameLine.replace(/\s{2,}/g, " ").slice(0, 80), checkIn: d1, checkOut: d2, nights, ref, total: tot ? +tot[2].replace(/,/g, "") : 0, totalCur: tot?.[1] || "" });
  return out;
}
function detectItinerary(lines) { // "Day 1 / Hari 1" + baris bermula dengan masa
  const days = []; let cur = null;
  lines.forEach(l => {
    const h = l.match(/^(?:day|hari)\s*(\d{1,2})\b[\s:–-]*(.*)$/i);
    if (h) { cur = { title: h[2].trim() || "Hari " + h[1], items: [] }; days.push(cur); return; }
    const t = l.match(/^([01]?\d|2[0-3])[:.]([0-5]\d)\s*(?:am|pm)?\s*[-–:]?\s*(.+)$/i);
    if (t && cur) cur.items.push({ time: `${pad(+t[1])}:${t[2]}`, title: t[3].slice(0, 120) });
  });
  return days.filter(d => d.items.length);
}
const HEAD = { date: /^(tarikh|date|tgl|tanggal)\b/i, day: /^(hari|day)$/i, time: /^(masa|time|waktu|jam)\b/i, title: /^(aktiviti|activity|activities|acara|program|tajuk|title|agenda|itinerari|itinerary|perkara)\b/i, place: /^(tempat|lokasi|location|place|venue|alamat)\b/i, cost: /^(kos|harga|cost|price|bayaran|amount|rm|belanja|anggaran)\b/i, note: /^(nota|note|notes|catatan|remark|remarks)\b/i };
function detectSheet(rows) {
  if (!rows.length) return [];
  let hi = rows.findIndex(r => r.filter(c => Object.values(HEAD).some(re => re.test(String(c).trim()))).length >= 2);
  const col = {}; if (hi >= 0) rows[hi].forEach((c, i) => { for (const [k, re] of Object.entries(HEAD)) if (re.test(String(c).trim()) && col[k] == null) col[k] = i; });
  else { hi = -1; Object.assign(col, { date: 0, time: 1, title: 2, place: 3, cost: 4 }); }
  if (col.title == null) col.title = col.place ?? 2;
  const days = new Map(); let lastKey = "1";
  rows.slice(hi + 1).forEach(r => {
    const g = k => col[k] != null ? String(r[col[k]] ?? "").trim() : "";
    let key = g("date") || g("day"); if (!key) key = lastKey; lastKey = key;
    const title = g("title") || g("place"); if (!title) return;
    const d = findDates(key)[0]?.iso || "";
    if (!days.has(key)) days.set(key, { key, date: d, title: d ? "" : (/^\d+$/.test(key) ? "Hari " + key : key), items: [] });
    const tm = findTimes(g("time"))[0]?.t || "";
    const cost = parseFloat(g("cost").replace(/[^\d.]/g, "")) || 0;
    days.get(key).items.push({ time: tm, title: title.slice(0, 120), place: g("place") !== title ? g("place") : "", amount: cost, note: g("note") });
  });
  return [...days.values()];
}

/* ---------- utama ---------- */
export async function analyse(file) {
  const name = file.name.toLowerCase(); let lines = [], sheet = null;
  if (name.endsWith(".pdf") || file.type === "application/pdf") lines = await pdfText(file);
  else if (/\.(xlsx|xls|csv|ods)$/.test(name)) { sheet = await sheetRows(file); lines = sheet.map(r => r.join(" ")); }
  else if (/\.(txt)$/.test(name)) lines = (await file.text()).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  else return { kind: "file", lines: [], flights: [], hotels: [], days: [] };
  const flights = detectFlights(lines), hotels = detectHotels(lines);
  const days = sheet ? detectSheet(sheet) : detectItinerary(lines);
  const kind = flights.length ? "flight" : hotels.length ? "hotel" : days.length ? "itinerary" : "other";
  return { kind, lines, flights, hotels, days };
}
// Gambar kecil untuk aktiviti (jimat ruang sync): ubah saiz ke 480px JPEG
export function shrinkImage(file, max = 480) {
  return new Promise((res, rej) => { const img = new Image(); img.onload = () => { const s = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = Math.round(img.width * s); c.height = Math.round(img.height * s); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL("image/jpeg", .72)); URL.revokeObjectURL(img.src); }; img.onerror = rej; img.src = URL.createObjectURL(file); });
}
// Gambar tempat daripada Wikipedia (percuma, tanpa kunci)
const wikiCache = new Map();
export async function wikiThumb(q, size = 480) {
  if (!q) return null; const k = "jk.c.wiki." + (size !== 480 ? size + "." : "") + q.toLowerCase();
  if (wikiCache.has(k)) return wikiCache.get(k);
  try { const c = localStorage.getItem(k); if (c !== null) { const v = c === "" ? null : c; wikiCache.set(k, v); return v; } } catch (e) {}
  let url = null;
  try {
    const s = await (await fetch(`https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=1&prop=pageimages&piprop=thumbnail&pithumbsize=${size}`)).json();
    const p = s.query && Object.values(s.query.pages)[0]; url = p?.thumbnail?.source || null;
  } catch (e) { return null; }
  wikiCache.set(k, url); try { localStorage.setItem(k, url || ""); } catch (e) {}
  return url;
}
