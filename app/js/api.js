// Panggilan rangkaian. Semua sumber luar di sini PERCUMA dan tanpa kunci API.
const cache = new Map();
function ckey(k) { return "jk.c." + k; }
function cget(k, maxAgeMs) {
  if (cache.has(k)) return cache.get(k);
  try { const r = JSON.parse(localStorage.getItem(ckey(k)) || "null"); if (r && Date.now() - r.t < maxAgeMs) { cache.set(k, r.v); return r.v; } } catch (e) {}
  return undefined;
}
function cset(k, v) { cache.set(k, v); try { localStorage.setItem(ckey(k), JSON.stringify({ t: Date.now(), v })); } catch (e) {} }
async function getJSON(url, opt) { const r = await fetch(url, opt); if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); }
const H = 3600e3, D = 24 * H;

/* Kadar tukaran: Frankfurter (ECB), fallback open.er-api.com */
export async function fetchRate(cur) {
  if (cur === "MYR") return { rate: 1, date: "", src: "" };
  const k = "rate." + cur, c = cget(k, 6 * H); if (c) return c;
  let out;
  try { const j = await getJSON(`https://api.frankfurter.app/latest?from=${cur}&to=MYR`); if (j.rates?.MYR) out = { rate: j.rates.MYR, date: j.date, src: "ECB (Frankfurter)" }; } catch (e) {}
  if (!out) { const j = await getJSON("https://open.er-api.com/v6/latest/USD"); if (j.rates?.MYR && j.rates[cur]) out = { rate: j.rates.MYR / j.rates[cur], date: (j.time_last_update_utc || "").slice(5, 16), src: "ExchangeRate-API" }; }
  if (!out) throw new Error("no rate"); cset(k, out); return out;
}

/* Geokod bandar (Open-Meteo) & tempat (Nominatim/OSM) */
export async function geocodeCity(q) {
  const k = "city." + q.toLowerCase(), c = cget(k, 30 * D); if (c) return c;
  const name = q.split(",")[0].trim();
  const j = await getJSON(`https://geocoding-api.open-meteo.com/v1/search?count=5&language=en&name=${encodeURIComponent(name)}`);
  const r = j.results?.[0]; if (!r) return null;
  const v = { lat: r.latitude, lng: r.longitude, tz: r.timezone, cc: r.country_code, name: r.name + (r.country ? ", " + r.country : "") };
  cset(k, v); return v;
}
let lastNom = 0;
export async function geocodePlace(q, near) {
  const k = "place." + q.toLowerCase(), c = cget(k, 60 * D); if (c !== undefined) return c;
  const wait = Math.max(0, lastNom + 1100 - Date.now()); if (wait) await new Promise(r => setTimeout(r, wait)); lastNom = Date.now();
  let url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`;
  if (near?.lat != null) { const d = 1.2; url += `&viewbox=${near.lng - d},${near.lat + d},${near.lng + d},${near.lat - d}`; }
  const j = await getJSON(url, { headers: { "Accept-Language": "en" } });
  const v = j[0] ? { lat: +j[0].lat, lng: +j[0].lon, label: j[0].display_name } : null;
  cset(k, v); return v;
}

/* Cuaca: ramalan (≤16 hari) atau data tahun lepas pada tarikh sama */
export async function fetchWeather(lat, lng, startISO, days) {
  const s = new Date(startISO + "T00:00:00"), e = new Date(s); e.setDate(e.getDate() + days - 1);
  const f = d => d.toISOString().slice(0, 10), now = new Date(); now.setHours(0, 0, 0, 0);
  const ahead = (e - now) / D;
  const k = `wx.${lat.toFixed(2)},${lng.toFixed(2)}.${startISO}.${days}`, c = cget(k, 3 * H); if (c) return c;
  let out;
  if (ahead <= 15 && (s - now) / D >= -1) {
    const j = await getJSON(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=auto&start_date=${f(s)}&end_date=${f(e)}`);
    out = { mode: "forecast", days: j.daily.time.map((d, i) => ({ date: d, max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rain: j.daily.precipitation_probability_max[i], code: j.daily.weather_code[i] })) };
  } else {
    const s2 = new Date(s), e2 = new Date(e), limit = new Date(now - 3 * D);
    do { s2.setFullYear(s2.getFullYear() - 1); e2.setFullYear(e2.getFullYear() - 1); } while (e2 > limit);
    const j = await getJSON(`https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=auto&start_date=${f(s2)}&end_date=${f(e2)}`);
    out = { mode: "history", year: s2.getFullYear(), days: j.daily.time.map((d, i) => ({ date: d, max: j.daily.temperature_2m_max[i], min: j.daily.temperature_2m_min[i], rainMm: j.daily.precipitation_sum[i], code: j.daily.weather_code[i] })) };
  }
  cset(k, out); return out;
}
export const WX = c => c == null ? ["—", ""] : c === 0 ? ["☀", "Cerah"] : c <= 2 ? ["🌤", "Sebahagian cerah"] : c === 3 ? ["☁", "Mendung"] : c <= 48 ? ["🌫", "Berkabus"] : c <= 57 ? ["🌦", "Gerimis"] : c <= 67 ? ["🌧", "Hujan"] : c <= 77 ? ["❄", "Salji"] : c <= 82 ? ["🌧", "Hujan lebat"] : c <= 86 ? ["❄", "Salji lebat"] : ["⛈", "Ribut petir"];

/* Waktu solat: Aladhan */
export async function fetchPrayer(lat, lng, dateISO, method = 3) {
  const [y, m, d] = dateISO.split("-");
  const k = `pr.${lat.toFixed(2)},${lng.toFixed(2)}.${dateISO}.${method}`, c = cget(k, 30 * D); if (c) return c;
  const j = await getJSON(`https://api.aladhan.com/v1/timings/${d}-${m}-${y}?latitude=${lat}&longitude=${lng}&method=${method}`);
  const tm = j.data.timings; const v = { Subuh: tm.Fajr, Syuruk: tm.Sunrise, Zohor: tm.Dhuhr, Asar: tm.Asr, Maghrib: tm.Maghrib, Isyak: tm.Isha, hijri: j.data.date?.hijri ? `${j.data.date.hijri.day} ${j.data.date.hijri.month.en} ${j.data.date.hijri.year}` : "" };
  cset(k, v); return v;
}

/* Masjid & makanan halal berdekatan: Overpass (OSM) */
export async function fetchHalal(lat, lng, radius = 1500) {
  const k = `halal.${lat.toFixed(3)},${lng.toFixed(3)}.${radius}`, c = cget(k, 7 * D); if (c) return c;
  const a = `(around:${radius},${lat},${lng})`;
  const q = `[out:json][timeout:25];(nwr${a}[amenity=place_of_worship][religion=muslim];nwr${a}["diet:halal"~"yes|only"];nwr${a}[amenity~"restaurant|fast_food|cafe"][cuisine~"halal|muslim|turkish|arab|indonesian|malaysian|indian|pakistani",i];);out center 60;`;
  let j = null;
  for (const ep of ["https://overpass-api.de/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass.private.coffee/api/interpreter"]) {
    try { j = await getJSON(ep + "?data=" + encodeURIComponent(q), { signal: AbortSignal.timeout ? AbortSignal.timeout(12000) : undefined }); break; } catch (e) {}
  }
  if (!j) throw new Error("overpass");
  const v = j.elements.map(e => {
    const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon, tg = e.tags || {};
    const mosque = tg.amenity === "place_of_worship";
    return { name: tg.name || tg["name:en"] || (mosque ? "Masjid / surau" : "Restoran"), nameEn: tg["name:en"] || "", lat: la, lng: lo, kind: mosque ? "mosque" : "food",
      halal: /yes|only/.test(tg["diet:halal"] || "") || /halal/i.test(tg.cuisine || ""), cuisine: tg.cuisine || "" };
  }).filter(x => x.lat != null);
  cset(k, v); return v;
}

/* Masa tempatan */
export function localTime(tz) {
  try { return new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", weekday: "short" }).format(new Date()); } catch (e) { return ""; }
}
export function tzOffsetHours(tz) {
  try {
    const now = new Date(), f = z => { const p = new Intl.DateTimeFormat("en-US", { timeZone: z, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(now); const g = n => +p.find(x => x.type === n).value; return Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute")); };
    return (f(tz) - f("Asia/Kuala_Lumpur")) / H;
  } catch (e) { return null; }
}

/* ---------- Backend sendiri (PHP) ---------- */
export const API_BASE = "../api/";
export async function api(action, body, method) {
  const opt = { method: method || (body ? "POST" : "GET"), credentials: "same-origin", headers: { "X-Requested-With": "JalanKira" } };
  if (body instanceof FormData) opt.body = body;
  else if (body) { opt.body = JSON.stringify(body); opt.headers["Content-Type"] = "application/json"; }
  let r; try { r = await fetch(API_BASE + "?a=" + action, opt); } catch (e) { const er = new Error("offline"); er.offline = true; throw er; }
  let j = null; try { j = await r.json(); } catch (e) {}
  if (!r.ok) { const er = new Error(j?.error || "HTTP " + r.status); er.status = r.status; er.data = j; throw er; }
  return j;
}
