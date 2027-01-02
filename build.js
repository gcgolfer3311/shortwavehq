// ShortwaveHQ static page generator
// Runs on Netlify at deploy time: reads the SCH database from data/schedule.json
// (written by schedule_update.py / GitHub Actions) and generates individual
// landing pages for every station, frequency, and band, plus a sitemap.xml
// and robots.txt. No dependencies — Node built-ins only.
//
// Netlify runs this via netlify.toml:  command = "node build.js", publish = "dist"

var fs = require("fs");
var path = require("path");
// ── Gear box: one small, honest "radio to hear this" box with affiliate
// links, built only from data/radios.json (verified Amazon /dp/ links).
var GEAR = (function () {
  try { var d = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "radios.json"), "utf8")); var m = {}; d.radios.forEach(function (r) { m[r.slug] = r; }); return m; } catch (e) { return {}; }
})();
var GEAR_PICKS = [
  ["zhiwhis-zws-a330", "Our tested pick: shortwave with SSB plus VHF/UHF and recording; it pulled in AM stations 800+ miles away in our test"],
  ["tecsun-pl-330", "Best all-round: full shortwave, SSB and synchronous AM in a shirt-pocket radio"],
  ["xhdata-d-808", "Best value: SSB plus the aircraft band and RDS"]
];

// Amazon.co.jp Associates tracking ID (ends in -22). Empty = plain
// amazon.co.jp search links with no tag and no JP disclosure line.
var JP_TAG = "shortwave1877-22";
var AMZ_TAG = "shortwave1877-20";
function amzSearch(q) { return "https://www.amazon.com/s?k=" + encodeURIComponent(q) + "&tag=" + AMZ_TAG; }
var HB_ITEMS = {
  first: [
    ["Only hearing static", "Longwire antenna kit", "Wire clipped to your radio\u2019s antenna and run out a window is the biggest single upgrade for most portables.", "https://www.amazon.com/dp/B07PZ96BZZ?tag=" + AMZ_TAG],
    ["Faint voices", "Wired headphones", "Weak stations are much easier to follow on headphones than on a small speaker. Check that your radio has a 3.5 mm jack.", amzSearch("wired headphones 3.5mm over ear")],
    ["Radios that take AA cells", "Rechargeable AA batteries", "Battery power avoids the buzz many USB chargers add. Skip these if your radio has a built-in battery.", amzSearch("rechargeable AA batteries NiMH with charger")]
  ],
  sw: [
    ["Outdoor wire antenna", "Longwire antenna kit", "Wire clipped to your radio\u2019s antenna and run outdoors or out a window is the biggest single upgrade for most portables.", "https://www.amazon.com/dp/B07PZ96BZZ?tag=" + AMZ_TAG],
    ["Noisy house or apartment", "Shortwave loop antenna", "A loop antenna usually picks up less of the buzz from chargers, LED lights and TVs than a plain wire does.", amzSearch("shortwave loop antenna")],
    ["Fading, weak signals", "Tecsun PL-330", "Synchronous AM steadies fading stations and SSB opens up ham and utility signals, in a pocket-size radio.", "https://www.amazon.com/dp/B0921HN6QM?tag=" + AMZ_TAG]
  ],
  am: [
    ["Distant AM at night", "Tecsun AN-200 loop", "A tuned loop that sits next to your radio. Turn it to boost the station you want and null the one you don\u2019t.", amzSearch("Tecsun AN-200 AM loop antenna")],
    ["Better AM filters", "Tecsun PL-330", "Narrow bandwidths and synchronous AM help split two stations on the same channel.", "https://www.amazon.com/dp/B0921HN6QM?tag=" + AMZ_TAG],
    ["Electrical buzz", "Noise-cancelling loop", "Shielded loops reject nearby electrical noise better than a radio\u2019s built-in antenna.", amzSearch("AM loop antenna shielded")]
  ],
  radio: [
    ["Tested by us", "ZHIWHIS ZWS-A330", "Shortwave with SSB plus VHF/UHF and recording, tested hands-on by ShortwaveHQ.", "https://www.amazon.com/dp/B0H8ZPQZTP?tag=" + AMZ_TAG],
    ["Best all-round", "Tecsun PL-330", "Full shortwave, SSB and synchronous AM in a pocket-size radio.", "https://www.amazon.com/dp/B0921HN6QM?tag=" + AMZ_TAG],
    ["Best value with SSB", "XHDATA D-808", "Full shortwave with SSB, plus the aircraft band, at a budget price.", "https://www.amazon.com/dp/B0DCFZYMHY?tag=" + AMZ_TAG]
  ]
};
var JP_BOX_PICKS = [
  ["初心者・持ち歩きに", "Tecsun PL-330", "手のひらサイズで短波の全域を受信。SSB と同期検波にも対応します。"],
  ["SSB と航空無線も", "XHDATA D-808", "SSB に加えて航空無線のバンドも受信できる、手ごろな価格帯のラジオです。"],
  ["室内のノイズ対策に", "短波用ループアンテナ", "ループアンテナは、家電などのノイズを拾いにくいのが特長です。"]
];

// Black Friday / Cyber Monday banner. Shown only on builds inside the
// window (the nightly rebuild removes it automatically afterwards).
var SALE_END = Date.UTC(2026, 11, 2, 8, 0); // Dec 2 08:00 UTC = end of Cyber Monday in US time zones
var SALE_ON = Date.now() < SALE_END;
var SALE_BAR = "<div style=\"background:#c0392b;color:#fff;text-align:center;font-family:'IBM Plex Mono',monospace;font-size:.72rem;letter-spacing:.04em;padding:.55rem .8rem;line-height:1.5\"><strong>Black Friday &amp; Cyber Monday:</strong> the shortwave radios worth buying on sale, and how to tell a real deal \u2192 <a href=\"/black-friday-shortwave-radio-deals/\" style=\"color:#fff;font-weight:700\">See the picks</a></div>";

var SITE = "https://hqshortwaveradio.com";

// ── Live on-air status helpers (computed once per build) ──────────────
// Station pages get a real, static, plain-English sentence stating
// whether the station is scheduled to be on air as of build time — the
// exact "X is/isn't broadcasting right now" pattern search engines lift
// into rich snippets. This is honestly timestamped (not claimed as
// true real-time), and the daily rebuild keeps it fresh; a live-search
// link is also kept for up-to-the-minute checking between builds.
var BUILD_NOW = new Date();
// Year used in titles and copy; rolls over automatically with the nightly build.
var YR = String(BUILD_NOW.getUTCFullYear());
var BUILD_NOW_MIN = BUILD_NOW.getUTCHours() * 60 + BUILD_NOW.getUTCMinutes();
var BUILD_NOW_LABEL = BUILD_NOW.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
  + ", " + String(BUILD_NOW.getUTCHours()).padStart(2, "0") + ":" + String(BUILD_NOW.getUTCMinutes()).padStart(2, "0") + " UTC";
function isActiveWindow(s, e, nowMin) {
  if (e >= 1440) { var e2 = e - 1440; return nowMin >= s || nowMin < e2; }
  if (e < s) return nowMin >= s || nowMin < e; // window wraps past midnight, e.g. 2300-0100
  return s <= nowMin && nowMin < e;
}
// Broadcasts EIBI lists without dates but that air on one day only. They must not
// show as "on air" every evening or get a daily repeating calendar entry.
var ONE_DAY = [{ re: /^NDR Gru. an Bord$/, y: 2026, m: 11, d: 24, label: "Thursday, December 24, 2026", page: "/christmas/" }];
function oneDay(stn) { for (var i = 0; i < ONE_DAY.length; i++) if (ONE_DAY[i].re.test(stn || "")) return ONE_DAY[i]; return null; }
function rowActive(r) {
  var o = oneDay(r.stn);
  if (o && (BUILD_NOW.getUTCFullYear() !== o.y || BUILD_NOW.getUTCMonth() !== o.m || BUILD_NOW.getUTCDate() !== o.d)) return false;
  return isActiveWindow(r.s, r.e, BUILD_NOW_MIN);
}
function rowWait(r) {
  var o = oneDay(r.stn);
  if (!o) return minutesUntilStart(r.s, BUILD_NOW_MIN);
  var w = (Date.UTC(o.y, o.m, o.d, 0, r.s) - BUILD_NOW.getTime()) / 60000;
  return w >= 0 && w < 1440 ? w : Infinity;
}
function minutesUntilStart(s, nowMin) {
  return s >= nowMin ? s - nowMin : (1440 - nowMin) + s;
}
function oneDayBox(o, name) {
  var past = BUILD_NOW.getTime() > Date.UTC(o.y, o.m, o.d, 22, 0);
  return "<div class=\"card\" style=\"background:#10261d;border:1px solid #2f6b3f;border-radius:8px;padding:.9rem 1rem;margin:.8rem 0\"><strong>" + esc(name) + " is a once-a-year broadcast.</strong> " + (past ? "This season's went out on " : "It airs only on ") + o.label + ", not daily. The times below are for that day. <a href=\"" + o.page + "\">Christmas Eve guide with your local time \u2192</a></div>";
}
function liveStatusSentence(name, rows, freqLabelFn) {
  var active = null;
  for (var i = 0; i < rows.length; i++) { if (rowActive(rows[i])) { active = rows[i]; break; } }
  if (active) {
    return "<strong>As of " + BUILD_NOW_LABEL + ", " + esc(name) + " is scheduled to be broadcasting</strong> on "
      + freqLabelFn(active) + (active.tgt ? " to " + esc(active.tgt) : "") + ".";
  }
  var next = null, bestWait = Infinity;
  for (var j = 0; j < rows.length; j++) {
    var w = rowWait(rows[j]);
    if (w < bestWait) { bestWait = w; next = rows[j]; }
  }
  var nextStr = next ? " Next scheduled transmission is " + freqLabelFn(next) + " at " + fmtTime(next.s) + " UTC." : "";
  return "<strong>As of " + BUILD_NOW_LABEL + ", " + esc(name) + " is not currently scheduled to be broadcasting.</strong>" + nextStr;
}
function liveFrequencyStatusSentence(khzLabel, rows) {
  var active = null;
  for (var i = 0; i < rows.length; i++) { if (rowActive(rows[i])) { active = rows[i]; break; } }
  if (active) {
    return "<strong>As of " + BUILD_NOW_LABEL + ", " + esc(active.stn) + " is scheduled to be on the air on " + khzLabel + " kHz</strong>" + (active.tgt ? " to " + esc(active.tgt) : "") + ".";
  }
  var next = null, bestWait = Infinity;
  for (var j = 0; j < rows.length; j++) {
    var w = rowWait(rows[j]);
    if (w < bestWait) { bestWait = w; next = rows[j]; }
  }
  var nextStr = next ? " Next scheduled station is " + esc(next.stn) + " at " + fmtTime(next.s) + " UTC." : "";
  return "<strong>As of " + BUILD_NOW_LABEL + ", nothing is currently scheduled to be on the air on " + khzLabel + " kHz.</strong>" + nextStr;
}


// ── SEO: Placeholder station names to skip entirely ──────────────
var STATION_BLACKLIST = [
  "filler music","various stations","various","test","unknown",
  "music filler","filler","interval signal","unid","unidentified"
];
function isPlaceholder(name){
  return STATION_BLACKLIST.indexOf(name.toLowerCase().trim()) >= 0;
}

// ── SEO: Minimum schedule entries to index ───────────────────────
var MIN_STATION_ENTRIES = 3;  // station pages with fewer entries get noindex
var MIN_FREQ_ENTRIES = 2;     // frequency pages with fewer stations get noindex
var OUT = path.join(__dirname, "dist");
var TODAY = new Date().toISOString().slice(0, 10);

// ── 1. Load SCH from data/schedule.json (full EIBI dataset) ─────
var schedPath = path.join(__dirname, "data", "schedule.json");
var SCH;
if (fs.existsSync(schedPath)) {
  try {
    var schedData = JSON.parse(fs.readFileSync(schedPath, "utf8"));
    SCH = schedData.sch || schedData;
    console.log("Loaded " + SCH.length + " schedule rows from data/schedule.json (updated: " + (schedData.updated_utc || "unknown") + ")");
  } catch(e) {
    console.error("BUILD FAILED: could not parse data/schedule.json: " + e.message);
    process.exit(1);
  }
} else {
  // Fallback: read from index.html for local dev without the data file
  console.log("WARNING: data/schedule.json not found, falling back to index.html SCH array");
  var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
  var start = html.indexOf("var SCH=[");
  if (start < 0) { console.error("BUILD FAILED: no data/schedule.json and no SCH in index.html"); process.exit(1); }
  var end = html.indexOf("\n];", start);
  var arrText = html.slice(start + "var SCH=".length, end + 2);
  try { SCH = new Function("return " + arrText + ";")(); }
  catch (e) { console.error("BUILD FAILED: could not parse SCH: " + e.message); process.exit(1); }
  console.log("Parsed " + SCH.length + " schedule rows from index.html (fallback)");
}

// ── 1b. Season label (A/B + year, e.g. B-26) from the schedule's own metadata ──
// Everything season-specific (page text, the /season-change/ tracker, the
// saved season snapshots) keys off this, so nothing needs hand-editing
// when EIBI rolls from one season to the next.
function lastSundayUTC(y, m) { var d = new Date(Date.UTC(y, m + 1, 0)); d.setUTCDate(d.getUTCDate() - d.getUTCDay()); return d; }
function seasonStart(letter, yy) { var y = 2000 + yy; return letter === "a" ? lastSundayUTC(y, 2) : lastSundayUTC(y, 9); }
function nextSeason(letter, yy) { return letter === "a" ? { letter: "b", yy: yy } : { letter: "a", yy: (yy + 1) % 100 }; }
function prevSeason(letter, yy) { return letter === "a" ? { letter: "b", yy: (yy + 99) % 100 } : { letter: "a", yy: yy }; }
function seasonLabel(o) { return o.letter.toUpperCase() + "-" + (o.yy < 10 ? "0" : "") + o.yy; }
function seasonCode(o) { return o.letter + (o.yy < 10 ? "0" : "") + o.yy; }
function fmtDay(d) { return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }); }
var SEASON = (function () {
  var src = (typeof schedData !== "undefined" && schedData && schedData.source) ? String(schedData.source) : "";
  var m = src.match(/([AB])-(\d{2})/i);
  var o;
  if (m) o = { letter: m[1].toLowerCase(), yy: parseInt(m[2], 10) };
  else {
    var now = new Date(), y = now.getUTCFullYear() % 100;
    if (now >= seasonStart("b", y)) o = { letter: "b", yy: y };
    else if (now >= seasonStart("a", y)) o = { letter: "a", yy: y };
    else o = { letter: "b", yy: (y + 99) % 100 };
  }
  var nx = nextSeason(o.letter, o.yy), pv = prevSeason(o.letter, o.yy);
  o.label = seasonLabel(o); o.code = seasonCode(o);
  o.start = seasonStart(o.letter, o.yy); o.end = seasonStart(nx.letter, nx.yy);
  o.next = { letter: nx.letter, yy: nx.yy, label: seasonLabel(nx), code: seasonCode(nx), start: o.end };
  o.prev = { letter: pv.letter, yy: pv.yy, label: seasonLabel(pv), code: seasonCode(pv) };
  // A B season crosses New Year, so show both years.
  o.valid = "Valid " + (o.start.getUTCFullYear() === o.end.getUTCFullYear() ? fmtDay(o.start).replace(/, \d{4}$/, "") : fmtDay(o.start)) + " \u2013 " + fmtDay(o.end);
  return o;
})();

// ── 1c. Schedule corrections on top of EIBI (data/schedule_overrides.json) ──
// Each override replaces all EIBI rows for one station, only while its season
// matches the current season; after the season change EIBI takes over again.
var OVR_NOTES = {}, SCH_OVERRIDDEN = false;
// EIBI sometimes lists a duplicate of a station with a leading "#" (e.g. "#KBS World Radio").
// Merge those rows into the real station so it keeps one page and its normal URL.
(function () {
  var names = {};
  SCH.forEach(function (r) { if (r && r.stn) names[r.stn] = 1; });
  SCH.forEach(function (r) {
    if (r && r.stn && /^[#*+]/.test(r.stn)) { var b = r.stn.replace(/^[#*+]+\s*/, ""); if (b && names[b]) { r.stn = b; SCH_OVERRIDDEN = true; } }
  });
})();
(function () {
  var op = path.join(__dirname, "data", "schedule_overrides.json"), od;
  try { od = JSON.parse(fs.readFileSync(op, "utf8")); } catch (e) { return; }
  (od.overrides || []).forEach(function (o) {
    if (String(o.season).toLowerCase() !== SEASON.code) { console.log("Override for " + o.station + " skipped (season " + o.season + ", current " + SEASON.code + ")"); return; }
    var before = SCH.length;
    // mode "replaceFreqs": only the listed frequencies (kHz) are replaced; the
    // station's other EIBI rows stay. Default: the whole station is replaced.
    var partial = o.mode === "replaceFreqs";
    SCH = SCH.filter(function (r) { return r.stn !== o.station || (partial && (o.replace || []).indexOf(Math.round(parseFloat(r.freq) * 1000)) < 0); });
    var removed = before - SCH.length;
    (o.rows || []).forEach(function (row) {
      var t = row[0].split("-"), st = +t[0].slice(0, 2) * 60 + +t[0].slice(2), en = +t[1].slice(0, 2) * 60 + +t[1].slice(2);
      var site = (o.sites || {})[row[3]] || [row[3], 0];
      var nr = { freq: (row[2] / 1000).toFixed(3), stn: o.station, lang: row[1], s: st, e: en, tgt: row[4], type: "International", reg: o.reg || "Worldwide", kw: site[1], site: o.stationSite || site[0] };
      if (o.stationSite && site[0] !== o.stationSite) nr.tx = site[2] || site[0];
      SCH.push(nr);
    });
    SCH_OVERRIDDEN = true;
    OVR_NOTES[o.station] = "<div class=\"card\" style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #2ecc71;border-radius:6px;padding:.8rem 1rem;margin:.8rem 0;font-size:.88rem\"><strong>Schedule source:</strong> " + esc(o.source) + ", <a href=\"" + esc(o.sourceUrl) + "\" target=\"_blank\" rel=\"noopener\">" + esc(o.sourceUrl.replace(/^https?:\/\//, "")) + "</a> (" + esc(o.sourceDate) + "). " + (partial ? "This corrects " + (o.replace || []).join(" and ") + " kHz in the EIBI listing for " + SEASON.label + "; other frequencies are from EIBI." : "This replaces the EIBI listing for " + SEASON.label + ".") + (o.note ? " " + esc(o.note) : "") + "</div>";
    console.log("Override applied: " + o.station + " (" + removed + " EIBI rows replaced by " + (o.rows || []).length + " from " + o.source + ")");
  });
})();

// ── 1d. Military markers EIBI gets wrong ──
// "The Alarm" (4770 kHz) is listed as inactive by Priyom but EIBI still shows it
// on air 24/7. UVB-76 (4625 kHz) sits below the 60 m band filter in
// schedule_update.py, so it never reaches SCH. Add it unless EIBI already has 4625.
(function () {
  var before = SCH.length;
  SCH = SCH.filter(function (r) { return !(r && r.stn === "Alarm Channel Marker"); });
  if (SCH.length !== before) { SCH_OVERRIDDEN = true; console.log("Removed inactive marker: Alarm Channel Marker (4770 kHz)"); }
  if (!SCH.some(function (r) { return r && r.freq === "4.625"; })) {
    SCH.push({ freq: "4.625", stn: "UVB-76", lang: "Russian", s: 0, e: 1440, tgt: "Russia", type: "Numbers", reg: "Worldwide", kw: 0, site: "Naro-Fominsk, Russia" });
    SCH_OVERRIDDEN = true;
    console.log("Added UVB-76 on 4625 kHz (not in EIBI import)");
  }
})();

// Search-friendly titles for stations people search by a different name than
// the EIBI listing (e.g. "ashna radio" for "VoA Radio Ashna"). {F} = frequencies.
var STATION_SEO = {
  "BBC": { hubName: "BBC World Service", title: "BBC Shortwave Frequencies & Schedule" },
  "Radio Romania International": { hubTitle: "Radio Romania International English Shortwave Frequencies {Y}", hubDesc: "Radio Romania International's English shortwave frequencies and UTC times ({S}), the best frequency tonight, and how to listen online. Updated daily." },
  "VoA Radio Ashna": { title: "Radio Ashna (VOA Pashto & Dari) Frequencies & Times", desc: "Radio Ashna, VOA's Pashto and Dari service to Afghanistan, on shortwave: {F} kHz. Full {Y} schedule with UTC times and live on-air status." }
};
console.log("Schedule season: " + SEASON.label + " (" + SEASON.valid + "), next: " + SEASON.next.label);

// Re-read index.html for the template (separate from SCH load above)
var html = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");

// ── 2. Helpers ───────────────────────────────────────────────────
function slug(s) {
  return String(s).toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}
function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function pad(n) { return (n < 10 ? "0" : "") + n; }
function fmtTime(m) {
  if (m >= 1440) return "24h";
  return pad(Math.floor(m / 60) % 24) + ":" + pad(m % 60);
}
function fmtSched(r) {
  if (r.s === 0 && r.e >= 1440) return "24 hours continuous";
  return fmtTime(r.s) + "\u2013" + fmtTime(r.e) + " UTC";
}
function kHz(freq) { return Math.round(parseFloat(freq) * 1000); }
// Transmitter country of a schedule row. EIBI's ITU column ("site") is the broadcaster's home
// country; when the transmission is a relay, the real transmitter country is kept in "tx".
var SITE_FULL = { USA: "United States", UK: "United Kingdom", CVA: "Vatican City", I: "Italy", S: "Sweden", IRL: "Ireland", MLA: "Malaysia", MNG: "Mongolia", KGZ: "Kyrgyzstan", UZB: "Uzbekistan", EGY: "Egypt", TCD: "Chad", COG: "Congo", KEN: "Kenya", CTI: "C\u00f4te d'Ivoire", ARG: "Argentina", CHL: "Chile", MEX: "Mexico", TRD: "Trinidad and Tobago", FJI: "Fiji", OCE: "French Polynesia", GUM: "Guam", NOR: "Norway", AZR: "Portugal (Azores)", SUI: "Switzerland", BEL: "Belgium", ALS: "United States (Alaska)", HWA: "United States (Hawaii)", ASC: "Ascension Island", PLW: "Palau", TJK: "Tajikistan", LUX: "Luxembourg", BOT: "Botswana", ARM: "Armenia", UAE: "United Arab Emirates" };
function txOf(r) { return (r && (r.tx || r.site)) || ""; }
function uniq(arr) {
  var seen = {}, out = [];
  for (var i = 0; i < arr.length; i++) { var v = arr[i]; if (v && !seen[v]) { seen[v] = 1; out.push(v); } }
  return out;
}
function listWords(arr, max) {
  var u = uniq(arr).slice(0, max || 6);
  return u.join(", ");
}
var BANDS = [
  { name: "120 Meter Band", lo: 2.3, hi: 2.495 },
  { name: "90 Meter Band", lo: 3.2, hi: 3.4 },
  { name: "75 Meter Band", lo: 3.9, hi: 4.0 },
  { name: "60 Meter Band", lo: 4.7, hi: 5.1 },
  { name: "49 Meter Band", lo: 5.8, hi: 6.3 },
  { name: "41 Meter Band", lo: 7.1, hi: 7.6 },
  { name: "31 Meter Band", lo: 9.3, hi: 10.0 },
  { name: "25 Meter Band", lo: 11.5, hi: 12.2 },
  { name: "22 Meter Band", lo: 13.5, hi: 13.9 },
  { name: "19 Meter Band", lo: 15.0, hi: 15.9 },
  { name: "16 Meter Band", lo: 17.4, hi: 18.0 },
  { name: "13 Meter Band", lo: 21.4, hi: 21.9 },
  { name: "11 Meter Band", lo: 25.6, hi: 26.2 }
];
// ITU Radio Regulations broadcasting allocations for the shortwave meter bands (75 m and 120/90/60 m
// tropical bands are regional). BANDS above is wider on purpose so out-of-band broadcasters are grouped.
var ITU_ALLOC = { "120 Meter Band": "2300\u20132495 kHz (tropical band)", "90 Meter Band": "3200\u20133400 kHz (tropical band)", "75 Meter Band": "3950\u20134000 kHz in Europe, Africa and the Middle East and 3900\u20134000 kHz in Asia-Pacific, with none in the Americas", "60 Meter Band": "4750\u20134995 and 5005\u20135060 kHz (tropical band)", "49 Meter Band": "5900\u20136200 kHz", "41 Meter Band": "7200\u20137450 kHz, or 7300\u20137400 kHz in the Americas", "31 Meter Band": "9400\u20139900 kHz", "25 Meter Band": "11600\u201312100 kHz", "22 Meter Band": "13570\u201313870 kHz", "19 Meter Band": "15100\u201315800 kHz", "16 Meter Band": "17480\u201317900 kHz", "13 Meter Band": "21450\u201321850 kHz", "11 Meter Band": "25670\u201326100 kHz" };
function bandFor(freqMHz) {
  for (var i = 0; i < BANDS.length; i++) { if (freqMHz >= BANDS[i].lo && freqMHz <= BANDS[i].hi) return BANDS[i]; }
  return null;
}

// ── 3. Group data ────────────────────────────────────────────────
var byStation = {};   // stn -> rows[]
var byFreq = {};      // "9400" (kHz string) -> rows[]
for (var i = 0; i < SCH.length; i++) {
  var r = SCH[i];
  if (!byStation[r.stn]) byStation[r.stn] = [];
  byStation[r.stn].push(r);
  var k = String(kHz(r.freq));
  if (!byFreq[k]) byFreq[k] = [];
  byFreq[k].push(r);
}
var stationNames = Object.keys(byStation).sort();
var freqKeys = Object.keys(byFreq).map(Number).sort(function (a, b) { return a - b; });

// slug maps (collision-safe)
var stationSlug = {}, usedSlugs = {};
for (var s = 0; s < stationNames.length; s++) {
  var base = slug(stationNames[s]) || "station";
  var sl = base, n = 2;
  while (usedSlugs[sl]) { sl = base + "-" + n; n++; }
  usedSlugs[sl] = 1;
  stationSlug[stationNames[s]] = sl;
}
// Stations with a Japanese-language service get a Japanese page at
// /ja/stations/<slug>/ (min 2 Japanese broadcasts, so no thin pages).
// Review tables wrap on phones instead of being cut off at the right edge.
var RV_CSS = "<style>table td,table th{white-space:normal!important;overflow-wrap:break-word}table{table-layout:auto}table td:first-child{min-width:104px}</style>";
var JA_REV_SLUGS = ["zhiwhis-zws-a330", "choyong-lc100"]; // Japanese twins at /ja/reviews/<slug>/
var JA_ST = {};
(function () {
  var c = {};
  for (var i = 0; i < SCH.length; i++) { var r = SCH[i]; if (r && r.lang === "Japanese" && r.stn) c[r.stn] = (c[r.stn] || 0) + 1; }
  if (SCH.some(function (r) { return r && /^Radio Nikkei/.test(r.stn || ""); })) SCH.forEach(function (r) { if (r && /^Radio Nikkei/.test(r.stn || "")) c[r.stn] = Math.max(c[r.stn] || 0, 2); });
  // Well-known Japanese services keep their page with a single broadcast (they already rank in Japan).
  var JA_KEEP = { "Radio Taiwan International": 1, "Reach Beyond Australia": 1, "KBS World Radio": 1, "Voice of Mongolia": 1, "Voice of Indonesia": 1 };
  Object.keys(c).forEach(function (n) { if ((c[n] >= 2 || (c[n] >= 1 && JA_KEEP[n])) && stationSlug[n]) JA_ST[n] = c[n]; });
})();
var bandSlug = {};
for (var b = 0; b < BANDS.length; b++) bandSlug[BANDS[b].name] = slug(BANDS[b].name);

// ── 3b. Band scans (data/scans.json) ───────────────────────────────
// Your own recordings. Each scan becomes a page (/band-scans/<slug>/),
// and every station in its tracklist is matched to the schedule so the
// catch shows up on that station's page and frequency page too.
// Bad entries are skipped with a warning; the build never fails on them.
var SCANS = [], SCANS_BY_STATION = {}, SCANS_BY_FREQ = {};
function ytId(v) {
  v = String(v || "").trim();
  var m = v.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([A-Za-z0-9_-]{11})/);
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{11}$/.test(v) ? v : "";
}
function tSec(t) {
  var p = String(t == null ? "" : t).trim().split(":");
  if (!p[0] || p.length > 3) return null;
  var n = 0;
  for (var i = 0; i < p.length; i++) { if (!/^\d{1,2}$/.test(p[i]) && !(i === 0 && /^\d{1,3}$/.test(p[i]))) return null; n = n * 60 + parseInt(p[i], 10); }
  return n;
}
function tLabel(sec) { var h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), x = sec % 60; return (h ? h + ":" + pad(m) : m) + ":" + pad(x); }
var STATION_ALIASES = { "radio poland": "polish radio", "polskie radio": "polish radio", "radio havana cuba": "radio habana cuba", "rhc": "radio habana cuba",
  "rri": "radio romania international", "cri": "china radio international", "voa": "voice of america", "rfa": "radio free asia", "nhk": "nhk radio japan",
  "radio japan": "nhk radio japan", "kbs": "kbs world radio", "rti": "radio taiwan international", "vatican radio": "radio vaticana", "rnz": "rnz pacific",
  "radio new zealand": "rnz pacific", "rfi": "radio france international", "ree": "radio exterior espa\u00f1a", "twr": "trans world radio", "awr": "adventist world radio",
  "voice of turkey": "voice of turkey", "trt": "voice of turkey", "radio marti": "radio marti", "the buzzer": "uvb-76" };
function matchStation(name, khzv) {
  var q = String(name || "").trim().toLowerCase();
  if (STATION_ALIASES[q]) q = STATION_ALIASES[q];
  var onFreq = (byFreq[String(khzv)] || []).map(function (r) { return r.stn; });
  var pools = [onFreq, stationNames], i, j;
  if (q) {
    for (i = 0; i < pools.length; i++) for (j = 0; j < pools[i].length; j++) if (pools[i][j].toLowerCase() === q) return pools[i][j];
    for (i = 0; i < pools.length; i++) for (j = 0; j < pools[i].length; j++) {
      var n2 = pools[i][j].toLowerCase();
      if (q.length >= 4 && (n2.indexOf(q) === 0 || q.indexOf(n2) === 0)) return pools[i][j];
    }
    for (j = 0; j < onFreq.length; j++) if (q.length >= 4 && onFreq[j].toLowerCase().indexOf(q) >= 0) return onFreq[j];
  }
  return null;
}
try {
  var scPath = path.join(__dirname, "data", "scans.json");
  if (fs.existsSync(scPath)) {
    var scRaw = JSON.parse(fs.readFileSync(scPath, "utf8"));
    var scList = (scRaw && scRaw.scans) || [], usedScanSlugs = {};
    for (var si0 = 0; si0 < scList.length; si0++) {
      var sc = scList[si0] || {};
      var where = "scan #" + (si0 + 1) + (sc.title ? " (" + sc.title + ")" : "");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(sc.date || ""))) { console.warn("WARNING: " + where + " skipped: date must be YYYY-MM-DD"); continue; }
      var vid = ytId(sc.video);
      var tracks = [];
      (sc.tracks || []).forEach(function (t, ti) {
        if (!t) return;
        var kk = Math.round(+t.khz);
        if (!(kk >= 150 && kk <= 30000)) { console.warn("WARNING: " + where + " track " + (ti + 1) + " skipped: khz missing or invalid"); return; }
        var sec = (t.t != null && String(t.t).trim() !== "") ? tSec(t.t) : null;
        if (t.t != null && String(t.t).trim() !== "" && sec === null) console.warn("WARNING: " + where + " track " + (ti + 1) + ": time '" + t.t + "' not understood (use m:ss), shown without a timestamp");
        var st = matchStation(t.station, kk);
        tracks.push({ sec: sec, khz: kk, name: String(t.station || "").trim(), stn: st, sinpo: String(t.sinpo || "").trim(), note: String(t.note || "").trim() });
      });
      if (!tracks.length) { console.warn("WARNING: " + where + " skipped: no valid tracks"); continue; }
      var title = String(sc.title || "").trim() || ("Band scan " + sc.date);
      var sb0 = slug(sc.slug || (sc.date + " " + title)) || ("scan-" + sc.date), sbs = sb0, nn = 2;
      while (usedScanSlugs[sbs]) { sbs = sb0 + "-" + nn; nn++; }
      usedScanSlugs[sbs] = 1;
      var scanObj = { slug: sbs, title: title, date: sc.date, time: String(sc.time_utc || "").trim(), location: String(sc.location || "").trim(),
        radio: String(sc.radio || "").trim(), antenna: String(sc.antenna || "").trim(), notes: String(sc.notes || "").trim(),
        video: vid, upload: /^\d{4}-\d{2}-\d{2}$/.test(String(sc.upload_date || "")) ? sc.upload_date : sc.date, tracks: tracks };
      SCANS.push(scanObj);
      tracks.forEach(function (t) {
        if (t.stn) { (SCANS_BY_STATION[t.stn] = SCANS_BY_STATION[t.stn] || []).push({ scan: scanObj, t: t }); }
        (SCANS_BY_FREQ[String(t.khz)] = SCANS_BY_FREQ[String(t.khz)] || []).push({ scan: scanObj, t: t });
      });
    }
    SCANS.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  }
} catch (e) { SCANS = []; SCANS_BY_STATION = {}; SCANS_BY_FREQ = {}; console.warn("WARNING: data/scans.json not loaded (band scans skipped): " + e.message); }
var SCANS_OK = SCANS.length > 0;
console.log("Band scans: " + SCANS.length);
function scanPlayer(v, title, startSec) {
  var st = startSec ? "&start=" + startSec : "";
  return "<a href=\"https://www.youtube.com/watch?v=" + v + (startSec ? "&t=" + startSec : "") + "\" target=\"_blank\" rel=\"noopener\" data-v=\"" + v + "\" data-t=\"" + esc(title) + "\" onclick=\"var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/'+this.dataset.v+'?autoplay=1" + st + "';f.title=this.dataset.t;f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.style.cssText='width:100%;aspect-ratio:16/9;border:0;border-radius:6px';f.id='scan-player';this.replaceWith(f);return false;\" style=\"display:block;position:relative;border-radius:6px;overflow:hidden;background:#000;aspect-ratio:16/9;max-width:720px\" id=\"scan-player\"><img src=\"https://i.ytimg.com/vi/" + v + "/hqdefault.jpg\" alt=\"" + esc(title) + "\" loading=\"lazy\" style=\"width:100%;height:100%;object-fit:cover;opacity:.85\"><span style=\"position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:68px;height:48px;background:#c0392b;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:24px\">\u25b6</span></a>";
}

// ── 4. Page shell ────────────────────────────────────────────────
var SOC_NAV = "<a class=\"msoc\" href=\"https://www.tiktok.com/@hqshortwaveradio\" target=\"_blank\" rel=\"noopener\" aria-label=\"TikTok\" title=\"TikTok\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"#fff\" d=\"M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z\"/></svg></a><a class=\"msoc\" href=\"https://www.youtube.com/@Hqshortwaveradio\" target=\"_blank\" rel=\"noopener\" aria-label=\"YouTube\" title=\"YouTube\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"#FF0000\" d=\"M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8Z\"/><path fill=\"#fff\" d=\"M9.6 15.6V8.4L15.8 12z\"/></svg></a><a class=\"msoc\" href=\"https://www.facebook.com/Hqshortwaveradio\" target=\"_blank\" rel=\"noopener\" aria-label=\"Facebook\" title=\"Facebook\"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path fill=\"#1877F2\" d=\"M24 12.07C24 5.4 18.6 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.95.93-1.95 1.89v2.26h3.32l-.53 3.49h-2.79V24C19.61 23.1 24 18.1 24 12.07Z\"/></svg></a>";
var SOC_FOOT = " \u00b7 Follow: <a href=\"https://www.tiktok.com/@hqshortwaveradio\" target=\"_blank\" rel=\"noopener\">TikTok</a> \u00b7 <a href=\"https://www.youtube.com/@Hqshortwaveradio\" target=\"_blank\" rel=\"noopener\">YouTube</a> \u00b7 <a href=\"https://www.facebook.com/Hqshortwaveradio\" target=\"_blank\" rel=\"noopener\">Facebook</a> \u00b7 <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">Join the Listeners Group</a> \u00b7 <a href=\"https://www.reddit.com/r/ShortwaveHQ/\" target=\"_blank\" rel=\"noopener\">r/ShortwaveHQ</a> \u00b7 <a href=\"https://x.com/hqshortwave\" target=\"_blank\" rel=\"noopener\">X</a>";
function hreflangHtml(opts) {
  // opts.alts: [[lang, path], ...] for pages with translated twins. x-default
  // points at the English version when there is one.
  var alts = opts.alts || [[opts.lang || "en", opts.canonical]];
  var xd = opts.canonical;
  alts.forEach(function (a) { if (a[0] === "en") xd = a[1]; });
  return alts.map(function (a) { return "<link rel=\"alternate\" hreflang=\"" + a[0] + "\" href=\"" + SITE + a[1] + "\">"; }).join("\n")
    + "\n<link rel=\"alternate\" hreflang=\"x-default\" href=\"" + SITE + xd + "\">";
}
// Google cuts titles at ~70 characters. If a title is too long, drop the
// " | ShortwaveHQ" brand suffix first (Google shows the site name anyway).
function fitTitle(t) {
  t = String(t || "");
  if (t.length > 70 && / \| ShortwaveHQ$/.test(t)) t = t.replace(/ \| ShortwaveHQ$/, "");
  return t;
}
// Keep meta descriptions within ~160 characters: drop trailing sentences first,
// then cut at a word boundary only if one sentence is still too long.
function fitDesc(d) {
  d = String(d || "").replace(/\s+/g, " ").trim();
  if (d.length <= 160) return d;
  var parts = d.split(/(?<=[.!?])\s+(?=[A-Z0-9\u201c"])/), out = "";
  for (var i = 0; i < parts.length; i++) { var t = out ? out + " " + parts[i] : parts[i]; if (t.length > 160) break; out = t; }
  if (out.length >= 70) return out;
  var cut = d.slice(0, 158); cut = cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:\u2014-]+$/, "");
  return cut + "\u2026";
}
// One-tap shortwave logging: + Log buttons write to the SPA's "My Shack Log" (localStorage "swlog")
function swLogBtn(khz, stn, lang) {
  if (!stn || isPlaceholder(stn)) return "";
  return " <button type=\"button\" class=\"swlg\" data-swlg=\"" + esc([(khz / 1000).toFixed(3), stn, lang || ""].join("|")) + "\" aria-label=\"Log " + esc(stn) + " on " + khz + " kHz\">+ Log</button>";
}
var LOGSYNC_V = require("crypto").createHash("md5").update(fs.readFileSync(path.join(__dirname, "logsync.js"))).digest("hex").slice(0, 8);
// Pages with + Log buttons load the online backup only for listeners who turned it on.
var LOGSYNC_LD = "<script>try{if(localStorage.getItem('swsync')){var j=document.createElement('script');j.src='/logsync.js?v=" + LOGSYNC_V + "';document.body.appendChild(j)}}catch(x){}</script>";
var SWLOG_JS = "<style>.swlg{font:600 .62rem 'IBM Plex Mono',monospace;background:transparent;color:#66d98f;border:1px solid #2f6b3f;border-radius:4px;padding:4px 8px;margin-left:4px;cursor:pointer;white-space:nowrap;vertical-align:middle;line-height:1.2}.swlg:hover{background:#12301f}.swlg[disabled]{background:#12301f;cursor:default}</style>"
  + "<script>(function(){var K='swlog';"
  + "function get(){try{return JSON.parse(localStorage.getItem(K)||'[]')||[]}catch(x){return[]}}"
  + "function put(a){try{localStorage.setItem(K,JSON.stringify(a));return true}catch(x){return false}}"
  + "function p2(n){return(n<10?'0':'')+n}"
  + "function toast(t){var o=document.getElementById('swlg-t');if(o)o.remove();var d=document.createElement('div');d.id='swlg-t';d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:#1a1a1a;color:#fff;border-radius:6px;padding:10px 14px;font:600 .8rem \"IBM Plex Mono\",monospace;z-index:9999;max-width:92vw;box-shadow:0 4px 14px rgba(0,0,0,.25)';d.innerHTML=t;document.body.appendChild(d);setTimeout(function(){d.remove()},5000)}"
  + "document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button[data-swlg]');if(!b||b.disabled)return;var p=b.getAttribute('data-swlg').split('|');var now=new Date();var a=get();"
  + "var dup=a.some(function(e){return e&&String(e.f)===p[0]&&e.stn===p[1]&&e.date&&(now-new Date(e.date))<3600000});"
  + "if(!dup){a.unshift({f:p[0],stn:p[1],sig:0,notes:p[2]||'',utc:p2(now.getUTCHours())+':'+p2(now.getUTCMinutes())+' UTC',date:now.toISOString()});if(!put(a)){toast('Your browser blocked saving. Try a normal (not private) window.');return}}"
  + "var esc=function(t){return String(t).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]})};"
  + "toast((dup?'Already logged this hour: ':'Logged ')+esc(p[1])+' on '+Math.round(parseFloat(p[0])*1000)+' kHz. <a href=\"/?page=log\" style=\"color:#7fe0a5\">Open My Shack Log</a>');"
  + "b.textContent='\\u2713 Logged';b.disabled=true});"
  + "})();</script>" + LOGSYNC_LD;

function shell(opts) {
  // opts: title, desc, canonical, h1, kicker, bodyHtml, breadcrumbs [[name,url],...]
  if (opts.bodyHtml && opts.bodyHtml.indexOf("data-swlg") >= 0) opts.bodyHtml += SWLOG_JS;
  // Japanese pages without an Amazon.co.jp link get the JP radio box right after their first table.
  if (opts.lang === "ja" && JP_TAG && opts.bodyHtml && !/amazon\.co\.jp/.test(opts.bodyHtml)) {
    var jb = opts.bodyHtml, ti = jb.indexOf("</table>");
    if (ti >= 0) { ti += 8; if (jb.slice(ti, ti + 6) === "</div>") ti += 6; opts.bodyHtml = jb.slice(0, ti) + jpGearBox() + jb.slice(ti); }
    else opts.bodyHtml = jb + jpGearBox();
  }
  if (opts.canonical === "/es/") {
    var eh = "<h2>\u00bfQu\u00e9 frecuencias de onda corta emiten en espa\u00f1ol?</h2>";
    if (opts.bodyHtml.split(eh).length !== 2) throw new Error("Spanish gear box anchor missing");
    opts.bodyHtml = opts.bodyHtml.replace(eh, function () { return esGearBox() + eh; });
  }
  opts.title = fitTitle(opts.title);
  opts.desc = fitDesc(opts.desc);
  var bc = { "@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [] };
  for (var i = 0; i < opts.breadcrumbs.length; i++) {
    bc.itemListElement.push({ "@type": "ListItem", "position": i + 1, "name": opts.breadcrumbs[i][0], "item": SITE + opts.breadcrumbs[i][1] });
  }
  var RTL = opts.lang === "fa" || opts.lang === "ar";
  return "<!DOCTYPE html>\n<html lang=\"" + (opts.lang || "en") + "\"" + (RTL ? " dir=\"rtl\"" : "") + ">\n<head>\n<meta charset=\"UTF-8\">\n<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>" + esc(opts.title) + "</title>\n<meta name=\"description\" content=\"" + esc(opts.desc) + "\">\n<link rel=\"icon\" type=\"image/png\" sizes=\"192x192\" href=\"/icons/icon-192.png\">\n<link rel=\"canonical\" href=\"" + SITE + opts.canonical + "\">\n" + hreflangHtml(opts) + "\n<meta name=\"robots\" content=\"" + (opts.noindex ? "noindex,follow" : "index,follow") + "\">\n<meta property=\"og:title\" content=\"" + esc(opts.title) + "\">\n<meta property=\"og:description\" content=\"" + esc(opts.desc) + "\">\n<meta property=\"og:url\" content=\"" + SITE + opts.canonical + "\">\n<meta property=\"og:type\" content=\"website\">\n<meta property=\"og:site_name\" content=\"ShortwaveHQ\">\n<meta property=\"og:image\" content=\"" + SITE + "/og-image.png\">\n<script type=\"application/ld+json\">" + JSON.stringify(bc) + "</script>\n<link rel=\"alternate\" type=\"application/rss+xml\" title=\"ShortwaveHQ news & schedule changes\" href=\"" + SITE + "/feed.xml\">\n<script type=\"application/ld+json\">{\"@context\":\"https://schema.org\",\"@type\":\"Organization\",\"@id\":\"" + SITE + "/#org\",\"name\":\"ShortwaveHQ\",\"url\":\"" + SITE + "/\",\"logo\":\"" + SITE + "/icons/icon-512.png\",\"email\":\"hqshortwaveradio@gmail.com\",\"founder\":{\"@type\":\"Person\",\"@id\":\"" + SITE + "/about/#michael\",\"name\":\"Michael Smith\",\"alternateName\":\"KM7FMJ\",\"url\":\"" + SITE + "/about/\"},\"sameAs\":[\"https://www.youtube.com/@Hqshortwaveradio\",\"https://www.tiktok.com/@hqshortwaveradio\",\"https://www.facebook.com/Hqshortwaveradio\",\"https://www.reddit.com/r/ShortwaveHQ/\",\"https://x.com/hqshortwave\"]}</script>\n<link rel=\"preconnect\" href=\"https://fonts.googleapis.com\">\n<link href=\"https://fonts.googleapis.com/css2?family=Syne:wght@800;900&family=IBM+Plex+Mono:wght@400;600&family=Libre+Baskerville:ital@0;1&display=swap\" rel=\"stylesheet\">\n<style>\n*{box-sizing:border-box;margin:0;padding:0}\nbody{background:#111418;color:#ece6dc;font-family:\"Libre Baskerville\",Georgia,serif;font-size:1.02rem;line-height:1.65}\na{color:#ff8f80}\n.mast{background:#0a0b0e;border-bottom:3px solid #c0392b;padding:.85rem 1.2rem;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.5rem}\n.bname{font-family:Syne,sans-serif;font-weight:900;font-size:1.15rem;color:#fff;letter-spacing:-.04em;text-decoration:none}\n.bname em{color:#e74c3c;font-style:normal}\n.mlink{font-family:\"IBM Plex Mono\",monospace;font-size:.62rem;letter-spacing:.08em;text-transform:uppercase;color:rgba(255,255,255,.75);text-decoration:none}\n.wrap{max-width:960px;margin:0 auto;padding:1.6rem 1.2rem 3.5rem}\n.kick{font-family:\"IBM Plex Mono\",monospace;font-size:.6rem;letter-spacing:.14em;text-transform:uppercase;color:#92a2b6;margin-bottom:.4rem}\nh1{font-family:Syne,sans-serif;font-weight:800;font-size:1.7rem;letter-spacing:-.025em;line-height:1.15;margin-bottom:.9rem}\nh2{font-family:Syne,sans-serif;font-weight:800;font-size:1.12rem;letter-spacing:-.02em;margin:1.8rem 0 .7rem}\np{margin-bottom:.9rem}\n.lede{font-size:1.05rem}\n.cta{display:inline-block;font-family:\"IBM Plex Mono\",monospace;font-size:.72rem;font-weight:600;letter-spacing:.05em;background:#c0392b;color:#fff;text-decoration:none;padding:11px 18px;border-radius:4px;margin:.3rem .5rem .3rem 0}\n.cta.o{background:transparent;color:#ece6dc;border:1px solid #3a4252}\ntable{width:100%;border-collapse:collapse;font-size:.82rem;margin:.6rem 0 1rem;background:#181c22;border:1px solid #3a4252}\nth{font-family:\"IBM Plex Mono\",monospace;font-size:.66rem;letter-spacing:.1em;text-transform:uppercase;text-align:left;padding:8px 10px;background:#1e232a;border-bottom:1px solid #3a4252;color:#b4c0d0}\ntd{padding:8px 10px;border-bottom:1px solid #2c3340;vertical-align:top}\ntd a{text-decoration:none;border-bottom:1px solid #5a3a36}\n.tags a{display:inline-block;font-family:\"IBM Plex Mono\",monospace;font-size:.66rem;border:1px solid #3a4252;border-radius:20px;padding:4px 12px;margin:0 6px 8px 0;text-decoration:none;color:#b4c0d0;background:#181c22}\n.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;margin:.6rem 0 1rem}\n.grid a{display:block;background:#181c22;border:1px solid #3a4252;border-radius:4px;padding:.7rem .8rem;text-decoration:none;color:#ece6dc;font-size:.82rem}\n.gb{margin:1.6rem 0;background:#181c22;border:1px solid #3a4252;border-top:3px solid #FF9900;border-radius:8px;padding:1rem 1rem .8rem}\n.gb h3{font-family:Syne,sans-serif;font-weight:800;font-size:1.05rem;margin:0 0 .3rem}\n.gb>p{font-size:.9rem;margin:0 0 .4rem}\n.gbg{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px;margin:.7rem 0 .6rem}\n.gbc{background:#111418;border:1px solid #3a4252;border-radius:8px;padding:.85rem .9rem;display:flex;flex-direction:column}\n.gbb{align-self:flex-start;font-family:\"IBM Plex Mono\",monospace;font-size:.6rem;font-weight:600;letter-spacing:.06em;text-transform:uppercase;background:#3a2f12;color:#ffc46b;border:1px solid #8a6a1f;border-radius:20px;padding:3px 9px;margin-bottom:.45rem}\n.gbc.t .gbb{background:#12301f;color:#66d98f;border-color:#2f6b3f}\n.gbn{font-family:Syne,sans-serif;font-weight:800;font-size:1rem;margin-bottom:.25rem}\n.gbw{font-size:.84rem;line-height:1.5;margin:0 0 .5rem;flex:1}\n.gbk{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 .65rem}\n.gbk span{font-family:\"IBM Plex Mono\",monospace;font-size:.58rem;color:#b4c0d0;border:1px solid #3a4252;border-radius:4px;padding:2px 6px}\n.gbk span.y{color:#66d98f;border-color:#2f6b3f}\n.cta.amz,.gbx{background:#FF9900;color:#0a0b0e;font-weight:700}\n.gbx{display:block;text-align:center;font-family:\"IBM Plex Mono\",monospace;font-size:.72rem;letter-spacing:.03em;text-decoration:none;padding:11px 12px;border-radius:5px}\n.gbx:hover,.cta.amz:hover{background:#ffb13b}\n.gbs{display:block;text-align:center;font-family:\"IBM Plex Mono\",monospace;font-size:.66rem;color:#b4c0d0;margin-top:.45rem}\n.gbd{font-size:.72rem!important;color:#92a2b6;margin:0!important}\n.grid a span{display:block;font-family:\"IBM Plex Mono\",monospace;font-size:.58rem;color:#92a2b6;margin-top:2px}\n.crumbs{font-family:\"IBM Plex Mono\",monospace;font-size:.6rem;color:#92a2b6;margin-bottom:1.1rem}\n.crumbs a{color:#b4c0d0;text-decoration:none}\nfooter{background:#0a0b0e;color:rgba(255,255,255,.78);padding:1.6rem 1.2rem;font-family:\"IBM Plex Mono\",monospace;font-size:.62rem;line-height:1.9}\nfooter a{color:rgba(255,255,255,.85)}\nhtml{-webkit-text-size-adjust:100%;color-scheme:dark}\nimg,iframe,video{max-width:100%}\n.mlink{display:inline-block;padding:.5rem .3rem}\n.msoc{display:inline-flex;align-items:center;vertical-align:middle;padding:.5rem .35rem}\n.msoc svg{width:18px;height:18px}\np,li,h1,h2{overflow-wrap:break-word}\n@media(max-width:640px){\ntable{display:block;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}\n.mast{padding:.6rem .9rem}\n.mast nav{display:flex;flex-wrap:wrap;width:100%;gap:0 .15rem;margin-top:.2rem}\n.mlink{font-size:.72rem;padding:.7rem .55rem}\n.wrap{padding:1.2rem .9rem 3rem}\nh1{font-size:1.5rem}\n.cta{display:block;text-align:center;padding:14px 16px;margin:.5rem 0}\n.tags a{padding:10px 14px;margin:0 6px 8px 0}\n.grid{grid-template-columns:1fr 1fr}\n.grid a{padding:.85rem .8rem}\ntd,th{padding:9px 10px;white-space:nowrap}\ntd:first-child,th:first-child{white-space:normal;min-width:130px}\n.crumbs{line-height:1.9}\n}\n@media(max-width:380px){.grid{grid-template-columns:1fr}}\n\n/* dark-theme overrides for inline-styled boxes */\n[style*='background:#fff;'],[style$='background:#fff'],[style*='background: #fff;']{background:#181c22!important}\n[style*='background:#fff8e6']{background:#3a2f12!important;border-color:#8a6a1f!important}\n[style*='background:#fdecea']{background:#3a1f1c!important}\n[style*='background:#eaf7ee']{background:#12301f!important}\n[style*='background:#f5f0e8'],[style*='background:#ece7db']{background:#181c22!important}\n[style*='#c8c0b0']{border-color:#3a4252!important}\n[style*='color:#6b5f52']{color:#b4c0d0!important}[style*='color:#9c8e81']{color:#92a2b6!important}\n[style*='color:#c0392b']{color:#ff8f80!important}[style*='color:#2f6b3f']{color:#66d98f!important}\n[style*='color:#0a0b0e']:not([style*='#FF9900']){color:#ece6dc!important}[style*='color:#4a4238'],[style*='color:#5a4f44']{color:#b4c0d0!important}blockquote{background:#3a1f1c!important;color:#ece6dc}pre{background:#181c22;color:#ece6dc}\n@media print{body{background:#fff;color:#000}}\n</style>\n" + (opts.lang === "zh" ? "<style>body,h1,h2,h3,th,td,.kick,.lede,.tags a,.grid a{font-family:'PingFang SC','Hiragino Sans GB','Microsoft YaHei','Noto Sans SC','Noto Sans CJK SC',sans-serif}h1,h2{letter-spacing:0}td,th{white-space:normal!important}</style>\n" : "") + (opts.lang === "ja" ? "<style>body,h1,h2,h3,th,td,.kick,.lede,.tags a,.grid a{font-family:'Hiragino Kaku Gothic ProN','Hiragino Sans','Yu Gothic',Meiryo,'Noto Sans JP',sans-serif}h1,h2{letter-spacing:0}td,th{white-space:normal!important}</style>\n" : "") + (RTL ? "<link href=\"https://fonts.googleapis.com/css2?family=" + (opts.lang === "fa" ? "Vazirmatn:wght@400;700;800" : "Noto+Naskh+Arabic:wght@400;700") + "&display=swap\" rel=\"stylesheet\">\n<style>body,h1,h2,h3,th,td,.lede,.tags a,.grid a,li,p{font-family:" + (opts.lang === "fa" ? "Vazirmatn,Tahoma" : "'Noto Naskh Arabic',Tahoma") + ",'Segoe UI',sans-serif}h1,h2{letter-spacing:0}th{text-align:right}td,th{white-space:normal!important}.tags a{margin:0 0 8px 6px}.cta{margin:.3rem 0 .3rem .5rem}ul,ol{padding-right:1.2rem;padding-left:0}.mast,footer{direction:ltr;text-align:left}.mast nav{direction:ltr}</style>\n" : "") + (opts.head || "") + "</head>\n<body>\n<header class=\"mast\"><a class=\"bname\" href=\"/\">Shortwave<em>HQ</em></a><nav><a class=\"mlink\" href=\"/\">Search</a> &nbsp; <a class=\"mlink\" href=\"/?page=now\">On Air Now</a> &nbsp; <a class=\"mlink\" href=\"/?page=identify\">Identify</a> &nbsp; <a class=\"mlink\" href=\"/tonight/\">Tonight</a> &nbsp; <a class=\"mlink\" href=\"/stations/\">Stations</a> &nbsp; <a class=\"mlink\" href=\"/frequency/\">Frequencies</a> &nbsp; <a class=\"mlink\" href=\"/?page=propagation\">Band Conditions</a> &nbsp; <a class=\"mlink\" href=\"/listen-online/\">Listen Online</a> &nbsp; <a class=\"mlink\" href=\"/radios/\">Radios</a> &nbsp; <a class=\"mlink\" href=\"/articles/\">Articles</a> &nbsp; <a class=\"mlink\" href=\"/am/\">AM DX</a> &nbsp; <a class=\"mlink\" href=\"/site-map/\">All Pages</a> &nbsp; " + SOC_NAV + "</nav></header>\n" + (SALE_ON && (!opts.lang || opts.lang === "en") ? SALE_BAR + "\n" : "") + "<main class=\"wrap\">\n<div class=\"crumbs\">" + opts.breadcrumbs.map(function (c, ix) { return ix === opts.breadcrumbs.length - 1 ? esc(c[0]) : "<a href=\"" + c[1] + "\">" + esc(c[0]) + "</a>"; }).join(" \u203a ") + "</div>\n<div class=\"kick\">" + esc(opts.kicker) + "</div>\n<h1>" + opts.h1 + "</h1>\n" + opts.bodyHtml + "\n</main>\n<footer><div style=\"max-width:960px;margin:0 auto\">\u00a9 " + YR + " ShortwaveHQ \u00b7 <a href=\"/\">hqshortwaveradio.com</a> \u00b7 Live shortwave schedules, frequencies &amp; band conditions \u00b7 EIBI " + SEASON.label + " data \u00b7 Contact: <a href=\"mailto:Hqshortwaveradio@gmail.com\">Hqshortwaveradio@gmail.com</a>" + SOC_FOOT + " \u00b7 <a href=\"/ja/\" lang=\"ja\">\u65e5\u672c\u8a9e</a>" + " \u00b7 <a href=\"/es/\" lang=\"es\">Espa\u00f1ol</a> \u00b7 <a href=\"/de/\" lang=\"de\">Deutsch</a> \u00b7 <a href=\"/fr/\" lang=\"fr\">Fran\u00e7ais</a> \u00b7 <a href=\"/pt/\" lang=\"pt\">Portugu\u00eas</a> \u00b7 <a href=\"/ko/\" lang=\"ko\">\ud55c\uad6d\uc5b4</a> \u00b7 <a href=\"/ru/\" lang=\"ru\">\u0420\u0443\u0441\u0441\u043a\u0438\u0439</a> \u00b7 <a href=\"/fa/\" lang=\"fa\" dir=\"rtl\">\u0641\u0627\u0631\u0633\u06cc</a> \u00b7 <a href=\"/ar/\" lang=\"ar\" dir=\"rtl\">\u0627\u0644\u0639\u0631\u0628\u064a\u0629</a>" + "<br><a href=\"/shortwave-listening-guide/\">Beginner\u2019s guide</a> \u00b7 <a href=\"/am/\">AM / MW DXing</a> \u00b7 <a href=\"/shortwave-schedule/\">Shortwave schedule</a> \u00b7 <a href=\"/shortwave-closures/\">Closures tracker</a> \u00b7 <a href=\"/site-map/\">All pages</a> \u00b7 <a href=\"/how-it-works/\">How it works</a> \u00b7 <a href=\"/corrections/\">Corrections</a> \u00b7 <a href=\"/about/\">About</a> \u00b7 <a href=\"/radios/\">Radio database</a> \u00b7 <a href=\"/compare/\">Compare radios</a> \u00b7 <a href=\"/glossary/\">Glossary</a> \u00b7 <a href=\"/tools/\">Tools</a> \u00b7 <a href=\"/my-schedule/\">My Schedule</a> \u00b7 <a href=\"/print/\">Printable schedules</a> \u00b7 <a href=\"/next-season/\">Next season</a> \u00b7 <a href=\"/feed.xml\">RSS</a><br>Independent hobbyist project \u2014 schedules provided as-is; verify against official station sources. As an Amazon Associate, ShortwaveHQ earns from qualifying purchases at no extra cost to you.</div></footer>\n</body>\n</html>";
}

// Page signatures for accurate sitemap <lastmod>: title, description, h1 and
// tables only (same parts submit_indexnow.py compares), so the daily
// "on air now" text does not make every page look changed.
var PAGE_SIG = {};
function pageSig(html) {
  var parts = [];
  [/<title>([\s\S]*?)<\/title>/, /<meta name="description" content="([\s\S]*?)"/, /<h1[^>]*>([\s\S]*?)<\/h1>/].forEach(function (re) { var m = html.match(re); parts.push(m ? m[1] : ""); });
  parts = parts.concat(html.match(/<table[\s\S]*?<\/table>/g) || []);
  return require("crypto").createHash("sha1").update(parts.join("\x1f")).digest("hex");
}
function write(rel, content) {
  if (typeof content === "string" && /(^|\/)index\.html$/.test(rel)) PAGE_SIG["/" + rel.replace(/index\.html$/, "")] = pageSig(content);
  var full = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

// ── 5. Reset dist and copy repo root files through ───────────────
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
var rootFiles = fs.readdirSync(__dirname);
for (var rf = 0; rf < rootFiles.length; rf++) {
  var f = rootFiles[rf];
  if (f === "dist" || f === "build.js" || f === "build_features.js" || f === "build_christmas.js" || f === "build_listen.js" || f === "build_review.js" || f === "build_review_lc100.js" || f === "netlify.toml" || f[0] === ".") continue;
  var src = path.join(__dirname, f);
  if (fs.statSync(src).isDirectory()) fs.cpSync(src, path.join(OUT, f), { recursive: true });
  else fs.copyFileSync(src, path.join(OUT, f));
}
console.log("Copied site root files into dist/");
if (SCH_OVERRIDDEN) {
  // keep the live pages (SPA, My Schedule, print) in step with the static pages
  var dsj = schedData && !Array.isArray(schedData) ? Object.assign({}, schedData, { sch: SCH, count: SCH.length }) : { sch: SCH };
  fs.writeFileSync(path.join(OUT, "data", "schedule.json"), JSON.stringify(dsj));
}

// ── 5b. Stamp dist/index.html with a content fingerprint ──────────
// Hash is computed from the SOURCE index.html (before this stamp is
// injected), so it only changes when the actual page content changes —
// not on every automated daily rebuild. Lets you confirm at a glance
// (bottom of the site footer) whether a real edit actually went live,
// instead of just whether *a* deploy happened.
var crypto = require("crypto");
var indexPath = path.join(OUT, "index.html");
if (fs.existsSync(indexPath)) {
  var indexSrc = fs.readFileSync(indexPath, "utf8");
  var contentHash = crypto.createHash("sha256").update(indexSrc).digest("hex").slice(0, 8);
  var stampedAt = new Date().toISOString().slice(0, 16).replace("T", " ") + " UTC";
  var stamp = contentHash + " · " + stampedAt;
  var stamped = indexSrc.split("BUILD_STAMP_PLACEHOLDER").join(stamp);
  // Keep the SPA's season wording in sync with the data automatically.
  stamped = stamped.split("Valid March 29 \u2013 October 25, 2026").join(SEASON.valid);
  stamped = stamped.split("A-26 2026").join(SEASON.label);
  stamped = stamped.split("A-26").join(SEASON.label);
  // Year wording in the SPA shell (factual dates such as review dates are left alone).
  ["Active Stations on Air in 2026", "Active Stations in 2026", "active stations in 2026", "\u00a9 2026 ShortwaveHQ", "&copy; 2026 ShortwaveHQ", "live 2026 schedules", "Best shortwave radios 2026", ">Active 2026<", "shortwave radio schedule 2026", "frequency identification for 2026", "Active Stations 2026<", "Overall Pick 2026"].forEach(function (k) {
    stamped = stamped.split(k).join(k.replace("2026", YR));
  });
  if (SALE_ON) stamped = stamped.replace("<body>", "<body>\n" + SALE_BAR);
  if (!SCANS_OK) stamped = stamped.replace(/<!--BANDSCANS-->[\s\S]*?<!--\/BANDSCANS-->/g, "");
  fs.writeFileSync(indexPath, stamped);
  console.log("Stamped dist/index.html with build fingerprint " + stamp);
}

// ── 5c. Real physical /reviews/ page ───────────────────────────────
// The Netlify _redirects / netlify.toml [[redirects]] rules were not
// reliably taking effect for this path, so instead of depending on
// Netlify's redirect engine at all, write an actual file at
// dist/reviews/index.html. Real files are served directly with no
// redirect-rule matching required — this can't silently fail to route.
// It does an instant client-side redirect into the SPA's Reviews page,
// with a plain-link/meta-refresh fallback for anyone without JS.
var reviewsDir = path.join(OUT, "reviews");
fs.mkdirSync(reviewsDir, { recursive: true });
fs.writeFileSync(path.join(reviewsDir, "index.html"),
  '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
  '<meta http-equiv="refresh" content="0;url=/?page=reviews">' +
  '<link rel="canonical" href="https://hqshortwaveradio.com/?page=reviews">' +
  '<title>Shortwave Radio Reviews \u2014 ShortwaveHQ</title>' +
  '<script>location.replace("/?page=reviews");</script>' +
  '</head><body>' +
  '<p>Loading radio reviews\u2026 if you are not redirected, ' +
  '<a href="/?page=reviews">click here</a>.</p>' +
  '</body></html>'
);
console.log("Wrote dist/reviews/index.html (real file, redirect-engine-independent)");

var urls = ["/"];

// ── 5d. Individual review pages ────────────────────────────────
// Parses the REVIEWS array straight out of index.html (same pattern
// as the SCH fallback parse above) and writes a real static, crawlable
// page per Published review at /reviews/<slug>/. Coming Soon reviews
// are skipped (nothing to say yet, would be thin/duplicate content).
var reviewSlugMap = {};
var revStart = html.indexOf("var REVIEWS=[");
if (revStart >= 0) {
  var revEnd = html.indexOf("\n];", revStart);
  var revText = html.slice(revStart + "var REVIEWS=".length, revEnd + 2);
  var REVIEWS = [];
  try { REVIEWS = new Function("return " + revText + ";")(); }
  catch (e) { console.error("WARNING: could not parse REVIEWS array, skipping review pages: " + e.message); }

  var usedReviewSlugs = {};
  for (var rv = 0; rv < REVIEWS.length; rv++) {
    var rev = REVIEWS[rv];
    if (rev.status !== "Published") {
      // "Coming Soon" reviews with a /reviews/ URL get a pre-launch page at the SAME
      // address the full review will use, so links shared now keep working and the URL ages.
      if (rev.status === "Coming Soon" && rev.url && rev.url.indexOf("/reviews/") === 0) {
        try {
          var cslug = rev.url.replace(/^\/reviews\//, "").replace(/\/$/, "");
          usedReviewSlugs[cslug] = 1; reviewSlugMap[rev.n] = cslug;
          var cBuy = rev.buyUrl || rev.amazonUrl;
          var cUrl = SITE + "/reviews/" + cslug + "/";
          var cSpecs = rev.specs && rev.specs.length ? "<h2>Specifications (from the manufacturer)</h2><div style=\"background:#fff;border:1px solid #c8c0b0;border-radius:4px;margin:.6rem 0 1rem\">" + rev.specs.map(function (sp, ix) { return "<div style=\"padding:8px 12px;font-size:.86rem;overflow-wrap:anywhere" + (ix ? ";border-top:1px solid #e2dbd0" : "") + "\"><strong>" + esc(sp[0]) + ":</strong> " + esc(sp[1]) + "</div>"; }).join("") + "</div>" : "";
          var cPlan = rev.plan && rev.plan.length ? "<h2>What I'm testing</h2><ul style=\"padding-left:1.3rem;margin-bottom:1rem\">" + rev.plan.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "";
          var cBuyHtml = cBuy ? "<div style=\"margin:.9rem 0;padding:1rem 1.1rem;background:#1c1a14;border:2px solid #FF9900;border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:.8rem;flex-wrap:wrap\"><div><div style=\"font-family:'IBM Plex Mono',monospace;font-size:.85rem;font-weight:800\">" + esc((/amazon\./.test(cBuy) ? "" : rev.price) || "See today\u2019s price") + "</div><div style=\"font-size:.74rem;color:#6b5f52\">Pre-order directly from Elecevolve.</div></div><a href=\"" + esc(cBuy) + "\" rel=\"nofollow sponsored noopener\" target=\"_blank\" style=\"text-decoration:none;background:#FF9900;color:#0a0b0e;font-family:'IBM Plex Mono',monospace;font-size:.75rem;font-weight:800;padding:13px 20px;border-radius:6px\">" + esc(rev.buyLabel || "Check price") + " \u2192</a></div>" : "";
          var cFaq = [
            ["When will the " + rev.n + " review be published?", "The hands-on review is in progress. It will be published on this page, at this same address, with band scans, logged stations and a full verdict."],
            ["How much does the " + rev.n + " cost?", (rev.price || "See the manufacturer's page") + ", according to the manufacturer's store."]
          ];
          var cBand = (rev.specs || []).filter(function (sp) { return /^(FM|LW|MW|SW|Air band)$/.test(sp[0]); }).map(function (sp) { return sp[0] + " " + sp[1]; });
          if (cBand.length) cFaq.push(["What bands does the " + rev.n + " receive?", "Per the manufacturer: " + cBand.join("; ") + "."]);
          cFaq.push(["Does the " + rev.n + " receive SSB?", "SSB is not listed on the manufacturer's spec sheet. I will test it and report the result in the review."]);
          var cBody = "<div style=\"display:inline-block;background:#c0392b;color:#fff;font-family:'IBM Plex Mono',monospace;font-size:.7rem;font-weight:700;letter-spacing:.08em;text-transform:uppercase;padding:5px 10px;border-radius:3px;margin-bottom:.8rem\">Hands-on review coming soon</div>"
            + "<div style=\"display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin:0 0 1rem;padding:.55rem .8rem;background:#f5f0e8;border:1px solid #c8c0b0;border-radius:6px;font-family:'IBM Plex Mono',monospace;font-size:.74rem\"><span style=\"color:#6b5f52\">Share:</span><a href=\"" + cUrl + "\" style=\"color:#0a0b0e;word-break:break-all\">" + cUrl.replace(/^https?:\/\//, "") + "</a><button type=\"button\" onclick=\"var u=this.dataset.u,t=this;if(navigator.share){navigator.share({title:document.title,url:u}).catch(function(){});}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){t.textContent='Link copied \u2713';});}else{prompt('Copy this link:',u);}\" data-u=\"" + cUrl + "\" style=\"margin-left:auto;cursor:pointer;background:#c0392b;color:#fff;border:0;border-radius:4px;padding:6px 12px;font:inherit;font-weight:700\">Share / Copy link</button></div>"
            + (function () {
                var m = rev.youtube ? /(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(rev.youtube) : null;
                if (!m) return "";
                var vo = { "@context": "https://schema.org", "@type": "VideoObject", "name": rev.n + " \u2014 " + (rev.videoTitle || "First Look"), "description": (rev.d || "").slice(0, 250), "thumbnailUrl": "https://i.ytimg.com/vi/" + m[1] + "/hqdefault.jpg", "uploadDate": rev.videoDate || BUILD_NOW.toISOString().slice(0, 10), "embedUrl": "https://www.youtube.com/embed/" + m[1], "contentUrl": rev.youtube, "publisher": { "@type": "Organization", "name": "ShortwaveHQ", "url": SITE } };
                return "<script type=\"application/ld+json\">" + JSON.stringify(vo) + "</script><h2>" + esc(rev.videoTitle || "First look") + " video</h2><div style=\"max-width:360px;margin:0 auto 1.2rem\"><div style=\"position:relative;padding-top:177.78%;border-radius:8px;overflow:hidden;background:#000\"><iframe src=\"https://www.youtube.com/embed/" + m[1] + "\" title=\"" + esc(rev.n) + " " + esc(rev.videoTitle || "video") + "\" loading=\"lazy\" style=\"position:absolute;top:0;left:0;width:100%;height:100%;border:0\" allow=\"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture\" allowfullscreen></iframe></div></div>";
              })()
            + (rev.thumb ? "<img src=\"/" + esc(rev.thumb) + "\" alt=\"" + esc(rev.n) + " hands-on\" style=\"display:block;width:100%;max-width:384px;margin:0 auto 1rem;border-radius:6px\">" : "")
            + "<p class=\"lede\">" + esc(rev.d || "") + "</p>" + cBuyHtml + cPlan + cSpecs
            + "<h2>Get the review first</h2><p>Follow along as testing happens: <a href=\"https://www.youtube.com/@Hqshortwaveradio\" target=\"_blank\" rel=\"noopener\">YouTube</a>, the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners group</a> and <a href=\"https://www.reddit.com/r/ShortwaveHQ/\" target=\"_blank\" rel=\"noopener\">r/ShortwaveHQ</a>. Questions you want answered in the review? Ask there and I'll test them.</p>"
            + seoFaqHtml(cFaq) + seoFaqLd(cFaq)
            + "<h2>More Reviews</h2><p><a class=\"cta o\" href=\"/?page=reviews\">See all radio reviews \u2192</a></p>"
            + "<p style=\"font-size:.78rem;color:#9c8e81\">Specifications are from the manufacturer's product page and will be checked in hands-on testing. ShortwaveHQ may earn a commission from purchases made through links on this page.</p>";
          write("reviews/" + cslug + "/index.html", shell({
            title: (rev.metaTitle || rev.n + " Review (Coming Soon)") + " | ShortwaveHQ",
            desc: rev.metaDescription || (rev.d || "").slice(0, 155),
            canonical: "/reviews/" + cslug + "/",
            kicker: "Review \u00b7 Coming Soon \u00b7 " + (rev.cat || "Shortwave Gear"),
            h1: esc(rev.n) + " Review: <span style=\"color:#c0392b\">Coming Soon</span>",
            bodyHtml: cBody,
            breadcrumbs: [["Home", "/"], ["Reviews", "/reviews/"], [rev.n, "/reviews/" + cslug + "/"]]
          }));
          urls.push("/reviews/" + cslug + "/");
          console.log("Generated coming-soon review page /reviews/" + cslug + "/");
        } catch (csErr) { console.warn("WARNING: coming-soon page skipped for " + rev.n + ": " + csErr.message); }
      }
      continue;
    }
    var rbase = slug(rev.n) || "review";
    var rslug = rbase, rn2 = 2;
    while (usedReviewSlugs[rslug]) { rslug = rbase + "-" + rn2; rn2++; }
    usedReviewSlugs[rslug] = 1;
    reviewSlugMap[rev.n] = rslug;

    var rTitle = rev.metaTitle ? rev.metaTitle + " | ShortwaveHQ" : rev.n + " Review: Hands-On Test | ShortwaveHQ";
    var rDesc = rev.metaDescription ? rev.metaDescription : (rev.d || "").slice(0, 155);

    var specsHtml = "";
    if (rev.specs && rev.specs.length) {
      specsHtml = "<h2>Specifications</h2><table><tbody>" +
        rev.specs.map(function (sp) { return "<tr><td><strong>" + esc(sp[0]) + "</strong></td><td>" + esc(sp[1]) + "</td></tr>"; }).join("") +
        "</tbody></table>";
    }
    var prosHtml = rev.pros && rev.pros.length ? "<h2>Pros</h2><ul>" + rev.pros.map(function (p) { return "<li>" + esc(p) + "</li>"; }).join("") + "</ul>" : "";
    var consHtml = rev.cons && rev.cons.length ? "<h2>Cons</h2><ul>" + rev.cons.map(function (c) { return "<li>" + esc(c) + "</li>"; }).join("") + "</ul>" : "";
    var verdictHtml = rev.verdict ? "<h2>Verdict</h2>" + rev.verdict.split("\n\n").map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("") : "";
    var buyUrl = rev.buyUrl || rev.amazonUrl;
    var buyLabel = rev.buyLabel || "Check Price on Amazon";
    // Rating from the verdict: "4/5" or "7.7/10". Not followed by a digit or
    // letter, so "2.4/5G Wi-Fi" is never read as a rating.
    var ratingMatch = /(\d(?:\.\d)?)\s*\/\s*(5)(?![\dA-Za-z])/.exec(rev.verdict || "") || /(\d{1,2}(?:\.\d)?)\s*\/\s*(10)(?![\dA-Za-z])/.exec(rev.verdict || "");
    var ratingBest = ratingMatch ? ratingMatch[2] : "5";
    var ratingHtml = "";
    if (ratingMatch) {
      var ratingVal = parseFloat(ratingMatch[1]); var full = Math.max(0, Math.min(5, Math.round(ratingVal * 5 / +ratingBest)));
      ratingHtml = "<div style=\"display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:.4rem 0 .7rem\"><span style=\"color:#FF9900;font-size:1.1rem;letter-spacing:1px\">" + "\u2605".repeat(full) + "\u2606".repeat(5 - full) + "</span><span style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;color:#6b5f52\">" + ratingVal.toFixed(1) + "/" + ratingBest + "</span><span style=\"font-family:'IBM Plex Mono',monospace;font-size:.58rem;letter-spacing:.04em;color:#2f6b3f;border:1px solid #bfe0c8;background:#eaf7ee;padding:3px 9px;border-radius:20px;white-space:nowrap\">\u2713 Hands-On Tested \u2014 Not a Spec-Sheet Review</span></div>";
    }
    var buyHtml = buyUrl ? "<div style=\"margin:.9rem 0;padding:1rem 1.1rem;background:#1c1a14;border:2px solid #FF9900;border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:.8rem;flex-wrap:wrap\">"
      + "<div><div style=\"font-family:'IBM Plex Mono',monospace;font-size:.85rem;font-weight:800;color:#0a0b0e\">" + esc((/amazon\./.test(buyUrl) ? "" : rev.price) || "See today\u2019s price") + "</div><div style=\"font-family:'Libre Baskerville',serif;font-size:.74rem;color:#6b5f52;margin-top:2px;max-width:320px\">" + esc(rev.buyNote || "This is the exact unit we tested \u2014 no guessing which listing or variant to buy.") + "</div></div>"
      + "<a href=\"" + esc(buyUrl) + "\" rel=\"nofollow sponsored noopener\" target=\"_blank\" style=\"text-decoration:none;background:#FF9900;color:#0a0b0e;font-family:'IBM Plex Mono',monospace;font-size:.75rem;font-weight:800;padding:13px 20px;border-radius:6px;white-space:nowrap;box-shadow:0 2px 10px rgba(255,153,0,.3)\">\uD83D\uDED2 " + esc(buyLabel) + " \u2192</a></div>"
      + "<div style=\"margin:.5rem 0 1.1rem;padding:.8rem 1rem;background:#f5f0e8;border:1px dashed #c8c0b0;border-radius:6px;display:flex;justify-content:space-between;align-items:center;gap:.8rem;flex-wrap:wrap\">"
      + "<div><div style=\"font-family:'Libre Baskerville',serif;font-size:.82rem;font-weight:700;color:#0a0b0e\">Longwire antenna kit</div><div style=\"font-family:'Libre Baskerville',serif;font-size:.72rem;color:#6b5f52;margin-top:1px\">A long wire usually brings in weaker stations than the built-in whip.</div></div>"
      + "<a href=\"https://www.amazon.com/s?tag=shortwave1877-20&k=shortwave+longwire+antenna+kit\" rel=\"nofollow sponsored noopener\" target=\"_blank\" style=\"text-decoration:none;background:none;border:1px solid #c8c0b0;color:#0a0b0e;font-family:'IBM Plex Mono',monospace;font-size:.64rem;font-weight:700;padding:8px 14px;border-radius:5px;white-space:nowrap\">View on Amazon \u2192</a></div>" : "";
    var imgHtml = rev.thumb ? "<img src=\"/" + esc(rev.thumb) + "\" alt=\"" + esc(rev.n) + "\" style=\"max-width:100%;border-radius:6px;margin-bottom:1rem\">" : "";
    var ytMatch = rev.youtube ? /(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(rev.youtube) : null;
    var ytId = ytMatch ? ytMatch[1] : null;
    var vBox = "<div style=\"position:relative;padding-top:177.78%;border-radius:8px;overflow:hidden;background:#000\">";
    var videoHtml = ytId ? "<div style=\"max-width:360px;margin:0 auto 1.2rem\">" + vBox + "<iframe src=\"https://www.youtube.com/embed/" + ytId + "\" title=\"" + esc(rev.n) + " video\" loading=\"lazy\" style=\"position:absolute;top:0;left:0;width:100%;height:100%;border:0\" allow=\"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture\" allowfullscreen></iframe></div></div>" : "";
    var ytMatch2 = rev.youtube2 ? /(?:youtube\.com\/(?:shorts\/|watch\?v=|embed\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(rev.youtube2) : null;
    var ytId2 = ytMatch2 ? ytMatch2[1] : null;
    var videoHtml2 = ytId2 ? "<div style=\"max-width:360px;margin:0 auto 1.2rem\">" + vBox + "<iframe src=\"https://www.youtube.com/embed/" + ytId2 + "\" title=\"" + esc(rev.n) + " additional video\" loading=\"lazy\" style=\"position:absolute;top:0;left:0;width:100%;height:100%;border:0\" allow=\"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture\" allowfullscreen></iframe></div></div>" : "";

    var ld = {
      "@context": "https://schema.org", "@type": "Review",
      "itemReviewed": { "@type": "Product", "name": rev.n, "category": rev.cat || undefined, "image": rev.thumb ? SITE + "/" + rev.thumb : undefined },
      "author": { "@type": "Person", "@id": SITE + "/about/#michael", "name": "Michael Smith (KM7FMJ)", "url": SITE + "/about/" },
      "datePublished": rev.date || undefined,
      "reviewBody": (rev.verdict || rev.d || "").slice(0, 500)
    };
    if (ratingMatch) ld.reviewRating = { "@type": "Rating", "ratingValue": ratingMatch[1], "bestRating": ratingBest, "worstRating": "1" };
    var isoDate = rev.date ? (function(d){var p=new Date(d);return isNaN(p)?"2026-01-01":p.toISOString().slice(0,10);})(rev.date) : "2026-01-01";
    if (rev.date) ld.datePublished = isoDate;
    if (rev.updated) ld.dateModified = rev.updated;
    // Google flags a Product with no rating, review or offer as an invalid
    // product snippet, so a review with no score is marked up as a plain Thing.
    if (!ratingMatch) ld.itemReviewed["@type"] = "Thing";
    var vld = ytId ? { "@context": "https://schema.org", "@type": "VideoObject", "name": rev.n + " \u2014 " + (rev.videoTitle || "Unboxing & Hands-On"), "description": (rev.d || "").slice(0, 250), "thumbnailUrl": "https://i.ytimg.com/vi/" + ytId + "/hqdefault.jpg", "uploadDate": rev.videoDate || isoDate, "embedUrl": "https://www.youtube.com/embed/" + ytId, "contentUrl": rev.youtube, "publisher": { "@type": "Organization", "name": "ShortwaveHQ", "url": SITE } } : null;
    var vld2 = ytId2 ? { "@context": "https://schema.org", "@type": "VideoObject", "name": rev.n + " \u2014 Additional Footage", "description": (rev.d || "").slice(0, 250), "thumbnailUrl": "https://i.ytimg.com/vi/" + ytId2 + "/hqdefault.jpg", "uploadDate": isoDate, "embedUrl": "https://www.youtube.com/embed/" + ytId2, "contentUrl": rev.youtube2, "publisher": { "@type": "Organization", "name": "ShortwaveHQ", "url": SITE } } : null;

    // FAQ schema: AI answer engines (ChatGPT, Perplexity, Google AI Overviews)
    // lift FAQPage Q&A pairs directly as citable answers. Built entirely from
    // fields already on the review object \u2014 no extra data entry needed.
    var faqItems = (rev.faq || []).map(function (f) { return { q: f[0], a: f[1] }; });
    if (rev.price && /\$\d/.test(rev.price) && !/amazon\./.test((rev.amazonUrl || "") + (rev.buyUrl || ""))) faqItems.push({ q: "How much does the " + rev.n + " cost?", a: "When we reviewed it, the " + rev.n + " sold for " + rev.price.replace(/^~/, "about ") + ". Prices change often, so check the current price before you buy." });
    if (!rev.feature && rev.pros && rev.pros.length) faqItems.push({ q: "What are the main pros of the " + rev.n + "?", a: rev.pros.slice(0, 3).join(" ") });
    if (!rev.feature && rev.cons && rev.cons.length) faqItems.push({ q: "What are the main cons of the " + rev.n + "?", a: rev.cons.slice(0, 3).join(" ") });
    if (!rev.feature && ratingMatch) faqItems.push({ q: "Is the " + rev.n + " worth it? What's the rating?", a: ratingMatch[1] + "/" + ratingBest + " in hands-on testing by ShortwaveHQ. " + ((rev.verdict || "").split("\n\n")[0] || "").slice(0, 300) });
    var faqLd = faqItems.length ? {
      "@context": "https://schema.org", "@type": "FAQPage",
      "mainEntity": faqItems.map(function (f) { return { "@type": "Question", "name": f.q, "acceptedAnswer": { "@type": "Answer", "text": f.a } }; })
    } : null;
    var faqHtml = faqItems.length ? "<h2>Frequently Asked Questions</h2>" + faqItems.map(function (f) { return "<h3 style=\"font-family:'IBM Plex Mono',monospace;font-size:.85rem;margin:1rem 0 .3rem\">" + esc(f.q) + "</h3><p>" + esc(f.a) + "</p>"; }).join("") : "";

    var rUrl = SITE + "/reviews/" + rslug + "/";
    var shareHtml = "<div style=\"display:flex;align-items:center;gap:.5rem;flex-wrap:wrap;margin:0 0 1rem;padding:.55rem .8rem;background:#f5f0e8;border:1px solid #c8c0b0;border-radius:6px;font-family:'IBM Plex Mono',monospace;font-size:.74rem\">"
      + "<span style=\"color:#6b5f52\">Share this review:</span>"
      + "<a href=\"" + rUrl + "\" style=\"color:#0a0b0e;word-break:break-all\">" + rUrl.replace(/^https?:\/\//, "") + "</a>"
      + "<button type=\"button\" onclick=\"var u=this.dataset.u,t=this;if(navigator.share){navigator.share({title:document.title,url:u}).catch(function(){});}else if(navigator.clipboard){navigator.clipboard.writeText(u).then(function(){t.textContent='Link copied \u2713';});}else{prompt('Copy this link:',u);}\" data-u=\"" + rUrl + "\" style=\"margin-left:auto;cursor:pointer;background:#c0392b;color:#fff;border:0;border-radius:4px;padding:6px 12px;font:inherit;font-weight:700\">Share / Copy link</button></div>";
    var rBody = RV_CSS + "<script type=\"application/ld+json\">" + JSON.stringify(ld) + "</script>"
      + (vld ? "<script type=\"application/ld+json\">" + JSON.stringify(vld) + "</script>" : "")
      + (vld2 ? "<script type=\"application/ld+json\">" + JSON.stringify(vld2) + "</script>" : "")
      + (faqLd ? "<script type=\"application/ld+json\">" + JSON.stringify(faqLd) + "</script>" : "")
      + shareHtml
      + (JA_REV_SLUGS.indexOf(rslug) >= 0 ? "<p lang=\"ja\" style=\"font-size:.85rem;margin:0 0 1rem\"><a href=\"/ja/reviews/" + rslug + "/\">\u65e5\u672c\u8a9e\u7248\u30ec\u30d3\u30e5\u30fc\u306f\u3053\u3061\u3089 \u2192</a></p>" : "")
      + (JA_REV_SLUGS.indexOf(rslug) >= 0 ? "<p lang=\"es\" style=\"font-size:.85rem;margin:0 0 1rem\"><a href=\"/es/reviews/" + rslug + "/\">Leer esta rese\u00f1a en espa\u00f1ol \u2192</a></p>" : "")
      + (buyUrl ? "<div style=\"display:flex;align-items:center;justify-content:space-between;gap:.7rem;flex-wrap:wrap;margin:0 0 1rem;padding:.7rem .9rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px\"><div style=\"font-size:.86rem\"><strong>" + esc(rev.n) + "</strong>" + (ratingMatch ? " \u00b7 our rating " + esc(ratingMatch[1]) + "/" + ratingBest : "") + "<br><span style=\"font-size:.74rem;color:#b4c0d0\">" + (rev.buyNote ? "Hands-on tested" : "The exact unit we tested") + "</span></div><a class=\"cta amz\" style=\"margin:0\" href=\"" + esc(buyUrl) + "\" rel=\"nofollow sponsored noopener\" target=\"_blank\">" + esc(buyLabel) + " \u2192</a></div>" : "")
      + (videoHtml || imgHtml)
      + videoHtml2
      + ratingHtml
      + "<p class=\"lede\">" + esc(rev.d || "") + "</p>"
      + (rev.updateHtml || "")
      + buyHtml
      + (rev.showPhoto && videoHtml && imgHtml ? imgHtml.replace("max-width:100%", "display:block;width:100%;max-width:340px;height:auto;margin:0 auto") : "")
      + (rev.extraHtml ? prosHtml + consHtml + rev.extraHtml + verdictHtml + specsHtml : specsHtml + prosHtml + consHtml + verdictHtml)
      + (rev.src ? "<p style=\"font-size:.78rem;color:#9c8e81\">" + esc(rev.src) + "</p>" : "")
      + faqHtml
      + "<h2>More Reviews</h2><p><a class=\"cta o\" href=\"/?page=reviews\">See all radio reviews \u2192</a></p>"
      + (buyUrl ? "<div id=\"sticky-buy\" style=\"position:fixed;left:0;right:0;bottom:0;z-index:500;background:#0a0b0e;border-top:2px solid #FF9900;padding:.7rem 1rem;display:flex;justify-content:space-between;align-items:center;gap:.8rem;transform:translateY(110%);transition:transform .25s ease\"><div style=\"min-width:0\"><div style=\"font-family:'IBM Plex Mono',monospace;font-size:.68rem;color:#fff;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis\">" + esc(rev.n) + "</div><div style=\"font-family:'IBM Plex Mono',monospace;font-size:.62rem;color:#FF9900\">" + esc((/amazon\./.test(buyUrl) ? "" : rev.price) || "See today\u2019s price") + "</div></div><a href=\"" + esc(buyUrl) + "\" rel=\"nofollow sponsored noopener\" target=\"_blank\" style=\"flex-shrink:0;text-decoration:none;background:#FF9900;color:#0a0b0e;font-family:'IBM Plex Mono',monospace;font-size:.68rem;font-weight:800;padding:10px 16px;border-radius:5px;white-space:nowrap\">\uD83D\uDED2 Buy Now \u2192</a></div><script>(function(){var b=document.getElementById(\"sticky-buy\");if(!b)return;var shown=false;window.addEventListener(\"scroll\",function(){var y=window.scrollY||document.documentElement.scrollTop;var atBottom=(window.innerHeight+y)>=(document.body.scrollHeight-200);var should=y>500&&!atBottom;if(should&&!shown){b.style.transform=\"translateY(0)\";shown=true;}else if(!should&&shown){b.style.transform=\"translateY(110%)\";shown=false;}});})();</script>" : "");

    if (rev.feature) {
      rBody = [ld, vld, faqLd].filter(Boolean).map(function (o) { return "<script type=\"application/ld+json\">" + JSON.stringify(o) + "</script>"; }).join("")
        + require("./build_review.js")({ esc: esc }).page(rev, { buyUrl: buyUrl, score: ratingMatch[1], best: ratingBest,
          video: ytId ? "<figure class=\"vid\"><div><iframe src=\"https://www.youtube.com/embed/" + ytId + "\" title=\"" + esc(rev.n) + " video\" loading=\"lazy\" allow=\"encrypted-media; picture-in-picture\" allowfullscreen></iframe></div><figcaption>My unboxing and first look.</figcaption></figure>" : "" });
    }

    write("reviews/" + rslug + "/index.html", shell({
      title: rTitle, desc: rDesc, canonical: "/reviews/" + rslug + "/",
      alts: (JA_REV_SLUGS.indexOf(rslug) >= 0) ? [["en", "/reviews/" + rslug + "/"], ["ja", "/ja/reviews/" + rslug + "/"], ["es", "/es/reviews/" + rslug + "/"]] : null,
      kicker: "Review \u00b7 " + (rev.cat || "Shortwave Gear") + (rev.date ? " \u00b7 " + rev.date : ""),
      h1: esc(rev.n) + " Review",
      bodyHtml: rBody,
      breadcrumbs: [["Home", "/"], ["Reviews", "/reviews/"], [rev.n, "/reviews/" + rslug + "/"]]
    }));
    urls.push("/reviews/" + rslug + "/");
  }
  console.log("Generated " + Object.keys(usedReviewSlugs).length + " individual review pages");
} else {
  console.log("WARNING: REVIEWS array not found in index.html, skipping individual review pages");
}

// ── 5e. Station hub data: Tonight engine, solar data, hub notes, logs ──
// Top stations ("hubs") get upgraded pages. Nothing here may fail the build:
// any missing/invalid file just means the hub extras are skipped.
// Space-weather for static pages. PROP.live is true ONLY when the numbers are real
// and fresh (direct NOAA read at build time, or a propagation.json under 36 h old);
// otherwise pages say "current NOAA data" and print no figures. Scoring uses neutral defaults.
function curlJson(url) {
  try { return JSON.parse(require("child_process").execFileSync("curl", ["-sS", "-L", "--max-time", "12", url], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 15000 })); } catch (e) { return null; }
}
function propTxt(p) { return p.live ? "solar flux " + p.sfi + ", K-index " + p.k : "current NOAA space-weather data"; }
var TNE = null, PROP = { sfi: 110, k: 2, live: false }, HUBS = {}, HUB_ORDER = [], RECEPTION = [];
try {
  var vmE = require("vm");
  var eA = html.indexOf("// TONIGHT_ENGINE_START"), eB = html.indexOf("// TONIGHT_ENGINE_END");
  if (eA >= 0 && eB > eA) { TNE = {}; vmE.createContext(TNE); vmE.runInContext(html.slice(eA, eB), TNE); }
} catch (e) { TNE = null; console.warn("WARNING: Tonight engine not loaded for hubs: " + e.message); }
try {
  var ppj = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "propagation.json"), "utf8"));
  if (ppj && ppj.sfi) PROP.sfi = ppj.sfi;
  if (ppj && ppj.k != null) PROP.k = ppj.k;
  var ppAge = ppj && ppj.updated_utc ? (Date.now() - Date.parse(String(ppj.updated_utc).replace(" ", "T") + (/Z$/.test(String(ppj.updated_utc)) ? "" : "Z"))) / 3600000 : NaN;
  if (ppj && ppj.live === true && ppj.sfi && ppj.k != null && ppAge < 36) PROP.live = true;
} catch (e) { /* neutral defaults */ }
(function () {
  var f = curlJson("https://services.swpc.noaa.gov/products/summary/10cm-flux.json");
  var kk = curlJson("https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json");
  var fl = Array.isArray(f) ? f[0] : f, fv = fl ? parseFloat(fl.flux != null ? fl.flux : fl.Flux) : NaN;
  var lr = Array.isArray(kk) && kk.length ? kk[kk.length - 1] : null, kv = lr ? (Array.isArray(lr) ? parseFloat(lr[1]) : parseFloat(lr.Kp)) : NaN;
  if (fv > 0 && !isNaN(kv)) { PROP.sfi = Math.round(fv); PROP.k = Math.round(kv); PROP.live = true; console.log("Space weather (NOAA live): SFI " + PROP.sfi + ", K " + PROP.k); }
  else console.log("Space weather: NOAA unreachable at build; " + (PROP.live ? "using fresh data/propagation.json" : "static pages will omit solar figures"));
})();
try {
  var hj = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "hubs.json"), "utf8"));
  var hs = (hj && hj.stations) || {};
  for (var hn in hs) { if (byStation[hn]) { HUBS[hn] = hs[hn] || {}; HUB_ORDER.push(hn); } }
  var missingHubs = Object.keys(hs).filter(function (n) { return !byStation[n]; });
  if (missingHubs.length) console.log("Hub stations not in this season's schedule (skipped): " + missingHubs.join("; "));
} catch (e) { console.warn("WARNING: data/hubs.json not loaded (hubs skipped): " + e.message); }
try {
  var rj = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "reception.json"), "utf8"));
  RECEPTION = (rj && rj.catches) || [];
} catch (e) { RECEPTION = []; }
// Northern-winter (B season) = standard time in North America.
// Local-time offsets for static hub pages follow the real clock change on the
// build date, not the shortwave season letter: US DST ends the first Sunday of
// November (a week after B-season starts) and begins the second Sunday of March
// (two weeks before A-season); EU summer time matches the season dates.
// Region offsets in the Tonight engine are US-summer (-4/-7) and EU-winter (+1).
function nthSundayUTC(y, m, n) { var d = new Date(Date.UTC(y, m, 1)); d.setUTCDate(1 + ((7 - d.getUTCDay()) % 7) + 7 * (n - 1)); return d; }
function usDST(d) { var y = d.getUTCFullYear(); return d >= new Date(nthSundayUTC(y, 2, 2).getTime() + 7 * 3600000) && d < new Date(nthSundayUTC(y, 10, 1).getTime() + 6 * 3600000); }
function euDST(d) { var y = d.getUTCFullYear(); return d >= new Date(lastSundayUTC(y, 2).getTime() + 3600000) && d < new Date(lastSundayUTC(y, 9).getTime() + 3600000); }
function hubOff(R) {
  if (R.id === "na-east" || R.id === "na-west") return usDST(BUILD_NOW) ? R.off : R.off - 1;
  if (R.id === "europe") return euDST(BUILD_NOW) ? R.off + 1 : R.off;
  return R.off;
}
function hubTz(R, off) { if (R.id === "na-east") return "Eastern"; if (R.id === "na-west") return "Pacific"; return "UTC" + (off >= 0 ? "+" : "") + off; }
function isEnglishRow(r) { return r.lang === "English"; }
// Best frequency for one station, for one listener region, in that region's
// evening (7 pm - 1 am local). Falls back to the best time of day if the
// station has nothing on during the evening there.
function hubBestFor(rows, R) {
  var off = hubOff(R), ws = TNE.tnMod(1140 - off * 60), we = TNE.tnMod(60 - off * 60);
  var best = null, anyBest = null;
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i], b = TNE.tnBand(r.freq); if (!b) continue;
    var aimed = (r.tgt === "Worldwide" || r.reg === "Worldwide") ? 1 : ((R.tgt.indexOf(r.tgt) >= 0 || R.reg.indexOf(r.reg) >= 0) ? 2 : 0);
    var ov = TNE.tnOverlap(+r.s, +r.e, ws, we), len = TNE.tnMod(+r.e - +r.s) || 1440;
    var bpEve = TNE.tnBandScore(b, 1320, PROP.sfi, PROP.k);
    var midLocal = TNE.tnMod(+r.s + len / 2 + off * 60);
    var bpAny = TNE.tnBandScore(b, midLocal, PROP.sfi, PROP.k);
    var base = (aimed === 2 ? 40 : aimed === 1 ? 25 : 0) + (isEnglishRow(r) ? 6 : 0) + ((+r.kw || 0) >= 250 ? 8 : (+r.kw || 0) >= 100 ? 5 : 0);
    if (ov >= 30 || (ov >= len && len >= 10)) {
      var sc = base + bpEve * 0.5;
      if (!best || sc > best.score) best = { r: r, b: b, bp: bpEve, aimed: aimed, score: sc, off: off, evening: true };
    }
    var sc2 = base + bpAny * 0.5;
    if (!anyBest || sc2 > anyBest.score) anyBest = { r: r, b: b, bp: bpAny, aimed: aimed, score: sc2, off: off, evening: false };
  }
  return best || anyBest;
}
function hubLocalRange(r, off) {
  var len = TNE.tnMod(+r.e - +r.s);
  if (len === 0) return "24 hours a day";
  return TNE.tnClock(+r.s + off * 60) + " \u2013 " + TNE.tnClock(+r.e + off * 60);
}
function hubEsc(t) { return esc(String(t == null ? "" : t)); }
function hubValidDate(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || "")); }
function hubValidYt(id) { return /^[A-Za-z0-9_-]{6,20}$/.test(String(id || "")); }
console.log("Station hubs: " + HUB_ORDER.length + " stations" + (TNE ? "" : " (engine missing: best-frequency tables skipped)"));

// ── 6. Station pages ─────────────────────────────────────────────
var XMAS = require("./build_christmas.js")({ SITE: SITE, ROOT: __dirname, esc: esc, write: write, shell: shell, urls: urls, swLogBtn: swLogBtn, seoFaqHtml: seoFaqHtml, seoFaqLd: seoFaqLd });
var FX = require("./build_features.js")({ SITE: SITE, SEASON: SEASON, esc: esc, kHz: kHz, write: write, ROOT: __dirname, seoFaqHtml: seoFaqHtml, seoFaqLd: seoFaqLd, oneDay: oneDay, hearBetter: hearBetter });
for (var sn = 0; sn < stationNames.length; sn++) {
  var name = stationNames[sn];
  // Skip placeholder/junk station names entirely
  if(isPlaceholder(name)) continue;
  var rows = byStation[name].slice().sort(function (a, b) { return parseFloat(a.freq) - parseFloat(b.freq); });
  var sl = stationSlug[name];
  var thinStation = rows.length < MIN_STATION_ENTRIES;
  var langs = listWords(rows.map(function (r) { return r.lang; }), 5);
  var tgts = listWords(rows.map(function (r) { return r.tgt; }), 5);
  var sites = listWords(rows.map(function (r) { return SITE_FULL[txOf(r)] || txOf(r); }), 4);
  var freqs = uniq(rows.map(function (r) { return String(kHz(r.freq)); }));
  var tgtList = uniq(rows.map(function(r){ return r.tgt; }).filter(Boolean));
  var regionStr = tgtList.length ? ", beamed to " + tgtList.slice(0,4).join(", ") : "";
  var title = (function () {
    var fc = {}; rows.forEach(function (r) { var k = String(kHz(r.freq)); fc[k] = (fc[k] || 0) + 1; });
    var top = Object.keys(fc).sort(function (a, b) { return fc[b] - fc[a] || a - b; }).slice(0, 3);
    var t = name + (/shortwave/i.test(name) ? " Frequencies" : " Shortwave Frequencies");
    if (t.length <= 44) t += " & Schedule";
    for (var n = top.length; n >= 1; n--) {
      var c = t + " \u2014 " + top.slice(0, n).sort(function (a, b) { return a - b; }).join(", ") + " kHz";
      if (c.length <= 58) { t = c; break; }
    }
    return t + " | ShortwaveHQ";
  })();
  var topF = freqs.slice().sort(function (a, b) { return a - b; }).slice(0, 4);
  var desc = name + " shortwave schedule " + YR + ": " + freqs.length + " frequenc" + (freqs.length > 1 ? "ies" : "y") + " (" + topF.join(", ") + (freqs.length > 4 ? "\u2026" : "") + " kHz)" + (langs ? " in " + langs : "") + regionStr + ". UTC times and live on-air status.";
  if (desc.length > 160) desc = name + " shortwave schedule " + YR + ": " + freqs.length + " frequenc" + (freqs.length > 1 ? "ies" : "y") + " (" + topF.join(", ") + (freqs.length > 4 ? "\u2026" : "") + " kHz)" + (langs ? " in " + langs : "") + ". UTC times and live on-air status.";
  if (desc.length > 160) desc = name + " shortwave schedule " + YR + ": " + freqs.length + " frequenc" + (freqs.length > 1 ? "ies" : "y") + ", UTC times and live on-air status.";
  if (title.length > 70) title = name + " Shortwave Schedule | ShortwaveHQ";
  if (title.length > 70) title = name + " Schedule | ShortwaveHQ";
  if (STATION_SEO[name] && STATION_SEO[name].title) { title = STATION_SEO[name].title + " | ShortwaveHQ"; if (STATION_SEO[name].desc) desc = STATION_SEO[name].desc.replace("{F}", topF.join(", ")).replace("{Y}", YR); }
  var FXS = FX.station(name, sl, rows);
  var tbl = "<table><thead><tr><th>Frequency</th><th>Time (UTC)</th><th>Language</th><th>Target</th><th>Transmitter Site</th><th>Power</th><th>Calendar</th></tr></thead><tbody>";
  for (var ri = 0; ri < rows.length; ri++) {
    var r2 = rows[ri];
    var bd = bandFor(parseFloat(r2.freq));
    tbl += "<tr><td><a href=\"/frequency/" + kHz(r2.freq) + "-khz/\">" + kHz(r2.freq) + " kHz</a>" + (bd ? " <span style=\"color:#9c8e81;font-size:.7rem\">(" + esc(bd.name.replace(" Band", "")) + ")</span>" : "") + swLogBtn(kHz(r2.freq), name, r2.lang) + "</td><td>" + fmtSched(r2) + "</td><td>" + esc(r2.lang || "") + "</td><td>" + esc(r2.tgt || "") + "</td><td>" + esc(SITE_FULL[txOf(r2)] || txOf(r2) || "\u2014") + "</td><td>" + (r2.kw ? r2.kw + " kW" : "\u2014") + "</td>" + FXS.cell(r2) + "</tr>";
  }
  tbl += "</tbody></table>";
  var liveStatus = liveStatusSentence(name, rows, function(r){ return kHz(r.freq) + " kHz"; });
  // Schedule at a glance: one row per distinct UTC window (what "<station> schedule" searchers want)
  // Dated "is it still on shortwave?" answer (AI answer engines quote this format)
  var stFq = uniq(rows.map(function (r) { return kHz(r.freq); })).sort(function (a, b) { return a - b; });
  var stDate = BUILD_NOW.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  var statusFaq = ["Is " + name + " still on shortwave?", "Yes. As of " + stDate + ", " + name + " is in the " + SEASON.label + " shortwave schedule with " + rows.length + " scheduled broadcast" + (rows.length === 1 ? "" : "s") + " on " + stFq.length + " frequenc" + (stFq.length === 1 ? "y" : "ies") + " (" + stFq.slice(0, 6).join(", ") + (stFq.length > 6 ? " kHz and more" : " kHz") + "). The schedule comes from EIBI and is rebuilt daily; stations can change frequencies at short notice."];
  if (oneDay(name)) statusFaq = ["Is " + name + " on shortwave every day?", "No. It is a once-a-year Christmas Eve broadcast. In the " + SEASON.label + " season it is scheduled for " + oneDay(name).label + " only, on " + stFq.join(", ") + " kHz."];
  var statusLine = "<p style=\"font-size:.88rem;border-left:4px solid #2ecc71;padding:.4rem .8rem;margin:.6rem 0\"><strong>\u2705 Still on shortwave</strong> as of " + esc(stDate) + ": " + rows.length + " scheduled broadcast" + (rows.length === 1 ? "" : "s") + " on " + stFq.length + " frequenc" + (stFq.length === 1 ? "y" : "ies") + " (" + SEASON.label + " season).</p>";
  // Quick answer box: a 1-2 sentence direct answer near the top (AI answer engines lift this)
  var quickHtml = "";
  (function () {
    if (thinStation) return;
    var en = rows.filter(function (r) { return r.lang === "English"; });
    var ef = uniq(en.map(function (r) { return kHz(r.freq); })).sort(function (a, b) { return a - b; });
    var et = uniq(en.map(function (r) { return r.tgt; }).filter(Boolean));
    var txt = "<strong>Quick answer:</strong> " + esc(name) + " has " + rows.length + " shortwave broadcast" + (rows.length === 1 ? "" : "s") + " on " + stFq.length + " frequenc" + (stFq.length === 1 ? "y" : "ies") + " this season (" + esc(SEASON.label) + ").";
    if (ef.length) txt += " In English: " + ef.slice(0, 8).join(", ") + (ef.length > 8 ? " and more" : "") + " kHz" + (et.length ? ", beamed to " + esc(et.slice(0, 4).map(function (t) { return ({ CAf: "Central Africa", NAm: "North America", Eu: "Europe", As: "Asia", Af: "Africa", Oc: "Oceania", SAm: "South America", ME: "Middle East" })[t] || t; }).join(", ")) : "") + ".";
    if (name === "BBC" && ef.length && !et.some(function (t) { return /Europe|America|UK|USA|CAN|NAm|ENA|WNA/i.test(t); })) txt += " None of BBC's English shortwave is beamed to Europe, the UK or North America; listeners there use BBC Sounds or the online stream.";
    txt += " Times are in UTC in the table below.";
    quickHtml = "<p style=\"font-size:.92rem;background:#181c22;border:1px solid #3a4252;border-radius:6px;padding:.7rem .9rem;margin:.6rem 0\">" + txt + "</p>";
  })();
  var glanceHtml = "", glanceFaq = null;
  (function () {
    if (thinStation) return;
    var gw = {}, gord = [];
    rows.forEach(function (r) {
      var k = fmtSched(r);
      if (!gw[k]) { gw[k] = { r: r, f: [], l: [], t: [] }; gord.push(k); }
      gw[k].f.push(String(kHz(r.freq))); if (r.lang) gw[k].l.push(r.lang); if (r.tgt) gw[k].t.push(r.tgt);
    });
    gord.sort(function (x, y) { return gw[x].r.s - gw[y].r.s || (x < y ? -1 : 1); });
    if (gord.length < 2) return;
    glanceHtml = "<h2>" + esc(name) + " shortwave schedule at a glance</h2><p>" + esc(name) + " is scheduled in " + gord.length + " different UTC time windows in the " + esc(SEASON.label) + " schedule. Each row lists the frequencies used in that window.</p><table><thead><tr><th>Time (UTC)</th><th>Frequencies (kHz)</th><th>Language</th><th>Target</th></tr></thead><tbody>";
    gord.slice(0, 14).forEach(function (k) {
      var g = gw[k], fl = uniq(g.f).sort(function (a2, b2) { return a2 - b2; });
      glanceHtml += "<tr><td>" + esc(k) + "</td><td>" + fl.slice(0, 6).map(function (x) { return "<a href=\"/frequency/" + x + "-khz/\">" + x + "</a>"; }).join(", ") + (fl.length > 6 ? " +" + (fl.length - 6) + " more" : "") + "</td><td>" + esc(uniq(g.l).slice(0, 3).join(", ") || "\u2014") + "</td><td>" + esc(uniq(g.t).slice(0, 2).join(", ") || "\u2014") + "</td></tr>";
    });
    glanceHtml += "</tbody></table>" + (gord.length > 14 ? "<p>" + (gord.length - 14) + " more windows are in the full schedule table below.</p>" : "");
    var firstK = gord[0], engW = uniq(rows.filter(isEnglishRow).map(fmtSched));
    glanceFaq = ["What time is " + name + " on shortwave?", name + " is scheduled in " + gord.length + " UTC time windows this season, from " + firstK + (gord.length > 1 ? " through " + gord[gord.length - 1] : "") + "."
      + (engW.length ? " English broadcasts: " + engW.slice(0, 4).join("; ") + "." : " No English broadcasts are listed this season.") + " All times are UTC; subtract your UTC offset for local time."];
  })();
  var hub = HUBS[name] || null, hubHtml = "", hubFaqHtml = "", hubLd = "", hubIntro = "";
  if (hub) {
    try {
      var engRows = rows.filter(isEnglishRow);
      // Best frequency tonight, per region
      var bestRows = [], bestByRegion = {};
      if (TNE) {
        for (var hr = 0; hr < TNE.TN_REGIONS.length; hr++) {
          var RG = TNE.TN_REGIONS[hr], bb = hubBestFor(rows, RG);
          if (!bb) continue;
          bestByRegion[RG.id] = bb;
          bestRows.push({ R: RG, x: bb });
        }
        bestRows.sort(function (a, b) { return (b.x.evening - a.x.evening) || (b.x.aimed - a.x.aimed) || (b.x.score - a.x.score); });
      }
      if (bestRows.length) {
        hubHtml += "<h2>Best frequency to hear " + esc(name) + " tonight</h2>"
          + "<p>For each part of the world: the strongest option during your evening (7 pm \u2013 1 am), based on where each broadcast is aimed and today\u2019s band outlook (" + propTxt(PROP) + "). Rebuilt every day.</p>"
          + "<table><thead><tr><th>Listening from</th><th>Best frequency</th><th>Your local time</th><th>Band outlook</th><th>Beamed at you?</th></tr></thead><tbody>";
        for (var bi2 = 0; bi2 < bestRows.length; bi2++) {
          var br = bestRows[bi2], xr = br.x.r, k2 = kHz(xr.freq);
          hubHtml += "<tr><td>" + esc(br.R.name) + "</td><td><a href=\"/frequency/" + k2 + "-khz/\">" + k2 + " kHz</a>" + (isEnglishRow(xr) ? " <span style=\"font-size:.7rem;color:#9c8e81\">(English)</span>" : "") + "</td><td>"
            + esc(hubLocalRange(xr, br.x.off)) + (TNE.tnMod(+xr.e - +xr.s) === 0 ? "" : " " + esc(hubTz(br.R, br.x.off))) + (br.x.evening ? "" : " <span style=\"font-size:.7rem;color:#9c8e81\">(not on in your evening)</span>") + "</td><td>"
            + esc((parseFloat(xr.freq) >= br.x.b.lo && parseFloat(xr.freq) <= br.x.b.hi) ? br.x.b.n : (Math.round(parseFloat(xr.freq) * 10) / 10) + " MHz") + " \u00b7 " + TNE.tnCond(br.x.bp) + "</td><td>" + (br.x.aimed === 2 ? "Yes" : br.x.aimed === 1 ? "Worldwide beam" : "No \u2014 DX catch") + "</td></tr>";
        }
        hubHtml += "</tbody></table><p><a class=\"cta\" href=\"/?page=tonight\">Your full personal list for tonight \u2192</a></p>";
      }
      // Intro in the owner's own words
      if (hub.intro && String(hub.intro).trim()) hubIntro = "<p class=\"lede\">" + hubEsc(String(hub.intro).trim()) + "</p>";
      // Reception logs: owner logs + matching community catches
      var logs = [];
      (hub.logs || []).forEach(function (l) { if (l && hubValidDate(l.date) && +l.khz > 0) logs.push({ date: l.date, khz: +l.khz, sinpo: l.sinpo || "", radio: l.radio || "", antenna: l.antenna || "", loc: l.location || "", note: l.note || "", who: "ShortwaveHQ" }); });
      var nmLow = name.toLowerCase();
      RECEPTION.forEach(function (c) {
        if (!c || !c.station || !hubValidDate(c.date_utc) || !(+c.freq_khz > 0)) return;
        var cs = String(c.station).toLowerCase().trim();
        if (cs && (cs === nmLow || nmLow.indexOf(cs) === 0 || cs.indexOf(nmLow) === 0)) logs.push({ date: c.date_utc, khz: +c.freq_khz, sinpo: c.sinpo || "", radio: "", antenna: "", loc: c.location || "", note: c.note || "", who: "Listener report" });
      });
      (SCANS_BY_STATION[name] || []).forEach(function (x) {
        logs.push({ date: x.scan.date, khz: x.t.khz, sinpo: x.t.sinpo, radio: x.scan.radio, antenna: x.scan.antenna, loc: x.scan.location, note: (x.t.note ? x.t.note + " \u2014 " : "") + "from band scan", who: "ShortwaveHQ" });
      });
      logs.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
      hubHtml += "<h2>Reception log: " + esc(name) + "</h2>";
      if (logs.length) {
        hubHtml += "<p>Real catches of " + esc(name) + ", newest first. Last heard: <strong>" + esc(logs[0].date) + "</strong> on " + logs[0].khz + " kHz.</p><table><thead><tr><th>Date</th><th>Frequency</th><th>SINPO</th><th>Receiver</th><th>Location</th><th>Notes</th></tr></thead><tbody>";
        logs.slice(0, 12).forEach(function (l) {
          hubHtml += "<tr><td>" + esc(l.date) + "</td><td>" + l.khz + " kHz</td><td>" + hubEsc(l.sinpo || "\u2014") + "</td><td>" + hubEsc([l.radio, l.antenna].filter(Boolean).join(" + ") || "\u2014") + "</td><td>" + hubEsc(l.loc || "\u2014") + "</td><td>" + hubEsc(l.note) + " <span style=\"font-size:.68rem;color:#9c8e81\">(" + esc(l.who) + ")</span></td></tr>";
        });
        hubHtml += "</tbody></table>";
      }
      hubHtml += "<p>" + (logs.length ? "Heard it too?" : "No catches logged for " + esc(name) + " yet this season \u2014 be the first.") + " <a href=\"/?page=propagation\">Add your reception report</a> and it can appear here.</p>";
      // Videos (click-to-load, keeps pages fast)
      var vids = (hub.videos || []).filter(function (v) { return v && hubValidYt(v.id); });
      if (vids.length) {
        hubHtml += "<h2>" + esc(name) + " on video</h2>";
        var vLd = [];
        vids.slice(0, 4).forEach(function (v) {
          var vt = v.title ? String(v.title) : name + " on shortwave";
          hubHtml += "<div style=\"margin:.6rem 0 1.2rem\"><a href=\"https://www.youtube.com/watch?v=" + v.id + "\" target=\"_blank\" rel=\"noopener\" onclick=\"var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/" + v.id + "?autoplay=1';f.title=this.dataset.t;f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.style.cssText='width:100%;aspect-ratio:16/9;border:0;border-radius:6px';this.replaceWith(f);return false;\" data-t=\"" + hubEsc(vt) + "\" style=\"display:block;position:relative;border-radius:6px;overflow:hidden;background:#000;aspect-ratio:16/9;max-width:640px\"><img src=\"https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg\" alt=\"" + hubEsc(vt) + "\" loading=\"lazy\" style=\"width:100%;height:100%;object-fit:cover;opacity:.85\"><span style=\"position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:64px;height:44px;background:#c0392b;border-radius:10px;display:flex;align-items:center;justify-content:center;color:#fff;font-size:22px\">\u25b6</span></a><p style=\"font-size:.8rem;color:#6b5f52;margin-top:.4rem\">" + hubEsc(vt) + "</p></div>";
          var vo = { "@context": "https://schema.org", "@type": "VideoObject", "name": vt, "description": vt + " \u2014 recorded by ShortwaveHQ.", "thumbnailUrl": "https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg", "embedUrl": "https://www.youtube-nocookie.com/embed/" + v.id, "contentUrl": "https://www.youtube.com/watch?v=" + v.id };
          if (hubValidDate(v.date)) vo.uploadDate = v.date;
          vLd.push(vo);
        });
        vLd.forEach(function (o) { if (o.uploadDate) hubLd += "<script type=\"application/ld+json\">" + JSON.stringify(o).replace(/</g, "\\u003c") + "</script>"; });
      }
      // FAQ (visible + schema)
      var faqQ = [];
      var fList = freqs.map(Number).sort(function (a, b) { return a - b; });
      var naE = bestByRegion["na-east"], eu = bestByRegion["europe"];
      var bestTxt = function (bx, R) { return bx ? kHz(bx.r.freq) + " kHz (" + hubLocalRange(bx.r, bx.off) + (TNE.tnMod(+bx.r.e - +bx.r.s) === 0 ? "" : " " + hubTz(R, bx.off)) + ")" : ""; };
      faqQ.push(["What frequency is " + name + " on?",
        "In the " + SEASON.label + " season " + name + " is scheduled on " + fList.length + " shortwave frequenc" + (fList.length === 1 ? "y" : "ies") + ", including " + fList.slice(0, 6).join(", ") + " kHz."
        + (TNE && naE ? " Best evening option for eastern North America: " + bestTxt(naE, TNE.tnRegion("na-east")) + "." : "")
        + (TNE && eu ? " For Europe: " + bestTxt(eu, TNE.tnRegion("europe")) + "." : "")]);
      var naAimed = rows.filter(function (r) { return r.reg === "North America" || /North America|USA|Canada|^Am$/.test(r.tgt || ""); });
      faqQ.push(["Can I hear " + name + " in the USA?",
        naAimed.length ? "Yes. " + name + " is beamed at North America this season on " + uniq(naAimed.map(function (r) { return String(kHz(r.freq)); })).slice(0, 5).join(", ") + " kHz" + (naE ? "; the best evening option for eastern North America is " + bestTxt(naE, TNE.tnRegion("na-east")) : "") + "."
          : (naE ? "It isn't beamed at North America this season, so hearing it in the USA is a DX catch. Your best chance is " + bestTxt(naE, TNE.tnRegion("na-east")) + " when that band is open, or listen through an online receiver (KiwiSDR/WebSDR) closer to its target area."
                 : "It isn't beamed at North America this season. Try an online receiver (KiwiSDR/WebSDR) near its target area.")]);
      faqQ.push(["Does " + name + " broadcast in English on shortwave?",
        engRows.length ? "Yes. English broadcasts this season: " + engRows.slice(0, 5).map(function (r) { return kHz(r.freq) + " kHz at " + fmtTime(r.s) + "\u2013" + fmtTime(r.e) + " UTC" + (r.tgt ? " to " + r.tgt : ""); }).join("; ") + (engRows.length > 5 ? "; plus " + (engRows.length - 5) + " more." : ".")
          : "Not this season. " + name + " is scheduled in " + (langs || "other languages") + "."]);
      if (glanceFaq) faqQ.splice(1, 0, glanceFaq);
      faqQ.unshift(statusFaq);
      faqQ.push(["Is " + name + " on the air right now?", liveStatus.replace(/<[^>]+>/g, "") + " This is based on the published schedule at the time this page was built; check the live search for up-to-the-minute status."]);
      hubFaqHtml = "<h2>" + esc(name) + " FAQ</h2>" + faqQ.map(function (q) { return "<p><strong>" + esc(q[0]) + "</strong><br>" + esc(q[1]) + "</p>"; }).join("");
      hubLd += "<script type=\"application/ld+json\">" + JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": faqQ.map(function (q) { return { "@type": "Question", "name": q[0], "acceptedAnswer": { "@type": "Answer", "text": q[1] } }; }) }).replace(/</g, "\\u003c") + "</script>";
      // Related hubs (internal link cluster)
      var rel = HUB_ORDER.filter(function (n) { return n !== name; });
      var start = (HUB_ORDER.indexOf(name) * 7) % Math.max(1, rel.length);
      var pick = []; for (var pk = 0; pk < Math.min(8, rel.length); pk++) pick.push(rel[(start + pk) % rel.length]);
      hubFaqHtml += "<h2>More popular shortwave stations</h2><div class=\"tags\">" + pick.map(function (n) { return "<a href=\"/stations/" + stationSlug[n] + "/\">" + esc(n) + "</a>"; }).join("") + "</div>";
      hubFaqHtml += "<p style=\"font-size:.78rem;color:#9c8e81\">Schedule: EIBI " + SEASON.label + ", updated " + esc((typeof schedData !== "undefined" && schedData && schedData.updated_utc) || TODAY) + ". Band outlook: NOAA SWPC. Page rebuilt " + TODAY + ".</p>";
    } catch (hubErr) {
      console.warn("WARNING: hub extras skipped for " + name + ": " + hubErr.message);
      hubHtml = ""; hubFaqHtml = ""; hubLd = ""; hubIntro = "";
    }
  }
  var body = hubIntro + "<p class=\"lede\">All active shortwave transmissions for <strong>" + esc(name) + "</strong> in the EIBI " + SEASON.label + " schedule season" + (sites ? ", transmitting from " + esc(sites) : "") + ". Times are UTC. Frequencies link to full frequency pages showing everything else on that channel.</p>"
    + "<p class=\"lede\">" + liveStatus + " <a href=\"/?q=" + encodeURIComponent(name) + "\">Check live status \u2192</a></p>"
    + (oneDay(name) ? oneDayBox(oneDay(name), name) : quickHtml + statusLine)
    + FXS.toolbar
    + (OVR_NOTES[name] || "")
    + "<p><a class=\"cta o\" href=\"http://websdr.ewi.utwente.nl:8901/?tune=" + kHz(rows[0].freq) + "am\" target=\"_blank\" rel=\"nofollow noopener\">Listen via Twente WebSDR</a><a class=\"cta o\" href=\"http://rx.linkfanel.net/\" target=\"_blank\" rel=\"nofollow noopener\">or KiwiSDR</a></p>"
    + glanceHtml
    + hubHtml
    + scanMentions(SCANS_BY_STATION[name], esc(name))
    + "<h2>" + esc(name) + " \u2014 " + (oneDay(name) ? oneDay(name).label : "Full " + YR + " Schedule") + "</h2><p style=\"font-size:.85rem\">Tap <strong>.ics</strong> to add a broadcast to Apple, Outlook or another calendar app (with a 10-minute reminder), or <strong>Google</strong> for Google Calendar. Calendar times show in your own time zone.</p>" + tbl + hearBetter("sw")
    + (hub ? "" : seoFaqHtml([statusFaq].concat(glanceFaq ? [glanceFaq] : [])) + seoFaqLd([statusFaq].concat(glanceFaq ? [glanceFaq] : [])))
    + hubFaqHtml + hubLd
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/stations/\">All Stations</a><a href=\"/frequency/\">All Frequencies</a><a href=\"/bands/\">Shortwave Bands</a><a href=\"/\">Live Search &amp; Band Conditions</a></div>"
    + "<p><a class=\"cta o\" href=\"/?page=equipment\">\uD83D\uDED2 New to " + esc(name) + "? See the exact radios we tested that pull it in clearly \u2192</a></p>";
  if (hub && hubHtml) {
    var hy = YR, hn = (STATION_SEO[name] && STATION_SEO[name].hubName) || name;
    var ht = hn + " Shortwave Schedule " + hy + ": Frequencies & Times";
    if (ht.length > 56) ht = hn + " Shortwave Frequencies & Schedule " + hy;
    if (ht.length > 56) ht = hn + " Frequencies & Schedule " + hy;
    if (ht.length > 56) ht = hn + " Shortwave Schedule " + hy;
    if (ht.length > 56) ht = hn + " Shortwave Schedule";
    title = ht + " | ShortwaveHQ";
    desc = hn + " shortwave schedule (" + SEASON.label + "): frequencies, UTC times, English broadcasts and the best frequency tonight. Updated daily.";
    if (desc.length > 160) desc = hn + " shortwave schedule: frequencies, UTC times and English broadcasts. Updated daily.";
    if (STATION_SEO[name] && STATION_SEO[name].hubTitle) { title = STATION_SEO[name].hubTitle.replace("{Y}", hy); if (title.length <= 56) title += " | ShortwaveHQ"; }
    if (STATION_SEO[name] && STATION_SEO[name].hubDesc) desc = STATION_SEO[name].hubDesc.replace("{S}", SEASON.label);
  }
  if (JA_ST[name]) body = "<p lang=\"ja\" style=\"font-size:.85rem\"><a href=\"/ja/stations/" + sl + "/\">\u65e5\u672c\u8a9e\uff1a\u5468\u6ce2\u6570\u3068\u653e\u9001\u6642\u9593\uff08\u65e5\u672c\u6642\u9593\uff09\u2192</a></p>" + body;
  body += gearBox("Radios that can hear " + name, "Any of these portable shortwave radios can tune " + esc(name) + "'s frequencies. A few metres of wire as an outdoor antenna makes a bigger difference than the radio.");
  write("stations/" + sl + "/index.html", shell({
    title: title, desc: desc, canonical: "/stations/" + sl + "/", kicker: (hub && hubHtml ? "Station Guide" : "Station Profile") + " \u00b7 EIBI " + SEASON.label + " \u00b7 " + YR,
    h1: (hub && hubHtml) ? "<span style=\"color:#c0392b\">" + esc(name) + "</span> \u2014 Shortwave Frequencies &amp; How to Hear It" : "Listen to <span style=\"color:#c0392b\">" + esc(name) + "</span> on Shortwave", bodyHtml: body,
    breadcrumbs: [["Home", "/"], ["Stations", "/stations/"], [name, "/stations/" + sl + "/"]],
    noindex: thinStation,
    alts: (JA_ST[name] && !thinStation) ? [["en", "/stations/" + sl + "/"], ["ja", "/ja/stations/" + sl + "/"]] : null
  }));
  if(!thinStation) urls.push("/stations/" + sl + "/");
}
console.log("Generated " + stationNames.length + " station pages");

// ── UVB-76 "The Buzzer" guide: replaces the thin auto page at /stations/uvb-76/ ──
// Facts from Priyom (priyom.org) and the Wikipedia article's cited timeline.
(function () {
  if (!byStation["UVB-76"] || stationSlug["UVB-76"] !== "uvb-76") return;
  var tw = "http://websdr.ewi.utwente.nl:8901/?tune=4625usb", ut = "http://websdr1.sdrutah.org:8901/?tune=4625usb";
  var b = "<p class=\"lede\"><strong>UVB-76</strong>, better known as <strong>The Buzzer</strong>, is a Russian military radio channel on <strong>4625 kHz</strong> that sends a short, rough buzzing tone around the clock. Every so often the buzzing stops and a live voice reads out a coded message in Russian. It has been on the air for decades, and nobody outside the Russian military knows exactly what the messages mean.</p>"
    + "<div style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.9rem 1.1rem;margin:0 0 1.2rem\"><strong>Listen now:</strong> 4625 kHz, <strong>USB</strong> mode, 24 hours a day."
    + "<p style=\"margin:.6rem 0 0\"><a class=\"cta\" href=\"" + tw + "\" target=\"_blank\" rel=\"nofollow noopener\">Listen on Twente WebSDR (Netherlands)</a><a class=\"cta o\" href=\"" + ut + "\" target=\"_blank\" rel=\"nofollow noopener\">Northern Utah WebSDR (USA)</a><a class=\"cta o\" href=\"http://rx.linkfanel.net/\" target=\"_blank\" rel=\"nofollow noopener\">KiwiSDR map</a></p>"
    + "<p style=\"margin:.4rem 0 0;font-size:.82rem;color:#b4c0d0\">Twente is the best bet: it is in Europe, much closer to the transmitter. On a KiwiSDR, pick a receiver in Europe and enter 4625 kHz USB.</p></div>"
    + "<h2>At a glance</h2><table class=\"wrapt\">"
    + "<tr><td>Frequency</td><td>4625 kHz (64.8 m), sometimes listed as 4625.5 kHz</td></tr>"
    + "<tr><td>Mode</td><td>USB (upper sideband). It has also been heard in full AM.</td></tr>"
    + "<tr><td>Schedule</td><td>24 hours a day. Most voice messages come on weekday daytime, Moscow time (UTC+3).</td></tr>"
    + "<tr><td>Current callsign</td><td>НЖТИ (NZhTI), since 30 December 2020</td></tr>"
    + "<tr><td>Transmitter</td><td>Russia. Since August 2015 it appears to transmit only from the 69th Communication Hub at Naro-Fominsk, near Moscow.</td></tr>"
    + "<tr><td>Operator</td><td>Russian military command network</td></tr></table>"
    + "<h2>What you'll hear</h2><p>The buzz itself lasts about 1.2 seconds, followed by a pause of 1 to 1.3 seconds, repeating roughly 21 to 34 times a minute. Before November 2010 each buzz was shorter, about 0.8 seconds.</p>"
    + "<p>Voice messages are read live by male and female operators, in Russian. The most common format, which listeners call <em>Monolith</em>, gives the callsign, five-digit groups and a code word. Priyom describes these as urgent commands passed to a duty officer to decode. Some messages carry no real meaning and appear to be there to confuse listeners.</p>"
    + "<h2>Why it's called UVB-76</h2><p>The name everyone uses is a mistake. The first known voice ID, on 24 December 1997, was <strong>УЗБ-76 (UZB-76)</strong>, and non-Russian listeners misread it as UVB-76. The name stuck. The station has used several callsigns since:</p><table><tr><th>Callsign</th><th>In use</th></tr>"
    + "<tr><td>УЗБ-76 (UZB-76)</td><td>24 Dec 1997 – 7 Sep 2010</td></tr>"
    + "<tr><td>МДЖБ (MDZhB)</td><td>7 Sep 2010 – 28 Dec 2015</td></tr>"
    + "<tr><td>ЖУОЗ (ZhUOZ)</td><td>28 Dec 2015 – 1 Mar 2019</td></tr>"
    + "<tr><td>АНВФ (ANVF)</td><td>1 Mar 2019 – 30 Dec 2020</td></tr>"
    + "<tr><td>НЖТИ (NZhTI)</td><td>30 Dec 2020 – today</td></tr></table>"
    + "<h2>History</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>1982:</strong> the earliest surviving recording of the tone on 4625 kHz.</li>"
    + "<li><strong>Until September 2010:</strong> transmitted from near Povarovo, northwest of Moscow.</li>"
    + "<li><strong>September 2010:</strong> moved to the Kerro site near Saint Petersburg. Around the move, parts of the buzz were replaced by excerpts from Tchaikovsky's <em>Swan Lake</em>.</li>"
    + "<li><strong>August 2015:</strong> stopped transmitting from Kerro, and has since appeared to come only from Naro-Fominsk.</li>"
    + "<li><strong>January 2022:</strong> images hidden in the audio and pieces of music turned up on the frequency, which were attributed to pirates.</li>"
    + "<li><strong>May 2024:</strong> operators countered a pirate trying to jam the channel.</li>"
    + "<li><strong>December 2025:</strong> hijackers played music on the frequency, once for more than three hours.</li></ul>"
    + "<h2>Is it a “doomsday” station?</h2><p>A popular theory says the buzz is a dead-man's switch: if it ever stops, Russia launches its nuclear weapons. Priyom, the group that tracks these stations most closely, rejects that idea. The evidence points to an ordinary military command network that sends orders by voice, with the buzz as a channel marker that keeps the frequency occupied.</p>"
    + "<h2>Can I hear it in North America?</h2><p>It is hard. The network serves western Russia, and 4625 kHz carries furthest at night, so a direct catch in North America takes a good antenna, a winter night and luck. Most listeners use a WebSDR or KiwiSDR in Europe instead. Use the buttons at the top of this page.</p>"
    + "<p>To try with your own radio, you need one that receives <strong>SSB</strong>, set to USB on 4625 kHz. See <a href=\"/handheld-radios-with-shortwave/\">radios with SSB</a> and the <a href=\"/radios/\">radio database</a>.</p>"
    + "<h2>More mystery stations</h2><p>UVB-76 is one of several Russian military markers. Spy numbers stations like E06 and E07 are still on the air too. See the <a href=\"/numbers-stations-list/\">numbers stations list</a> for frequencies and times, and <a href=\"/numbers-stations-explained/\">numbers stations explained</a> for the background.</p>"
    + "<p style=\"font-size:.78rem;color:#b4c0d0\">Sources: <a href=\"https://priyom.org/military-stations/russia/the-buzzer\" target=\"_blank\" rel=\"noopener\">Priyom: The Buzzer</a>, <a href=\"https://priyom.org/military-stations/russia/the-buzzer/other-information/faq\" target=\"_blank\" rel=\"noopener\">Priyom: Buzzer FAQ</a>, <a href=\"https://priyom.org/blog/buzzer-is-not-transmitted-from-kerro-anymore,-new-military-marker-on-4525-usb\" target=\"_blank\" rel=\"noopener\">Priyom (August 2015)</a>, <a href=\"https://en.wikipedia.org/wiki/UVB-76\" target=\"_blank\" rel=\"noopener\">Wikipedia: UVB-76</a>.</p>";
  var f = [
    ["What frequency is UVB-76 on?", "4625 kHz, in USB (upper sideband) mode. It transmits 24 hours a day."],
    ["How can I listen to UVB-76 online?", "Tune a WebSDR or KiwiSDR in Europe to 4625 kHz USB. The University of Twente WebSDR in the Netherlands is a good choice because it is close to the transmitter."],
    ["What is UVB-76 used for?", "It is a Russian military command network. The buzz keeps the channel occupied, and live voice messages in Russian pass coded orders."],
    ["Why is it called UVB-76?", "The first known voice ID in 1997 was UZB-76, which non-Russian listeners misread as UVB-76. Its current callsign, since 30 December 2020, is NZhTI."],
    ["Is UVB-76 a doomsday or dead-hand signal?", "No evidence supports that. Priyom, which tracks the station closely, describes it as an ordinary military command network, not a dead-man's switch."]
  ];
  b += seoFaqHtml(f) + seoFaqLd(f)
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/numbers-stations-list/\">Numbers Stations List</a><a href=\"/numbers-stations-explained/\">Numbers Stations Explained</a><a href=\"/listen-online/\">Listen Online</a><a href=\"/frequency/4625-khz/\">4625 kHz</a><a href=\"/\">Live Search</a></div>";
  write("stations/uvb-76/index.html", shell({
    title: "UVB-76 (The Buzzer) 4625 kHz: How to Listen & History | ShortwaveHQ",
    desc: "UVB-76, The Buzzer, on 4625 kHz: listen live online, what the buzz and voice messages are, its callsign history, and why it's not a doomsday signal.",
    canonical: "/stations/uvb-76/", kicker: "Station Guide · Russian Military Marker",
    h1: "<span style=\"color:#c0392b\">UVB-76</span>: The Buzzer on 4625 kHz", bodyHtml: b, head: "<style>.wrapt td{white-space:normal!important}</style>\n",
    breadcrumbs: [["Home", "/"], ["Stations", "/stations/"], ["UVB-76", "/stations/uvb-76/"]]
  }));
  if (urls.indexOf("/stations/uvb-76/") < 0) urls.push("/stations/uvb-76/");
})();
try {
  var slugOut = {};
  for (var so = 0; so < stationNames.length; so++) { if (!isPlaceholder(stationNames[so])) slugOut[stationNames[so]] = stationSlug[stationNames[so]]; }
  write("data/slugs.json", JSON.stringify(slugOut));
} catch (e) { console.warn("WARNING: slugs.json not written: " + e.message); }

// Frequency pages: "who you'll most likely hear here at 9 pm local", per
// region, from the same identifier engine the live "Identify" tool uses.
function freqIdHtml(khz, rows) {
  if (!TNE || !TNE.tnIdentify) return "";
  try {
    var regs = ["na-east", "na-west", "europe", "asia"], tr = "";
    for (var i = 0; i < regs.length; i++) {
      var R = TNE.tnRegion(regs[i]), off = hubOff(R);
      var res = TNE.tnIdentify(rows, { khz: khz, region: R.id, off: off, utcMin: TNE.tnMod(21 * 60 - off * 60), tol: 0, sfi: PROP.sfi, k: PROP.k });
      var c = res.candidates;
      var cell = c.length
        ? (stationSlug[c[0].stn] && !isPlaceholder(c[0].stn) ? "<a href=\"/stations/" + stationSlug[c[0].stn] + "/\">" + esc(c[0].stn) + "</a>" : esc(c[0].stn)) + " <span style=\"font-size:.72rem;color:#9c8e81\">(" + esc(c[0].lang || "?") + ", " + c[0].pct + "%)</span>"
          + (c[1] ? "<br><span style=\"font-size:.74rem;color:#6b5f52\">also possible: " + esc(c[1].stn) + " (" + esc(c[1].lang || "?") + ")</span>" : "")
        : "<span style=\"color:#9c8e81\">Nothing scheduled</span>";
      tr += "<tr><td>" + esc(R.name) + "</td><td>" + cell + "</td></tr>";
    }
    return "<h2>Who you'll most likely hear on " + khz + " kHz at 9 pm</h2>"
      + "<p>Ranked for each listening area at 9 pm local time, by who is on the air, where each broadcast is aimed, transmitter power and today's band outlook.</p>"
      + "<table><thead><tr><th>Listening from</th><th>Most likely station</th></tr></thead><tbody>" + tr + "</tbody></table>"
      + "<p><a class=\"cta\" href=\"/?page=identify&amp;f=" + khz + "\">Identify what you're hearing on " + khz + " kHz right now \u2192</a></p>";
  } catch (e) { return ""; }
}

function scanMentions(list, label) {
  if (!list || !list.length) return "";
  var seen = {}, rows = "";
  list.slice().sort(function (a, b) { return a.scan.date < b.scan.date ? 1 : -1; }).forEach(function (x) {
    var key = x.scan.slug + "|" + x.t.khz; if (seen[key]) return; seen[key] = 1;
    rows += "<li><a href=\"/band-scans/" + x.scan.slug + "/" + (x.t.sec != null ? "#t" + x.t.sec : "") + "\">" + esc(x.scan.title) + "</a> \u2014 " + esc(x.scan.date) + (x.scan.time ? " " + esc(x.scan.time) + " UTC" : "") + ", " + x.t.khz + " kHz" + (x.t.sinpo ? ", SINPO " + esc(x.t.sinpo) : "") + (x.scan.location ? ", " + esc(x.scan.location) : "") + "</li>";
  });
  return "<h2>Heard in our band scans</h2><p>Real recordings of " + label + " made by ShortwaveHQ:</p><ul>" + rows + "</ul>";
}

// ── 7. Frequency pages ───────────────────────────────────────────
for (var fk = 0; fk < freqKeys.length; fk++) {
  var khz = freqKeys[fk];
  var rows2 = byFreq[String(khz)].slice().sort(function (a, b) { return a.s - b.s; });
  var thinFreq = rows2.length < MIN_FREQ_ENTRIES;
  var mhz = khz / 1000;
  var bd2 = bandFor(mhz);
  var stns = uniq(rows2.map(function (r) { return r.stn; }));
  var tgts2 = uniq(rows2.map(function(r){ return r.tgt; }).filter(Boolean));
  var regionStr2 = tgts2.length ? " Transmissions target " + tgts2.slice(0,4).join(", ") + "." : "";
  var title2 = (function () {
    var sc = {}; rows2.forEach(function (r) { sc[r.stn] = (sc[r.stn] || 0) + 1; });
    var order = Object.keys(sc).sort(function (a, b) { return sc[b] - sc[a] || (a < b ? -1 : 1); }).filter(function (n) { return !isPlaceholder(n); });
    var base = khz + " kHz Shortwave";
    var t = base + " \u2014 UTC Schedule";
    if (order.length) {
      var cands = [];
      if (order.length >= 2) cands.push(base + " \u2014 " + order.slice(0, 2).join(", ") + (order.length > 2 ? " +" + (order.length - 2) + " more" : "") + " \u00b7 UTC Schedule");
      cands.push(base + " \u2014 " + order[0] + (order.length > 1 ? " +" + (order.length - 1) + " more" : "") + " \u00b7 UTC Schedule");
      cands.push(base + " \u2014 " + order[0] + " \u00b7 UTC Schedule");
      cands.push(base + " \u2014 " + order[0]);
      t = cands[cands.length - 1];
      for (var ci = 0; ci < cands.length; ci++) { if (cands[ci].length <= 64) { t = cands[ci]; break; } }
    }
    return t + " | ShortwaveHQ";
  })();
  var desc2 = khz + " kHz shortwave: " + stns.slice(0, 3).join(", ") + (stns.length > 3 ? " and " + (stns.length - 3) + " more" : "") + " are scheduled on this frequency in " + YR + "." + regionStr2 + " Full UTC schedule" + (bd2 ? " \u2014 " + bd2.name : "") + ". See what\u2019s on right now.";
  var tbl2 = "<table><thead><tr><th>Station</th><th>Time (UTC)</th><th>Language</th><th>Target</th><th>Site</th><th>Power</th></tr></thead><tbody>";
  for (var ri2 = 0; ri2 < rows2.length; ri2++) {
    var r3 = rows2[ri2];
    tbl2 += "<tr><td>" + (isPlaceholder(r3.stn) ? esc(r3.stn) : "<a href=\"/stations/" + stationSlug[r3.stn] + "/\">" + esc(r3.stn) + "</a>") + swLogBtn(kHz(r3.freq), r3.stn, r3.lang) + "</td><td>" + fmtSched(r3) + "</td><td>" + esc(r3.lang || "") + "</td><td>" + esc(r3.tgt || "") + "</td><td>" + esc(SITE_FULL[txOf(r3)] || txOf(r3) || "\u2014") + "</td><td>" + (r3.kw ? r3.kw + " kW" : "\u2014") + "</td></tr>";
  }
  tbl2 += "</tbody></table>";
  var prev = fk > 0 ? freqKeys[fk - 1] : null;
  var next = fk < freqKeys.length - 1 ? freqKeys[fk + 1] : null;
  var nav = "<div class=\"tags\">" + (prev ? "<a href=\"/frequency/" + prev + "-khz/\">\u2190 " + prev + " kHz</a>" : "") + (bd2 ? "<a href=\"/bands/" + bandSlug[bd2.name] + "/\">" + esc(bd2.name) + "</a>" : "") + (next ? "<a href=\"/frequency/" + next + "-khz/\">" + next + " kHz \u2192</a>" : "") + "</div>";
  var body2 = "<p class=\"lede\"><strong>" + khz + " kHz</strong> (" + mhz.toFixed(3) + " MHz)" + (bd2 ? " sits in the <a href=\"/bands/" + bandSlug[bd2.name] + "/\">" + esc(bd2.name.toLowerCase()) + "</a>" : "") + ". In the EIBI " + SEASON.label + " season this channel carries " + rows2.length + " scheduled transmission" + (rows2.length > 1 ? "s" : "") + " from " + stns.length + " station" + (stns.length > 1 ? "s" : "") + ". All times UTC.</p>"
    + "<p class=\"lede\">" + liveFrequencyStatusSentence(khz, rows2) + " <a href=\"/?q=" + khz + "\">Check live status \u2192</a></p>"
    + "<p><a class=\"cta o\" href=\"http://websdr.ewi.utwente.nl:8901/?tune=" + khz + "am\" target=\"_blank\" rel=\"nofollow noopener\">Tune it on Twente WebSDR</a><a class=\"cta o\" href=\"http://rx.linkfanel.net/\" target=\"_blank\" rel=\"nofollow noopener\">or pick a KiwiSDR and tune " + khz + " kHz</a></p>"
    + freqIdHtml(khz, rows2)
    + scanMentions(SCANS_BY_FREQ[String(khz)], khz + " kHz")
    + "<h2>" + YR + " Schedule for " + khz + " kHz</h2>" + tbl2 + hearBetter("sw")
    + "<h2>Nearby Frequencies</h2>" + nav
    + "<div class=\"tags\"><a href=\"/listen-online/\">Listen to shortwave radio online free</a><a href=\"/how-to-listen-to-shortwave-radio-online/\">How to listen online</a><a href=\"/stations/\">Shortwave stations on air now</a></div>"
    + gearBox("Radios that can tune " + khz + " kHz", "Every radio here covers " + khz + " kHz. A few metres of wire as an outdoor antenna makes a bigger difference than the radio.", +khz);
  write("frequency/" + khz + "-khz/index.html", shell({
    title: title2, desc: desc2, canonical: "/frequency/" + khz + "-khz/", kicker: "Live Shortwave Schedule \u00b7 " + (bd2 ? bd2.name + " \u00b7 " : "") + mhz.toFixed(3) + " MHz",
    noindex: thinFreq,
    h1: khz + " kHz <span style=\"color:#c0392b\">Shortwave</span>", bodyHtml: body2,
    breadcrumbs: [["Home", "/"], ["Frequencies", "/frequency/"], [khz + " kHz", "/frequency/" + khz + "-khz/"]]
  }));
  if(!thinFreq) urls.push("/frequency/" + khz + "-khz/");
}
console.log("Generated " + freqKeys.length + " frequency pages");

// ── 8. Band pages ────────────────────────────────────────────────
var bandsBuilt = 0;
for (var bb = 0; bb < BANDS.length; bb++) {
  var band = BANDS[bb];
  var bandFreqs = freqKeys.filter(function (k) { var m = k / 1000; return m >= band.lo && m <= band.hi; });
  if (!bandFreqs.length) continue;
  var bandRows = [];
  for (var bf = 0; bf < bandFreqs.length; bf++) bandRows = bandRows.concat(byFreq[String(bandFreqs[bf])]);
  var bStns = uniq(bandRows.map(function (r) { return r.stn; }));
  var bsl = bandSlug[band.name];
  var title3 = band.name + " Shortwave (" + band.lo + "\u2013" + band.hi + " MHz) \u2014 Stations & Frequencies " + YR + " | ShortwaveHQ";
  var desc3 = "The " + band.name.toLowerCase() + " (" + band.lo + "\u2013" + band.hi + " MHz): " + bandFreqs.length + " active frequencies and " + bStns.length + " stations this season, the best time to listen, and live listening links.";
  var g = "<div class=\"grid\">";
  for (var bg = 0; bg < bandFreqs.length; bg++) {
    var k2 = bandFreqs[bg];
    var st2 = uniq(byFreq[String(k2)].map(function (r) { return r.stn; }));
    g += "<a href=\"/frequency/" + k2 + "-khz/\"><strong>" + k2 + " kHz</strong><span>" + esc(st2.slice(0, 2).join(" \u00b7 ")) + (st2.length > 2 ? " +" + (st2.length - 2) : "") + "</span></a>";
  }
  g += "</div>";
  var hint = band.name.indexOf("49") === 0 || band.name.indexOf("41") === 0 || band.name.indexOf("31") === 0 ? "This band performs best in the evening and overnight hours." : (band.name.indexOf("19") === 0 || band.name.indexOf("16") === 0 || band.name.indexOf("13") === 0 ? "This band performs best in daylight, especially with solar flux above 130." : "Propagation on this band varies with time of day and solar conditions.");
  var body3 = "<p class=\"lede\">The <strong>" + esc(band.name.toLowerCase()) + "</strong> is the shortwave broadcast band around " + band.lo + " to " + band.hi + " MHz" + (ITU_ALLOC[band.name] ? " (the official ITU broadcast allocation is " + ITU_ALLOC[band.name] + "; this page also lists stations operating just outside it)" : "") + ". In the current EIBI " + SEASON.label + " season it carries <strong>" + bandFreqs.length + " active frequencies</strong> from " + bStns.length + " stations. " + hint + "</p>"
    + "<p><a class=\"cta\" href=\"/\">\u25cf Check live band conditions \u2192</a></p>"
    + "<h2>Active Frequencies on the " + esc(band.name) + "</h2>" + g
    + "<h2>Other Bands</h2><div class=\"tags\">" + BANDS.filter(function (x) { return x.name !== band.name; }).map(function (x) { return "<a href=\"/bands/" + bandSlug[x.name] + "/\">" + esc(x.name) + "</a>"; }).join("") + "</div>"
    + gearBox("Radios for the " + band.name, "Each of these covers the whole " + esc(band.name.toLowerCase()) + ". A few metres of wire as an outdoor antenna makes a bigger difference than the radio.", Math.round(band.lo * 1000));
  write("bands/" + bsl + "/index.html", shell({
    title: title3, desc: desc3, canonical: "/bands/" + bsl + "/", kicker: "Band Guide \u00b7 " + band.lo + "\u2013" + band.hi + " MHz",
    h1: esc(band.name) + " <span style=\"color:#c0392b\">Guide</span>", bodyHtml: body3,
    breadcrumbs: [["Home", "/"], ["Bands", "/bands/"], [band.name, "/bands/" + bsl + "/"]]
  }));
  urls.push("/bands/" + bsl + "/");
  bandsBuilt++;
}
console.log("Generated " + bandsBuilt + " band pages");

// ── SEO helpers: on-air-now table + FAQ blocks (build-time, honestly timestamped) ──
function onAirNowRows(max) {
  var seen = {}, out = [], stSeen = {};
  for (var i = 0; i < SCH.length; i++) {
    var r = SCH[i];
    if (!r || !r.stn || isPlaceholder(r.stn)) continue;
    if (!rowActive(r)) continue;
    var k = r.stn + "|" + kHz(r.freq);
    if (seen[k]) continue;
    seen[k] = 1; stSeen[r.stn] = 1; out.push(r);
  }
  out.sort(function (a, b) {
    var ae = a.lang === "English" ? 0 : 1, be = b.lang === "English" ? 0 : 1;
    if (ae !== be) return ae - be;
    return a.stn < b.stn ? -1 : a.stn > b.stn ? 1 : 0;
  });
  return { rows: out.slice(0, max), total: out.length, stations: Object.keys(stSeen).length };
}
function onAirUntil(r) {
  if (r.s === 0 && r.e >= 1440) return "continuous";
  return fmtTime(r.e >= 1440 ? r.e - 1440 : r.e) + " UTC";
}
function onAirSection(max, heading, tune) {
  var oa = onAirNowRows(max);
  if (!oa.rows.length) return { html: "", oa: oa };
  var t = "<h2>" + heading + "</h2><p>As of <strong>" + BUILD_NOW_LABEL + "</strong>, <strong>" + oa.stations + " shortwave radio station" + (oa.stations === 1 ? " is" : "s are") + " scheduled to be on the air</strong> across " + oa.total + " frequency slots (EIBI " + SEASON.label + " schedule, rebuilt daily). English-language broadcasts are listed first. For up-to-the-minute status, use the <a href=\"/\">live tracker</a>.</p>"
    + "<table><tr><th>Station</th><th>Frequency</th><th>Language</th><th>Target</th><th>On air until</th>" + (tune ? "<th>Listen</th>" : "") + "</tr>";
  for (var i = 0; i < oa.rows.length; i++) {
    var r = oa.rows[i], kk = String(kHz(r.freq));
    var sc = (stationSlug[r.stn] && byStation[r.stn] && byStation[r.stn].length >= MIN_STATION_ENTRIES) ? "<a href=\"/stations/" + stationSlug[r.stn] + "/\">" + esc(r.stn) + "</a>" : esc(r.stn);
    var fc = (byFreq[kk] && byFreq[kk].length >= MIN_FREQ_ENTRIES) ? "<a href=\"/frequency/" + kk + "-khz/\">" + kk + " kHz</a>" : kk + " kHz";
    t += "<tr><td>" + sc + swLogBtn(+kk, r.stn, r.lang) + "</td><td>" + fc + "</td><td>" + esc(r.lang || "\u2014") + "</td><td>" + esc(r.tgt || "\u2014") + "</td><td>" + onAirUntil(r) + "</td>" + (tune ? "<td><a href=\"http://websdr.ewi.utwente.nl:8901/?tune=" + kk + "am\" target=\"_blank\" rel=\"nofollow noopener\">Tune \u25B6</a></td>" : "") + "</tr>";
  }
  t += "</table>";
  return { html: t, oa: oa };
}
function seoFaqHtml(items) {
  return items.map(function (q) { return "<h2>" + esc(q[0]) + "</h2><p>" + esc(q[1]) + "</p>"; }).join("");
}
function seoFaqLd(items) {
  return "<script type=\"application/ld+json\">" + JSON.stringify({ "@context": "https://schema.org", "@type": "FAQPage",
    "mainEntity": items.map(function (q) { return { "@type": "Question", "name": q[0], "acceptedAnswer": { "@type": "Answer", "text": q[1] } }; }) }).replace(/</g, "\\u003c") + "</script>";
}
function topFreqTags(n) {
  var ks = Object.keys(byFreq).filter(function (k) { return byFreq[k].length >= MIN_FREQ_ENTRIES; });
  ks.sort(function (a, b) { return byFreq[b].length - byFreq[a].length || a - b; });
  return ks.slice(0, n).sort(function (a, b) { return a - b; }).map(function (k) { return "<a href=\"/frequency/" + k + "-khz/\">" + k + " kHz</a>"; }).join("");
}

// ── Language / region segments (data-driven landing pages) ──
var SEG_SKIP_LANG = { "": 1, "Various": 1, "Music": 1, "Time Signal": 1, "Morse/CW": 1, "RTTY": 1, "HFDL": 1 };
var SEG = (function () {
  var langs = {}, regs = {};
  for (var i = 0; i < SCH.length; i++) {
    var r = SCH[i];
    if (!r || !r.stn || isPlaceholder(r.stn)) continue;
    var L = r.lang || "";
    // Skip raw EIBI codes that the updater has not mapped to a language name (SO, TIG, ML, SHA, BSL ...)
    var isCode = /^[A-Z0-9\-\/]+$/.test(L) || L === "Ros";
    if (!SEG_SKIP_LANG[L] && !isCode) (langs[L] = langs[L] || []).push(r);
    var R = r.reg;
    if (R && R !== "Worldwide") (regs[R] = regs[R] || []).push(r);
  }
  function nStn(rows) { return uniq(rows.map(function (x) { return x.stn; })).length; }
  var langList = Object.keys(langs).filter(function (L) { return nStn(langs[L]) >= 3 && langs[L].length >= 6 && slug(L); })
    .sort(function (a, b) { return langs[b].length - langs[a].length || (a < b ? -1 : 1); });
  var regList = Object.keys(regs).filter(function (R) { return nStn(regs[R]) >= 3 && regs[R].length >= 6 && slug(R); })
    .sort(function (a, b) { return regs[b].length - regs[a].length || (a < b ? -1 : 1); });
  return { langs: langs, regs: regs, langList: langList, regList: regList, nStn: nStn };
})();
function segBrowseHtml(nLang) {
  if (!SEG.langList.length && !SEG.regList.length) return "";
  var h = "";
  if (SEG.langList.length) h += "<h2>Browse Shortwave by Language</h2><div class=\"tags\">" + SEG.langList.slice(0, nLang || 12).map(function (L) { return "<a href=\"/languages/" + slug(L) + "/\">" + esc(L) + "</a>"; }).join("") + "<a href=\"/languages/\">All languages</a></div>";
  if (SEG.regList.length) h += "<h2>Browse Shortwave by Target Region</h2><div class=\"tags\">" + SEG.regList.map(function (R) { return "<a href=\"/regions/" + slug(R) + "/\">To " + esc(R) + "</a>"; }).join("") + "<a href=\"/regions/\">All regions</a></div>";
  return h;
}
function stnLinkHtml(name) {
  return (stationSlug[name] && byStation[name] && byStation[name].length >= MIN_STATION_ENTRIES) ? "<a href=\"/stations/" + stationSlug[name] + "/\">" + esc(name) + "</a>" : esc(name);
}
// Does a radio's listed shortwave range include this frequency? (unknown -> false)
function gearCovers(r, khz) {
  var m = String(r.sw || "").match(/([\d.]+)\s*[\u2013-]\s*([\d.]+)\s*(kHz|MHz)/i); if (!m) return false;
  var k = /MHz/i.test(m[3]) ? 1000 : 1; return khz >= parseFloat(m[1]) * k && khz <= parseFloat(m[2]) * k;
}
function gearBuy(slug) {
  var r = GEAR[slug]; if (!r || !/amazon\.com\/dp\//.test(r.buy || "")) return "";
  return "<p><a class=\"cta amz\" href=\"" + esc(r.buy) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\">Check " + esc(r.name) + " price on Amazon \u2192</a> <a class=\"cta o\" href=\"/radios/" + r.slug + "/\">" + esc(r.name) + " specs</a></p>";
}
// ── "Can't hear it well?" accessory box: placed right under schedule tables, where listeners
// who already own a radio decide what to do next. Amazon search links carry the tag; no prices.
// Facebook group invite, shown right where people have just heard (or are about to hear) something.
function fbInvite(title, text) {
  return "<div class=\"fbi\" style=\"background:#10151d;border:1px solid #3a4252;border-radius:12px;padding:1.1rem;margin:0 0 1.6rem;color:#ece6dc\"><p style=\"margin:0 0 .3rem;font-weight:700;font-size:1.05rem;color:#fff\">" + title + "</p><p style=\"margin:0 0 .9rem;color:#d5dde8\">" + text + "</p><a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\" style=\"display:inline-block;background:#1669d8;color:#fff;text-decoration:none;font-weight:700;border-radius:7px;padding:12px 18px\">Join the group on Facebook</a></div>";
}
function hearBetter(kind, title) {
  var it = HB_ITEMS[kind] || HB_ITEMS.sw;
  return "<div class=\"hb\" style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1.2rem\">"
    + "<div style=\"font-family:'Syne',sans-serif;font-weight:800;color:#fff;font-size:.98rem;margin-bottom:.15rem\">" + esc(title || "Can\u2019t hear it well? What actually helps") + "</div>"
    + "<div style=\"display:flex;flex-wrap:wrap;gap:.6rem;margin:.5rem 0 .3rem\">"
    + it.map(function (x) {
      return "<div style=\"flex:1 1 200px;min-width:0;background:#111418;border:1px solid #2c333f;border-radius:5px;padding:.6rem .7rem\">"
        + "<div style=\"font-weight:700;color:#fff;font-size:.88rem\">" + esc(x[1]) + "</div>"
        + "<p style=\"font-size:.78rem;margin:.25rem 0 .45rem;line-height:1.45\"><strong style=\"color:#ece6dc\">" + esc(x[0]) + ".</strong> " + esc(x[2]) + "</p>"
        + "<a href=\"" + esc(x[3]) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\" style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;font-weight:700;color:#FF9900\">See it on Amazon \u2192</a></div>";
    }).join("")
    + "</div><p style=\"font-size:.68rem;color:#9c8e81;margin:.2rem 0 0\">Affiliate links: ShortwaveHQ earns from qualifying Amazon purchases at no extra cost to you." + (kind === "am" ? " More in our <a href=\"/am/loop-antennas/\">AM loop antenna guide</a>." : kind === "radio" ? " More in our <a href=\"/radios/\">radio database</a>." : " More in our <a href=\"/best-antennas-for-apartments/\">antenna guide</a>.") + "</p></div>";
}
// Spanish page: Amazon.com (US store) links, which is what the US tag can earn on.
function esGearBox() {
  var it = [["Para empezar", "Tecsun PL-330", "Toda la onda corta, SSB y AM s\u00edncrona en un radio de bolsillo.", "https://www.amazon.com/dp/B0921HN6QM?tag=" + AMZ_TAG],
    ["Econ\u00f3mico con SSB", "XHDATA D-808", "Toda la onda corta con SSB, adem\u00e1s de la banda a\u00e9rea.", "https://www.amazon.com/dp/B0DCFZYMHY?tag=" + AMZ_TAG],
    ["Para o\u00edr mejor", "Antena de hilo largo", "Un cable conectado a la antena del radio y tendido por la ventana es la mejora m\u00e1s grande para la mayor\u00eda de los port\u00e1tiles.", "https://www.amazon.com/dp/B07PZ96BZZ?tag=" + AMZ_TAG]];
  return "<div class=\"hb\" lang=\"es\" style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1.2rem\"><div style=\"font-family:'Syne',sans-serif;font-weight:800;color:#fff;font-size:.98rem\">\u00bfQu\u00e9 radio necesito para escuchar estas emisoras?</div><div style=\"display:flex;flex-wrap:wrap;gap:.6rem;margin:.5rem 0 .3rem\">"
    + it.map(function (x) {
      return "<div style=\"flex:1 1 200px;min-width:0;background:#111418;border:1px solid #2c333f;border-radius:5px;padding:.6rem .7rem\"><div style=\"font-weight:700;color:#fff;font-size:.88rem\">" + esc(x[1]) + "</div><p style=\"font-size:.78rem;margin:.25rem 0 .45rem;line-height:1.45\"><strong style=\"color:#ece6dc\">" + esc(x[0]) + ".</strong> " + esc(x[2]) + "</p><a href=\"" + esc(x[3]) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\" style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;font-weight:700;color:#FF9900\">Ver en Amazon.com (EE. UU.) \u2192</a></div>";
    }).join("") + "</div><p style=\"font-size:.72rem;color:#b4a99c;margin:.2rem 0 0\">Enlaces de afiliado: ShortwaveHQ gana una comisi\u00f3n por las compras que cumplen los requisitos en Amazon, sin costo adicional para usted.</p></div>";
}
// "Got a new radio?" banner. Takes over from the Christmas Eve banner; the script
// hides it after January 3 (Phoenix time) even on a cached page.
var NR_END = Date.UTC(2027, 0, 4, 7, 0);
var NR_BAR = Date.now() >= NR_END ? "" : "<a id=\"nr-bar\" href=\"/new-shortwave-radio/\" style=\"display:none;align-items:center;justify-content:center;gap:.3rem .8rem;flex-wrap:wrap;background:#7d2419;border-bottom:2px solid #ffd27a;color:#fff;text-decoration:none;padding:11px 16px;font-family:'IBM Plex Mono',monospace;font-size:.8rem;line-height:1.45;text-align:center\"><span><b>Got a new radio?</b> Hear your first distant station tonight.</span><span style=\"color:#ffd27a;text-decoration:underline;font-weight:600\">Start here</span></a>"
  + "<script>(function(){var b=document.getElementById('nr-bar');if(b&&Date.now()<" + NR_END + ")b.style.display='flex'})();</script>";
// Japanese pages: Amazon.co.jp search links with the JP tag.
function jpGearBox(title) {
  return "<div style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px;padding:.8rem 1rem;margin:.8rem 0 1.2rem\" lang=\"ja\">"
    + "<div style=\"font-weight:800;color:#fff;font-size:.98rem\">" + esc(title || "この放送を聞くためのラジオ") + "</div>"
    + "<div style=\"display:flex;flex-wrap:wrap;gap:.6rem;margin:.5rem 0 .3rem\">"
    + JP_BOX_PICKS.map(function (x) {
      return "<div style=\"flex:1 1 200px;min-width:0;background:#111418;border:1px solid #2c333f;border-radius:5px;padding:.6rem .7rem\">"
        + "<div style=\"font-weight:700;color:#fff;font-size:.88rem\">" + esc(x[1]) + "</div>"
        + "<p style=\"font-size:.78rem;margin:.25rem 0 .45rem;line-height:1.5\"><strong style=\"color:#ece6dc\">" + esc(x[0]) + "：</strong>" + esc(x[2]) + "</p>"
        + "<a href=\"https://www.amazon.co.jp/s?k=" + encodeURIComponent(x[1] === "短波用ループアンテナ" ? "短波 ループアンテナ" : x[1]) + "&amp;tag=" + encodeURIComponent(JP_TAG) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\" style=\"font-size:.74rem;font-weight:700;color:#FF9900\">Amazon.co.jp で見る \u2192</a></div>";
    }).join("")
    + "</div><p style=\"font-size:.68rem;color:#9c8e81;margin:.2rem 0 0\">Amazonのアソシエイトとして、ShortwaveHQは適格販売により収入を得ています。<a href=\"/ja/best-radios/\">おすすめの短波ラジオ</a>もご覧ください。</p></div>";
}
function gearBox(headline, intro, khz, am) {
  var items = GEAR_PICKS.filter(function (p) { var r = GEAR[p[0]]; return r && /amazon\.com\/dp\//.test(r.buy || "") && (!khz || gearCovers(r, khz)) && (!am || /kHz/.test(r.mw || "")); });
  if (!items.length) return "";
  return "<div class=\"gb\"><h3>" + esc(headline) + "</h3><p>" + intro + "</p><div class=\"gbg\">"
    + items.map(function (p) {
      var r = GEAR[p[0]], i = p[1].indexOf(": "), badge = i > 0 ? p[1].slice(0, i) : "Pick", why = i > 0 ? p[1].slice(i + 2) : p[1];
      var chips = [];
      if (r.review) chips.push("<span class=\"y\">\u2713 Tested by us</span>");
      if (khz) chips.push("<span class=\"y\">\u2713 Tunes " + khz + " kHz</span>");
      if (am) chips.push("<span class=\"y\">\u2713 AM " + esc(r.mw) + "</span>");
      if (r.ssb === true) chips.push("<span>SSB</span>");
      if (r.sync === true) chips.push("<span>Sync AM</span>");
      return "<div class=\"gbc" + (r.review ? " t" : "") + "\"><span class=\"gbb\">" + esc(badge) + "</span><div class=\"gbn\">" + esc(r.name) + "</div><p class=\"gbw\">" + esc(why.charAt(0).toUpperCase() + why.slice(1)) + ".</p><div class=\"gbk\">" + chips.join("") + "</div>"
        + "<a class=\"gbx\" href=\"" + esc(r.buy) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\">Check price on Amazon \u2192</a>"
        + "<a class=\"gbs\" href=\"" + (r.review || "/radios/" + r.slug + "/") + "\">" + (r.review ? "Read our hands-on review" : "See full specs") + "</a></div>";
    }).join("")
    + "</div><p class=\"gbd\">Amazon links are affiliate links: ShortwaveHQ earns from qualifying purchases at no extra cost to you. Specs are from each maker\u2019s listing; only radios marked \u201cTested by us\u201d have a hands-on review. <a href=\"/compare/\">Compare radios</a></p></div>";
}
function freqLinkHtml(kk) {
  return (byFreq[kk] && byFreq[kk].length >= MIN_FREQ_ENTRIES) ? "<a href=\"/frequency/" + kk + "-khz/\">" + kk + " kHz</a>" : kk + " kHz";
}


// ── 7b. Tonight's Listening Guide (static, rebuilt daily) ───────────
// Uses the exact same engine as the interactive SPA page: the code
// between the TONIGHT_ENGINE_START/END markers in index.html is run in a
// sandbox here, so the static list and the live tool can never disagree.
// Wrapped in try/catch: if anything goes wrong the page is skipped and
// the rest of the build still completes (a failed deploy is never worth it).
// Stations still listed in the EIBI file but confirmed off the air are kept
// out of "what you can hear tonight" picks (station pages still list them).
var KNOWN_SILENT = [/World.?s Last Chance/i];
var SCH_LIVE = SCH.filter(function (r) { return !(r && oneDay(r.stn)) && !(r && KNOWN_SILENT.some(function (re) { return re.test(r.stn || ""); })); });
var tonightBuilt = false;
try {
  var vm = require("vm");
  var tnA = html.indexOf("// TONIGHT_ENGINE_START"), tnB = html.indexOf("// TONIGHT_ENGINE_END");
  if (tnA < 0 || tnB < tnA) throw new Error("engine markers not found in index.html");
  var TN = {}; vm.createContext(TN); vm.runInContext(html.slice(tnA, tnB), TN);
  var prop = { sfi: PROP.sfi, k: PROP.k, live: PROP.live };
  var tnDate = new Date().toISOString().slice(0, 10);
  var stnLink = function (x) {
    return stationSlug[x.stn] ? "<a href=\"/stations/" + stationSlug[x.stn] + "/\">" + esc(x.stn) + "</a>" : esc(x.stn);
  };
  var frqLink = function (x) {
    return byFreq[String(x.khz)] ? "<a href=\"/frequency/" + x.khz + "-khz/\">" + x.khz + " kHz</a>" : x.khz + " kHz";
  };
  var tnRow = function (x) {
    return "<tr><td>" + frqLink(x) + "</td><td>" + stnLink(x) + swLogBtn(x.khz, x.stn, x.lang) + "</td><td>" + esc(x.utc) + "</td><td>" + esc(x.lang) + "</td><td>" + esc(x.why) + "</td></tr>";
  };
  var tnHead = "<table><tr><th>Frequency</th><th>Station</th><th>Time</th><th>Language</th><th>Why it's on the list</th></tr>";
  var tnBody = "<p class=\"lede\">Every day we work out which shortwave broadcasts listeners in each part of the world can realistically hear in the evening, using the EIBI schedule (where each broadcast is aimed and when) and " + (prop.live ? "NOAA space-weather data (" + propTxt(prop) + " at build time)" : "current NOAA space-weather data") + ", and we check day and night along the path from each transmitter to you, since the low bands don't carry over daylight paths and the highest bands close at night. Updated " + tnDate + ".</p>"
    + "<p><a class=\"cta\" href=\"/?page=tonight\">Open your personal guide &rarr;</a> <a class=\"cta o\" href=\"/listen-online/\">No radio? Listen online</a></p>"
    + "<p style=\"background:#fff;border:1px solid #c8c0b0;border-left:4px solid #1877F2;border-radius:4px;padding:.7rem 1rem\"><strong>Heard something tonight?</strong> Share your catches and logs with other listeners in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners group</a> on Facebook or on <a href=\"https://www.reddit.com/r/ShortwaveHQ/\" target=\"_blank\" rel=\"noopener\">r/ShortwaveHQ</a>.</p>"
    + "<p>The interactive guide detects your region, shows times in your local time, lets you switch between evening, late night, dawn grey-line and right now, and keeps a checklist of what you've heard.</p>";
  if (XMAS.banner || NR_BAR) tnBody = "<div style=\"margin:0 0 1.2rem\">" + (XMAS.banner || NR_BAR) + "</div>" + tnBody;
  var tnTotal = 0;
  for (var tr = 0; tr < TN.TN_REGIONS.length; tr++) {
    var R = TN.TN_REGIONS[tr];
    var plan = TN.tnPlan(SCH_LIVE, { region: R.id, off: hubOff(R), slot: "evening", sfi: prop.sfi, k: prop.k, english: false });
    var picks = plan.easy.slice(0, 6).concat(plan.dx.slice(0, 3));
    if (!picks.length) continue;
    tnTotal += picks.length;
    tnBody += "<h2>" + esc(R.name) + " \u2014 evening (7\u201310 pm local)</h2>" + tnHead + picks.map(tnRow).join("") + "</table>";
  }
  tnBody += "<h2>How the picks are made</h2><p>A broadcast makes the list when it is on the air during your evening, the band it uses should be open at that hour, and it is either beamed at your region (easy catch) or strong enough to reach you anyway (DX). Band openings are estimated from time of day, solar flux and geomagnetic activity. These are predictions, not guarantees &mdash; your antenna and local noise matter as much as the schedule.</p>"
    + gearBox("Want to hear more of tonight's stations?", "A portable shortwave radio with a few metres of wire as an antenna will pull in most of the picks above.")
    + "<h2>Country guides</h2><div class=\"tags\"><a href=\"/uk/\">Shortwave in the UK</a><a href=\"/australia/\">Shortwave in Australia</a><a href=\"/canada/\">Shortwave in Canada</a><a href=\"/india/\">Shortwave in India</a><a href=\"/ja/\" lang=\"ja\">日本（短波放送）</a><a href=\"/emergency-shortwave/\">Emergency shortwave card</a></div>"
    + "<div class=\"tags\"><a href=\"/?page=tonight\">Personal Tonight Guide</a><a href=\"/stations/\">All Stations</a><a href=\"/bands/\">Bands</a><a href=\"/listen-online/\">Listen Online</a></div>";
  if (tnTotal < 10) throw new Error("only " + tnTotal + " picks generated, skipping page");
  write("tonight/index.html", shell({
    title: "What Can I Hear on Shortwave Tonight? Daily Listening Guide",
    desc: "Today's shortwave listening guide: the stations you can realistically hear this evening in North America, Europe, Asia, Africa, Latin America and the Pacific. Updated daily from EIBI + NOAA data.",
    canonical: "/tonight/", kicker: "Daily Listening Guide \u00b7 Updated " + tnDate,
    h1: "What can I hear on shortwave tonight?",
    bodyHtml: tnBody,
    breadcrumbs: [["Home", "/"], ["Tonight", "/tonight/"]]
  }));
  urls.push("/tonight/");
  tonightBuilt = true;
  console.log("Generated /tonight/ listening guide (" + tnTotal + " picks across " + TN.TN_REGIONS.length + " regions)");
} catch (tnErr) {
  console.warn("WARNING: /tonight/ page skipped (build continues): " + tnErr.message);
}

// ── Listen Online / On-Air Now landing page ─────────────────────
var LO = require("./build_listen.js")({ TN: TN, SCH: SCH_LIVE, prop: prop, nowMin: BUILD_NOW_MIN, esc: esc, fmtTime: fmtTime, swLogBtn: swLogBtn, isPlaceholder: isPlaceholder,
  slugOf: function (n) { return stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES ? stationSlug[n] : ""; }, txName: function (r) { var k = txOf(r); return SITE_FULL[k] || k || ""; } });
var LO_FAQ = [
  ["Can I listen to shortwave radio online for free?", "Yes. A WebSDR or KiwiSDR is a real shortwave receiver connected to the internet that you tune in your browser, free, with no account or software. Pick a receiver from the links on this page, tune to a frequency from our schedule, and select AM mode for most broadcasts."],
  ["How do I know which shortwave stations are on the air right now?", "Shortwave stations broadcast on published schedules in UTC. The tuner at the top of this page picks stations scheduled for the current half hour, and the search on the homepage shows everything on the air now."],
  ["What are the best global radio stations to listen to online?", "For live international radio, try the big global broadcasters: BBC World Service, NHK World Radio Japan, Radio Taiwan International, China Radio International, KBS World Radio, Radio Romania International and Voice of America. Their frequencies and times are on the ShortwaveHQ station pages, and most also stream live on their own websites."],
  ["How do I listen to live streaming radio stations from other countries?", "Many stations stream live on their websites. To hear the original over-the-air signal, open a WebSDR or KiwiSDR receiver from this page, tune to a station\u2019s frequency at its scheduled time (in UTC), and listen in your browser for free."],
  ["What is the difference between internet radio and shortwave radio?", "Internet radio is a station\u2019s audio streamed over the web. Shortwave is a real radio signal carried by the ionosphere that can reach listeners across the world with no internet, only a radio. A WebSDR lets you hear shortwave through the internet without owning a radio."],
  ["What time zone do shortwave schedules use?", "UTC (Coordinated Universal Time). Convert the UTC start time to your local time before you tune in, and tune a few minutes early since signals can take a moment to settle."],
  ["What is the best time to listen to shortwave radio?", "Lower bands (49m, 41m, 31m) usually carry best after dark and into the early morning; higher bands (25m, 19m, 16m) often perform better during the day. Which band is strongest depends on the time of day, the season and solar conditions."]
];
var loBody = "<p class=\"lede\"><strong>Yes, you can listen to shortwave radio online free.</strong> Tap <strong>Listen now</strong> to open a real shortwave receiver in your browser, already tuned to a station that should be on the air. No radio, app or account needed.</p>"
  + LO.tuner
  + fbInvite("What did you hear?", "Tell us in the HQ Shortwave Radio Listeners group. It is also a good place to ask when you can't work out what a station is.")
  + "<h2>No sound? Try these</h2><ul style=\"line-height:1.7\"><li><strong>Look for an \u201cAudio start\u201d button</strong> on the receiver page and tap it. Browsers often block sound until you do.</li><li><strong>Only hiss?</strong> The station may be too weak at the receiver right now. Tap \u201cTry another\u201d or switch receivers.</li><li><strong>A \u201cnot secure\u201d note is normal.</strong> These volunteer and university receivers use plain http. You never need to sign in or enter anything personal.</li><li><strong>On a phone,</strong> turn off silent mode. If the controls are hard to use, a computer works better.</li></ul>"
  + "<h2>What to hear online through the day</h2><p>A good bet for each receiver at eight points in the day, from the " + SEASON.label + " schedule. Times are UTC.</p>" + LO.day
  + "<h2>Free online shortwave receivers (WebSDR and KiwiSDR)</h2><p>A WebSDR is a real shortwave receiver connected to the internet that many people can tune at once, each hearing their own frequency. If one is slow or offline, try another.</p><ul style=\"line-height:1.7\"><li><a href=\"http://websdr.ewi.utwente.nl:8901/\" target=\"_blank\" rel=\"noopener\">University of Twente WebSDR</a>, Netherlands: one receiver for the whole shortwave range, and the easiest start.</li><li><a href=\"https://www.sdrutah.org/\" target=\"_blank\" rel=\"noopener\">Northern Utah WebSDR</a>, USA: covers the main shortwave broadcast bands from 90 to 19 meters.</li><li><a href=\"http://na5b.com:8901/\" target=\"_blank\" rel=\"noopener\">NA5B WebSDR</a>, near Washington, DC: useful for stations heard on the US East Coast.</li><li><a href=\"http://rx.linkfanel.net/\" target=\"_blank\" rel=\"noopener\">KiwiSDR map</a>: many volunteer-run receivers around the world. Each takes only a few listeners at a time.</li><li><a href=\"https://www.receiverbook.de/\" target=\"_blank\" rel=\"noopener\">Receiverbook</a>: a directory of online receivers of every type.</li></ul><p>New to this? Read <a href=\"/how-to-listen-to-shortwave-radio-online/\">how to listen to shortwave radio online, step by step</a>.</p>"
  + gearBox("No radio yet? Hear it on your own", "Online receivers are a great start. When you want to tune by yourself, any time and anywhere, these portable radios cover the same stations.")
  + "<h2>How to Listen to International Broadcasts</h2><p>International shortwave stations \u2014 BBC World Service, Radio Romania International, NHK World Japan, and dozens of others \u2014 broadcast on published schedules in UTC (Coordinated Universal Time), not your local time zone. That's the single biggest thing to get right before you start: find a station's scheduled hours, convert UTC to your local time, and tune a few minutes early since signals can take a moment to settle in.</p>"
  + "<p>If you own a physical receiver, a basic portable with SSB (single sideband) capability, like the ones we've reviewed on the <a href=\"/\">homepage</a>, is enough to pull in most international broadcasters clearly. Reception quality depends heavily on time of day, the band you're tuned to, and your antenna \u2014 an external wire antenna dramatically improves weak-signal reception over a stock telescopic whip.</p>"
  + "<p>If you don't own a radio yet, the tuner above lets you listen to real international broadcasts immediately, and our <a href=\"/schedules-by-country/\">schedules by country</a> page organizes stations by where they're broadcasting from, so you can find, say, every station transmitting from Japan or Germany at a glance.</p>"
  + "<h2>Best Times to Listen</h2><p>Shortwave propagation changes with the time of day and the ionosphere. Lower bands (49m, 41m, 31m) tend to carry best after dark and into the early morning; higher bands (25m, 19m, 16m) often perform better midday. The tuner above takes this into account for each receiver.</p>"
  + "<h2>Global Radio Stations: Live Streams and Shortwave</h2><p>Looking for online radio stations from around the world? There are two kinds. <strong>Internet radio</strong> is a station\u2019s audio sent over the web, so it works on any phone or computer. <strong>Shortwave radio</strong> is a real over-the-air signal that bounces off the ionosphere and can cross oceans, which is why a WebSDR can pick up a station thousands of miles away. This page covers both: the live receivers above let you hear live shortwave broadcasts from global radio stations, and most international broadcasters also stream the same programs on their own websites.</p>"
  + "<p>Major global broadcasters you can find on shortwave and online include " + ["BBC World Service", "NHK Radio Japan", "Radio Taiwan International", "China Radio International", "KBS World Radio", "Radio Romania International", "Voice of America"].map(stnLinkHtml).join(", ") + ". Each station page shows its frequencies and broadcast times so you can tune the live signal or open its stream.</p>"
  + "<p>New to listening? Start with the <a href=\"/tonight/\">worldwide guide to what is on tonight</a>, or read our guide to <a href=\"/am-radio-dx-guide/\">AM radio stations and AM broadcasting</a> if you want to hear distant AM stations on a real radio.</p>"
  + (function () { var f = topFreqTags(12); return f ? "<h2>Popular Shortwave Frequencies to Tune Right Now</h2><div class=\"tags\">" + f + "</div>" : ""; })()
  + segBrowseHtml(10)
  + seoFaqHtml(LO_FAQ) + seoFaqLd(LO_FAQ)
  + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/stations/\">All Stations</a><a href=\"/frequency/\">All Frequencies</a><a href=\"/bands/\">Shortwave Bands</a><a href=\"/schedules-by-country/\">Schedules by Country</a><a href=\"/best-shortwave-radios-for-beginners/\">Best Beginner Radios</a><a href=\"/how-to-listen-to-shortwave-radio-online/\">How to Listen Online</a></div>";
write("listen-online/index.html", shell({
  title: "Shortwave Radio Online: Listen Free, Live Now | ShortwaveHQ",
  desc: "Listen to shortwave radio online free: hear radio stations from around the world on live receivers in your browser. See what's on air now. No app or signup.",
  canonical: "/listen-online/", kicker: "",
  h1: "Listen to Shortwave <span style=\"color:#c0392b\">Radio Online Free</span>", bodyHtml: loBody,
  breadcrumbs: [["Home", "/"], ["Listen Online", "/listen-online/"]]
}).replace("<div class=\"kick\"></div>\n", ""));
urls.push("/listen-online/");

// ── How to listen to shortwave radio online (/how-to-listen-to-shortwave-radio-online/) ──
// Targets the "how to listen to shortwave radio online / on the internet /
// streaming" query cluster. Complements /listen-online/ (the tool page).
(function () {
  var HT_FAQ = [
    ["How do I listen to shortwave radio online?", "Open a free web-based receiver (a WebSDR or KiwiSDR), type in a frequency from the schedule, set the mode to AM and press play. The receiver is a real shortwave radio connected to the internet, so you hear what is actually on the air. Remember that schedules use UTC."],
    ["Can I listen to shortwave radio on the internet for free?", "Yes. WebSDR and KiwiSDR receivers are free to use in a normal browser with no account and no software to install. Some receivers limit the number of simultaneous listeners, so if one is full, pick another."],
    ["What is shortwave radio streaming?", "There are two different things. A station's own internet stream carries its audio over the web and does not need shortwave at all. A WebSDR or KiwiSDR streams the real shortwave signal received at a distant antenna, which is how you can check what a transmitter is really putting on the air."],
    ["Can I listen to shortwave on my phone?", "Yes. WebSDR and KiwiSDR pages open in a phone browser, though the tuning controls are smaller than on a computer. Use headphones and tap the page once so the browser allows audio to start."],
    ["What do I need to listen to shortwave radio online?", "Only a browser, an internet connection and the frequency and UTC time of a broadcast. A schedule such as the one on this site tells you which frequency to tune and when."]
  ];
  var body = "<p class=\"lede\"><strong>Short answer:</strong> open a free WebSDR or KiwiSDR receiver in your browser, type a frequency from our schedule, choose <strong>AM</strong> and press play. You are listening to a real shortwave receiver somewhere in the world, with no radio of your own.</p>"
    + "<p>Want to skip the setup? Tap <strong>Listen now</strong> and the receiver opens already tuned.</p>"
    + LO.tuner.replace("Shortwave Radio Stations On Air Right Now", "Shortwave Stations On Air Right Now")
    + fbInvite("What did you hear?", "Tell us in the HQ Shortwave Radio Listeners group. It is also a good place to ask when you can't work out what a station is.")
    + "<h2>How to tune a receiver yourself, step by step</h2><ol style=\"margin:0 0 1rem 1.3rem\">"
    + "<li style=\"margin-bottom:.5rem\"><strong>Pick a broadcast.</strong> Use the list above, the <a href=\"/stations/\">stations list</a> or the <a href=\"/tonight/\">Tonight guide</a> for a station that is on the air now and note its frequency in kHz.</li>"
    + "<li style=\"margin-bottom:.5rem\"><strong>Open a receiver.</strong> <a href=\"http://websdr.ewi.utwente.nl:8901/\" target=\"_blank\" rel=\"noopener\">Twente WebSDR</a>, the <a href=\"http://rx.linkfanel.net/\" target=\"_blank\" rel=\"noopener\">KiwiSDR network</a> and <a href=\"https://www.receiverbook.de/\" target=\"_blank\" rel=\"noopener\">Receiverbook</a> are free and need no account.</li>"
    + "<li style=\"margin-bottom:.5rem\"><strong>Enter the frequency and set the mode to AM.</strong> Most international broadcasts are AM. Use USB or LSB only for amateur radio and some utility signals.</li>"
    + "<li style=\"margin-bottom:.5rem\"><strong>Start the audio.</strong> Browsers block sound until you click, so tap the page or the speaker or start button once. If the receiver is full, try another.</li>"
    + "<li style=\"margin-bottom:.5rem\"><strong>Pick a receiver that suits the signal.</strong> Receivers near the transmitter or in the station's target area usually hear it best. A weak or noisy signal often sounds much better on a different receiver.</li>"
    + "<li><strong>Convert UTC.</strong> Shortwave schedules use UTC. See the conversion table below, and tune a few minutes before the start time.</li></ol>"
    + "<h2>Which option should you use?</h2><table><tr><th>Option</th><th>What it is</th><th>Account needed</th><th>Best for</th></tr>"
    + "<tr><td><a href=\"http://websdr.ewi.utwente.nl:8901/\" target=\"_blank\" rel=\"noopener\">Twente WebSDR</a></td><td>A wideband receiver run by the University of Twente in the Netherlands, tuned in the browser</td><td>No</td><td>A quick start with no setup</td></tr>"
    + "<tr><td><a href=\"http://rx.linkfanel.net/\" target=\"_blank\" rel=\"noopener\">KiwiSDR network</a></td><td>Many receivers hosted by volunteers around the world</td><td>No</td><td>Choosing a receiver near a transmitter or target area</td></tr>"
    + "<tr><td><a href=\"https://www.receiverbook.de/\" target=\"_blank\" rel=\"noopener\">Receiverbook</a></td><td>A directory of public SDR receivers of several types</td><td>No</td><td>Finding any receiver by location</td></tr>"
    + "<tr><td>Station live streams</td><td>A broadcaster's own audio stream over the internet (not a shortwave signal)</td><td>Usually no</td><td>Hearing a station's programs without shortwave reception at all</td></tr></table>"
    + "<h2>Convert UTC to your local time</h2><p>Add or subtract your offset from the UTC time in the schedule. Example: a broadcast at 01:00 UTC is 8:00 p.m. the evening before in US Eastern standard time (UTC−5), or 9:00 p.m. in daylight time (UTC−4). In Arizona it is 6:00 p.m. all year (UTC−7, no daylight saving).</p>"
    + "<table><tr><th>Region</th><th>Standard time</th><th>Daylight time</th></tr>"
    + "<tr><td>US Eastern</td><td>UTC−5</td><td>UTC−4</td></tr><tr><td>US Central</td><td>UTC−6</td><td>UTC−5</td></tr>"
    + "<tr><td>US Mountain (Arizona stays on standard time)</td><td>UTC−7</td><td>UTC−6</td></tr><tr><td>US Pacific</td><td>UTC−8</td><td>UTC−7</td></tr>"
    + "<tr><td>United Kingdom</td><td>UTC+0</td><td>UTC+1</td></tr><tr><td>Central Europe</td><td>UTC+1</td><td>UTC+2</td></tr>"
    + "<tr><td>Japan</td><td>UTC+9</td><td>no daylight saving</td></tr><tr><td>Australia (east coast)</td><td>UTC+10</td><td>UTC+11</td></tr></table>"
    + "<p>US clocks change on the second Sunday in March and the first Sunday in November. The UK and Europe change on the last Sundays in March and October. Shortwave seasons change on those same European dates, which is why schedules shift in late March and late October.</p>"
    + "<h2>Troubleshooting</h2><ul style=\"margin:0 0 1rem 1.3rem\"><li>No sound: click the page once, check the mode is AM and the volume is up.</li><li>Only noise: the station may not be on the air yet, or the signal may be weak at that receiver. Check the UTC time and try another receiver.</li><li>Wrong station: confirm the frequency is typed in kHz, not MHz (9,400 kHz is 9.4 MHz).</li><li>Receiver full: busy receivers limit listeners, so pick another from the same list.</li></ul>"
    + (function () { var f = topFreqTags(12); return f ? "<h2>Popular frequencies to try</h2><div class=\"tags\">" + f + "</div>" : ""; })()
    + seoFaqHtml(HT_FAQ) + seoFaqLd(HT_FAQ)
    + "<p><a class=\"cta\" href=\"/listen-online/\">Open the live listening page</a> <a class=\"cta o\" href=\"/best-shortwave-radios-for-beginners/\">Want your own radio? Best beginner radios</a></p>"
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/listen-online/\">Listen Online</a><a href=\"/stations/\">All Stations</a><a href=\"/frequency/\">All Frequencies</a><a href=\"/bands/\">Shortwave Bands</a><a href=\"/band-scans/\">Band Scans</a><a href=\"/numbers-stations-explained/\">Numbers Stations</a></div>";
  write("how-to-listen-to-shortwave-radio-online/index.html", shell({
    title: "How to Listen to Shortwave Radio Online (Free, No Radio) | ShortwaveHQ",
    desc: "How to listen to shortwave radio online for free: use a WebSDR or KiwiSDR in your browser, pick a station, convert UTC and tune AM. No radio needed.",
    canonical: "/how-to-listen-to-shortwave-radio-online/", kicker: "Guide · Listen Online · No Radio Needed",
    h1: "How to Listen to Shortwave Radio <span style=\"color:#c0392b\">Online</span>", bodyHtml: body,
    breadcrumbs: [["Home", "/"], ["Listen Online", "/listen-online/"], ["How to Listen Online", "/how-to-listen-to-shortwave-radio-online/"]]
  }));
  urls.push("/how-to-listen-to-shortwave-radio-online/");
  console.log("Generated /how-to-listen-to-shortwave-radio-online/");
})();

// ── 7b2. Country listening pages (/uk/, /australia/, /canada/, /india/) ──
// English pages for the countries that send the most search impressions
// (Search Console: UK 3.4k, Canada 1.4k, India 1.2k, Australia 0.9k per
// quarter). Same Tonight engine as /tonight/, plus local-time English
// schedules and transmitters located in the country. Never fails the build.
function auDST(d) { var y = d.getUTCFullYear(); var endA = new Date(nthSundayUTC(y, 3, 1).getTime() - 8 * 3600000), startO = new Date(nthSundayUTC(y, 9, 1).getTime() - 8 * 3600000); return d < endA || d >= startO; }
var COUNTRY_PAGES = [];
try {
  if (!tonightBuilt || !TN || !TN.tnPlan) throw new Error("Tonight engine unavailable");
  var EURO_T = ["Europe", "W. Europe", "N. Europe", "UK", "Worldwide"];
  var CTRY = [
    { slug: "uk", name: "the UK", short: "UK", adj: "UK", site: "UK",
      off: euDST(BUILD_NOW) ? 1 : 0, tz: euDST(BUILD_NOW) ? "BST" : "GMT",
      tgt: EURO_T.concat(["C. Europe"]), reg: ["Europe"], aimedAt: "Europe",
      faqTip: "From the UK the 49, 41 and 31 metre bands (about 6, 7 and 9.5 MHz) are busiest in the evening, and 19 and 16 metres (15 and 17 MHz) during the day." },
    { slug: "australia", name: "Australia", short: "Australia", adj: "Australian", site: "Australia",
      off: auDST(BUILD_NOW) ? 11 : 10, tz: auDST(BUILD_NOW) ? "AEDT (Sydney/Melbourne)" : "AEST (Sydney/Melbourne)",
      tgt: ["Pacific", "Australia", "New Zealand", "WOc", "EOc", "SE Asia", "Worldwide"], reg: ["Pacific"], aimedAt: "Australia and the Pacific",
      faqTip: "In Australia the evening bands are usually 41, 31 and 25 metres (7, 9.5 and 12 MHz); stations aimed at Asia and the Pacific are often audible too." },
    { slug: "canada", name: "Canada", short: "Canada", adj: "Canadian", site: "Canada",
      off: usDST(BUILD_NOW) ? -4 : -5, tz: usDST(BUILD_NOW) ? "Eastern (EDT)" : "Eastern (EST)",
      tgt: ["North America", "E. North America", "C. North America", "USA", "Canada", "Am", "Worldwide"], reg: ["North America"], aimedAt: "North America",
      faqTip: "In eastern Canada the evening bands are mostly 49, 41 and 31 metres (6, 7 and 9.5 MHz). Out west, subtract three hours from the Eastern times shown here." },
    { slug: "india", name: "India", short: "India", adj: "Indian", site: "India",
      off: 5.5, tz: "IST",
      tgt: ["South Asia", "India", "NIn", "SIn", "As", "Asia", "Middle East", "Worldwide"], reg: ["Asia"], aimedAt: "South Asia",
      faqTip: "In India the evening bands are usually 41, 31 and 25 metres (7, 9.5 and 12 MHz). Many broadcasts aimed at South Asia and the Middle East are strong across the country." }
  ];
  var lclock = function (min, off) { var m = ((Math.round(min + off * 60) % 1440) + 1440) % 1440, h = Math.floor(m / 60), mm2 = m % 60; return (h % 12 === 0 ? 12 : h % 12) + ":" + (mm2 < 10 ? "0" : "") + mm2 + (h < 12 ? " am" : " pm"); };
  var lwin = function (r, off) { return (+r.s === 0 && +r.e >= 1440) ? "24 hours" : lclock(+r.s, off) + " – " + lclock(+r.e, off); };
  var sLink = function (n) { return (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "<a href=\"/stations/" + stationSlug[n] + "/\">" + esc(n) + "</a>" : esc(n); };
  var fLink = function (k) { return byFreq[String(k)] ? "<a href=\"/frequency/" + k + "-khz/\">" + k + " kHz</a>" : k + " kHz"; };
  CTRY.forEach(function (C) {
    TN.TN_REGIONS.push({ id: "c-" + C.slug, name: C.name, short: C.aimedAt, off: C.off, tgt: C.tgt, reg: C.reg });
    var head = "<table><tr><th>Frequency</th><th>Station</th><th>Local time (" + esc(C.tz) + ")</th><th>Language</th><th>Why</th></tr>";
    var row = function (x) { return "<tr><td>" + fLink(x.khz) + "</td><td>" + sLink(x.stn) + swLogBtn(x.khz, x.stn, x.lang) + "</td><td>" + (x.allDay ? "24 hours" : lclock(x.s, C.off) + " – " + lclock(x.e, C.off)) + "</td><td>" + esc(x.lang) + "</td><td>" + esc(x.why) + "</td></tr>"; };
    var ev = TN.tnPlan(SCH_LIVE, { region: "c-" + C.slug, off: C.off, slot: "evening", sfi: PROP.sfi, k: PROP.k, english: false });
    var lt = TN.tnPlan(SCH_LIVE, { region: "c-" + C.slug, off: C.off, slot: "late", sfi: PROP.sfi, k: PROP.k, english: false });
    var evPicks = ev.easy.slice(0, 10), dxPicks = ev.dx.slice(0, 5), ltPicks = lt.easy.slice(0, 6);
    if (evPicks.length + ltPicks.length < 5) { console.warn("Country page skipped (too few picks): " + C.slug); return; }
    // English broadcasts aimed at this country/region, local time
    var seenE = {}, eng = [];
    SCH_LIVE.forEach(function (r) {
      if (!r || r.lang !== "English" || r.type !== "International") return;
      if (C.tgt.indexOf(r.tgt) < 0 && C.reg.indexOf(r.reg) < 0) return;
      var k = r.stn + "|" + r.freq + "|" + r.s; if (seenE[k]) return; seenE[k] = 1; eng.push(r);
    });
    eng.sort(function (a, b) { return ((a.s + C.off * 60 + 1440) % 1440) - ((b.s + C.off * 60 + 1440) % 1440) || kHz(a.freq) - kHz(b.freq); });
    var engStations = uniq(eng.map(function (r) { return r.stn; }));
    // transmitters located in the country
    var siteRows = SCH.filter(function (r) { return r && txOf(r) === C.site; });
    var siteSt = {}; siteRows.forEach(function (r) { siteSt[r.stn] = (siteSt[r.stn] || 0) + 1; });
    var siteNames = Object.keys(siteSt).sort(function (a, b) { return siteSt[b] - siteSt[a]; });
    var tzNote = C.slug === "india" ? "India Standard Time (UTC+5:30)" : esc(C.tz) + " (UTC" + (C.off >= 0 ? "+" : "") + C.off + ")";

    var b = "<p class=\"lede\">Which shortwave radio stations can you hear in " + C.name + " tonight? This page lists the broadcasts most likely to reach " + C.name + " this evening, every English-language service aimed at " + esc(C.aimedAt) + ", and the shortwave transmitters located in " + C.name + ". All times are shown in <strong>" + tzNote + "</strong>. Rebuilt daily from the EIBI " + SEASON.label + " schedule" + (PROP.live ? " and NOAA space-weather data (" + propTxt(PROP) + ")" : "") + ".</p>";
    b += "<p><a class=\"cta\" href=\"/?page=tonight\">Open the live Tonight guide</a> <a class=\"cta o\" href=\"/listen-online/\">No radio? Listen online</a></p>";
    b += "<h2>Shortwave stations you can hear in " + C.name + " this evening (7–10 pm)</h2>" + head + evPicks.map(row).join("") + "</table>";
    if (ltPicks.length) b += "<h2>Late night in " + C.name + " (10 pm–1 am)</h2>" + head + ltPicks.map(row).join("") + "</table>";
    if (dxPicks.length) b += "<h2>DX challenges: not aimed at " + C.name + ", but possible</h2>" + head + dxPicks.map(row).join("") + "</table>";
    if (eng.length) {
      b += "<h2>English shortwave broadcasts to " + esc(C.aimedAt) + "</h2><p>" + engStations.length + " stations broadcast in English toward " + esc(C.aimedAt) + " this season: " + engStations.slice(0, 8).map(sLink).join(", ") + (engStations.length > 8 ? " and more" : "") + ". Local times (" + esc(C.tz) + "):</p>"
        + "<table><tr><th>Local time</th><th>Frequency</th><th>Station</th><th>UTC</th></tr>"
        + eng.slice(0, 40).map(function (r) { return "<tr><td>" + lwin(r, C.off) + "</td><td>" + fLink(kHz(r.freq)) + "</td><td>" + sLink(r.stn) + "</td><td>" + ((+r.s === 0 && +r.e >= 1440) ? "24 hr" : pad(Math.floor(r.s / 60)) + ":" + pad(r.s % 60) + "–" + pad(Math.floor((r.e % 1440) / 60)) + ":" + pad(r.e % 60)) + "</td></tr>"; }).join("")
        + "</table>" + (eng.length > 40 ? "<p>Showing 40 of " + eng.length + ". Search any station on the <a href=\"/\">live search</a> for the rest.</p>" : "");
    }
    if (siteNames.length) {
      b += "<h2>Shortwave transmitters in " + C.name + "</h2><p>" + siteRows.length + " scheduled broadcasts this season go out from transmitter sites in " + C.name + ", used by " + siteNames.length + " station" + (siteNames.length === 1 ? "" : "s") + ":</p><div class=\"grid\">"
        + siteNames.slice(0, 18).map(function (n) { var h = (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "/stations/" + stationSlug[n] + "/" : "/?q=" + encodeURIComponent(n); return "<a href=\"" + h + "\"><strong>" + esc(n) + "</strong><span>" + siteSt[n] + " broadcast" + (siteSt[n] === 1 ? "" : "s") + "</span></a>"; }).join("") + "</div>";
    }
    var topEv = evPicks.slice(0, 3).map(function (x) { return x.stn + " on " + x.khz + " kHz"; }).join(", ");
    var faq = [
      ["What shortwave stations can I hear in " + C.name + "?", "Tonight's best bets in " + C.name + " include " + topEv + ". Stations beamed at " + C.aimedAt + " are the easiest catches; the tables on this page are rebuilt daily from the published schedule."],
      ["What time is best for shortwave listening in " + C.name + "?", "Evening and night are best for distant stations. " + C.faqTip],
      ["Are there English shortwave broadcasts to " + C.name + "?", eng.length ? "Yes. " + engStations.length + " stations broadcast in English toward " + C.aimedAt + " this season, including " + engStations.slice(0, 4).join(", ") + "." : "There are few English broadcasts aimed at " + C.aimedAt + " this season; worldwide services and DX catches are listed above."],
      ["How do I convert shortwave UTC times to " + C.short + " time?", C.slug === "india" ? "Add 5 hours 30 minutes to UTC to get India Standard Time. This page already shows times in IST." : "Shortwave schedules use UTC. " + C.short + " is currently on " + C.tz + ", which is UTC" + (C.off >= 0 ? "+" : "") + C.off + ". This page already shows times in local time."],
      ["Can I listen without a shortwave radio?", "Yes. Free WebSDR and KiwiSDR receivers let you tune real shortwave receivers in your browser. See the Listen Online page."]
    ];
    b += seoFaqHtml(faq) + seoFaqLd(faq);
    b += "<h2>More</h2><div class=\"tags\"><a href=\"/tonight/\">Tonight worldwide</a><a href=\"/stations/\">All stations</a><a href=\"/bands/\">Shortwave bands</a><a href=\"/best-shortwave-radios-for-beginners/\">Best beginner radios</a><a href=\"/listen-online/\">Listen online</a>"
      + CTRY.filter(function (o) { return o.slug !== C.slug; }).map(function (o) { return "<a href=\"/" + o.slug + "/\">Shortwave in " + o.name.replace(/^the /, "the ") + "</a>"; }).join("") + "</div>";
    var titleName = C.slug === "uk" ? "the UK" : C.name;
    write(C.slug + "/index.html", shell({
      title: "Shortwave Radio in " + (C.slug === "uk" ? "the UK" : C.name) + ": Stations You Can Hear Tonight (" + BUILD_NOW.getUTCFullYear() + ") | ShortwaveHQ",
      desc: (function () { var tz = C.slug === "india" ? "IST" : C.tz.replace(/ \(.*\)/, ""); for (var k = 3; k >= 1; k--) { var t = "Shortwave stations to hear in " + titleName + " tonight (" + tz + "): " + evPicks.slice(0, k).map(function (x) { return x.stn + " on " + x.khz + " kHz"; }).join(", ") + " and more. Updated daily."; if (t.length <= 160 || k === 1) return t; } })(),
      canonical: "/" + C.slug + "/", kicker: "Listening Guide · " + C.short + " · Updated daily",
      h1: "Shortwave radio in <span style=\"color:#c0392b\">" + (C.slug === "uk" ? "the UK" : C.name) + "</span>: what you can hear tonight",
      bodyHtml: b,
      breadcrumbs: [["Home", "/"], ["Tonight", "/tonight/"], ["Shortwave in " + C.short, "/" + C.slug + "/"]]
    }));
    urls.push("/" + C.slug + "/");
    COUNTRY_PAGES.push(C);
  });
  console.log("Generated country listening pages: " + COUNTRY_PAGES.map(function (c) { return c.slug; }).join(", "));
} catch (cErr) {
  console.warn("WARNING: country pages skipped (build continues): " + cErr.message);
}

// ── 7b3. Emergency shortwave guide + printable card (/emergency-shortwave/) ──
// Tables come from the same Tonight engine as /tonight/ (English-language broadcasts
// aimed at North America, local time), so the printable card follows each season change.
// Fixed facts: WWV/WWVH/CHU frequencies (NIST / NRC). Never fails the build.
try {
  if (!tonightBuilt || !TN || !TN.tnPlan) throw new Error("Tonight engine unavailable");
  var ecClock = function (min, off) { var m = ((Math.round(min + off * 60) % 1440) + 1440) % 1440, h = Math.floor(m / 60), mm = m % 60; return (h % 12 === 0 ? 12 : h % 12) + ":" + (mm < 10 ? "0" : "") + mm + (h < 12 ? " am" : " pm"); };
  var ecSt = function (n) { return (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "<a href=\"/stations/" + stationSlug[n] + "/\">" + esc(n) + "</a>" : esc(n); };
  var ecHdr = function (tz) { return "<table><tr><th>kHz</th><th>Station</th><th>Local time (" + esc(tz) + ")</th><th>Band</th></tr>"; };
  // Keep the card to mainstream, English-language international and US broadcasters: no pirates, numbers or state-propaganda-only services aimed elsewhere.
  var EC_SKIP = [/pirate/i, /korea/i, /duediligence/i, /america250/i, /numbers/i, /unid/i];
  var SCH_EC = SCH_LIVE.filter(function (r) { return r && r.type === "International" && r.lang === "English" && !EC_SKIP.some(function (re) { return re.test(r.stn || ""); }); });
  var ecBands = [["120m", 2300, 2500], ["90m", 3200, 3400], ["75m", 3900, 4000], ["60m", 4700, 5100], ["49m", 5800, 6300], ["41m", 7100, 7600], ["31m", 9300, 9999], ["25m", 11500, 12150], ["22m", 13500, 13900], ["19m", 15000, 15900], ["16m", 17400, 17950], ["13m", 21400, 21900]];
  var ecBand = function (k) { for (var i = 0; i < ecBands.length; i++) if (k >= ecBands[i][1] && k <= ecBands[i][2]) return ecBands[i][0]; return ""; };
  var ecRegion = function (id) { for (var i = 0; i < TN.TN_REGIONS.length; i++) if (TN.TN_REGIONS[i].id === id) return TN.TN_REGIONS[i]; return null; };
  var ecTable = function (id, slot, n, tz) {
    var R = ecRegion(id); if (!R) return "";
    var off = hubOff(R);
    var plan = TN.tnPlan(SCH_EC, { region: id, off: off, slot: slot, sfi: PROP.sfi, k: PROP.k, english: true });
    var picks = plan.easy.filter(function (x) { return x.lang === "English"; }).slice(0, 6);
    if (!picks.length) return "";
    return ecHdr(tz) + picks.map(function (x) {
      return "<tr><td>" + x.khz + "</td><td>" + ecSt(x.stn) + "</td><td>" + (x.allDay ? "24 hours" : ecClock(x.s, off) + " \u2013 " + ecClock(x.e, off)) + "</td><td>" + ecBand(+x.khz) + "</td></tr>";
    }).join("") + "</table>";
  };
  var eastTz = usDST(BUILD_NOW) ? "EDT" : "EST", westTz = usDST(BUILD_NOW) ? "PDT" : "PST";
  var tEveE = ecTable("na-east", "evening", 6, eastTz), tEveW = ecTable("na-west", "evening", 6, westTz);
  var tLateE = ecTable("na-east", "late", 6, eastTz), tDawnE = ecTable("na-east", "dawn", 6, eastTz);
  if (!tEveE && !tEveW) throw new Error("no North America evening picks");
  var ecDate = BUILD_NOW.toISOString().slice(0, 10);

  var timeSig = "<table><tr><th>Station</th><th>Frequencies (MHz)</th><th>What you hear</th></tr>"
    + "<tr><td><strong>WWV</strong> \u2014 Fort Collins, Colorado</td><td>2.5 \u00b7 5 \u00b7 10 \u00b7 15 \u00b7 20</td><td>Voice time announcement (UTC), tones and geophysical (space-weather) alerts</td></tr>"
    + "<tr><td><strong>WWVH</strong> \u2014 Kauai, Hawaii</td><td>2.5 \u00b7 5 \u00b7 10 \u00b7 15</td><td>Same services from the Pacific</td></tr>"
    + "</table><p style=\"font-size:.85rem\">Canada's CHU (3330, 7850 and 14670 kHz) closed in June 2026, so it is no longer a check signal.</p>";

  var css = "<style>.ecard{background:#181c22;border:2px solid #3a4252;border-radius:6px;padding:.9rem 1rem;margin:0 0 1rem}.ecard h3{font-family:Syne,sans-serif;font-size:1rem;margin:0 0 .5rem}.ecard table{margin:.3rem 0 .6rem}"
    + ".chk{list-style:none;padding:0;margin:0}.chk li{padding:.3rem 0 .3rem 1.7rem;position:relative;border-bottom:1px dotted #3a4252}.chk li:before{content:\"\";position:absolute;left:0;top:.45rem;width:.95rem;height:.95rem;border:2px solid #ece6dc;border-radius:2px}"
    + ".pbtn{font-family:\"IBM Plex Mono\",monospace;font-size:.72rem;font-weight:700;background:#c0392b;color:#fff;border:0;border-radius:4px;padding:11px 18px;margin:.3rem .5rem .3rem 0;cursor:pointer}.pbtn.o{background:transparent;color:#ece6dc;border:1px solid #c8c0b0}"
    + ".warn{background:#3a2f12;border:1px solid #8a6a1f;border-left:4px solid #d49b00;border-radius:4px;padding:.7rem 1rem;margin:0 0 1rem}.printonly{display:none}"
    + "@media print{body,.ecard,.warn,p,li,td,th,h1,h2,h3,strong,em{color:#000!important}.ecard,.warn{background:#fff!important}th{background:#eee!important}.mast,footer,.crumbs,.kick,.noprint,.tags,.cta,.pbtn{display:none!important}body{background:#fff;font-size:10.5pt;line-height:1.4}.wrap{padding:0;max-width:none}h1{font-size:17pt}h2{font-size:13pt;margin:.9rem 0 .4rem}a{color:#000;text-decoration:none}table{font-size:9pt;display:table!important;margin:.2rem 0 .4rem}th,td{padding:2px 6px}td a{border-bottom:0!important}.ecard{break-inside:avoid;border-color:#000;padding:.5rem .7rem;margin:0 0 .5rem}.ecard h3{font-size:10.5pt;margin:0 0 .25rem}.chk li{padding:.15rem 0 .15rem 1.5rem}.chk li:before{top:.25rem}body.cardonly .extra{display:none!important}.sheet{break-before:page}.printonly{display:block;font-size:9pt;margin-top:.6rem}body.cardonly .guide{display:none!important}body.cardonly .sheet{break-before:auto}}</style>";

  var faq = [
    ["Do I need a license to listen to shortwave radio?", "No. In the United States you don't need a license to listen to shortwave or any other radio broadcast. A license is only required to transmit, for example on the amateur (ham) bands."],
    ["Will shortwave work if the power, internet and cell service are down?", "Receiving does not depend on the internet or cell towers. A battery radio can keep receiving as long as stations are on the air, and the big international transmitters run on their own power systems. Nothing is guaranteed in a regional disaster, so also keep local AM/FM and NOAA Weather Radio (VHF, not shortwave) in your kit."],
    ["Which shortwave stations are best in an emergency?", "Start with WWV/WWVH (time and space-weather alerts) to confirm your radio and antenna work, then try English-language international broadcasters aimed at North America. The tables on this page are rebuilt daily from the broadcast schedule."],
    ["What time of day is best for shortwave?", "After dark the lower bands (about 3\u20137 MHz) carry the farthest. Mid-evening through the night 7\u201310 MHz is strong, and during the day the higher bands (about 13\u201321 MHz) work best. A geomagnetic storm can black out all of them."],
    ["Can I talk to people on shortwave in an emergency?", "Shortwave broadcast bands are receive-only for the public. Two-way HF communication needs an amateur radio license, apart from a few limited services. Many people get a ham license before they need it."],
    ["What kind of radio and antenna do I need?", "Any radio that covers shortwave in AM mode will work. Fresh batteries and about 20 feet (6 m) or more of wire clipped to the telescopic antenna improve reception a lot. See our beginner radio guide for options."]
  ];

  var guide = "<div class=\"guide\">"
    + "<p class=\"lede\">Shortwave radio doesn't depend on the internet, cell towers or the local grid for reception, which is why preppers keep one in the kit. This guide shows what to listen to, when, and how to test your radio <em>before</em> you need it. Everything here is receive-only; no license needed.</p>"
    + "<p class=\"noprint\"><button class=\"pbtn\" onclick=\"window.print()\">Print this page</button><button class=\"pbtn o\" onclick=\"document.body.classList.add('cardonly');window.print();setTimeout(function(){document.body.classList.remove('cardonly')},800)\">Print the one-page card only</button><a class=\"cta o\" href=\"/tonight/\">Tonight's full listening guide</a></p>"
    + "<div class=\"warn\"><strong>Be realistic.</strong> International shortwave broadcasters are not emergency services, and no station promises to report on your local emergency. Shortwave is a <em>backup</em> source: news from outside your area, accurate time, and space-weather alerts when other channels are down. Local AM/FM and NOAA Weather Radio come first for local warnings.</div>"
    + "<h2>Step 1: Test your radio now</h2><ol><li>Put in fresh batteries and set the radio to <strong>AM</strong> mode (shortwave broadcasts and WWV are AM).</li><li>Tune to <strong>10 MHz (10000 kHz)</strong> or <strong>5 MHz (5000 kHz)</strong> and listen for WWV: a steady tick and a voice announcing the time.</li><li>No signal? Try the other WWV frequencies below. Which one works depends on time of day.</li><li>Clip 20 feet (6 m) or more of wire to the telescopic antenna, run it outside or along a window, and compare the difference.</li></ol>"
    + "<h2>Step 2: Know the time-signal stations</h2><p>These transmit around the clock and are the easiest way to prove your radio works. Frequencies per <a href=\"https://www.nist.gov/nist-time-and-frequency-services\" target=\"_blank\" rel=\"noopener\">NIST</a> (WWV/WWVH).</p>" + timeSig
    + "<h2>Step 3: Pick the band for the time of day</h2><table><tr><th>When</th><th>Try (MHz)</th><th>Why</th></tr><tr><td>Night</td><td>3 \u2013 7</td><td>Lower bands carry farthest after dark</td></tr><tr><td>Evening / overnight</td><td>7 \u2013 11</td><td>Strong at dusk and into the night</td></tr><tr><td>Daytime</td><td>13 \u2013 21</td><td>Higher bands need sunlight to work</td></tr></table>"
    + "<p>Conditions change daily with the sun. Our <a href=\"/?page=propagation\">propagation page</a> shows current space weather.</p></div>";

  var sheet = "<div class=\"sheet\"><h2>Printable card: emergency shortwave (" + ecDate + ")</h2>"
    + "<div class=\"ecard\"><h3>1. Check your radio: time signals (AM mode)</h3>" + timeSig + "</div>"
    + (tEveE ? "<div class=\"ecard\"><h3>2. English broadcasts to North America: evening 7\u201310 pm, East</h3>" + tEveE + "</div>" : "")
    + (tEveW ? "<div class=\"ecard\"><h3>3. Same, West coast evening 7\u201310 pm</h3>" + tEveW + "</div>" : "")
    + (tLateE ? "<div class=\"ecard extra\"><h3>4. Late night 10 pm\u20131 am, East</h3>" + tLateE + "</div>" : "")
    + (tDawnE ? "<div class=\"ecard extra\"><h3>5. Dawn 5\u20137 am, East</h3>" + tDawnE + "</div>" : "")
    + "<div class=\"ecard\"><h3>Radio check (every 3 months)</h3><ul class=\"chk\"><li>Fresh batteries in the radio, spares stored separately</li><li>AM mode: found WWV on 5, 10 or 15 MHz</li><li>20+ ft of wire and clip ready</li><li>Local AM/FM and NOAA Weather Radio checked</li><li>This card reprinted after each season change (late March / late October)</li></ul></div>"
    + "<p class=\"printonly\">Schedule data: EIBI " + SEASON.label + " \u00b7 " + ecDate + " \u00b7 hqshortwaveradio.com/emergency-shortwave/ \u00b7 Verify with official station sources.</p></div>";

  var eb = css + guide + sheet
    + "<div class=\"guide\"><p class=\"noprint\" style=\"font-size:.82rem\">The card tables use the same schedule engine as <a href=\"/tonight/\">Tonight</a> and update daily. Local times follow your region's current clock (" + eastTz + " / " + westTz + "). Schedules change twice a year; reprint after each season change.</p>"
    + "<p class=\"noprint\" style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px;padding:.8rem 1rem\"><strong>Need a radio for your kit?</strong> See our <a href=\"/best-emergency-radio-with-shortwave/\">best emergency radios with shortwave</a>: crank, solar and AA-battery picks compared.</p>"
    + seoFaqHtml(faq) + seoFaqLd(faq)
    + "<h2>More</h2><div class=\"tags\"><a href=\"/best-shortwave-radios-for-beginners/\">Best beginner radios</a><a href=\"/best-antennas-for-apartments/\">Best antennas</a><a href=\"/tonight/\">Tonight</a><a href=\"/season-change/\">Season change</a><a href=\"/listen-online/\">Listen online</a><a href=\"/bands/\">Shortwave bands</a></div></div>";

  write("emergency-shortwave/index.html", shell({
    title: "Emergency Shortwave Radio Guide + Printable Card | ShortwaveHQ",
    desc: "Prepper guide to shortwave radio: how to test your radio with WWV, which English broadcasts reach North America tonight, and a printable one-page frequency card. Free, updated daily.",
    canonical: "/emergency-shortwave/", kicker: "Preparedness Guide \u00b7 Printable \u00b7 Updated " + ecDate,
    h1: "Emergency shortwave radio: what to listen to when everything else is down",
    bodyHtml: eb,
    breadcrumbs: [["Home", "/"], ["Tonight", "/tonight/"], ["Emergency Shortwave", "/emergency-shortwave/"]]
  }));
  urls.push("/emergency-shortwave/");
  console.log("Generated /emergency-shortwave/ (printable card)");
} catch (eErr) {
  console.warn("WARNING: /emergency-shortwave/ skipped (build continues): " + eErr.message);
}


// ── 7d. Band scan pages ────────────────────────────────────────────
if (SCANS_OK) {
  try {
    var bsItems = "";
    SCANS.forEach(function (sc) {
      var stationsTxt = sc.tracks.map(function (t) { return (t.stn || t.name || (t.khz + " kHz")); });
      var trows = "", clips = [];
      sc.tracks.forEach(function (t) {
        var stCell = t.stn && !isPlaceholder(t.stn) ? "<a href=\"/stations/" + stationSlug[t.stn] + "/\">" + esc(t.stn) + "</a>" : esc(t.name || "Unidentified");
        var fCell = byFreq[String(t.khz)] ? "<a href=\"/frequency/" + t.khz + "-khz/\">" + t.khz + " kHz</a>" : t.khz + " kHz";
        var tCell = t.sec != null ? (sc.video ? "<a id=\"t" + t.sec + "\" href=\"https://www.youtube.com/watch?v=" + sc.video + "&t=" + t.sec + "\" target=\"_blank\" rel=\"noopener\" onclick=\"var p=document.getElementById('scan-player');if(!p)return true;var f=document.createElement('iframe');f.src='https://www.youtube-nocookie.com/embed/" + sc.video + "?autoplay=1&start=" + t.sec + "';f.title='Band scan';f.allow='autoplay; encrypted-media; picture-in-picture';f.allowFullscreen=true;f.style.cssText='width:100%;aspect-ratio:16/9;border:0;border-radius:6px;max-width:720px';f.id='scan-player';p.replaceWith(f);f.scrollIntoView({behavior:'smooth',block:'center'});return false;\">" + tLabel(t.sec) + "</a>" : "<span id=\"t" + t.sec + "\">" + tLabel(t.sec) + "</span>") : "\u2014";
        trows += "<tr><td>" + tCell + "</td><td>" + fCell + "</td><td>" + stCell + "</td><td>" + esc(t.sinpo || "\u2014") + "</td><td>" + esc(t.note) + "</td></tr>";
        if (sc.video && t.sec != null) clips.push({ "@type": "Clip", "name": (t.stn || t.name || "Unidentified") + " \u2014 " + t.khz + " kHz", "startOffset": t.sec, "url": "https://www.youtube.com/watch?v=" + sc.video + "&t=" + t.sec });
      });
      for (var ci = 0; ci < clips.length; ci++) clips[ci].endOffset = (ci + 1 < clips.length) ? clips[ci + 1].startOffset : undefined;
      clips.forEach(function (c) { if (c.endOffset === undefined || c.endOffset <= c.startOffset) delete c.endOffset; });
      var meta = [esc(sc.date) + (sc.time ? " \u00b7 " + esc(sc.time) + " UTC" : ""), sc.location ? esc(sc.location) : "", sc.radio ? "Radio: " + esc(sc.radio) : "", sc.antenna ? "Antenna: " + esc(sc.antenna) : ""].filter(Boolean).join(" &nbsp;\u00b7&nbsp; ");
      var pb = "<p class=\"lede\">" + meta + "</p>"
        + (sc.notes ? "<p>" + esc(sc.notes) + "</p>" : "")
        + (sc.video ? scanPlayer(sc.video, sc.title, 0) : "")
        + "<h2>Tracklist</h2><p>" + (sc.video ? "Tap a time to jump to that station in the video. " : "") + "Tap a station or frequency for its schedule and the best time to hear it.</p>"
        + "<table><thead><tr><th>Time</th><th>Frequency</th><th>Station</th><th>SINPO</th><th>Notes</th></tr></thead><tbody>" + trows + "</tbody></table>"
        + "<p><a class=\"cta\" href=\"/?page=tonight\">What can you hear tonight? \u2192</a> <a class=\"cta o\" href=\"/?page=identify\">Identify a station you're hearing</a></p>"
        + "<div class=\"tags\"><a href=\"/band-scans/\">All band scans</a><a href=\"/stations/\">All Stations</a><a href=\"/listen-online/\">Listen Online</a></div>";
      if (sc.video) {
        var vo = { "@context": "https://schema.org", "@type": "VideoObject", "name": sc.title, "description": "Shortwave band scan recorded " + sc.date + (sc.location ? " in " + sc.location : "") + ": " + stationsTxt.join(", ") + ".",
          "thumbnailUrl": "https://i.ytimg.com/vi/" + sc.video + "/hqdefault.jpg", "uploadDate": sc.upload, "embedUrl": "https://www.youtube-nocookie.com/embed/" + sc.video, "contentUrl": "https://www.youtube.com/watch?v=" + sc.video };
        if (clips.length) vo.hasPart = clips;
        pb += "<script type=\"application/ld+json\">" + JSON.stringify(vo).replace(/</g, "\\u003c") + "</script>";
      }
      write("band-scans/" + sc.slug + "/index.html", shell({
        title: ((sc.title + " \u2014 Shortwave Band Scan " + sc.date).length <= 70 ? sc.title + " \u2014 Shortwave Band Scan " + sc.date : sc.title.length <= 70 ? sc.title : sc.title.slice(0, 67).replace(/[\s,:\u2014-]+\S*$/, "") + "\u2026") + " | ShortwaveHQ",
        desc: "Shortwave band scan recorded " + sc.date + (sc.location ? " from " + sc.location : "") + ": " + stationsTxt.slice(0, 6).join(", ") + (stationsTxt.length > 6 ? " and more" : "") + ". Full tracklist with frequencies and signal reports.",
        canonical: "/band-scans/" + sc.slug + "/", kicker: "Band Scan \u00b7 " + sc.date, h1: esc(sc.title), bodyHtml: pb,
        breadcrumbs: [["Home", "/"], ["Band Scans", "/band-scans/"], [sc.title, "/band-scans/" + sc.slug + "/"]]
      }));
      urls.push("/band-scans/" + sc.slug + "/");
      bsItems += "<a href=\"/band-scans/" + sc.slug + "/\" style=\"display:flex;gap:14px;align-items:center;padding:12px;border:1px solid #c8c0b0;border-radius:8px;margin-bottom:10px;text-decoration:none;color:inherit\">"
        + (sc.video ? "<img src=\"https://i.ytimg.com/vi/" + sc.video + "/mqdefault.jpg\" alt=\"\" loading=\"lazy\" style=\"width:160px;max-width:38%;aspect-ratio:16/9;object-fit:cover;border-radius:5px;flex-shrink:0\">" : "")
        + "<span><strong style=\"display:block;font-size:1rem;margin-bottom:3px\">" + esc(sc.title) + "</strong><span style=\"font-size:.8rem;color:#6b5f52\">" + esc(sc.date) + (sc.location ? " \u00b7 " + esc(sc.location) : "") + " \u00b7 " + sc.tracks.length + " station" + (sc.tracks.length === 1 ? "" : "s") + "</span><br><span style=\"font-size:.78rem;color:#9c8e81\">" + esc(stationsTxt.slice(0, 5).join(", ")) + (stationsTxt.length > 5 ? "\u2026" : "") + "</span></span></a>";
    });
    write("band-scans/index.html", shell({
      title: "Shortwave Band Scans \u2014 Real Reception Recordings | ShortwaveHQ",
      desc: "Real shortwave band scans recorded by ShortwaveHQ, each with a full tracklist of stations, frequencies, times and signal reports.",
      canonical: "/band-scans/", kicker: "Recordings \u00b7 " + SCANS.length + " scan" + (SCANS.length === 1 ? "" : "s"),
      h1: "Shortwave band scans",
      bodyHtml: "<p class=\"lede\">Real recordings from our own radios: what the bands actually sounded like on a given night, with every station identified, timestamped and linked to its schedule.</p>" + bsItems
        + "<p><a class=\"cta\" href=\"/?page=tonight\">What can you hear tonight? \u2192</a></p>",
      breadcrumbs: [["Home", "/"], ["Band Scans", "/band-scans/"]]
    }));
    urls.push("/band-scans/");
    console.log("Generated /band-scans/ + " + SCANS.length + " scan page(s)");
  } catch (bsErr) { console.warn("WARNING: band scan pages skipped (build continues): " + bsErr.message); }
}

// ── 7c. Season snapshots + /season-change/ tracker ─────────────────
// Every build saves the current season's schedule to data/seasons/<code>.json
// (e.g. a26.json). It keeps being refreshed while that season is current,
// so the file left behind at the switch is the season's final state. Once
// the next season's data arrives, /season-change/ diffs the two and lists
// exactly what went off the air, what's new, and what moved. Before that
// it's a countdown + baseline page. Never allowed to fail the build.
try {
  var seasonsDir = path.join(__dirname, "data", "seasons");
  if (SCH && SCH.length >= 200 && typeof schedData !== "undefined" && schedData && /[AB]-\d{2}/i.test(String(schedData.source || ""))) {
    fs.mkdirSync(seasonsDir, { recursive: true });
    fs.writeFileSync(path.join(seasonsDir, SEASON.code + ".json"), JSON.stringify({ season: SEASON.label, updated_utc: schedData.updated_utc || "", sch: SCH }));
    console.log("Saved season snapshot data/seasons/" + SEASON.code + ".json (" + SCH.length + " rows)");
  }
  var prevSnap = null, prevPath = path.join(seasonsDir, SEASON.prev.code + ".json");
  if (fs.existsSync(prevPath)) {
    try { var pj2 = JSON.parse(fs.readFileSync(prevPath, "utf8")); if (pj2 && pj2.sch && pj2.sch.length >= 200) prevSnap = pj2; } catch (e) { prevSnap = null; }
  }

  var dur = function (r) { var d = ((+r.e) - (+r.s) + 1440) % 1440; return d === 0 ? 1440 : d; };
  var REG6 = ["North America", "Europe", "Asia", "Africa", "South America", "Pacific", "Middle East"];
  var englishHours = function (rows) {
    var out = {};
    for (var i = 0; i < REG6.length; i++) out[REG6[i]] = 0;
    for (var j = 0; j < rows.length; j++) {
      var r = rows[j];
      if (r.lang === "English" && r.type === "International" && out[r.reg] != null) out[r.reg] += dur(r) / 60;
    }
    for (var k in out) out[k] = Math.round(out[k]);
    return out;
  };
  var summarize = function (rows) {
    var st = {}, fq = {};
    for (var i = 0; i < rows.length; i++) { var r = rows[i]; if (!r || !r.stn) continue; st[r.stn.trim()] = (st[r.stn.trim()] || 0) + 1; fq[kHz(r.freq)] = 1; }
    return { rows: rows.length, stations: Object.keys(st).length, freqs: Object.keys(fq).length, byStation: st };
  };
  var stnCell = function (name) { return (stationSlug[name] && !isPlaceholder(name)) ? "<a href=\"/stations/" + stationSlug[name] + "/\">" + esc(name) + "</a>" : esc(name); };
  var fqCell = function (k) { return byFreq[String(k)] ? "<a href=\"/frequency/" + k + "-khz/\">" + k + "</a>" : String(k); };
  var nowSum = summarize(SCH), nowEng = englishHours(SCH);
  var scBody = "", scTitle, scDesc, scH1, scKicker, faq;
  var daysLeft = Math.ceil((SEASON.end - BUILD_NOW) / 86400000);

  if (prevSnap) {
    // ── Diff mode: previous season → current season ──
    var P = prevSnap.sch, pSum = summarize(P), pEng = englishHours(P);
    var pFreqs = {}, cFreqs = {}, pLang = {}, cLang = {};
    var addF = function (map, lmap, r) { var n = r.stn.trim(); if (!map[n]) map[n] = {}; map[n][kHz(r.freq)] = 1; if (!lmap[n]) lmap[n] = {}; if (r.lang) lmap[n][r.lang] = 1; };
    for (var a = 0; a < P.length; a++) if (P[a] && P[a].stn) addF(pFreqs, pLang, P[a]);
    for (var b2 = 0; b2 < SCH.length; b2++) if (SCH[b2] && SCH[b2].stn) addF(cFreqs, cLang, SCH[b2]);
    var gone = [], added = [], moved = [];
    for (var n1 in pFreqs) if (!cFreqs[n1]) gone.push(n1);
    for (var n2 in cFreqs) if (!pFreqs[n2]) added.push(n2);
    for (var n3 in cFreqs) {
      if (!pFreqs[n3]) continue;
      var drop = [], add = [];
      for (var f1 in pFreqs[n3]) if (!cFreqs[n3][f1]) drop.push(+f1);
      for (var f2 in cFreqs[n3]) if (!pFreqs[n3][f2]) add.push(+f2);
      if (drop.length || add.length) moved.push({ stn: n3, drop: drop.sort(function (x, y) { return x - y; }), add: add.sort(function (x, y) { return x - y; }), eng: !!(cLang[n3] && cLang[n3].English), size: nowSum.byStation[n3] || 0 });
    }
    gone.sort(function (x, y) { return (pSum.byStation[y] || 0) - (pSum.byStation[x] || 0) || x.localeCompare(y); });
    added.sort(function (x, y) { return (nowSum.byStation[y] || 0) - (nowSum.byStation[x] || 0) || x.localeCompare(y); });
    moved.sort(function (x, y) { return (y.eng - x.eng) || (y.size - x.size) || x.stn.localeCompare(y.stn); });
    var delta = function (a, b) { var d = b - a; return (d > 0 ? "+" : d < 0 ? "\u2212" : "\u00b1") + Math.abs(d); };
    scTitle = "Shortwave Schedule Changes " + SEASON.prev.label + " \u2192 " + SEASON.label + ": What's Gone, New & Moved";
    scDesc = "Every shortwave schedule change from " + SEASON.prev.label + " to " + SEASON.label + ": " + gone.length + " stations off the schedule, " + added.length + " new, " + moved.length + " with frequency changes. Updated daily from EIBI.";
    scH1 = "Shortwave schedule changes: " + SEASON.prev.label + " \u2192 " + SEASON.label;
    scKicker = "Season Change Tracker \u00b7 Updated " + TODAY;
    scBody += "<p class=\"lede\">The " + SEASON.label + " shortwave season began on " + fmtDay(SEASON.start) + ". Here is exactly what changed compared with the final " + SEASON.prev.label + " schedule, generated automatically from the EIBI database and refreshed every day as broadcasters settle their winter/summer frequencies.</p>"
      + "<table><tr><th></th><th>" + SEASON.prev.label + "</th><th>" + SEASON.label + "</th><th>Change</th></tr>"
      + "<tr><td>Stations on the schedule</td><td>" + pSum.stations + "</td><td>" + nowSum.stations + "</td><td>" + delta(pSum.stations, nowSum.stations) + "</td></tr>"
      + "<tr><td>Individual broadcasts</td><td>" + pSum.rows + "</td><td>" + nowSum.rows + "</td><td>" + delta(pSum.rows, nowSum.rows) + "</td></tr>"
      + "<tr><td>Frequencies in use</td><td>" + pSum.freqs + "</td><td>" + nowSum.freqs + "</td><td>" + delta(pSum.freqs, nowSum.freqs) + "</td></tr></table>"
      + "<h2>English-language transmitter-hours per day, by target region</h2><table><tr><th>Target region</th><th>" + SEASON.prev.label + "</th><th>" + SEASON.label + "</th><th>Change</th></tr>";
    for (var ri = 0; ri < REG6.length; ri++) { var rg = REG6[ri]; scBody += "<tr><td>" + esc(rg) + "</td><td>" + pEng[rg] + " h</td><td>" + nowEng[rg] + " h</td><td>" + delta(pEng[rg], nowEng[rg]) + " h</td></tr>"; }
    scBody += "</table>";
    scBody += "<h2>Off the schedule (" + gone.length + ")</h2>";
    if (gone.length) {
      scBody += "<p>Listed in " + SEASON.prev.label + " but missing from " + SEASON.label + ". Some are genuine closures; some are late filings that may reappear, and a few are name changes in the database.</p><table><tr><th>Station</th><th>" + SEASON.prev.label + " frequencies (kHz)</th></tr>";
      for (var gi = 0; gi < Math.min(gone.length, 80); gi++) scBody += "<tr><td>" + esc(gone[gi]) + "</td><td>" + Object.keys(pFreqs[gone[gi]]).map(Number).sort(function (x, y) { return x - y; }).slice(0, 8).join(", ") + "</td></tr>";
      scBody += "</table>" + (gone.length > 80 ? "<p>\u2026and " + (gone.length - 80) + " smaller entries.</p>" : "");
    } else scBody += "<p>No stations dropped off between seasons.</p>";
    scBody += "<h2>New this season (" + added.length + ")</h2>";
    if (added.length) {
      scBody += "<table><tr><th>Station</th><th>" + SEASON.label + " frequencies (kHz)</th><th>Languages</th></tr>";
      for (var ai = 0; ai < Math.min(added.length, 80); ai++) { var an = added[ai]; scBody += "<tr><td>" + stnCell(an) + "</td><td>" + Object.keys(cFreqs[an]).map(Number).sort(function (x, y) { return x - y; }).slice(0, 8).map(fqCell).join(", ") + "</td><td>" + esc(Object.keys(cLang[an] || {}).slice(0, 4).join(", ")) + "</td></tr>"; }
      scBody += "</table>" + (added.length > 80 ? "<p>\u2026and " + (added.length - 80) + " more.</p>" : "");
    } else scBody += "<p>No new stations yet \u2014 new filings often appear in the first weeks of a season.</p>";
    scBody += "<h2>Frequency changes (" + moved.length + " stations)</h2>";
    if (moved.length) {
      scBody += "<p>Stations still on the air but using different frequencies. English services are listed first.</p><table><tr><th>Station</th><th>Dropped (kHz)</th><th>Added (kHz)</th></tr>";
      for (var mi = 0; mi < Math.min(moved.length, 120); mi++) { var mv = moved[mi]; scBody += "<tr><td>" + stnCell(mv.stn) + (mv.eng ? " <span style=\"font-size:.7rem;color:#9c8e81\">(English)</span>" : "") + "</td><td>" + (mv.drop.slice(0, 8).join(", ") || "\u2014") + "</td><td>" + (mv.add.slice(0, 8).map(fqCell).join(", ") || "\u2014") + "</td></tr>"; }
      scBody += "</table>" + (moved.length > 120 ? "<p>\u2026and " + (moved.length - 120) + " more stations with changes.</p>" : "");
    }
    faq = [
      ["When did the " + SEASON.label + " shortwave season start?", "The " + SEASON.label + " season started on " + fmtDay(SEASON.start) + " and runs until " + fmtDay(SEASON.end) + ", when " + SEASON.next.label + " begins."],
      ["How many stations changed between " + SEASON.prev.label + " and " + SEASON.label + "?", gone.length + " stations are off the schedule, " + added.length + (added.length === 1 ? " is new" : " are new") + ", and " + moved.length + " changed frequencies, based on the EIBI database as of " + TODAY + "."],
      ["What are A and B shortwave seasons?", "International broadcasters change schedules twice a year. The A season runs from the last Sunday of March (northern summer) and the B season from the last Sunday of October (northern winter), so frequencies suit the propagation of each half of the year."]
    ];
  } else {
    // ── Countdown mode: next season not in yet ──
    scTitle = SEASON.next.label + " Shortwave Season Change: What's New";
    scDesc = "The " + SEASON.next.label + " shortwave schedule starts " + fmtDay(SEASON.next.start) + ". See what changes, plus a live list of frequency changes as the new schedule arrives.";
    scH1 = SEASON.next.label + " shortwave season: " + (daysLeft > 0 ? daysLeft + " day" + (daysLeft === 1 ? "" : "s") + " to go" : "starting now");
    scKicker = "Season Change Tracker \u00b7 " + SEASON.label + " \u2192 " + SEASON.next.label;
    var engList = {};
    for (var ei = 0; ei < SCH.length; ei++) {
      var er = SCH[ei];
      if (!er || er.lang !== "English" || er.type !== "International") continue;
      if (er.reg !== "North America" && er.reg !== "Europe" && er.reg !== "Worldwide") continue;
      var en = er.stn.trim();
      if (!engList[en]) engList[en] = { n: 0, f: {}, reg: {} };
      engList[en].n++; engList[en].f[kHz(er.freq)] = 1; engList[en].reg[er.reg] = 1;
    }
    var engNames = Object.keys(engList).sort(function (x, y) { return engList[y].n - engList[x].n || x.localeCompare(y); }).slice(0, 40);
    scBody += "<p class=\"lede\">" + (daysLeft > 0 ? "The " + SEASON.label + " shortwave season ends on <strong>" + fmtDay(SEASON.next.start) + "</strong>, when broadcasters switch to their " + SEASON.next.label + " schedules." : "Broadcasters switched to their " + SEASON.next.label + " schedules on <strong>" + fmtDay(SEASON.next.start) + "</strong>. EIBI has not published its " + SEASON.next.label + " file yet, so listings below still reflect the final " + SEASON.label + " schedule.") + " As soon as the new EIBI schedule is published, this page turns into a full list of every station that went off the air, every new service and every frequency change \u2014 updated automatically. Bookmark it.</p>"
      + "<p><a class=\"cta\" href=\"/tonight/\">Tonight's listening guide</a> <a class=\"cta o\" href=\"/?page=history\">Daily schedule change log</a></p>"
      + "<h2>What changes at the season switch</h2>"
      + "<p>International broadcasters coordinate new frequencies twice a year, at the end of March and the end of October. "
      + (SEASON.next.letter === "b"
        ? "Going into the northern winter, nights get longer, so the lower bands (49, 41 and 31 metres) stay open longer after dark while the higher bands (19, 16 and 13 metres) close earlier in the evening. Expect many evening services to move down in frequency."
        : "Going into the northern summer, days get longer, so the higher bands (25, 19 and 16 metres) stay open later and the lower bands pick up more daytime noise. Expect many services to move up in frequency.")
      + "</p><p>Clock changes matter too. Europe and North America change their clocks around the same weekend, so some broadcasts move by an hour in UTC to keep the same local listening time, while others keep their UTC time and arrive an hour earlier or later on your clock. Check your favourite stations the week after the switch.</p>"
      + "<h2>The " + SEASON.label + " baseline</h2><p>This is what the schedule looks like now, so the changes can be measured once " + SEASON.next.label + " arrives.</p>"
      + "<table><tr><th>Measure</th><th>" + SEASON.label + " (as of " + TODAY + ")</th></tr>"
      + "<tr><td>Stations on the schedule</td><td>" + nowSum.stations + "</td></tr><tr><td>Individual broadcasts</td><td>" + nowSum.rows + "</td></tr><tr><td>Frequencies in use</td><td>" + nowSum.freqs + "</td></tr>";
    for (var rj = 0; rj < REG6.length; rj++) scBody += "<tr><td>English transmitter-hours per day to " + esc(REG6[rj]) + "</td><td>" + nowEng[REG6[rj]] + " h</td></tr>";
    scBody += "</table>";
    if (engNames.length) {
      scBody += "<h2>English services to re-check after the switch</h2><p>Current " + SEASON.label + " frequencies for English broadcasts aimed at North America and Europe. Note these now; after " + fmtDay(SEASON.next.start) + " this page will show which ones moved.</p><table><tr><th>Station</th><th>" + SEASON.label + " frequencies (kHz)</th><th>Aimed at</th></tr>";
      for (var ni = 0; ni < engNames.length; ni++) { var nm = engNames[ni], ob = engList[nm]; scBody += "<tr><td>" + stnCell(nm) + "</td><td>" + Object.keys(ob.f).map(Number).sort(function (x, y) { return x - y; }).slice(0, 8).map(fqCell).join(", ") + "</td><td>" + esc(Object.keys(ob.reg).join(", ")) + "</td></tr>"; }
      scBody += "</table>";
    }
    faq = [
      ["When does the " + SEASON.next.label + " shortwave season start?", "The " + SEASON.next.label + " season starts on " + fmtDay(SEASON.next.start) + ", replacing the " + SEASON.label + " schedule that began on " + fmtDay(SEASON.start) + "."],
      ["Why do shortwave frequencies change twice a year?", "Propagation changes with the seasons. Broadcasters coordinate new frequencies at the end of March and the end of October so their signals use the bands that work best for each half of the year."],
      ["Where can I see which frequencies changed?", "This page lists every station that went off the schedule, every new service and every frequency change as soon as the new EIBI schedule is published, and it updates daily."]
    ];
  }
  scBody += "<h2>How this page works</h2><p>ShortwaveHQ pulls the EIBI shortwave schedule every day and keeps a copy of each season. Changes are computed by comparing the two, so they reflect what broadcasters have filed; always confirm with the station itself. Day-to-day edits are also logged on the <a href=\"/?page=history\">schedule change log</a>.</p>"
    + "<div class=\"tags\"><a href=\"/tonight/\">Tonight's Guide</a><a href=\"/stations/\">All Stations</a><a href=\"/bands/\">Bands</a><a href=\"/listen-online/\">Listen Online</a></div>";
  var faqLd = { "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": faq.map(function (q) { return { "@type": "Question", "name": q[0], "acceptedAnswer": { "@type": "Answer", "text": q[1] } }; }) };
  scBody += gearBox("New season, new radio?", "Every season change is a good time to upgrade. Each of these covers the full shortwave range; see all our <a href=\"/best-ssb-shortwave-radio/\">SSB radio picks</a>.");
  scBody += "<h2>FAQ</h2>" + faq.map(function (q) { return "<p><strong>" + esc(q[0]) + "</strong><br>" + esc(q[1]) + "</p>"; }).join("")
    + "<script type=\"application/ld+json\">" + JSON.stringify(faqLd).replace(/</g, "\\u003c") + "</script>";
  write("season-change/index.html", shell({
    title: scTitle, desc: scDesc, canonical: "/season-change/", kicker: scKicker, h1: esc(scH1), bodyHtml: scBody,
    breadcrumbs: [["Home", "/"], ["Season Change", "/season-change/"]]
  }));
  urls.push("/season-change/");
  console.log("Generated /season-change/ (" + (prevSnap ? "diff " + SEASON.prev.label + " \u2192 " + SEASON.label : "countdown to " + SEASON.next.label + ", " + daysLeft + " days") + ")");
} catch (scErr) {
  console.warn("WARNING: /season-change/ page skipped (build continues): " + scErr.message);
}

// ── Site Tour (video walkthrough page, crawlable + VideoObject schema) ──
var tourLd = {
  "@context": "https://schema.org", "@type": "VideoObject",
  "name": "Tour of HQ Shortwave Radio Website",
  "description": "A full walkthrough of ShortwaveHQ \u2014 live global shortwave schedules, real NOAA propagation data, hands-on gear reviews, and the community Reception Log.",
  "thumbnailUrl": "https://i.ytimg.com/vi/FyPiY_Y-PLs/hqdefault.jpg",
  "uploadDate": "2026-09-02",
  "embedUrl": "https://www.youtube.com/embed/FyPiY_Y-PLs",
  "contentUrl": "https://youtu.be/FyPiY_Y-PLs",
  "publisher": { "@type": "Organization", "name": "ShortwaveHQ", "url": SITE }
};
var tourBody = "<script type=\"application/ld+json\">" + JSON.stringify(tourLd) + "</script>"
  + "<div style=\"position:relative;padding-top:56.25%;border-radius:8px;overflow:hidden;background:#000;margin-bottom:1.4rem\">"
  + "<iframe src=\"https://www.youtube.com/embed/FyPiY_Y-PLs\" title=\"Tour of HQ Shortwave Radio Website\" loading=\"lazy\" style=\"position:absolute;top:0;left:0;width:100%;height:100%;border:0\" allow=\"accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture\" allowfullscreen></iframe></div>"
  + "<p class=\"lede\">A full walkthrough of ShortwaveHQ \u2014 how to search the live global shortwave schedule, read real-time propagation data, browse hands-on gear reviews, and log your own receptions in the community Reception Log.</p>"
  + "<h2>What's Covered</h2><ul>"
  + "<li>Searching the live schedule by frequency, station name, or region</li>"
  + "<li>Reading real-time NOAA propagation data to know what the bands are doing</li>"
  + "<li>Finding honest, tested gear reviews before you buy a radio</li>"
  + "<li>Logging your own catches in the community Reception Log</li></ul>"
  + "<h2>Get Started</h2><p>New to the hobby? Head to our <a href=\"/best-shortwave-radios-for-beginners/\">beginner's guide</a> for radio recommendations, or jump straight into the <a href=\"/\">live schedule</a>.</p>"
  + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/\">Live Schedule</a><a href=\"/best-shortwave-radios-for-beginners/\">Best Beginner Radios</a><a href=\"/listen-online/\">Listen Online</a></div>";
write("site-tour/index.html", shell({
  title: "Tour of ShortwaveHQ \u2014 Full Site Walkthrough Video",
  desc: "Watch a full video tour of ShortwaveHQ: live shortwave schedules, real propagation data, gear reviews, and the community Reception Log, all explained.",
  canonical: "/site-tour/", kicker: "Video \u00b7 Site Tour",
  h1: "Tour of the <span style=\"color:#c0392b\">ShortwaveHQ</span> Website", bodyHtml: tourBody,
  breadcrumbs: [["Home", "/"], ["Site Tour", "/site-tour/"]]
}));
urls.push("/site-tour/");

// ── Site map (/site-map/): one page that links to everything ──────
// The interactive tools live inside the home-page app (each has its own
// /?page= address); the guides and reference pages are separate pages.
(function () {
  var groups = [
    ["Live tools (in the main app)", [
      ["/", "Search any frequency, station or language"], ["/?page=now", "On Air Now"], ["/?page=identify", "What am I hearing?"],
      ["/?page=tonight", "Tonight's listening guide"], ["/?page=finder", "All stations (filter by language, region, type)"],
      ["/?page=propagation", "Band conditions for your location"], ["/?page=radar", "Signal radar and 24-hour broadcast grid"],
      ["/?page=worldmap", "World map of transmitters"], ["/?page=timemachine", "Time machine (what's on at any hour)"],
      ["/?page=dx", "DX challenge"], ["/?page=starthere", "Start here (beginners)"]]],
    ["Your stuff", [["/?page=log", "My shack log"], ["/my-schedule/", "My schedule"], ["/?page=qsl", "My QSL cards"]]],
    ["Community", [["/?page=memories", "Radio memories"], ["/?page=history", "Station history"], ["/?page=enthusiast", "Enthusiast of the month"], ["/enthusiast-of-the-month/", "Past enthusiasts"]]],
    ["Schedules and frequencies", [["/shortwave-schedule/", "Hour-by-hour schedule"], ["/stations/", "Station pages A\u2013Z"], ["/frequency/", "Frequency list"],
      ["/bands/", "Shortwave bands"], ["/languages/", "By language"], ["/regions/", "By target region"], ["/schedules-by-country/", "By country"],
      ["/tonight/", "Tonight (static list by region)"], ["/christmas/", "Christmas Eve on shortwave"], ["/season-change/", "Season change"], ["/next-season/", "Next season"], ["/print/", "Printable schedules"],
      ["/shortwave-closures/", "Closures tracker"], ["/numbers-stations-list/", "Numbers stations list"]]],
    ["Radios and listening", [["/reviews/", "Radio reviews"], ["/radios/", "Radio database"], ["/compare/", "Compare radios"],
      ["/best-shortwave-radios-for-beginners/", "Best radios for beginners"], ["/best-antennas-for-apartments/", "Antennas for apartments"],
      ["/listen-online/", "Listen online (WebSDR / KiwiSDR)"], ["/shortwave-listening-guide/", "Beginner's listening guide"], ["/am/", "AM / MW DXing"]]],
    ["Reference", [["/glossary/", "Glossary"], ["/tools/", "Calculators and tools"], ["/articles/", "Articles and weekly news"], ["/numbers-stations-explained/", "Numbers stations explained"], ["/about/", "About ShortwaveHQ"], ["/how-it-works/", "How our data and predictions work"], ["/corrections/", "Corrections log"], ["/feed.xml", "RSS feed"]]]
  ];
  if (SCANS_OK) groups[3][1].push(["/band-scans/", "Band scans (recordings)"]);
  var body = "<p class=\"lede\">Every page on ShortwaveHQ in one place. Bookmark this page, or bookmark any page below: each one has its own address.</p>";
  groups.forEach(function (g) {
    body += "<h2>" + esc(g[0]) + "</h2><div class=\"grid\">" + g[1].map(function (l) { return "<a href=\"" + l[0] + "\">" + esc(l[1]) + "<span>" + esc(l[0]) + "</span></a>"; }).join("") + "</div>";
  });
  write("site-map/index.html", shell({
    title: "All Pages on ShortwaveHQ \u2014 Site Map",
    desc: "Every ShortwaveHQ page in one list: live tools, schedules, station and frequency pages, radio reviews, guides and reference pages.",
    canonical: "/site-map/", kicker: "Site map", h1: "All pages", bodyHtml: body,
    breadcrumbs: [["Home", "/"], ["All pages", "/site-map/"]]
  }));
  urls.push("/site-map/");
})();

// ── How it works (/how-it-works/) and Corrections log (/corrections/) ──
(function () {
  var ovN = 0; try { ovN = (JSON.parse(fs.readFileSync(path.join(__dirname, "data", "schedule_overrides.json"), "utf8")).overrides || []).length; } catch (e) {}
  var b = "<p class=\"lede\">Where our schedules come from, how often they change, and exactly what our band and \"can I hear it?\" estimates assume. If something here looks wrong to you, <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Correction\">tell us</a> and we'll fix it and log it on our <a href=\"/corrections/\">corrections page</a>.</p>"
    + "<h2>Schedules</h2>"
    + "<ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>Source:</strong> the <a href=\"http://www.eibispace.de/\" target=\"_blank\" rel=\"noopener\">EIBI</a> shortwave schedule for the current season (" + esc(SEASON.label) + "), a volunteer-maintained database used by DXers worldwide.</li>"
    + "<li><strong>How often:</strong> we import EIBI's file automatically every day. EIBI itself is revised every few weeks, so when a station changes frequency it can take a while to appear here. Frequency-agile broadcasters (often ones that are jammed) change most often.</li>"
    + "<li><strong>Corrections on top:</strong> " + ovN + " broadcaster schedule" + (ovN === 1 ? "" : "s") + " are corrected from the broadcaster's own published schedule or a named DX source, for the current season only. A few stations EIBI doesn't carry (such as UVB-76 on 4625 kHz) are added by hand.</li>"
    + "<li><strong>\"On air now\":</strong> means scheduled now. It does not mean the transmitter is actually on, or that you can hear it.</li>"
    + "<li><strong>\"No longer listed\":</strong> when a station drops out of EIBI we say exactly that. We only call a station closed when a reliable source says so (see the <a href=\"/shortwave-closures/\">closures tracker</a>).</li></ul>"
    + "<h2>Band conditions</h2>"
    + "<p>We take NOAA's solar flux index and planetary K-index (checked when you open the page, with a daily copy as backup). For each band we start from typical day and night values, add a little for high solar flux on the upper bands, and subtract for geomagnetic storms (K above 4). Then we apply the day/night at <em>your</em> location:</p>"
    + "<ul style=\"margin:0 0 1rem 1.2rem\"><li>Where the sun is up, 120, 90, 75 and 60 m are shown closed: daytime D-layer absorption stops them carrying any distance.</li>"
    + "<li>After dark, 13 and 11 m are shown closed and 16 m is marked down, because the usable frequency falls at night.</li>"
    + "<li>Your location is your time zone's main city (for example Melbourne or Phoenix), the middle of the region you pick, or, if you choose, your device location rounded to about 10 km and kept only in your browser.</li></ul>"
    + "<p>These are estimates, not measurements. Noise, your antenna and local conditions matter as much.</p>"
    + "<h2>\"Can I hear it?\" estimates</h2>"
    + "<p>Tonight, What am I hearing?, the home page box and the On Air Now tags all use the same model. For each broadcast we combine:</p>"
    + "<ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>Where it's aimed:</strong> broadcasts beamed at your region score highest. Ones beamed elsewhere are never called \"likely\".</li>"
    + "<li><strong>Band conditions</strong> at your location at that time (above).</li>"
    + "<li><strong>Day and night along the path.</strong> We follow the great-circle path from the transmitter to you at nine points and check whether the sun is up at each. Below about 5 MHz, a path with daylight on more than a small part is treated as closed; on 49 and 41 m, a mostly daylit path is closed and a partly daylit one is marked down; on 31 m very long daylight paths are marked down; on 16 m and up, a mostly dark path is marked down heavily. Paths under about 1,200 km are not penalised.</li>"
    + "<li><strong>Transmitter location:</strong> HFCC coordinates when a broadcast matches HFCC's coordination data; otherwise the relay country EIBI gives; otherwise the station's country, or the target area when that country is far away (long-haul broadcasts are usually relayed from near the target). This is the weakest part of the model and we're improving it.</li></ul>"
    + "<p>Example: Ethiopia's Amhara Radio on 6090 kHz is shown as unlikely in Australia at 0800 UTC (an all-daylight path) and possible around 1800 to 2100 UTC, when the whole path is dark.</p>"
    + "<h2>What we don't do</h2><p>We don't monitor transmitters, so we can't tell you a broadcast is actually on the air right now. Listener reports are the best check: if you hear something different from what we list, use the report button under any search result or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Schedule%20correction\">email us</a>.</p>";
  write("how-it-works/index.html", shell({
    title: "How ShortwaveHQ Works: Data and Predictions",
    desc: "Where ShortwaveHQ's shortwave schedules come from, how often they update, and how our band condition and reception estimates work, including limits.",
    canonical: "/how-it-works/", kicker: "Methods", h1: "How our data and predictions work", bodyHtml: b,
    breadcrumbs: [["Home", "/"], ["How it works", "/how-it-works/"]]
  }));
  urls.push("/how-it-works/");

  var C = []; try { C = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "corrections.json"), "utf8")).entries || []; } catch (e) {}
  var cb = "<p class=\"lede\">When we get something wrong, we fix it and say so here. Spotted an error? <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Correction\">Email us</a>.</p>"
    + "<p style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #2ecc71;border-radius:6px;padding:.8rem 1rem\"><strong>Thank you, Rob.</strong> Most of the December 2026 fixes below came from a detailed review of the site by <strong>Rob Wagner, VK3BVW</strong>, of Mount Evelyn, Australia, who writes the <a href=\"http://medxr.blogspot.com/\" target=\"_blank\" rel=\"noopener\">Mount Evelyn DX Report</a> and articles for <em>The Spectrum Monitor</em>. His feedback, and the further checks it prompted, made ShortwaveHQ more accurate and easier to use.</p>";
  cb += C.length ? "<table><tr><th>Date</th><th>Area</th><th>What was wrong</th><th>What we changed</th></tr>" + C.map(function (c) {
    return "<tr><td>" + esc(c.date) + "</td><td>" + esc(c.area) + "</td><td>" + esc(c.was) + "</td><td>" + esc(c.now) + (c.credit ? " <em>Thanks to " + (c.creditUrl ? "<a href=\"" + esc(c.creditUrl) + "\" target=\"_blank\" rel=\"noopener\">" + esc(c.credit) + "</a>" : esc(c.credit)) + ".</em>" : "") + "</td></tr>";
  }).join("") + "</table>" : "<p>No corrections yet.</p>";
  cb += "<p>See also: <a href=\"/how-it-works/\">how our data and predictions work</a>.</p>";
  write("corrections/index.html", shell({
    title: "Corrections Log | ShortwaveHQ",
    desc: "Every correction ShortwaveHQ has made to its schedules, station history and predictions, with what was wrong and what we changed.",
    canonical: "/corrections/", kicker: "Corrections", h1: "Corrections log", bodyHtml: cb,
    breadcrumbs: [["Home", "/"], ["Corrections", "/corrections/"]]
  }));
  urls.push("/corrections/");
})();

// ── Best Shortwave Radios for Beginners ─────────────────────────
// Rewritten Dec 2026: specs come from data/radios.json (via GEAR), no prices
// (Amazon prices change hourly), quick answer + comparison table + FAQ schema.
(function () {
  var PK = [
    ["tecsun-pl-330", "Best overall", "The safest first radio. It covers the whole shortwave range, adds SSB in 10 Hz steps and synchronous AM, and fits in a shirt pocket. It charges over USB-C, and its ETM+ scan fills 24 memories with whatever is on the air each hour, which is a big help when you don't know where to start."],
    ["xhdata-d-808", "Best value with SSB", "A larger budget portable with full shortwave and SSB, plus the aircraft band (118–137 MHz) and RDS on FM. Good if you want to hear more than broadcasters without spending much."],
    ["xhdata-d-219", "Cheapest way to start", "A simple needle-dial pocket radio on two AA batteries. No SSB and no display, but it pulls in the big international stations, and it makes an easy gift. We tested it.", "/reviews/xhdata-d-219/"],
    ["c-crane-skywave-ssb-2", "Best for travel and emergencies", "Travel size on two AA cells (about 60–70 hours), with SSB, the aircraft band and NOAA weather alerts. A good grab-and-go radio."],
    ["kaito-ka500", "Best crank radio", "Five ways to power it, including a hand crank and a solar panel, plus the weather band. Basic shortwave only (3.2–22 MHz, no SSB), so it's an emergency radio first and a listening radio second."],
    ["tecsun-pl-990x", "Best step-up radio", "Tecsun's flagship portable for when you're hooked: SSB, synchronous AM in a larger portable made for listening at home."]
  ].filter(function (p) { return GEAR[p[0]] && /amazon\.com\/dp\//.test(GEAR[p[0]].buy || ""); });
  function yn(v) { return v === true ? "Yes" : v === "software" ? "Software" : "No"; }
  var first = PK[0] ? GEAR[PK[0][0]].name : "Tecsun PL-330";
  var b = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> The best shortwave radio for most beginners is the <strong>" + esc(first) + "</strong>: full shortwave coverage, SSB and synchronous AM in a pocket-size radio. On a tighter budget, the XHDATA D-808 adds SSB and the aircraft band, and the XHDATA D-219 is the cheapest simple radio that still pulls in the big international stations.</p>"
    + "<p class=\"lede\">Buying your first shortwave radio is easier than most guides make it sound. Pick a radio that covers the whole shortwave range, get SSB if you want to hear ham radio and other voice traffic, and add a few meters of wire to the antenna jack. These picks are for different budgets and uses. Every spec comes from the manufacturer's data in our <a href=\"/radios/\">radio database</a>, and the radios marked “tested” we've used ourselves.</p>"
    + "<h2>Beginner shortwave radios compared</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Radio</th><th>Best for</th><th>Shortwave</th><th>SSB</th><th>Sync AM</th><th>Power</th></tr></thead><tbody>"
    + PK.map(function (p) { var r = GEAR[p[0]]; return "<tr><td><a href=\"/radios/" + r.slug + "/\">" + esc(r.name) + "</a></td><td>" + esc(p[1]) + "</td><td>" + esc(String(r.sw || "—").split(" (")[0]) + "</td><td>" + yn(r.ssb) + "</td><td>" + yn(r.sync) + "</td><td>" + esc(String(r.power || "—")) + "</td></tr>"; }).join("")
    + "</tbody></table></div>"
    + PK.map(function (p) { var r = GEAR[p[0]]; return "<h2>" + esc(p[1]) + ": " + esc(r.name) + (p[3] ? " (tested)" : "") + "</h2><p>" + esc(p[2]) + "</p>" + gearBuy(p[0]) + (p[3] ? "<p><a href=\"" + p[3] + "\">Read our hands-on " + esc(r.name) + " review →</a></p>" : ""); }).join("")
    + "<h2>What to look for in your first radio</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>Full shortwave coverage.</strong> 1.7–30 MHz gets you every band. Cheaper radios often stop around 22 MHz, which is fine for the main broadcast bands.</li>"
    + "<li><strong>SSB</strong> (single sideband) lets you hear ham radio, aviation and maritime voice traffic. Not needed for international broadcasters, but it's where a lot of the fun is. <a href=\"/glossary/ssb/\">What is SSB?</a></li>"
    + "<li><strong>Synchronous AM</strong> reduces fading distortion on weak broadcasts. Nice to have, not essential.</li>"
    + "<li><strong>An external antenna jack.</strong> A few meters of wire usually improves reception more than any other upgrade. Try our <a href=\"/tools/longwire-antenna-calculator/\">longwire calculator</a>.</li>"
    + "<li><strong>Digital tuning.</strong> Typing in an exact frequency from our schedule beats hunting with a knob.</li></ul>"
    + "<h2>Buying it as a gift?</h2><p>For someone curious but new, the XHDATA D-219 is simple and cheap. For someone who will stick with it, the Tecsun PL-330 is the radio they won't outgrow quickly. Add a <a href=\"https://www.amazon.com/s?tag=shortwave1877-20&k=shortwave+longwire+antenna+kit\" target=\"_blank\" rel=\"nofollow sponsored noopener\">wire antenna kit</a> and they're set. More ideas in our <a href=\"/black-friday-shortwave-radio-deals/\">shortwave radio gift guide</a>.</p>"
    + "<h2>More buying guides</h2><div class=\"tags\"><a href=\"/best-ssb-shortwave-radio/\">Best SSB radios</a><a href=\"/am/best-radio-for-am-dx/\">Best radios for AM DX</a><a href=\"/best-emergency-radio-with-shortwave/\">Best emergency radios</a><a href=\"/best-sdr-for-shortwave/\">Best SDRs</a></div>"
    + "<h2>Once it arrives</h2><p>New to the hobby? Our <a href=\"/shortwave-listening-guide/\">shortwave listening guide for beginners</a> walks you through your first night. Open the <a href=\"/\">live search</a> to see what's on the air right now, and check <a href=\"/tonight/\">Tonight</a> for the strongest stations to try first. No radio yet? You can <a href=\"/listen-online/\">listen to shortwave online free</a> in the meantime.</p>"
    + "<p style=\"font-size:.78rem;opacity:.75\">Amazon links are affiliate links: ShortwaveHQ earns from qualifying purchases at no extra cost to you. We don't list prices because they change daily; the buttons show today's price.</p>";
  var bf = [
    ["What is the best shortwave radio for beginners?", "For most people, the " + first + ". It covers the whole shortwave range, has SSB and synchronous AM, and is small enough to carry. The XHDATA D-808 is another good-value option with SSB, and the XHDATA D-219 is the simplest low-cost radio."],
    ["Do I need SSB on my first shortwave radio?", "Not to hear international broadcasters like BBC World Service or Radio Romania. You need SSB to hear ham radio, aviation and maritime voice traffic, which many listeners end up enjoying, so it's worth having if your budget allows."],
    ["Do I need an antenna for a shortwave radio?", "Every portable has a built-in telescopic antenna that works for strong stations. Clipping a few meters of wire to it, or plugging wire into an external antenna jack, is the cheapest upgrade and often improves reception a lot."],
    ["What is a good shortwave radio for emergencies?", "A radio with several power sources and weather alerts. The Kaito KA500 has a hand crank and solar panel; the C.Crane CC Skywave SSB 2 runs for days on two AA cells and has NOAA weather alerts."],
    ["Can I listen to shortwave without buying a radio?", "Yes. WebSDR and KiwiSDR receivers let you tune real shortwave radios in your browser for free. See our Listen Online page."]
  ];
  var il = { "@context": "https://schema.org", "@type": "ItemList", "name": "Best shortwave radios for beginners", "itemListElement": PK.map(function (p, i) { return { "@type": "ListItem", "position": i + 1, "name": GEAR[p[0]].name, "url": SITE + "/radios/" + p[0] + "/" }; }) };
  b += seoFaqHtml(bf) + seoFaqLd(bf) + "<script type=\"application/ld+json\">" + JSON.stringify(il) + "</script>"
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/radios/\">Radio Database</a><a href=\"/compare/\">Compare Radios</a><a href=\"/handheld-radios-with-shortwave/\">Handheld Radios With Shortwave</a><a href=\"/best-antennas-for-apartments/\">Antennas for Small Spaces</a><a href=\"/listen-online/\">Listen Online</a></div>";
  write("best-shortwave-radios-for-beginners/index.html", shell({
    title: "Best Shortwave Radios for Beginners (" + BUILD_NOW.getUTCFullYear() + "): Tested Picks",
    desc: "The best shortwave radios for beginners, compared: Tecsun PL-330, XHDATA D-808, D-219 and more. SSB, sync AM, power and gift picks, with honest advice.",
    canonical: "/best-shortwave-radios-for-beginners/", kicker: "Buying Guide · " + BUILD_NOW.getUTCFullYear(),
    h1: "Best Shortwave Radios for <span style=\"color:#c0392b\">Beginners</span>", bodyHtml: b,
    breadcrumbs: [["Home", "/"], ["Best Radios for Beginners", "/best-shortwave-radios-for-beginners/"]]
  }));
  urls.push("/best-shortwave-radios-for-beginners/");
})();

// ── Add to Home Screen guide ──
(function () {
  var LI = "<ol style=\"margin:0 0 1rem 1.2rem;line-height:1.8\">";
  var b = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> On iPhone or iPad, open ShortwaveHQ in Safari, tap <strong>Share</strong>, then <strong>Add to Home Screen</strong>. On Android, open it in Chrome, tap the <strong>\u22ee menu</strong>, then <strong>Add to Home screen</strong> or <strong>Install app</strong>. ShortwaveHQ then opens from its own icon, like an app, with no app store download.</p>"
    + "<h2>iPhone and iPad (Safari)</h2>" + LI + "<li>Open <a href=\"/\">hqshortwaveradio.com</a> in <strong>Safari</strong>.</li><li>Tap the <strong>Share</strong> button (the square with an arrow). In newer versions of iOS, tap the <strong>\u22ef</strong> button first, then <strong>Share</strong>.</li><li>Scroll down and tap <strong>Add to Home Screen</strong>.</li><li>Tap <strong>Add</strong>. The ShortwaveHQ icon appears on your home screen.</li></ol>"
    + "<h2>Android (Chrome)</h2>" + LI + "<li>Open <a href=\"/\">hqshortwaveradio.com</a> in <strong>Chrome</strong>.</li><li>Tap the <strong>\u22ee</strong> menu in the top corner.</li><li>Tap <strong>Add to Home screen</strong> or <strong>Install app</strong> (the wording depends on your Chrome version).</li><li>Confirm, and the icon appears on your home screen.</li></ol>"
    + "<h2>Computer (Chrome or Edge)</h2><p>Look for the <strong>install</strong> icon at the right end of the address bar, or open the browser menu and choose <strong>Install ShortwaveHQ</strong> (in Edge: <strong>Apps \u2192 Install this site as an app</strong>).</p>"
    + "<h2>Pages worth saving</h2><p>You can add any page the same way. Listeners often save the <a href=\"/?page=tonight\">tonight guide</a>, the <a href=\"/listen-online/\">listen-online page</a>, the <a href=\"/am/stations/\">AM station finder</a> and their <a href=\"/am/log/\">AM DX log</a>.</p>";
  var f = [["How do I add ShortwaveHQ to my iPhone home screen?", "Open hqshortwaveradio.com in Safari, tap Share (on newer iOS, tap the \u22ef button first), then Add to Home Screen, and tap Add."], ["Is there a ShortwaveHQ app?", "There is no app store app. ShortwaveHQ works in your browser, and adding it to your home screen gives you an app-style icon that opens it directly."]];
  b += seoFaqHtml(f) + seoFaqLd(f);
  write("add-to-home-screen/index.html", shell({
    title: "Add ShortwaveHQ to Your Home Screen (iPhone, iPad, Android)",
    desc: "Use ShortwaveHQ like an app: how to add it to your iPhone, iPad or Android home screen, or install it on your computer, in a few taps. No app store needed.",
    canonical: "/add-to-home-screen/", kicker: "How to", h1: "Use ShortwaveHQ <span style=\"color:#c0392b\">Like an App</span>", bodyHtml: b,
    breadcrumbs: [["Home", "/"], ["Add to Home Screen", "/add-to-home-screen/"]]
  }));
  urls.push("/add-to-home-screen/");
})();

// ── "Best radio for..." buyer's guides (Dec 2026) ────────────────
// Specs come only from data/radios.json (GEAR) or our own reviews. No prices
// (Amazon Associates rules), no Amazon star ratings, no invented test results.
var GUIDE_EXTRA = {
  "elecevolve-mlite-880": { slug: "elecevolve-mlite-880", name: "Elecevolve MLite-880", type: "Portable SDR", ssb: true, sync: null, power: "Built-in battery", review: "/reviews/elecevolve-mlite-880/", buy: "https://elecevolve.com/products/mlite-880?DIST=QUJP", store: "Elecevolve" }
};
function guideRadio(s) { return GEAR[s] || GUIDE_EXTRA[s] || null; }
function guideBtn(r) {
  var amz = /amazon\./.test(r.buy || "");
  return "<a class=\"gbx\" href=\"" + esc(r.buy) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\">" + (amz ? "Check price on Amazon" : "Check price at " + esc(r.store || "the store")) + " →</a>";
}
function guideCards(picks) {
  return "<div class=\"gbg\">" + picks.map(function (p) {
    var r = guideRadio(p[0]); if (!r || !r.buy) return "";
    var chips = [];
    if (r.review) chips.push("<span class=\"y\">✓ Tested by us</span>");
    if (r.ssb === true) chips.push("<span>SSB</span>"); else if (r.ssb === "software") chips.push("<span>SSB in software</span>");
    if (r.sync === true) chips.push("<span>Sync AM</span>");
    return "<div class=\"gbc" + (r.review ? " t" : "") + "\" id=\"pick-" + r.slug + "\"><span class=\"gbb\">" + esc(p[1]) + "</span><div class=\"gbn\">" + esc(r.name) + "</div><p class=\"gbw\">" + esc(p[2]) + "</p><div class=\"gbk\">" + chips.join("") + "</div>" + guideBtn(r)
      + "<a class=\"gbs\" href=\"" + (r.review || "/radios/" + r.slug + "/") + "\">" + (r.review ? "Read our hands-on review" : "See full specs") + "</a></div>";
  }).join("") + "</div>";
}
function guideYN(v) { return v === true ? "Yes" : v === "software" ? "Software" : v === false ? "No" : "Not listed"; }
function buildGuide(g) {
  var picks = g.picks.filter(function (p) { var r = guideRadio(p[0]); return r && r.buy; });
  if (picks.length < 3) { console.warn("WARNING: guide " + g.url + " skipped (fewer than 3 buyable picks)"); return; }
  var top = guideRadio(picks[0][0]);
  var b = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> " + g.quick + "</p>"
    + "<p class=\"lede\">" + g.lede + "</p>"
    + "<div class=\"gb\"><h3>Our picks at a glance</h3>" + guideCards(picks) + "<p class=\"gbd\">Amazon links are affiliate links: ShortwaveHQ earns from qualifying purchases at no extra cost to you. Specs come from each maker’s listing via our <a href=\"/radios/\">radio database</a>; only radios marked “Tested by us” have a hands-on review. We don’t list prices because they change daily.</p></div>"
    + "<h2>" + esc(g.tableH) + "</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Radio</th><th>Best for</th><th>SSB</th><th>Sync AM</th><th>Power</th><th>Tested by us</th></tr></thead><tbody>"
    + picks.map(function (p) { var r = guideRadio(p[0]); return "<tr><td><a href=\"#pick-" + r.slug + "\">" + esc(r.name) + "</a></td><td>" + esc(p[1]) + "</td><td>" + guideYN(r.ssb) + "</td><td>" + guideYN(r.sync) + "</td><td>" + esc(String(r.power || "Not listed")) + "</td><td>" + (r.review ? "<a href=\"" + r.review + "\">Yes</a>" : "No") + "</td></tr>"; }).join("")
    + "</tbody></table></div>"
    + "<h2>How we chose</h2>" + g.how
    + (g.extra || "")
    + seoFaqHtml(g.faq) + seoFaqLd(g.faq)
    + "<script type=\"application/ld+json\">" + JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList", "name": g.h1plain, "itemListElement": picks.map(function (p, i) { var r = guideRadio(p[0]); return { "@type": "ListItem", "position": i + 1, "name": r.name, "url": SITE + (r.review || "/radios/" + r.slug + "/") }; }) }) + "</script>"
    + "<h2>Browse More</h2><div class=\"tags\">" + BUY_GUIDE_TAGS + "<a href=\"/compare/\">Compare radios</a><a href=\"/radios/\">Radio database</a></div>";
  write(g.url.slice(1) + "index.html", shell({
    title: g.title, desc: g.desc, canonical: g.url, kicker: "Buying guide · Updated " + BUILD_NOW.toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" }),
    h1: g.h1, bodyHtml: b, breadcrumbs: g.crumbs || [["Home", "/"], ["Radios", "/radios/"], [g.h1plain, g.url]]
  }));
  urls.push(g.url);
}
var BUY_GUIDES = [
  ["/best-shortwave-radios-for-beginners/", "Best for beginners"],
  ["/best-ssb-shortwave-radio/", "Best SSB radios"],
  ["/am/best-radio-for-am-dx/", "Best for AM DX"],
  ["/best-emergency-radio-with-shortwave/", "Best emergency radios"],
  ["/best-sdr-for-shortwave/", "Best SDRs"]
];
var BUY_GUIDE_TAGS = BUY_GUIDES.map(function (x) { return "<a href=\"" + x[0] + "\">" + x[1] + "</a>"; }).join("");
var LI = "<ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">";

buildGuide({
  url: "/best-ssb-shortwave-radio/", h1plain: "Best SSB Shortwave Radios",
  title: "Best SSB Shortwave Radio (" + YR + "): Pocket, Portable and Travel Picks",
  desc: "The best SSB shortwave radios for hearing ham radio, aviation and utility voice traffic: pocket, full-size and travel picks compared on SSB, sync AM and power.",
  h1: "Best SSB <span style=\"color:#c0392b\">Shortwave Radios</span>",
  quick: "For most listeners the best SSB shortwave radio is the <strong>Tecsun PL-330</strong>: SSB in 10 Hz steps and synchronous AM in a shirt-pocket radio. For a bigger home radio, the <strong>Tecsun PL-990x</strong>; on a budget, the <strong>XHDATA D-808</strong>; for travel on AA batteries, the <strong>C.Crane CC Skywave SSB 2</strong>.",
  lede: "SSB (single sideband) is what lets a radio receive ham operators, aviation and maritime weather nets, and other voice traffic that sounds like Donald Duck on a plain AM radio. Every radio here has a real SSB mode with fine tuning, so voices come in clearly.",
  tableH: "SSB shortwave radios compared",
  picks: [
    ["tecsun-pl-330", "Best overall", "Full shortwave coverage with SSB in 10 Hz steps and synchronous AM, in a pocket-size radio that charges over USB-C."],
    ["zhiwhis-zws-a330", "Our tested pick", "SSB on shortwave plus VHF/UHF, CB and air band, with microSD recording. In our test it also pulled in AM stations 800+ miles away."],
    ["tecsun-pl-990x", "Best home portable", "Tecsun's flagship: SSB with USB/LSB selection, synchronous AM, DSP and 3,150 memories in a larger radio built for long listening sessions."],
    ["xhdata-d-808", "Best value", "Full shortwave with USB/LSB, plus the aircraft band and RDS on FM, in a budget portable."],
    ["c-crane-skywave-ssb-2", "Best for travel", "Runs about 60–70 hours on two AA cells, with SSB in 10 Hz steps, the aircraft band and NOAA weather alerts."],
    ["sangean-ats-909x2", "Most memories and features", "Sangean's top portable: SSB, air band, RDS, 1,674 memories and an included wind-up wire antenna."]
  ],
  how: LI + "<li><strong>Real SSB with fine tuning.</strong> Every pick tunes SSB in small steps (10 Hz on most), so you can zero in on a voice instead of hearing it warble.</li><li><strong>Full shortwave coverage.</strong> Ham and utility traffic is spread across 1.7–30 MHz, so each pick covers the whole range.</li><li><strong>External antenna input.</strong> SSB signals are often weak; a wire antenna makes the biggest difference.</li><li><strong>Specs from the maker.</strong> We list only what each manufacturer publishes, and we say so when a radio is not tested by us.</li></ul>",
  extra: "<h2>What you can hear with SSB</h2>" + LI + "<li><strong>Ham radio voice</strong> on the 40 m and 20 m amateur bands, especially evenings and weekends.</li><li><strong>Aviation weather (VOLMET)</strong> and oceanic air traffic control on HF.</li><li><strong>Maritime and utility stations</strong>, including weather nets.</li></ul><p>Start with our <a href=\"/glossary/ssb/\">SSB explainer</a> and the <a href=\"/bands/\">band guide</a>.</p>",
  faq: [
    ["What is the best SSB shortwave radio?", "For most people, the Tecsun PL-330: SSB in 10 Hz steps and synchronous AM in a pocket-size radio. The Tecsun PL-990x is the step-up home portable, the XHDATA D-808 is the budget pick, and the C.Crane CC Skywave SSB 2 is best for travel on AA batteries."],
    ["Do I need SSB on a shortwave radio?", "Not for international broadcasters, which use AM. You need SSB to hear ham radio, aviation weather, maritime and other utility voice traffic."],
    ["What is the cheapest shortwave radio with SSB?", "Among the radios in our database, the XHDATA D-808 and Tecsun PL-330 are two good budget portables with SSB. Prices change often, so check both before you buy."],
    ["Is synchronous AM the same as SSB?", "No. SSB is a separate mode for receiving sideband voice signals. Synchronous AM is a way of receiving normal AM broadcasts that reduces fading distortion. The Tecsun PL-330 and PL-990x have both."]
  ]
});

buildGuide({
  url: "/am/best-radio-for-am-dx/", h1plain: "Best Radios for AM DXing",
  crumbs: [["Home", "/"], ["AM DXing", "/am/"], ["Best Radios for AM DX", "/am/best-radio-for-am-dx/"]],
  title: "Best Radio for AM DXing: Hear Distant AM Stations at Night",
  desc: "The best radios for AM (medium wave) DXing: synchronous AM, narrow filters and strong ferrite reception for hearing distant AM stations at night, compared.",
  h1: "Best Radios <span style=\"color:#c0392b\">for AM DXing</span>",
  quick: "For hearing distant AM stations, pick a radio with <strong>synchronous AM</strong> and <strong>narrow bandwidth filters</strong>. The <strong>Tecsun PL-990x</strong> is our top pick for home DXing, the <strong>Tecsun PL-330</strong> is the pocket choice, and the <strong>ZHIWHIS ZWS-A330</strong> is the one we tested on AM from Arizona. Add an <a href=\"/am/loop-antennas/\">indoor loop antenna</a> for the biggest improvement.",
  lede: "At night, AM stations from hundreds of miles away share the same frequencies. A good AM DX radio needs to separate stations 10 kHz apart, hold weak signals steady through fading, and pick up well on its built-in ferrite antenna.",
  tableH: "AM DX radios compared",
  picks: [
    ["tecsun-pl-990x", "Best for home DXing", "Synchronous AM and DSP in Tecsun’s flagship portable, with 3,150 memories for saving the stations you log."],
    ["zhiwhis-zws-a330", "Our tested pick", "In our own test from Arizona it pulled in probable catches including KSL Salt Lake City at 525 miles and KOKC Oklahoma City at 814 miles, and it has selectable AM bandwidths for splitting crowded channels."],
    ["tecsun-pl-330", "Best pocket radio", "Synchronous AM in a shirt-pocket size, with selectable bandwidths and an external antenna input."],
    ["tecsun-pl-880", "Most filter choices", "Nine selectable IF bandwidths, useful for splitting stations on crowded nighttime channels."],
    ["sdrplay-rspdx-r2", "Best SDR for AM DX", "A high-dynamic-range (HDR) mode for LW and MW and three antenna inputs, for DXers who want a waterfall view of the whole band."]
  ],
  how: LI + "<li><strong>Synchronous AM</strong> reduces the distortion that comes with nighttime fading.</li><li><strong>Narrow filters</strong> separate adjacent stations; US AM channels are only 10 kHz apart.</li><li><strong>Good ferrite reception.</strong> Portable radios hear AM on a built-in ferrite rod, which is also directional: turn the radio to null interference.</li><li><strong>Specs from the maker</strong>, and our own logs where we tested a radio.</li></ul>",
  extra: "<h2>Make any radio better on AM</h2><p>An <a href=\"/am/loop-antennas/\">indoor loop antenna</a> next to a portable radio is the most effective upgrade for AM DXing. Then use the <a href=\"/am/stations/\">AM station finder</a> to see which stations are in range of your ZIP code at night, and work through the <a href=\"/am/clear-channel-stations/\">clear-channel list</a>.</p>",
  faq: [
    ["What is the best radio for AM DXing?", "A radio with synchronous AM, narrow bandwidth filters and good ferrite reception. Our top pick for home DXing is the Tecsun PL-990x; the Tecsun PL-330 is the pocket option, and the ZHIWHIS ZWS-A330 is the radio we tested on AM."],
    ["What makes a radio good at picking up distant AM stations?", "Sensitivity on its ferrite antenna, narrow filters to separate stations 10 kHz apart, and synchronous AM to reduce fading distortion. An external loop antenna helps more than anything else."],
    ["Is a shortwave radio good for AM DXing?", "Many shortwave portables are very good on AM because they have the filters and synchronous AM that cheap AM radios lack."],
    ["Can an SDR receive AM radio stations?", "Yes. SDRs such as the SDRplay RSPdx-R2 cover the AM band, and a waterfall display shows every station on the band at once."]
  ]
});

buildGuide({
  url: "/best-emergency-radio-with-shortwave/", h1plain: "Best Emergency Radios With Shortwave",
  title: "Best Emergency Radio With Shortwave: Crank, Solar and AA Picks",
  desc: "Emergency radios that also receive shortwave: crank and solar power, AA batteries, NOAA weather alerts and SSB compared, for storms, outages and grid-down news.",
  h1: "Best Emergency Radios <span style=\"color:#c0392b\">With Shortwave</span>",
  quick: "If the power is out for days, you want a radio that keeps running. The <strong>Kaito KA500</strong> has a hand crank and solar panel; the <strong>C.Crane CC Skywave SSB 2</strong> runs about 60–70 hours on two AA cells and has NOAA weather alerts; the <strong>XHDATA D-219</strong> is the cheapest AA backup, and we tested it.",
  lede: "In a long outage, local AM and FM may go quiet, but shortwave can still bring in news from far away. A good emergency radio needs power sources you can count on, weather alerts if you live in the US, and enough shortwave coverage to hear the major broadcasters.",
  tableH: "Emergency shortwave radios compared",
  picks: [
    ["kaito-ka500", "Best crank and solar", "Five power sources, including a hand crank and solar panel, plus the weather band and two shortwave ranges (3.2–22 MHz)."],
    ["c-crane-skywave-ssb-2", "Best on batteries", "About 60–70 hours on two AA cells, with NOAA weather alerts, SSB and the aircraft band."],
    ["xhdata-d-219", "Cheapest backup (tested)", "A simple needle-dial radio on two AA batteries that brings in the big international broadcasters. We tested it."],
    ["tecsun-pl-330", "Best everyday radio", "Runs on a small removable BL-5C battery charged over USB-C, so a power bank or small solar charger keeps it going."]
  ],
  how: LI + "<li><strong>Power you can count on:</strong> crank, solar, or common AA batteries.</li><li><strong>Weather alerts</strong> (NOAA in the US) for storms and evacuations.</li><li><strong>Shortwave coverage</strong> of at least the main broadcast bands.</li><li><strong>Simple controls</strong> that anyone in the house can use.</li></ul>",
  extra: "<h2>Plan before you need it</h2><p>Print our <a href=\"/emergency-shortwave/\">emergency shortwave guide and wallet card</a>, with the frequencies to try when the power is out, and keep it with the radio and spare batteries.</p>",
  faq: [
    ["What is the best emergency radio with shortwave?", "The Kaito KA500 if you want a hand crank and solar panel; the C.Crane CC Skywave SSB 2 if you prefer AA batteries and NOAA weather alerts; the XHDATA D-219 as a cheap AA backup."],
    ["Why have shortwave in an emergency radio?", "Shortwave signals travel thousands of miles, so you can still hear national and international news when local stations are off the air."],
    ["Do crank radios really work?", "Yes, for short listening sessions. Cranking charges the internal battery slowly, so batteries or solar are better for long listening."],
    ["Which emergency radio has NOAA weather alerts and shortwave?", "Among the radios in our database, the C.Crane CC Skywave SSB 2 lists NOAA weather alerts along with shortwave and SSB. The Kaito KA500 has the weather band."]
  ]
});

buildGuide({
  url: "/best-sdr-for-shortwave/", h1plain: "Best SDRs for Shortwave",
  title: "Best SDR for Shortwave Listening: RTL-SDR vs Airspy vs SDRplay",
  desc: "The best SDR receivers for shortwave listening compared: RTL-SDR Blog V4L, Airspy HF+ Discovery, SDRplay RSPdx-R2 and the MLite-880 portable, by coverage and use.",
  h1: "Best SDRs <span style=\"color:#c0392b\">for Shortwave</span>",
  quick: "To try SDR cheaply, start with the <strong>RTL-SDR Blog V4L</strong>, which replaced the discontinued V4. For serious HF listening, the <strong>Airspy HF+ Discovery</strong> samples shortwave directly, and the <strong>SDRplay RSPdx-R2</strong> adds three antenna inputs and an HDR mode for LW and MW. Want SDR without a computer? The <strong>MLite-880</strong> is a portable we tested.",
  lede: "A software-defined radio (SDR) shows the band as a live waterfall, so you can see every signal at once and click to tune. Most plug into a computer; a few, like the MLite-880, are standalone portables.",
  tableH: "SDRs for shortwave compared",
  picks: [
    ["rtl-sdr-blog-v4l", "Cheapest way to start", "A USB dongle that covers HF through a built-in upconverter and also VHF/UHF. Its 8-bit converter limits performance on crowded bands."],
    ["airspy-hf-plus-discovery", "Best for HF", "A compact receiver that samples the shortwave range directly instead of using an upconverter."],
    ["sdrplay-rspdx-r2", "Best all-rounder", "A 14-bit SDR with three antenna inputs and an HDR mode for LW, MW and NDB bands, with free SDRconnect software."],
    ["elecevolve-mlite-880", "Best portable SDR (tested)", "A standalone DSP receiver on the Malahit platform with a waterfall display and keypad. In our test, narrowing the bandwidth pulled single stations out of crowded parts of the band."]
  ],
  how: LI + "<li><strong>HF performance first:</strong> how each SDR receives 1.7–30 MHz, from the maker’s published design.</li><li><strong>Ease of starting:</strong> free software and a simple USB connection.</li><li><strong>A standalone option</strong> for listening without a computer.</li></ul>",
  extra: "<h2>Try SDR before you buy</h2><p>You can tune a real SDR in your browser for free: see <a href=\"/listen-online/\">listen to shortwave online</a>. When you get your own, an outdoor wire or a <a href=\"/am/loop-antennas/\">loop antenna</a> makes more difference than the SDR itself.</p>",
  faq: [
    ["What is the best SDR for shortwave?", "For a cheap start, the RTL-SDR Blog V4L (the V4 was discontinued in 2026). For serious HF listening, the Airspy HF+ Discovery or SDRplay RSPdx-R2. For a standalone portable without a computer, the MLite-880."],
    ["Is an RTL-SDR good for shortwave?", "It works, through a built-in upconverter, and it's the cheapest way to try SDR. Its 8-bit converter can struggle on crowded bands, which is where dedicated HF receivers do better."],
    ["Do I need a computer for an SDR?", "Most SDRs, yes. Standalone portables such as the MLite-880 have their own screen and controls."],
    ["Can I try an SDR for free?", "Yes. WebSDR and KiwiSDR receivers let you tune real SDRs in your browser at no cost."]
  ]
});

// ── Shortwave listening beginner's guide (/shortwave-listening-guide/) ──
// Pillar page for "shortwave listening", "shortwave radio guide", "shortwave for
// beginners" (GSC Dec 2026: ~500 impressions/3 months at positions 22-55).
(function () {
  var en = {};
  SCH.forEach(function (r) { if (r && r.lang === "English" && r.stn && !isPlaceholder(r.stn) && r.type !== "Numbers" && !/pirate/i.test(r.stn)) en[r.stn] = (en[r.stn] || 0) + 1; });
  var enTop = Object.keys(en).filter(function (n) { return stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES; })
    .sort(function (a, b) { return en[b] - en[a] || (a < b ? -1 : 1); }).slice(0, 12);
  var b = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> Shortwave listening (SWL) means tuning a radio to international broadcasts on roughly 2.3–26 MHz, where signals bounce off the ionosphere and travel thousands of miles. To start, you need a radio that covers shortwave (or a free online receiver), a schedule in UTC, and the right band for the time of day: 49 m, 41 m and 31 m after dark, 25 m, 19 m and 16 m in daylight.</p>"
    + "<p class=\"lede\">Shortwave listening is one of the few ways left to hear the world directly: news from Romania, music from Taiwan, a religious station in Tennessee, a mystery numbers station, all on one small radio. This guide covers everything you need to get started tonight.</p>"
    + "<p style=\"font-size:.95rem\"><strong>Already have a radio in hand?</strong> Jump to <a href=\"/new-shortwave-radio/\">your first night with a new shortwave radio</a>: setup in 10 minutes and the stations to try tonight.</p>"
    + "<h2>1. Get a radio, or use one online</h2><p>Any radio with a shortwave (SW) band works for the big international stations. A radio with digital tuning lets you type in a frequency straight from a schedule, and SSB lets you hear ham radio too. See our <a href=\"/best-shortwave-radios-for-beginners/\">best shortwave radios for beginners</a>.</p><p>No radio yet? You can <a href=\"/listen-online/\">listen to shortwave online free</a> using a WebSDR: a real receiver you tune in your browser.</p>"
    + "<h2>2. Learn to read UTC</h2><p>Shortwave schedules use UTC (Coordinated Universal Time), not your local time. Convert before you tune. For example, 0100 UTC is 8 pm the previous evening on the US East Coast (EST) and 6 pm in Arizona. Our <a href=\"/tools/utc-time-converter/\">UTC converter</a> does it for you, and every station page on this site shows times in UTC.</p>"
    + "<h2>3. Pick the right band for the time of day</h2><table><thead><tr><th>When</th><th>Try these bands</th></tr></thead><tbody>"
    + "<tr><td>Evening and night</td><td><a href=\"/bands/49-meter-band/\">49 m</a> (5.8–6.3 MHz), <a href=\"/bands/41-meter-band/\">41 m</a> (7.1–7.6 MHz), <a href=\"/bands/31-meter-band/\">31 m</a> (9.3–10 MHz)</td></tr>"
    + "<tr><td>Daytime</td><td><a href=\"/bands/25-meter-band/\">25 m</a> (11.5–12.2 MHz), <a href=\"/bands/19-meter-band/\">19 m</a> (15–15.9 MHz), <a href=\"/bands/16-meter-band/\">16 m</a> (17.4–18 MHz)</td></tr>"
    + "<tr><td>Late night (DX)</td><td>The tropical bands: <a href=\"/bands/60-meter-band/\">60 m</a> and <a href=\"/bands/90-meter-band/\">90 m</a></td></tr></tbody></table>"
    + "<p>Full details are in the <a href=\"/glossary/meter-band/\">meter band chart</a>. Conditions change with the season and the sun; <a href=\"/?page=propagation\">live band conditions</a> show what's open now.</p>"
    + "<h2>4. Find out what's on</h2><p>Open the <a href=\"/\">live search</a> to see every station on the air right now, or use <a href=\"/tonight/\">Tonight</a> for a short list of the strongest signals to try first. Search by frequency, station or language.</p>"
    + (enTop.length ? "<h2>5. Stations to start with (in English)</h2><p>These international broadcasters have the most English-language broadcasts in the " + esc(SEASON.label) + " schedule:</p><div class=\"grid\">" + enTop.map(function (n) { return "<a href=\"/stations/" + stationSlug[n] + "/\">" + esc(n) + "<span>" + en[n] + " English broadcast" + (en[n] === 1 ? "" : "s") + "</span></a>"; }).join("") + "</div>" : "")
    + "<h2>6. Improve reception</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>Add wire.</strong> Clip a few meters of wire to the telescopic antenna, or plug it into the antenna jack. Try our <a href=\"/tools/longwire-antenna-calculator/\">longwire calculator</a>, or see <a href=\"/best-antennas-for-apartments/\">antennas for small spaces</a>.</li>"
    + "<li><strong>Get away from noise.</strong> Phone chargers, LED bulbs, TVs and routers cause static. Try near a window, or outside.</li>"
    + "<li><strong>Use batteries,</strong> not a wall charger, while you listen.</li>"
    + "<li><strong>Tune a few minutes early.</strong> Many stations play an interval signal before the broadcast starts.</li></ul>"
    + "<h2>7. Where to go next</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>Collect QSL cards:</strong> send a <a href=\"/glossary/reception-report/\">reception report</a> and many stations reply with a card.</li>"
    + "<li><strong>Hunt mystery stations:</strong> <a href=\"/numbers-stations-explained/\">numbers stations</a> and <a href=\"/stations/uvb-76/\">UVB-76, The Buzzer</a>.</li>"
    + "<li><strong>Try AM DXing:</strong> chase distant AM stations at night. See <a href=\"/am-radio-dx-guide/\">what AM radio DXing is</a>.</li>"
    + "<li><strong>Learn the lingo:</strong> the <a href=\"/glossary/\">shortwave glossary</a> explains SINPO, SSB, grey line and more.</li></ul>";
  var f = [
    ["What is shortwave listening?", "Shortwave listening (SWL) is the hobby of tuning a radio to broadcasts on the shortwave bands, roughly 2.3–26 MHz. Signals bounce off the ionosphere, so you can hear stations from other continents."],
    ["How do I start listening to shortwave radio?", "Get a radio with a shortwave band, or use a free WebSDR online. Check a schedule in UTC, pick a band for the time of day (49, 41 or 31 m at night; 25, 19 or 16 m in the day), and tune in a few minutes early."],
    ["Is shortwave radio still used?", "Yes. In the " + SEASON.label + " schedule, " + stationNames.filter(function (n) { return !isPlaceholder(n); }).length + " stations are still on the air, including international broadcasters, religious stations, time signals and numbers stations."],
    ["What is the best time to listen to shortwave?", "Evenings and nights are best for most listeners, especially on the 49 m, 41 m and 31 m bands. Winter nights are longer, so the night bands stay open longer."],
    ["Do I need a license to listen to shortwave radio?", "No. In the US and most countries, listening to shortwave broadcasts needs no license. A license is only needed to transmit."]
  ];
  b += seoFaqHtml(f) + seoFaqLd(f)
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/\">Live Search</a><a href=\"/tonight/\">Tonight</a><a href=\"/stations/\">All Stations</a><a href=\"/bands/\">Shortwave Bands</a><a href=\"/listen-online/\">Listen Online</a><a href=\"/best-shortwave-radios-for-beginners/\">Best Beginner Radios</a></div>";
  write("shortwave-listening-guide/index.html", shell({
    title: "Shortwave Listening for Beginners: How to Start (" + BUILD_NOW.getUTCFullYear() + " Guide)",
    desc: "A beginner's guide to shortwave listening: what radio you need, how to read UTC schedules, which bands to use day and night, and stations to start with.",
    canonical: "/shortwave-listening-guide/", kicker: "Guide · Getting Started",
    h1: "Shortwave Listening <span style=\"color:#c0392b\">for Beginners</span>", bodyHtml: b,
    breadcrumbs: [["Home", "/"], ["Shortwave Listening Guide", "/shortwave-listening-guide/"]]
  }));
  urls.push("/shortwave-listening-guide/");
})();

// ── AM Radio DX Guide (/am-radio-dx-guide/) ─────────────────────
var amFaq = [
  ["What is AM radio DXing?", "AM radio DXing is the hobby of tuning for distant AM (medium wave) stations, usually at night, when signals travel by skywave. Listeners log the station, the frequency and the distance, and many keep a list of their farthest catches."],
  ["What is AM broadcasting?", "AM broadcasting is radio that uses amplitude modulation on the medium wave (MW) band, 530\u20131700 kHz in North America. It is the original broadcast radio band, with stations on channels spaced 10 kHz apart in the Americas (9 kHz in most of the world)."],
  ["Why do AM radio stations travel farther at night?", "During the day the lowest layer of the ionosphere absorbs AM signals, so you mostly hear stations through ground wave, within roughly 100 miles. After sunset that layer fades, and AM signals can bounce off the higher ionosphere (skywave) and arrive hundreds or even thousands of miles away."],
  ["What radio do I need to hear distant AM stations?", "Any portable with a good AM (MW) tuner works, but a rotatable ferrite or loop antenna and narrow bandwidth filters help a lot. A pocket radio with a plug-in ferrite rod, like the ZHIWHIS ZWS-A330, pulled in stations up to 814 miles away in our test."],
  ["When is the best time to listen for distant AM stations?", "From shortly after local sunset to just before sunrise, with the best results often after midnight. Winter nights usually give longer-distance AM reception than summer."]
];
var amBody = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> AM radio DXing is the hobby of tuning in distant AM (medium wave) stations, usually at night, when signals bounce off the ionosphere and can travel hundreds or thousands of miles. All you need is an AM radio, ideally one with a rotatable antenna, and a quiet spot after dark.</p>"
  + "<p class=\"lede\">AM broadcasting is the original radio band, and at night it turns into a long-distance band. This guide explains AM radio stations, why they travel hundreds of miles after dark, and how to hear them, using real catches from our own test in San Tan Valley, Arizona.</p>"
  + "<h2>What Is AM Broadcasting?</h2><p>AM (amplitude modulation) broadcasting uses the medium wave band, 530\u20131700 kHz in North America. Stations are spaced 10 kHz apart in the Americas, and 9 kHz in most of the rest of the world. It is the band behind talk radio, sports, news and many classic stations.</p>"
  + "<h2>Why AM Stations Travel Farther at Night</h2><p>In daytime the lowest layer of the ionosphere absorbs AM signals, so you hear mostly the local ground wave. After sunset that layer fades. AM signals can then bounce off the higher ionosphere and come down hundreds or thousands of miles away. This is called skywave, and it is why a 50,000-watt &ldquo;clear channel&rdquo; station can cover half a continent after dark.</p>"
  + "<h2>Our AM Catches: A Real Log</h2><p>We tested the <a href=\"/reviews/zhiwhis-zws-a330/\">ZHIWHIS ZWS-A330</a> with its plug-in ferrite rod antenna after midnight from San Tan Valley, Arizona. These are the stations we logged.</p>"
  + "<table><tr><th>Frequency</th><th>Station</th><th>City</th><th>Distance</th></tr>"
  + "<tr><td>550 kHz</td><td>KFYI</td><td>Phoenix, Arizona</td><td>31 mi (local)</td></tr>"
  + "<tr><td>790 kHz</td><td>KNST</td><td>Tucson, Arizona</td><td>72 mi</td></tr>"
  + "<tr><td>1160 kHz</td><td>KSL</td><td>Salt Lake City, Utah</td><td>525 mi</td></tr>"
  + "<tr><td>680 kHz</td><td>KNBR</td><td>San Francisco, California</td><td>673 mi</td></tr>"
  + "<tr><td>1520 kHz</td><td>KOKC</td><td>Oklahoma City, Oklahoma</td><td>814 mi</td></tr></table>"
  + "<p style=\"font-size:.8rem;color:#6b5f52\">Distances are from San Tan Valley. Station IDs are probable IDs based on frequency and location; distances are approximate.</p>"
  + "<h2>How to Hear Distant AM Stations</h2><ul>"
  + "<li><strong>Listen after dark.</strong> From shortly after sunset to before sunrise, and often best after midnight. Winter nights usually reach farther than summer nights.</li>"
  + "<li><strong>Rotate the antenna.</strong> A ferrite rod or loop antenna is directional. Turn it to peak the station you want, and turn it the other way to null an interfering one.</li>"
  + "<li><strong>Narrow the bandwidth.</strong> We moved from 3.0 kHz to 2.0 kHz to separate two stations sharing 740 kHz.</li>"
  + "<li><strong>Stay away from noise.</strong> Phone chargers, LED lights and routers add static on AM. Move the radio away from them, or step outside.</li>"
  + "<li><strong>Use the right channel steps.</strong> 10 kHz in North America, 9 kHz in most other regions.</li>"
  + "<li><strong>Log it.</strong> Write down the station, frequency, time and distance. You will improve fast.</li></ul>"
  + "<h2>Radios That Work Well for AM</h2><p>You do not need an expensive radio, but a rotatable ferrite antenna and narrow filters help a lot. See our reviews of the <a href=\"/reviews/zhiwhis-zws-a330/\">ZHIWHIS ZWS-A330</a> (pocket radio with a plug-in ferrite rod) and the <a href=\"/reviews/choyong-lc100/\">ChoYong LC100</a> (competitive MW sensitivity plus internet radio), and our <a href=\"/best-shortwave-radios-for-beginners/\">best beginner radios</a>.</p>"
  + "<h2>Start AM DXing Tonight: 5 Steps</h2><ol>"
  + "<li><strong>Check your sunset time.</strong> Open your <a href=\"/am/stations/cities/\">city page</a> for tonight's sunset and the best hours for distant stations.</li>"
  + "<li><strong>See what is in range.</strong> Set the <a href=\"/am/stations/\">AM station finder</a> to Night and 1,000 miles to list the stations that may reach you.</li>"
  + "<li><strong>Start with the big signals.</strong> Tune the 50,000-watt <a href=\"/am/clear-channel-stations/\">clear-channel stations</a> first; they are the easiest distant catches.</li>"
  + "<li><strong>Identify what you hear.</strong> Note the frequency, open its <a href=\"/am/frequency/\">frequency page</a> and listen for the ID at the top of the hour. More in <a href=\"/am/identify-am-station/\">how to identify an AM station</a>.</li>"
  + "<li><strong>Log it.</strong> Tap + Log to add it to <a href=\"/am/log/\">your AM DX log</a> and track the states you have heard.</li></ol>"
  + "<h2>Join an AM DX Club</h2><p>Experienced DXers are the best teachers. A club gives you logs to compare against, help identifying what you hear, and news on station changes.</p>" + ircaCard(true)
  + "<h2>Next Steps for AM DXers</h2><p>See which AM stations are within range of you with the <a href=\"/am/stations/\">AM station finder by ZIP code</a>. Once you have heard a few distant stations, work through the <a href=\"/am/clear-channel-stations/\">clear-channel station list</a>, and add a <a href=\"/am/loop-antennas/\">loop antenna</a> to null interference. Everything for medium wave listeners is collected in our <a href=\"/am/\">AM DXing hub</a>.</p>"
  + "<h2>Listen to AM and Shortwave Without a Radio</h2><p>No radio? Use a WebSDR to tune the AM band and shortwave in your browser. Start on the <a href=\"/listen-online/\">Listen Online</a> page.</p>"
  + seoFaqHtml(amFaq) + seoFaqLd(amFaq)
  + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/am/\">AM DXing Hub</a><a href=\"/am/clear-channel-stations/\">Clear-Channel Stations</a><a href=\"/am/loop-antennas/\">Loop Antennas for AM</a><a href=\"/listen-online/\">Listen Online</a><a href=\"/tonight/\">Tonight</a><a href=\"/bands/\">Shortwave Bands</a><a href=\"/band-scans/\">Band Scans</a><a href=\"/best-antennas-for-apartments/\">Antennas for Small Spaces</a></div>";
write("am-radio-dx-guide/index.html", shell({
  title: "What Is AM Radio DXing? How to Hear Distant AM Stations at Night",
  desc: "AM radio DXing explained: why AM stations travel farther at night, how to hear them, and our real log of San Francisco and Salt Lake City from Arizona.",
  canonical: "/am-radio-dx-guide/", kicker: "Guide \u00b7 AM Broadcasting \u00b7 DX",
  h1: "AM Radio DXing: <span style=\"color:#c0392b\">Hear Distant Stations</span>", bodyHtml: amBody,
  breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["AM Radio DX Guide", "/am-radio-dx-guide/"]]
}));
urls.push("/am-radio-dx-guide/");

// ── AM / MW DXing section (/am/, /am/clear-channel-stations/, /am/loop-antennas/) ──
// Kept in its own section so the rest of the site stays shortwave first.
// Clear-channel list: FCC Media Bureau "AM Station Classes" (Class A, former
// I-A/I-B/I-N). KGA 1510 left out (reported downgraded to Class B).
var AM_QA = "font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem";
var AM_LOGGED = { "KNBR": 673, "KSL": 525, "KOKC": 814 }; // from our own A330 test log (San Tan Valley, AZ)
// Station data: data/am_stations.json, built by tools/import_fcc_am.py from the
// FCC AM Query export (licensed US stations, one row per facility).
var AMDB = (function () {
  try { var d = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "am_stations.json"), "utf8")); return d && d.stations && d.stations.length > 3000 ? d : null; } catch (e) { return null; }
})();
// Newer station changes from IRCA's DX Monitor (data/am_changes.json): drop cancelled licenses, flag silent stations, apply moves
var AM_CHG = (function () { try { return JSON.parse(fs.readFileSync(path.join(__dirname, "data", "am_changes.json"), "utf8")); } catch (e) { return null; } })();
var AM_SILENT = {}, AM_CHG_LOG = { removed: [], silent: [], moved: [] };
if (AMDB && AM_CHG) {
  var cx = {}; (AM_CHG.cancelled || []).forEach(function (c) { cx[c[0] + "|" + c[1]] = c[2]; });
  AMDB.stations = AMDB.stations.filter(function (r) { var k = r[1] + "|" + r[2]; if (cx[k]) { AM_CHG_LOG.removed.push([r[1], r[2], r[3], r[4], cx[k]]); return false; } return true; });
  (AM_CHG.moved || []).forEach(function (m) { AMDB.stations.forEach(function (r) { if (r[1] === m[0] && r[2] === m[1]) { r[2] = m[2]; AM_CHG_LOG.moved.push([r[1], m[1], m[2], r[3], r[4]]); } }); });
  (AM_CHG.silent || []).forEach(function (q) { AMDB.stations.forEach(function (r) { if (r[1] === q[0] && r[2] === q[1]) { AM_SILENT[r[1] + "|" + r[2]] = q[2]; AM_CHG_LOG.silent.push([r[1], r[2], r[3], r[4], q[2]]); } }); });
}
var AM_CHG_SRC = AM_CHG ? "<p style=\"font-size:.8rem\">* Station changes newer than the FCC data (cancelled licenses, silent stations, moves) come from the <a href=\"https://www.ircaonline.org\" target=\"_blank\" rel=\"noopener\">International Radio Club of America</a>'s DX Monitor. See <a href=\"/am/station-changes/\">AM station changes</a>.</p>" : "";
function amNote(r) { var n = AM_SILENT[r[1] + "|" + r[2]]; return n ? " <span title=\"Reported in IRCA DX Monitor\" style=\"font-size:.72rem;color:#f0a35e;white-space:nowrap\">" + esc(n) + "*</span>" : ""; }
// Canadian AM stations (ISED Broadcasting Database, operational records only); see tools/import_ised_am.py
var AMCA = (function () {
  try { var d = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "am_stations_ca.json"), "utf8")); return d && d.stations && d.stations.length > 100 ? d : null; } catch (e) { return null; }
})();
var CA_PROV = { AB: "Alberta", BC: "British Columbia", MB: "Manitoba", NB: "New Brunswick", NL: "Newfoundland and Labrador", NS: "Nova Scotia", NT: "Northwest Territories", NU: "Nunavut", ON: "Ontario", PE: "Prince Edward Island", QC: "Quebec", SK: "Saskatchewan", YT: "Yukon" };
// IRCA featured card. Description, logo and URL supplied by the IRCA (Lynn, Secretary/Treasurer), Dec 2026; keep the wording verbatim.
var IRCA_DESC = "The International Radio Club of America (IRCA) is a group of radio hobbyists in the United States, Canada and overseas. Members of the IRCA tune the AM broadcast band (530 to 1710 kHz) in search of distant radio signals; membership in the IRCA is open to anyone interested in this fascinating hobby.";
function ircaCard(compact) {
  return "<div style=\"display:flex;flex-wrap:wrap;gap:1rem;align-items:center;background:#181c22;border:1px solid #3a4252;border-left:4px solid #1d3a8a;border-radius:8px;padding:1rem;margin:.6rem 0 1.2rem\">"
    + "<a href=\"https://www.ircaonline.org\" target=\"_blank\" rel=\"noopener\" style=\"flex:0 0 auto;background:#fff;border-radius:6px;padding:8px;line-height:0\"><img src=\"/media/irca-logo.jpg\" alt=\"International Radio Club of America (IRCA) logo\" width=\"" + (compact ? 120 : 170) + "\" height=\"" + (compact ? 80 : 113) + "\" loading=\"lazy\" style=\"display:block;height:auto\"></a>"
    + "<div style=\"flex:1 1 240px;min-width:0\"><strong style=\"color:#fff\">International Radio Club of America (IRCA)</strong>" + (compact ? "" : "<p style=\"margin:.4rem 0 .6rem\">" + esc(IRCA_DESC) + "</p>")
    + "<p style=\"margin:" + (compact ? ".3rem" : "0") + " 0 0\"><a class=\"cta\" href=\"https://www.ircaonline.org\" target=\"_blank\" rel=\"noopener\">Visit IRCA</a></p></div></div>";
}
// Small "search AM" form that hands off to the finder (/am/stations/?q=...)
var AM_QUICK_FORM = "<form action=\"/am/stations/\" method=\"get\" role=\"search\" style=\"display:flex;flex-wrap:wrap;gap:.5rem;align-items:center;background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1.2rem\">"
  + "<label for=\"amqq\" style=\"font-family:'IBM Plex Mono',monospace;font-size:.72rem;width:100%\">Heard something? Search a frequency or call sign</label>"
  + "<input id=\"amqq\" name=\"q\" type=\"search\" autocomplete=\"off\" autocapitalize=\"characters\" spellcheck=\"false\" enterkeyhint=\"search\" maxlength=\"20\" placeholder=\"1010 or KFI\" required style=\"flex:1 1 10rem;min-width:0;font-size:1.1rem;padding:10px;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px\">"
  + "<input name=\"zip\" inputmode=\"numeric\" maxlength=\"5\" placeholder=\"ZIP (optional)\" aria-label=\"ZIP code (optional)\" style=\"flex:0 1 9rem;min-width:0;font-size:1rem;padding:10px;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px\">"
  + "<button type=\"submit\" class=\"cta\" style=\"border:0;cursor:pointer;margin:0\">Search</button></form>";
var LISTEN_GUIDE_BY_ST = (function () { var m = {}, G = { "pacific-northwest": ["Pacific Northwest", "WA OR ID MT"], "southwest-and-california": ["Southwest and California", "CA NV AZ NM UT CO WY"], "texas-and-south-central": ["Texas and South Central", "TX OK LA AR"], "midwest": ["Midwest", "ND SD NE KS MN IA MO WI IL MI IN OH"], "southeast": ["Southeast", "KY TN MS AL GA FL SC NC VA WV"], "northeast": ["Northeast", "PA NY NJ DE MD DC CT RI MA VT NH ME"] };
  Object.keys(G).forEach(function (k) { G[k][1].split(" ").forEach(function (st) { m[st] = { url: "/listening-guides/" + k + "/", name: G[k][0] }; }); }); return m; })();
var AM_ALL = AMDB ? AMDB.stations.concat(AMCA ? AMCA.stations : []) : [];
var CA_SRC = AMCA ? "<p style=\"font-size:.85rem\">Canadian stations: operational AM records from the <a href=\"" + AMCA.source + "\" target=\"_blank\" rel=\"noopener\">ISED Canada Broadcasting Database</a>, retrieved " + esc(AMCA.retrieved) + ". Contains information licensed under the Open Government Licence \u2013 Canada.</p>" : "";
var AM_ST_NAMES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "Washington, DC", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", PR: "Puerto Rico", VI: "US Virgin Islands", GU: "Guam", MP: "Northern Mariana Islands", AS: "American Samoa" };
var AM_CLASS_A = AMDB ? AMDB.stations.filter(function (r) { return r[9] === "A" && r[4] !== "AK"; }).map(function (r) { return [r[2], r[1], r[3], r[4]]; }) : [];
var AM_ALASKA = AMDB ? AMDB.stations.filter(function (r) { return r[9] === "A" && r[4] === "AK"; }).map(function (r) { return [r[2], r[1], r[3]]; }) : [];
var AM_REGION = { West: ["AZ", "CA", "CO", "HI", "ID", "MT", "NM", "NV", "OR", "UT", "WA", "WY"], Midwest: ["IA", "IL", "IN", "KS", "MI", "MN", "MO", "ND", "NE", "OH", "SD", "WI"], South: ["AL", "AR", "DC", "DE", "FL", "GA", "KY", "LA", "MD", "MS", "NC", "OK", "SC", "TN", "TX", "VA", "WV"], Northeast: ["CT", "MA", "ME", "NH", "NJ", "NY", "PA", "RI", "VT"] };
var AM_CC_SRC = "https://www.fcc.gov/media/radio/am-query";
var AM_TAGS = "<h2>Browse More</h2><div class=\"tags\"><a href=\"/am/\">AM DXing Hub</a><a href=\"/am/stations/\">AM Stations Near Me</a><a href=\"/am/frequency/\">AM Frequencies</a><a href=\"/am/stations/cities/\">AM Stations by City</a><a href=\"/am/canada/\">AM Stations in Canada</a><a href=\"/am/log/\">My AM Log</a><a href=\"/am/identify-am-station/\">Identify a Station</a><a href=\"/am-radio-dx-guide/\">What Is AM Radio DXing?</a><a href=\"/am/clear-channel-stations/\">Clear-Channel Stations</a><a href=\"/am/loop-antennas/\">Loop Antennas for AM</a><a href=\"/listen-online/\">Listen Online</a><a href=\"/radios/\">Radio Database</a></div>";
function amCrumbs(last, url) { return url ? [["Home", "/"], ["AM DXing", "/am/"], [last, url]] : [["Home", "/"], ["AM DXing", "/am/"]]; }

// Radios in our spec database with a listed MW range (receivers only, not SDRs)
var AM_RADIOS = Object.keys(GEAR).map(function (k) { return GEAR[k]; })
  .filter(function (r) { return r && r.mw && /kHz/.test(r.mw) && r.sync !== "software" && !/sdr|airspy/i.test(r.slug); });

// 1) Clear-channel station list
if (AMDB) (function () {
  var shared = {};
  AM_CLASS_A.forEach(function (r) { shared[r[0]] = (shared[r[0]] || 0) + 1; });
  var sharedList = Object.keys(shared).filter(function (f) { return shared[f] > 1; }).map(Number).sort(function (a, b) { return a - b; });
  function row(r) {
    var lg = AM_LOGGED[r[1]];
    return "<tr><td>" + r[0] + " kHz</td><td><strong>" + r[1] + "</strong></td><td>" + esc(r[2]) + ", " + r[3] + "</td><td>" + (lg ? "Probable catch from Arizona (" + lg + " mi)" : "") + "</td></tr>";
  }
  var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> Clear-channel stations (now called Class A) are the AM stations with the most protection from interference at night. Most run 50,000 watts, the US maximum, and after dark their skywave signals can be heard hundreds to more than a thousand miles away, which makes them the first stations most AM DXers log. The US has " + AM_CLASS_A.length + " Class A stations in the lower 48 states, plus " + AM_ALASKA.length + " in Alaska.</p>"
    + "<p class=\"lede\">If you are new to AM DXing, start here. These are the big AM signals that cover half the country after sunset. Tune slowly through the list after dark and see how many you can hear from your location.</p>"
    + "<h2>What makes a clear-channel station?</h2><p>In 1941 the North American Regional Broadcasting Agreement (NARBA) set aside a group of AM frequencies for a few powerful stations, so they could serve rural areas at night. The FCC now calls these stations <strong>Class A</strong>: unlimited-time stations on a clear channel, running 10,000 to 50,000 watts. Since 1980 their nighttime protection reaches 750 miles from the transmitter, and many other stations now share the same channels, so a clear channel is not always clear.</p>"
    + "<h2>US Class A (clear-channel) AM stations by region</h2>";
  Object.keys(AM_REGION).forEach(function (reg) {
    var rows = AM_CLASS_A.filter(function (r) { return AM_REGION[reg].indexOf(r[3]) >= 0; });
    if (!rows.length) return;
    b += "<h3 style=\"font-family:Syne,sans-serif;font-size:1rem;margin:1.2rem 0 .4rem\">" + reg + " (" + rows.length + ")</h3><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th><th>Our log</th></tr></thead><tbody>" + rows.map(row).join("") + "</tbody></table>";
  });
  b += "<h2>Alaska Class A stations</h2><p>Alaska's Class A stations run lower power on many of the same channels. For DXers in the western US and Canada they are a real challenge on winter nights.</p><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th></tr></thead><tbody>"
    + AM_ALASKA.map(function (r) { return "<tr><td>" + r[0] + " kHz</td><td><strong>" + r[1] + "</strong></td><td>" + esc(r[2]) + ", AK</td></tr>"; }).join("") + "</tbody></table>"
    + (AMCA ? (function () { var CA = AMCA.stations.filter(function (r) { return r[9] === "A"; }).sort(function (a, b) { return a[2] - b[2]; }); return "<h2>Canadian Class A stations (" + CA.length + ")</h2><p>Canada has its own clear-channel stations, many of them easy catches in the northern US after dark. From ISED Canada's operational records; see all <a href=\"/am/canada/\">AM stations in Canada</a>.</p><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th></tr></thead><tbody>" + CA.map(function (r) { return "<tr><td>" + r[2] + " kHz</td><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + esc(r[3]) + ", " + r[4] + "</td></tr>"; }).join("") + "</tbody></table>"; })() : "")
    + "<h2>How to log clear-channel stations</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>Start after sunset at your location</strong> and keep going after midnight. Winter nights give the longest range.</li>"
    + "<li><strong>Listen for the ID at the top of the hour.</strong> US stations must identify near the top of each hour, which is the easiest time to confirm a catch.</li>"
    + "<li><strong>Watch the shared channels.</strong> Two Class A stations share " + sharedList.map(function (f) { return f + " kHz"; }).join(", ") + ". Rotate your radio or <a href=\"/am/loop-antennas/\">loop antenna</a> to peak one and null the other.</li>"
    + "<li><strong>Write it down:</strong> frequency, call sign, time in UTC, and how it sounded. A log is how you see your progress.</li></ul>"
    + "<p style=\"font-size:.85rem\">Source: licensed Class A stations in the <a href=\"" + AM_CC_SRC + "\" target=\"_blank\" rel=\"noopener\">FCC AM Query</a>, data retrieved " + esc(AMDB ? AMDB.retrieved : "") + ". Call signs change over time; check the FCC AM Query for a station's current license.</p>";
  var f = [
    ["What is a clear-channel AM station?", "A clear-channel station, now called Class A by the FCC, is an AM station on a frequency reserved for wide-area nighttime coverage. Class A stations run 10,000 to 50,000 watts, most at 50,000, and their skywave signals can be heard hundreds of miles away after dark."],
    ["How many clear-channel stations are in the US?", "The FCC list has " + (AM_CLASS_A.length + AM_ALASKA.length) + " Class A AM stations: " + AM_CLASS_A.length + " in the lower 48 states and Washington, DC, and " + AM_ALASKA.length + " in Alaska."],
    ["What is the most powerful AM radio station in the US?", "No US AM station may run more than 50,000 watts. Many Class A stations, such as WLW, WSM, WGN, KFI and KOA, run the full 50,000 watts, so no single station is the most powerful by license."],
    ["How far can a 50,000 watt AM station be heard at night?", "Often 500 to 1,000 miles or more, depending on the season, the frequency and conditions. In our own test from Arizona, our probable catches included KOKC in Oklahoma City at 814 miles and KNBR in San Francisco at 673 miles."]
  ];
  b += seoFaqHtml(f) + seoFaqLd(f) + AM_TAGS;
  write("am/clear-channel-stations/index.html", shell({
    title: "Clear-Channel AM Stations List: US Class A Stations for DXing",
    desc: "All " + (AM_CLASS_A.length + AM_ALASKA.length) + " US clear-channel (Class A) AM stations by region, with frequencies and call signs from the FCC, plus how to log them at night.",
    canonical: "/am/clear-channel-stations/", kicker: "AM DXing · Station List",
    h1: "Clear-Channel <span style=\"color:#c0392b\">AM Stations</span>", bodyHtml: b,
    breadcrumbs: amCrumbs("Clear-Channel Stations", "/am/clear-channel-stations/")
  }));
  urls.push("/am/clear-channel-stations/");
})();

// 2) Loop antennas for AM
(function () {
  var amz = function (q) { return "https://www.amazon.com/s?k=" + encodeURIComponent(q) + "&tag=shortwave1877-20"; };
  var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> An indoor loop antenna is the best upgrade for AM (medium wave) DXing. It is directional, so you can turn it to peak a distant station and null out interference, and it picks up less household noise than a long wire. With a portable radio, a passive tuned loop needs no cable: set it next to the radio, tune both to the same frequency, and the signal couples into the radio's built-in ferrite antenna.</p>"
    + "<p class=\"lede\">Every portable AM radio already has a small loop inside: the ferrite rod. An external loop is a bigger version of the same idea. Here is how the main types work and which one fits your radio.</p>"
    + "<h2>Types of loop antennas for AM</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Type</th><th>How it works</th><th>Best with</th></tr></thead><tbody>"
    + "<tr><td><strong>Built-in ferrite rod</strong></td><td>The antenna already inside your portable. Directional: rotate the whole radio to peak or null a station.</td><td>Every portable AM radio</td></tr>"
    + "<tr><td><strong>Passive tuned loop</strong></td><td>A large wire loop with a tuning capacitor. You tune it to the same frequency as your radio, and it couples to the radio's ferrite rod without any cable. No power needed.</td><td>Portable radios</td></tr>"
    + "<tr><td><strong>Broadband passive loop</strong></td><td>An untuned loop that covers a wide range with no tuning, connected by coax. It gives a weak signal, so it needs a sensitive receiver.</td><td>SDRs</td></tr>"
    + "<tr><td><strong>Active (amplified) loop</strong></td><td>A loop with a built-in amplifier and its own power supply, connected by coax. Strong output, but a strong local station can overload it.</td><td>SDRs and tabletop receivers with an antenna input</td></tr>"
    + "</tbody></table></div>"
    + "<h2>Two loops worth knowing</h2>"
    + "<p><strong>Tecsun AN-200 (passive tuned loop).</strong> A classic medium wave loop about 270 mm (10.6 in) across, with a tuning knob. You place it next to a portable radio for inductive coupling, or connect it by cable if your radio has an antenna jack. One owner's measurement puts its tuning range at about 0.5–2.3 MHz, which covers the whole AM band. <a href=\"" + amz("Tecsun AN-200 loop antenna") + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\">Find the AN-200 on Amazon</a></p>"
    + "<p><strong>Airspy YouLoop (broadband passive loop).</strong> A folding passive loop that covers 10 kHz to 30 MHz with no tuning. Airspy says a standalone portable radio is very likely not sensitive enough for it, and recommends a sensitive SDR such as the Airspy HF+ Discovery. <a href=\"https://airspy.com/youloop\" target=\"_blank\" rel=\"noopener\">YouLoop details from Airspy</a></p>"
    + "<p style=\"font-size:.85rem\">We have not tested these two loops yet. Hands-on reviews are planned; the details above come from the manufacturer and published measurements.</p>"
    + "<h2>How to use an indoor loop</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>Peak, then null.</strong> A loop hears best off its edges and worst through its face. Turn it to peak the station you want, or point the deep null at an interfering one.</li>"
    + "<li><strong>Retune as you move.</strong> A tuned loop must match the radio's frequency. Turn the loop's knob until the signal jumps up.</li>"
    + "<li><strong>Find the coupling distance.</strong> Start with the radio right next to the loop, then move it a few inches away. Too close can make tuning sharp and touchy.</li>"
    + "<li><strong>Get away from noise.</strong> Keep the loop away from LED bulbs, chargers, TVs and routers, and try different spots in the room.</li></ul>"
    + "<h2>Which loop should you get?</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>You have a portable radio:</strong> a passive tuned loop. No cables, no power, no overload.</li>"
    + "<li><strong>You use an SDR:</strong> a broadband passive loop or an active loop, connected by coax.</li>"
    + "<li><strong>You live in an apartment:</strong> any loop usually beats a long wire indoors, because it picks up less local noise. See also <a href=\"/best-antennas-for-apartments/\">antennas for small spaces</a>.</li></ul>";
  var f = [
    ["What is the best indoor antenna for AM radio?", "For a portable radio, a passive tuned loop is usually the best indoor AM antenna. It couples to the radio without a cable, needs no power, and its directional pattern lets you null interference and noise."],
    ["How does a passive AM loop antenna work without a cable?", "The loop and the radio's built-in ferrite rod are both magnetic antennas. When the loop is tuned to the same frequency and placed next to the radio, it couples its stronger signal into the ferrite rod by induction."],
    ["Do AM loop antennas need power?", "Passive loops do not need power. Active loops have a built-in amplifier and need a power supply or battery."],
    ["Can I use a shortwave loop antenna for AM?", "Many broadband loops cover both AM (medium wave) and shortwave. Check the frequency range, and remember that most broadband passive loops need a sensitive receiver such as an SDR."]
  ];
  b += seoFaqHtml(f) + seoFaqLd(f)
    + "<p style=\"font-size:.75rem;opacity:.75\">Amazon links are affiliate links: ShortwaveHQ earns from qualifying purchases at no extra cost to you.</p>" + AM_TAGS;
  write("am/loop-antennas/index.html", shell({
    title: "Best Indoor Loop Antenna for AM Radio: How AM Loops Work",
    desc: "Indoor loop antennas for AM (medium wave) DXing: passive tuned, broadband and active loops, how to peak and null stations, and which loop fits your radio.",
    canonical: "/am/loop-antennas/", kicker: "AM DXing · Antennas",
    h1: "Loop Antennas <span style=\"color:#c0392b\">for AM DXing</span>", bodyHtml: b,
    breadcrumbs: amCrumbs("Loop Antennas", "/am/loop-antennas/")
  }));
  urls.push("/am/loop-antennas/");
})();

// 3) Hub
(function () {
  var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> AM DXing (also called medium wave or MW DXing) is the hobby of hearing distant AM radio stations on 530–1700 kHz, mostly at night when signals bounce off the ionosphere. It uses the same radios as shortwave listening, and the first targets are the 50,000-watt clear-channel stations. A rotatable loop antenna is the most useful upgrade.</p>" + AM_QUICK_FORM
    + "<p class=\"lede\">ShortwaveHQ is a shortwave site, but almost every shortwave radio also has an AM band, and many listeners tune both on the same night. This section collects everything we have for medium wave DXers. New to it? Start with <a href=\"/am-radio-dx-guide/\">what AM radio DXing is and how to begin</a>.</p>"
    + "<div class=\"grid\">"
    + "<a href=\"/am/frequency/\"><strong>What Station Is This?</strong><span>Every AM frequency, with a ZIP tool to ID what you hear</span></a>"
    + "<a href=\"/am/stations/cities/\"><strong>AM Stations by City</strong><span>Every station within 50 miles of 100+ US cities</span></a>"
    + "<a href=\"/am/log/\"><strong>My AM DX Log</strong><span>Log catches, count states heard, export CSV</span></a>"
    + "<a href=\"/am/best-radio-for-am-dx/\"><strong>Best Radios for AM DX</strong><span>Sync AM, narrow filters, tested picks</span></a>"
    + (AMDB ? "<a href=\"/am/stations/\"><strong>AM Stations Near Me</strong><span>Search " + AMDB.stations.length.toLocaleString("en-US") + " US AM stations by ZIP code and distance</span></a>" : "")
    + "<a href=\"/am-radio-dx-guide/\"><strong>What Is AM Radio DXing?</strong><span>The beginner guide, with our real log</span></a>"
    + "<a href=\"/am/station-changes/\"><strong>AM Station Changes</strong><span>Cancelled, silent and moved stations</span></a>"
    + "<a href=\"#clubs\"><strong>AM DX Clubs</strong><span>Learn from experienced DXers, starting with IRCA</span></a>"
    + "<a href=\"/listening-guides/\"><strong>Regional Listening Guides</strong><span>When and what to hear from your part of the US</span></a>"
    + (AMCA ? "<a href=\"/am/canada/\"><strong>AM Stations in Canada</strong><span>" + AMCA.stations.length + " Canadian stations by province</span></a>" : "")
    + "<a href=\"/am/clear-channel-stations/\"><strong>Clear-Channel Stations</strong><span>All " + (AM_CLASS_A.length + AM_ALASKA.length) + " US Class A stations by region</span></a>"
    + "<a href=\"/am/loop-antennas/\"><strong>Loop Antennas for AM</strong><span>Peak, null and beat the noise indoors</span></a>"
    + "<a href=\"/am/identify-am-station/\"><strong>Identify an AM Station</strong><span>Top-of-hour IDs, clues and direction finding</span></a>"
    + "<a href=\"/am/why-am-stations-change-at-night/\"><strong>Why AM Changes at Night</strong><span>Skywave, night power and station classes</span></a>"
    + "<a href=\"/am/graveyard-channels/\"><strong>Graveyard Channels</strong><span>DXing 1230 to 1490 kHz, the six local channels</span></a>"
    + "<a href=\"/am/transatlantic-dx/\"><strong>Trans-Atlantic DX</strong><span>Hearing Europe and Africa on 9 kHz splits</span></a>"
    + "<a href=\"/listen-online/\"><strong>Listen Online</strong><span>Tune AM and shortwave on a WebSDR</span></a></div>"
    + "<h2>AM (medium wave) vs shortwave</h2><div style=\"overflow-x:auto\"><table><thead><tr><th></th><th>AM / medium wave</th><th>Shortwave</th></tr></thead><tbody>"
    + "<tr><td>Frequencies</td><td>530–1700 kHz (Americas, 10 kHz steps); 531–1602 kHz in most other regions (9 kHz steps)</td><td>About 2.3–26 MHz</td></tr>"
    + "<tr><td>Best time</td><td>Night only for distant stations; daytime is mostly local ground wave</td><td>Day and night, on different bands</td></tr>"
    + "<tr><td>Typical targets</td><td>Domestic stations hundreds of miles away; transoceanic stations for the dedicated</td><td>International broadcasters across the world</td></tr>"
    + "<tr><td>Main antenna</td><td>Ferrite rod or loop (directional)</td><td>Telescopic whip or wire</td></tr>"
    + "<tr><td>Main challenge</td><td>Many stations on one channel at night</td><td>Propagation and band choice</td></tr></tbody></table></div>"
    + "<h2>What to chase on AM</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>Clear-channel stations.</strong> The easiest long-distance catches. Start with the <a href=\"/am/clear-channel-stations/\">clear-channel list</a>.</li>"
    + "<li><strong>Regional stations.</strong> Smaller stations that share channels. Hearing one through the others takes patience and a good null.</li>"
    + "<li><strong>Local channels.</strong> 1230, 1240, 1340, 1400, 1450 and 1490 kHz are US local channels with hundreds of low-power stations. At night they are a jumble, which makes them good practice for nulling and catching IDs.</li>"
    + "<li><strong>Sunrise and sunset DX.</strong> Around your local sunrise and sunset, stations to the east or west can come through briefly before they fade or change power.</li>"
    + "<li><strong>Transoceanic DX.</strong> From the US East Coast on winter nights, listen between the US channels for stations in Europe and Africa, which use 9 kHz steps.</li></ul>"
    + "<h2>Radios for AM DXing</h2><p>What helps most on AM: a good built-in ferrite rod, narrow bandwidth filters to split stations 10 kHz apart, and synchronous AM to reduce fading distortion. These radios in our <a href=\"/radios/\">radio database</a> list AM (MW) coverage:</p>"
    + "<div style=\"overflow-x:auto\"><table><thead><tr><th>Radio</th><th>MW range</th><th>Sync AM</th><th>Bandwidth filters</th></tr></thead><tbody>"
    + AM_RADIOS.map(function (r) { return "<tr><td><a href=\"" + (r.review || "/radios/" + r.slug + "/") + "\">" + esc(r.name) + "</a></td><td>" + esc(r.mw) + "</td><td>" + (r.sync === true ? "Yes" : "Not listed") + "</td><td>" + esc(r.bandwidth || "Not listed") + "</td></tr>"; }).join("")
    + "</tbody></table></div><p style=\"font-size:.85rem\">Specs come from each maker's published listing. “Not listed” means the source does not say, not that the radio lacks the feature. Our hands-on AM results so far: the <a href=\"/reviews/zhiwhis-zws-a330/\">ZHIWHIS ZWS-A330</a> pulled in a probable KOKC, Oklahoma City, 814 miles from Arizona, with its plug-in ferrite rod.</p>"
    + gearBox("Our AM DX radio picks", "Each of these covers the full AM band. For distant stations at night, add an <a href=\"/am/loop-antennas/\">indoor loop antenna</a>.", 0, true)
    + "<h2 id=\"clubs\">Clubs for AM DXers</h2><p>The fastest way to get better at AM DX is to learn from people who have been doing it for decades. Clubs share bulletins, logs, station lists and tips from experienced listeners.</p>"
    + ircaCard(false)
    + "<h3>Free IRCA resources for every AM DXer</h3><p>IRCA makes these available to everyone, members or not:</p><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><a href=\"https://www.ircaonline.org/editor_upload/File/reprints/irca-reprint-index.pdf\" target=\"_blank\" rel=\"noopener\">IRCA Reprints archive</a>: decades of DX Monitor articles on antennas, receivers, propagation and DX technique.</li>"
    + "<li><a href=\"https://www.ircaonline.org/editor_upload/File/2025-26_IRCA_Mexican_Log.pdf\" target=\"_blank\" rel=\"noopener\">IRCA Mexican Log (2025-26)</a>: every AM station in Mexico by frequency, with power, schedules and transmitter sites.</li>"
    + "<li><a href=\"http://www.ircaonline.org/editor_upload/File/TIS_2024.pdf\" target=\"_blank\" rel=\"noopener\">IRCA TIS/HAR List</a>: US and Canadian travelers' information stations.</li>"
    + "<li><a href=\"https://misc.kg4lac.com/irca/\" target=\"_blank\" rel=\"noopener\">IRCA Slogans List</a>: over 4,600 US and Canadian station slogans, a big help when an ID is unclear.</li></ul>"
    + "<p>IRCA also publishes the DX Monitor bulletin for members (weekly October through March), which is where our <a href=\"/am/station-changes/\">AM station changes</a> come from.</p>"
    + "<p>The <a href=\"https://nationalradioclub.org\" target=\"_blank\" rel=\"noopener\">National Radio Club (NRC)</a> is another long-running North American club for AM DXers.</p>";
  var f = [
    ["What is MW DXing?", "MW (medium wave) DXing is the same as AM DXing: tuning the AM broadcast band, 530–1700 kHz, for distant stations, mostly at night when skywave lets signals travel hundreds or thousands of miles."],
    ["Can I use a shortwave radio for AM DXing?", "Yes. Almost every shortwave portable also covers AM (medium wave), and features that help on shortwave, such as narrow filters and synchronous AM, help on AM too."],
    ["What is the best time for AM DXing?", "From after local sunset until sunrise, with the best results often after midnight and in winter. The periods around sunrise and sunset are also good for catching stations to the east or west."],
    ["Do I need an outdoor antenna for AM DXing?", "No. The ferrite rod in a portable radio works well, and an indoor loop antenna is the most useful upgrade because you can rotate it to null interference."]
  ];
  b += seoFaqHtml(f) + seoFaqLd(f)
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/am-radio-dx-guide/\">AM DX Guide</a><a href=\"/am/clear-channel-stations/\">Clear-Channel Stations</a><a href=\"/am/loop-antennas/\">Loop Antennas</a><a href=\"/shortwave-listening-guide/\">Shortwave Listening Guide</a><a href=\"/bands/\">Shortwave Bands</a><a href=\"/radios/\">Radio Database</a></div>";
  write("am/index.html", shell({
    title: "AM DXing (Medium Wave DX): Guides, Station Lists & Antennas",
    desc: "AM and medium wave DXing: how to hear distant AM stations at night, the US clear-channel station list, loop antennas, and radios with good AM reception.",
    canonical: "/am/", kicker: "AM DXing · Medium Wave",
    h1: "AM <span style=\"color:#c0392b\">DXing</span>", bodyHtml: b,
    breadcrumbs: amCrumbs()
  }));
  urls.push("/am/");
})();

// AM logbook helper shared by the finder, frequency pages and the log page.
// Stored only in this browser (localStorage, wrapped in try/catch).
// AM finder client (frequency / call sign / ZIP search). Kept free of backticks and template syntax for String.raw.
var AM_FINDER_JS = String.raw`(function(){var D=null,ZC={},GEO=null,ran=false,sortBy='dist',LOCAL=[1230,1240,1340,1400,1450,1490];
function $(i){return document.getElementById(i)}
function e(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function mi(a,b,c,d){var R=3958.8,t=Math.PI/180,x=(c-a)*t,y=(d-b)*t,h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*t)*Math.cos(c*t)*Math.sin(y/2)*Math.sin(y/2);return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}
function kw(k){return k>0?(k>=1?String(+k.toFixed(1)):String(+k.toFixed(3)))+' kW':'Off'}
function msg(t){$('amout').innerHTML='<p style="font-size:.92rem">'+t+'</p>'}
function data(){return D?Promise.resolve(D):fetch('/am/data/stations.json').then(function(r){return r.json()}).then(function(j){D=j;return D})}
function zip(z){var k=z.charAt(0);return(ZC[k]?Promise.resolve(ZC[k]):fetch('/am/data/zip/'+k+'.json').then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){ZC[k]=j;return j})).then(function(m){return m[z]||null})}
function night(){return $('ammode').value==='night'}
function cls(c){return c==='A'?'<a href="/am/clear-channel-stations/">A (clear channel)</a>':(c?e(c):'\u2014')}
function note(s){return s[9]?' <span style="font-size:.72rem;color:#f0a35e;white-space:nowrap">'+e(s[9])+'*</span>':''}
function logb(s,d){return '<button type="button" data-lg="'+e([s[0],s[1],s[2],s[3],d==null?'':Math.round(d)].join('|'))+'" style="font:600 .62rem IBM Plex Mono,monospace;background:transparent;color:#66d98f;border:1px solid #2f6b3f;border-radius:4px;padding:4px 8px;cursor:pointer;white-space:nowrap">+ Log</button>'}
function chip(attr,val,label){return '<button type="button" '+attr+'="'+e(val)+'" style="font:600 .8rem IBM Plex Mono,monospace;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px;padding:6px 10px;margin:3px 6px 3px 0;cursor:pointer">'+e(label)+'</button>'}
function table(head,rows){return '<div style="overflow-x:auto"><table><thead><tr><th>'+head.join('</th><th>')+'</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>'}
function parseQ(q){q=(q||'').trim();if(!q)return null;var m=q.replace(/,/g,'').match(/^(\d{3,4})(\.\d+)?\s*(k?hz|am|mw)?$/i);if(m)return{f:Math.round(parseFloat(m[1]+(m[2]||'')))};
 var c=q.toUpperCase().replace(/[\s-]+AM$/,'').replace(/[^A-Z0-9]/g,'');if(/^[CKWX][A-Z0-9]{2,6}$/.test(c))return{c:c};return{bad:1}}
function where(){var z=($('amzip').value||'').replace(/\D/g,'');if(z.length===5)return zip(z).then(function(c){if(!c)throw 'ZIP code '+z+' was not found. Try a nearby ZIP code.';return{lat:c[0],lon:c[1],label:'ZIP '+z}});
 if(z.length)return Promise.reject('Enter a 5-digit US ZIP code, or leave the ZIP box empty.');return Promise.resolve(GEO)}
function setURL(){try{var p=new URLSearchParams(),q=$('amq').value.trim(),z=($('amzip').value||'').replace(/\D/g,'');if(q)p.set('q',q);if(z)p.set('zip',z);if(!q)p.set('mi',$('ammi').value);if(night())p.set('time','night');history.replaceState(null,'','?'+p.toString())}catch(x){}}
function nearBtns(f){return '<p style="font-size:.85rem;margin-top:.6rem">'+(f-10>=530?chip('data-f',f-10,(f-10)+' kHz'):'')+(f+10<=1700?chip('data-f',f+10,(f+10)+' kHz'):'')+' <a href="/am/frequency/'+f+'-khz/">Full '+f+' kHz page</a></p>'}
function freqView(f,loc,d){
 if(f%10!==0){var lo=Math.floor(f/10)*10,hi=lo+10;
  if(f>=531&&f<=1602&&(f-531)%9===0){msg('<strong>'+f+' kHz</strong> is a 9 kHz channel used in Europe, Africa, Asia and Oceania, between the US channels '+lo+' and '+hi+' kHz. A signal there is probably trans-Atlantic or trans-Pacific DX. See <a href="/am/transatlantic-dx/">how to hear split-frequency stations</a>.<br>'+chip('data-f',lo,lo+' kHz')+chip('data-f',hi,hi+' kHz'));return}
  msg('US and Canadian AM stations are every 10 kHz. Did you mean:<br>'+chip('data-f',lo,lo+' kHz')+chip('data-f',hi,hi+' kHz'));return}
 if(f<530||f>1700){msg(f>1700&&f<=30000?'That is above the AM band (530 to 1700 kHz). For shortwave, see the <a href="/frequency/">shortwave frequency list</a>.':'The AM band runs from 530 to 1700 kHz. Enter a frequency in that range, like 1010.');return}
 var L=d.filter(function(s){return s[1]===f}),N=night();
 if(!L.length){msg('No US or Canadian AM stations are licensed on <strong>'+f+' kHz</strong>.'+(f===530?' 530 kHz is mostly used by low-power travelers\u2019 information stations.':'')+nearBtns(f));return}
 var h='',extra=LOCAL.indexOf(f)>=0?' '+f+' kHz is one of the six <a href="/am/graveyard-channels/">graveyard channels</a>, shared by many low-power stations.':'';
 if(loc){var rows=L.map(function(s){var dd=mi(loc.lat,loc.lon,s[4],s[5]),p=N?s[7]:s[6];return{s:s,d:dd,p:p,sc:p>0&&!s[9]?p/Math.pow(Math.max(dd,15),2):0}});
  var on=rows.filter(function(x){return x.p>0}).sort(function(a,b){return b.sc-a.sc||a.d-b.d}),off=rows.filter(function(x){return!(x.p>0)}),far=[];
  if(!N){far=on.filter(function(x){return x.d>250});on=on.filter(function(x){return x.d<=250})}
  h='<p style="font-size:.92rem"><strong>'+L.length+' station'+(L.length===1?'':'s')+' on '+f+' kHz</strong>'+(on.length?', ranked by '+(N?'night':'daytime')+' power and distance from '+e(loc.label)+'. The top of the list is most likely what you are hearing. It is an estimate, so confirm with the station ID at the top of the hour.':'.')+extra+'</p>';
  if(!on.length)h+='<p style="font-size:.92rem">'+(N?'None of them is on the air at night.':'None is within daytime range of '+e(loc.label)+' (about 250 miles). Switch to <strong>Night</strong> to see which ones can reach you after dark.')+'</p>';
  if(on.length)h+=table(['Station','City','Distance',(N?'Night':'Day')+' power','Class',''],on.map(function(x,i){return '<tr'+(i<3?' style="background:rgba(255,153,0,.07)"':'')+'><td style="white-space:nowrap"><span style="color:#8a94a6;font-size:.8rem">'+(i+1)+'.</span> <strong>'+e(x.s[0])+'</strong>'+(i===0?'<br><span style="font-size:.66rem;color:#FF9900">most likely</span>':'')+note(x.s)+'</td><td>'+e(x.s[2])+', '+x.s[3]+'</td><td style="white-space:nowrap">'+Math.round(x.d).toLocaleString()+' mi</td><td style="white-space:nowrap">'+kw(x.p)+'</td><td>'+(x.s[8]==='A'?'<a href="/am/clear-channel-stations/">A</a>':e(x.s[8]||'\u2014'))+'</td><td>'+logb(x.s,x.d)+'</td></tr>'}));
  if(far.length)h+='<details style="margin:.4rem 0 .8rem"><summary style="cursor:pointer;font-size:.88rem">'+far.length+' more station'+(far.length===1?'':'s')+' too far away to hear in the daytime (over 250 miles). Usually heard only at night.</summary>'+table(['Call sign','City','Distance','Day power','Night power',''],far.sort(function(a,b){return a.d-b.d}).map(function(x){return '<tr><td><strong>'+e(x.s[0])+'</strong>'+note(x.s)+'</td><td>'+e(x.s[2])+', '+x.s[3]+'</td><td>'+Math.round(x.d).toLocaleString()+' mi</td><td>'+kw(x.s[6])+'</td><td>'+kw(x.s[7])+'</td><td>'+logb(x.s,x.d)+'</td></tr>'}))+'</details>';
  if(off.length)h+='<p style="font-size:.85rem">'+off.length+' daytime-only station'+(off.length===1?' is':'s are')+' off the air on '+f+' kHz at night: '+off.slice(0,12).map(function(x){return e(x.s[0])}).join(', ')+(off.length>12?' and more':'')+'.</p>';
 }else{var S=L.slice().sort(function(a,b){return(b[N?7:6]-a[N?7:6])||(b[7]-a[7])||(a[0]<b[0]?-1:1)});
  h='<p style="font-size:.92rem"><strong>'+L.length+' station'+(L.length===1?'':'s')+' on '+f+' kHz</strong>'+(L.length>1?', strongest first':'')+'. Add your ZIP code or tap <strong>Use my location</strong> to '+(L.length>1?'rank them by what you are most likely hearing':'see how far away it is')+'.'+extra+'</p>';
  h+=table(['Call sign','City','Day','Night','Class',''],S.map(function(s){return '<tr><td><strong>'+e(s[0])+'</strong>'+note(s)+'</td><td>'+e(s[2])+', '+s[3]+'</td><td>'+kw(s[6])+'</td><td>'+kw(s[7])+'</td><td>'+cls(s[8])+'</td><td>'+logb(s,null)+'</td></tr>'}))}
 $('amout').innerHTML=h+nearBtns(f)}
function callView(c,loc,d){var M=d.filter(function(s){return s[0]===c});
 if(!M.length){var P=d.filter(function(s){return s[0].indexOf(c)===0||(c.length>3&&c.indexOf(s[0])===0)}).slice(0,12);
  if(P.length){msg('No exact match for <strong>'+e(c)+'</strong>. Did you mean:<br>'+P.map(function(s){return chip('data-q',s[0],s[0]+' '+s[1])}).join(''));return}
  msg('<strong>'+e(c)+'</strong> is not in the US (FCC) or Canadian (ISED) AM lists. It may be an FM station, a station in Mexico, or a recent call-sign change. Try searching its frequency instead.');return}
 var h='<p style="font-size:.92rem"><strong>'+e(c)+'</strong> is on <strong>'+M.map(function(s){return s[1]+' kHz'}).join(' and ')+'</strong> in '+e(M[0][2])+', '+M[0][3]+'.'+(M[0][9]?' '+e(M[0][9])+'*.':'')+'</p>';
 h+=table(['Frequency','Call sign','City','Day','Night','Class'].concat(loc?['Distance']:[]).concat(['']),M.map(function(s){var dd=loc?mi(loc.lat,loc.lon,s[4],s[5]):null;return '<tr><td><a href="/am/frequency/'+s[1]+'-khz/">'+s[1]+' kHz</a></td><td><strong>'+e(s[0])+'</strong>'+note(s)+'</td><td>'+e(s[2])+', '+s[3]+'</td><td>'+kw(s[6])+'</td><td>'+kw(s[7])+'</td><td>'+cls(s[8])+'</td>'+(loc?'<td>'+Math.round(dd).toLocaleString()+' mi</td>':'')+'<td>'+logb(s,dd)+'</td></tr>'}));
 h+='<p style="font-size:.85rem;margin-top:.6rem">'+chip('data-f',M[0][1],'Everything on '+M[0][1]+' kHz')+'</p>';$('amout').innerHTML=h}
function radius(loc,d){var R=+$('ammi').value,N=night(),out=[];for(var i=0;i<d.length;i++){var s=d[i],p=N?s[7]:s[6];if(!(p>0))continue;var m=mi(loc.lat,loc.lon,s[4],s[5]);if(m<=R)out.push([s,m,p])}
 out.sort(sortBy==='freq'?function(a,b){return a[0][1]-b[0][1]||a[1]-b[1]}:function(a,b){return a[1]-b[1]});
 if(!out.length){msg('No AM stations '+(N?'on the air at night ':'')+'within '+R+' miles of '+e(loc.label)+'. Try a larger distance.');return}
 var n=Math.min(out.length,1500),h='<p style="font-size:.92rem"><strong>'+out.length+' AM station'+(out.length===1?'':'s')+'</strong> within '+R.toLocaleString()+' miles of '+e(loc.label)+(N?' licensed to broadcast at night':' licensed to broadcast in the daytime')+'. Sort by: <a href="#" data-s="dist">distance</a> \u00b7 <a href="#" data-s="freq">frequency</a></p>';
 var rows=[];for(var j=0;j<n;j++){var s=out[j][0];rows.push('<tr><td><a href="/am/frequency/'+s[1]+'-khz/">'+s[1]+' kHz</a></td><td><strong>'+e(s[0])+'</strong>'+note(s)+'</td><td>'+e(s[2])+', '+s[3]+'</td><td>'+Math.round(out[j][1])+' mi</td><td>'+kw(out[j][2])+'</td><td>'+cls(s[8])+'</td><td>'+logb(s,out[j][1])+'</td></tr>')}
 $('amout').innerHTML=h+table(['Frequency','Call sign','City','Distance',(N?'Night':'Day')+' power','Class',''],rows)+(out.length>n?'<p style="font-size:.85rem">Showing the first '+n+'. Choose a smaller distance to see all of them.</p>':'')}
function go(){var P=parseQ($('amq').value);if(P&&P.bad){msg('Enter an AM frequency like <strong>1010</strong>, or a call sign like <strong>KFI</strong>.');return}
 ran=true;msg('Searching\u2026');where().then(function(loc){if(!P&&!loc){msg('Enter a frequency, a call sign or a ZIP code.');return}setURL();
  return data().then(function(d){if(P&&P.f!=null)freqView(P.f,loc,d);else if(P&&P.c)callView(P.c,loc,d);else radius(loc,d);if(innerWidth<700){try{$('amout').scrollIntoView({behavior:'smooth',block:'start'})}catch(x){}}})})
 .catch(function(m){msg(typeof m==='string'?m:'Could not load the station list. Please reload the page and try again.')})}
$('amf').onsubmit=function(){go();return false};
$('ammode').onchange=function(){if(ran)go()};$('ammi').onchange=function(){if(ran&&!$('amq').value.trim())go()};
$('amq').addEventListener('focus',function(){data().catch(function(){})},{once:true});$('amzip').addEventListener('focus',function(){data().catch(function(){})},{once:true});
$('amout').addEventListener('click',function(ev){var t=ev.target.closest('[data-f],[data-q],[data-s]');if(!t)return;ev.preventDefault();
 if(t.hasAttribute('data-s')){sortBy=t.getAttribute('data-s');go();return}$('amq').value=t.getAttribute('data-f')||t.getAttribute('data-q');go()});
$('amloc').onclick=function(){if(!navigator.geolocation){msg('Location is not available in this browser. Enter a ZIP code instead.');return}msg('Finding your location\u2026');
 navigator.geolocation.getCurrentPosition(function(p){GEO={lat:p.coords.latitude,lon:p.coords.longitude,label:'your location'};$('amzip').value='';go()},function(){msg('Could not get your location. Enter a ZIP code instead.')},{timeout:10000})};
var u=new URLSearchParams(location.search);if(u.get('mi'))$('ammi').value=u.get('mi');if(u.get('time')==='night')$('ammode').value='night';
var q0=u.get('q')||u.get('f')||'';if(q0)$('amq').value=q0.slice(0,20);if(u.get('zip'))$('amzip').value=u.get('zip').replace(/\D/g,'').slice(0,5);
if(u.get('lat')&&u.get('lon')&&!isNaN(+u.get('lat'))&&!isNaN(+u.get('lon')))GEO={lat:+u.get('lat'),lon:+u.get('lon'),label:(u.get('label')||'this location').slice(0,60)};
if(q0||u.get('zip')||GEO)go()})();`;
var AMLOG_JS = "<script>(function(){var K='swhq_amlog_v1';"
  + "function get(){try{return JSON.parse(localStorage.getItem(K)||'[]')||[]}catch(x){return[]}}"
  + "function put(a){try{localStorage.setItem(K,JSON.stringify(a));return true}catch(x){return false}}"
  + "function toast(t){var d=document.createElement('div');d.setAttribute('role','status');d.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);background:#12301f;color:#d8ffe4;border:1px solid #2f6b3f;border-radius:6px;padding:10px 14px;font:600 .8rem \"IBM Plex Mono\",monospace;z-index:9999;max-width:92vw';d.innerHTML=t;document.body.appendChild(d);setTimeout(function(){d.remove()},3500)}"
  + "window.amLog={get:get,put:put,add:function(e){var a=get();var now=new Date();e.utc=now.toISOString().slice(0,16).replace('T',' ');a.unshift(e);if(put(a))toast('Logged '+e.call+' ('+e.freq+' kHz). <a href=\"/am/log/\" style=\"color:#ffc46b\">View your log</a>');else toast('Your browser blocked saving. Try a normal (not private) window.')}};"
  + "document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button[data-lg]');if(!b)return;var p=b.getAttribute('data-lg').split('|');window.amLog.add({call:p[0],freq:+p[1],city:p[2],st:p[3],mi:p[4]?+p[4]:null});b.textContent='\\u2713 Logged';b.disabled=true});"
  + "})();</script>" + LOGSYNC_LD;
function amLogBtn(call, freq, city, st, mi) {
  return "<button type=\"button\" data-lg=\"" + esc([call, freq, city, st, mi == null ? "" : Math.round(mi)].join("|")) + "\" style=\"font:600 .62rem 'IBM Plex Mono',monospace;background:transparent;color:#66d98f;border:1px solid #2f6b3f;border-radius:4px;padding:4px 8px;cursor:pointer;white-space:nowrap\">+ Log</button>";
}

// City list for AM city pages (GeoNames via data/am_cities.json); computed once so
// state pages can link to the city pages built later.
var AM_CITY_LIST = (function () {
  if (!AMDB) return [];
  var C = [];
  try { C = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "am_cities.json"), "utf8")).cities || []; } catch (e) { return []; }
  function mi(a, b, c, d) { var R = 3958.8, t = Math.PI / 180, x = (c - a) * t, y = (d - b) * t, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * t) * Math.cos(c * t) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
  return C.filter(function (c) { return AM_ST_NAMES[c[1]]; }).map(function (c) {
    var near = AM_ALL.map(function (r) { return [r, mi(c[2], c[3], r[5], r[6])]; }).filter(function (x) { return x[1] <= 50; });
    return { name: c[0], st: c[1], lat: c[2], lon: c[3], near: near, url: "/am/stations/" + slug(AM_ST_NAMES[c[1]]) + "/" + slug(c[0]) + "/" };
  }).filter(function (c) { return c.near.length >= 3; });
})();
// 4) AM stations near me: ZIP + distance finder (/am/stations/) and state lists
if (AMDB) (function () {
  var S = AMDB.stations;
  // compact client data: [call,freq,city,st,lat,lon,dayKW,nightKW,cls]
  write("am/data/stations.json", JSON.stringify(AM_ALL.map(function (r) { var n = AM_SILENT[r[1] + "|" + r[2]]; return n ? [r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], n] : [r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9]]; })));
  var Z = {};
  try { Z = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "us_zips.json"), "utf8")).zips || {}; } catch (e) { Z = {}; }
  var shards = {};
  Object.keys(Z).forEach(function (z) { var k = z.charAt(0); (shards[k] = shards[k] || {})[z] = Z[z]; });
  Object.keys(shards).forEach(function (k) { write("am/data/zip/" + k + ".json", JSON.stringify(shards[k])); });

  function kwTxt(k) { return k > 0 ? (k >= 1 ? String(+k.toFixed(1)) : String(+k.toFixed(3))) + " kW" : "Off"; }
  var byState = {};
  S.forEach(function (r) { (byState[r[4]] = byState[r[4]] || []).push(r); });
  var states = Object.keys(byState).filter(function (st) { return AM_ST_NAMES[st] && byState[st].length >= 5; })
    .sort(function (a, b) { return AM_ST_NAMES[a] < AM_ST_NAMES[b] ? -1 : 1; });
  var stSlug = {}; states.forEach(function (st) { stSlug[st] = slug(AM_ST_NAMES[st]); });
  var total = S.length, nightOn = S.filter(function (r) { return r[8] > 0; }).length;
  var src = "<p style=\"font-size:.85rem\">Station data: licensed US AM stations from the <a href=\"https://www.fcc.gov/media/radio/am-query\" target=\"_blank\" rel=\"noopener\">FCC AM Query</a>, retrieved " + esc(AMDB.retrieved) + ". Power is the licensed day and night power; many stations also use directional antennas, so coverage is not a simple circle.</p>" + AM_CHG_SRC;

  // Finder page
  var stLinks = "<div class=\"grid\">" + states.map(function (st) { return "<a href=\"/am/stations/" + stSlug[st] + "/\">" + esc(AM_ST_NAMES[st]) + "<span>" + byState[st].length + " AM stations</span></a>"; }).join("") + "</div>";
  var ui = "<form id=\"amf\" style=\"background:#181c22;border:1px solid #3a4252;border-radius:6px;padding:1rem;margin:.6rem 0 1rem\" onsubmit=\"return false\" role=\"search\">"
    + "<label style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;display:flex;flex-direction:column;gap:4px;margin-bottom:.7rem\">Frequency or call sign<input id=\"amq\" type=\"search\" autocomplete=\"off\" autocapitalize=\"characters\" spellcheck=\"false\" enterkeyhint=\"search\" maxlength=\"20\" placeholder=\"1010 or KFI\" style=\"font-size:1rem;padding:10px;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px;font-size:1.15rem;width:100%;max-width:22rem\"></label>"
    + "<div style=\"display:flex;flex-wrap:wrap;gap:.7rem;align-items:flex-end\">"
    + "<label style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;display:flex;flex-direction:column;gap:4px\">ZIP code<input id=\"amzip\" inputmode=\"numeric\" maxlength=\"5\" placeholder=\"85143\" style=\"font-size:1rem;padding:10px;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px;width:8.5rem\"></label>"
    + "<label style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;display:flex;flex-direction:column;gap:4px\">Distance<select id=\"ammi\" style=\"font-size:1rem;padding:10px;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px\"><option value=\"50\">50 miles</option><option value=\"100\" selected>100 miles</option><option value=\"250\">250 miles</option><option value=\"500\">500 miles</option><option value=\"1000\">1,000 miles</option></select></label>"
    + "<label style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;display:flex;flex-direction:column;gap:4px\">Time<select id=\"ammode\" style=\"font-size:1rem;padding:10px;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px\"><option value=\"day\">Daytime</option><option value=\"night\">Night</option></select></label>"
    + "<button id=\"amgo\" type=\"submit\" class=\"cta\" style=\"border:0;cursor:pointer;margin:0\">Search</button>"
    + "<button id=\"amloc\" type=\"button\" class=\"cta o\" style=\"cursor:pointer;margin:0\">Use my location</button></div>"
    + "<p style=\"font-size:.78rem;margin:.7rem 0 0;color:#b4c0d0\">Type a <strong>frequency</strong> to see every station on it (add your ZIP to rank what you are most likely hearing), a <strong>call sign</strong> to look up a station, or just a <strong>ZIP code</strong> to list the stations near you.</p></form>"
    + "<div id=\"amout\" aria-live=\"polite\"><p style=\"font-size:.9rem\">Try <a href=\"?q=1010\">1010</a>, <a href=\"?q=KFI\">KFI</a> or your ZIP code." + (AMCA ? " US stations from the FCC and " + AMCA.stations.length + " Canadian stations from ISED Canada are included." : "") + "</p></div>";
  var js = "<script>" + AM_FINDER_JS + "</script>";
  var fF = [
    ["How do I find out what AM station is on a frequency?", "Type the frequency (for example 1010) in the search box above. You get every US and Canadian station licensed on that channel. Add your ZIP code, or tap Use my location, and the list is ranked by power and distance so the station you are most likely hearing is at the top."],
    ["How do I find AM radio stations near me?", "Enter your ZIP code above and choose a distance. The finder lists every licensed US AM station within that distance from FCC data, with its frequency, city, distance and power. Switch to Night to see the stations licensed to broadcast after dark."],
    ["How many AM radio stations are there in the US?", "The FCC data used here lists " + total.toLocaleString("en-US") + " licensed AM stations in the US and its territories. " + nightOn.toLocaleString("en-US") + " of them are licensed to broadcast at night; the rest are daytime-only."],
    ["Why do AM stations change power at night?", "After dark, AM signals travel much farther by skywave and would interfere with stations on the same frequency in other cities. To prevent this, many stations must lower their power, switch to a directional antenna, or sign off at sunset."],
    ["How far away can I hear AM stations?", "In the daytime, usually up to about 100 miles, depending on power. At night, strong stations can be heard 500 to 1,000 miles or more. Use the Night setting with a larger distance to see what might reach you after dark."]
  ];
  var fb = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> Search by <strong>frequency</strong>, <strong>call sign</strong> or <strong>ZIP code</strong>. Type 1010 to see every station on 1010 kHz (add your ZIP to rank the one you are most likely hearing), KFI to look up a station, or your ZIP code to list every AM station near you with its frequency, distance and licensed power. Choose Night to see the stations on the air after dark.</p>"
    + ui + js + AMLOG_JS
    + gearBox("Radios for AM DXing", "Each of these covers the full AM band. For distant stations at night, add an <a href=\"/am/loop-antennas/\">indoor loop antenna</a>.", 0, true)
    + "<h2>Daytime vs night AM reception</h2><p>In daytime, AM signals travel along the ground (ground wave), so you mostly hear stations within about 100 miles. After sunset, signals bounce off the ionosphere (skywave) and can travel hundreds of miles, but many stations lower their power or go off the air at night to protect other stations. The Night setting uses each station's licensed night power and leaves out daytime-only stations. Distance alone does not guarantee you will hear a station: power, antenna pattern, conditions and other stations on the same frequency all matter. For tips, see the <a href=\"/am-radio-dx-guide/\">AM DX guide</a>.</p>"
    + "<h2>AM radio stations by city</h2><p>Every station within 50 miles of " + AM_CITY_LIST.length + " major US cities: <a href=\"/am/stations/cities/\">browse AM stations by city</a>. Heard something and not sure who it is? Look up the <a href=\"/am/frequency/\">frequency</a>.</p>"
    + (AMCA ? "<h2>AM radio stations in Canada</h2><p>Near the border? The finder includes " + AMCA.stations.length + " Canadian AM stations. See the full <a href=\"/am/canada/\">list of AM stations in Canada</a> by province.</p>" : "")
    + "<h2>AM radio stations by state</h2>" + stLinks + src + CA_SRC
    + seoFaqHtml(fF) + seoFaqLd(fF) + AM_TAGS;
  write("am/stations/index.html", shell({
    title: "AM Radio Stations Near Me: Search by ZIP Code and Distance",
    desc: "Find AM radio stations near you: search " + total.toLocaleString("en-US") + " US AM stations by ZIP code and distance, day or night, with frequency, city and power from FCC data.",
    canonical: "/am/stations/", kicker: "AM DXing · Station Finder",
    h1: "AM Radio Stations <span style=\"color:#c0392b\">Near Me</span>", bodyHtml: fb,
    breadcrumbs: amCrumbs("AM Stations Near Me", "/am/stations/")
  }));
  urls.push("/am/stations/");

  // State pages
  states.forEach(function (st) {
    var nm = AM_ST_NAMES[st], L = byState[st].slice().sort(function (a, b) { return a[2] - b[2] || (a[1] < b[1] ? -1 : 1); });
    var night = L.filter(function (r) { return r[8] > 0; }).length, dayOnly = L.length - night;
    var big = L.filter(function (r) { return Math.max(r[7], r[8]) >= 50; });
    var cityN = {}; L.forEach(function (r) { cityN[r[3]] = (cityN[r[3]] || 0) + 1; });
    var topCities = Object.keys(cityN).sort(function (a, b) { return cityN[b] - cityN[a] || (a < b ? -1 : 1); }).slice(0, 5);
    var bigTxt = big.length ? big.slice(0, 8).map(function (r) { return r[1] + " (" + r[2] + " kHz, " + r[3] + ")"; }).join(", ") + (big.length > 8 ? " and " + (big.length - 8) + " more" : "") : "";
    var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + esc(nm) + " has " + L.length + " licensed AM radio stations in FCC data. " + night + " are licensed to broadcast at night" + (dayOnly ? " and " + dayOnly + " are daytime-only" : "") + "." + (big.length ? " The most powerful, at 50,000 watts, " + (big.length === 1 ? "is " : "are ") + esc(bigTxt) + "." : "") + " The cities with the most AM stations are " + esc(topCities.join(", ")) + ".</p>"
      + "<p>To find the AM stations closest to you, including stations in neighboring states, search by ZIP code in the <a href=\"/am/stations/\">AM station finder</a>." + (LISTEN_GUIDE_BY_ST[st] ? " For when to listen and what else you can hear from " + esc(nm) + ", see the <a href=\"" + LISTEN_GUIDE_BY_ST[st].url + "\">" + esc(LISTEN_GUIDE_BY_ST[st].name) + " listening guide</a>." : "") + "</p>"
      + (function () { var cs = AM_CITY_LIST.filter(function (c) { return c.st === st; }); return cs.length ? "<h2>AM stations by city in " + esc(nm) + "</h2><div class=\"tags\">" + cs.map(function (c) { return "<a href=\"" + c.url + "\">" + esc(c.name) + " (" + c.near.length + ")</a>"; }).join("") + "</div>" : ""; })()
      + "<h2>All AM stations in " + esc(nm) + "</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th><th>Day power</th><th>Night power</th><th>Class</th></tr></thead><tbody>"
      + L.map(function (r) { return "<tr><td><a href=\"/am/frequency/" + r[2] + "-khz/\">" + r[2] + " kHz</a></td><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + esc(r[3]) + "</td><td>" + kwTxt(r[7]) + "</td><td>" + kwTxt(r[8]) + "</td><td>" + (r[9] === "A" ? "<a href=\"/am/clear-channel-stations/\">A</a>" : esc(r[9])) + "</td></tr>"; }).join("")
      + "</tbody></table></div><p style=\"font-size:.85rem\">“Off” means the station is not licensed to broadcast at that time. Class A stations are clear-channel stations; Class B are regional, Class C local and Class D mostly daytime or low-power at night.</p>" + gearBox("Hear distant AM stations at night", "Each of these covers the full AM band. For distant stations at night, add an <a href=\"/am/loop-antennas/\">indoor loop antenna</a>.", 0, true) + src;
    var f = [
      ["How many AM radio stations are in " + nm + "?", nm + " has " + L.length + " licensed AM stations in FCC data: " + night + " licensed to broadcast at night" + (dayOnly ? " and " + dayOnly + " daytime-only" : "") + "."],
      ["What are the most powerful AM stations in " + nm + "?", big.length ? "The 50,000-watt AM stations in " + nm + " are " + bigTxt + "." : "No AM station in " + nm + " runs 50,000 watts. The full list above shows each station's day and night power."],
      ["Which AM stations in " + nm + " are on at night?", night + " of " + nm + "'s AM stations are licensed to broadcast at night; the Night power column above shows their power. Daytime-only stations show “Off” at night."]
    ];
    b += hearBetter("am", "Want to hear more of these stations? What actually helps") + seoFaqHtml(f) + seoFaqLd(f)
      + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/am/stations/\">AM Stations Near Me</a><a href=\"/am/clear-channel-stations/\">Clear-Channel Stations</a><a href=\"/am/\">AM DXing Hub</a><a href=\"/am-radio-dx-guide/\">AM DX Guide</a><a href=\"/am/loop-antennas/\">Loop Antennas</a></div>";
    write("am/stations/" + stSlug[st] + "/index.html", shell({
      title: "AM Radio Stations in " + nm + ": Full List (" + L.length + " Stations)",
      desc: "All " + L.length + " AM radio stations in " + nm + " by frequency, with city, day and night power and station class, from FCC data. Find the AM stations near you.",
      canonical: "/am/stations/" + stSlug[st] + "/", kicker: "AM Stations · " + nm,
      h1: "AM Radio Stations <span style=\"color:#c0392b\">in " + esc(nm) + "</span>", bodyHtml: b,
      breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["AM Stations", "/am/stations/"], [nm, "/am/stations/" + stSlug[st] + "/"]]
    }));
    urls.push("/am/stations/" + stSlug[st] + "/");
  });
  console.log("AM finder: " + total + " stations, " + Object.keys(Z).length + " ZIPs, " + states.length + " state pages");
})();

// Sunrise/sunset (Almanac for Computers algorithm, zenith 90.833). Returns UT hours
// [rise, set] for a calendar date, or null for polar day/night. Shared by build and browser.
var SUN_SRC = "function(lat,lon,y,mo,d){var R=Math.PI/180,N=Math.round((Date.UTC(y,mo,d)-Date.UTC(y,0,0))/864e5),lh=lon/15;"
  + "function c(rise){var t=N+((rise?6:18)-lh)/24,M=0.9856*t-3.289,L=M+1.916*Math.sin(M*R)+0.020*Math.sin(2*M*R)+282.634;L=(L%360+360)%360;"
  + "var RA=Math.atan(0.91764*Math.tan(L*R))/R;RA=(RA%360+360)%360;RA=(RA+Math.floor(L/90)*90-Math.floor(RA/90)*90)/15;"
  + "var sd=0.39782*Math.sin(L*R),cd=Math.cos(Math.asin(sd)),ch=(Math.cos(90.833*R)-sd*Math.sin(lat*R))/(cd*Math.cos(lat*R));if(ch>1||ch<-1)return null;"
  + "var H=(rise?360-Math.acos(ch)/R:Math.acos(ch)/R)/15,T=H+RA-0.06571*t-6.622;return((T-lh)%24+24)%24}"
  + "var a=c(1),b=c(0);return a==null||b==null?null:[a,b]}";
var sunT = new Function("return " + SUN_SRC)();
function utcHM(h) { var m = Math.round(h * 60) % 1440; return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + (m % 60)).slice(-2); }
var AM_SUN_JS = "<script>(function(){var S=" + SUN_SRC + ",el=document.getElementById('amsun');if(!el)return;var la=+el.getAttribute('data-lat'),lo=+el.getAttribute('data-lon'),o=document.getElementById('amsunout');"
  + "function at(dt,h){return new Date(Date.UTC(dt.getFullYear(),dt.getMonth(),dt.getDate())+h*36e5)}"
  + "function f(t){return t.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}function u(t){return('0'+t.getUTCHours()).slice(-2)+':'+('0'+t.getUTCMinutes()).slice(-2)+' UTC'}"
  + "var now=new Date(),tm=new Date(now.getTime()+864e5),a=S(la,lo,now.getFullYear(),now.getMonth(),now.getDate()),b=S(la,lo,tm.getFullYear(),tm.getMonth(),tm.getDate());"
  + "if(!a||!b){o.innerHTML='<p>The sun does not rise or set here today, so there is no normal sunset transition.</p>';return}"
  + "var rise=at(now,a[0]),set=at(now,a[1]);if(set<rise)set=new Date(set.getTime()+864e5);var nr=at(tm,b[0]);if(nr<set)nr=new Date(nr.getTime()+864e5);"
  + "var m=6e4,tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone}catch(x){}"
  + "o.innerHTML='<ul style=\"margin:.4rem 0 .3rem 1.1rem\"><li><strong>Sunset:</strong> '+f(set)+' ('+u(set)+')</li>'"
  + "+'<li><strong>Sunset transition:</strong> '+f(new Date(set-30*m))+' to '+f(new Date(set.getTime()+30*m))+'. Daytime-only stations leave the air and others switch to night power.</li>'"
  + "+'<li><strong>Best for distant stations:</strong> about '+f(new Date(set.getTime()+60*m))+' until '+f(new Date(nr-60*m))+'.</li>'"
  + "+'<li><strong>Next sunrise:</strong> '+f(nr)+' ('+u(nr)+'). In the hour before, stations to the west are still in darkness.</li></ul>'"
  + "+'<p style=\"font-size:.78rem;margin:0\">Times shown in your device time zone'+(tz?' ('+tz.replace(/</g,'')+')':'')+'. Calculated for the city center; accurate to within a few minutes.</p>'"
  + "})();</script>";

// 5) AM frequency pages, city pages and logbook (Dec 2026)
if (AMDB) (function () {
  var S = AMDB.stations; // [fac,call,freq,city,st,lat,lon,day,night,cls,nce]
  function kwT(k) { return k > 0 ? (k >= 1 ? String(+k.toFixed(1)) : String(+k.toFixed(3))) + " kW" : "Off"; }
  function miles(a, b, c, d) { var R = 3958.8, t = Math.PI / 180, x = (c - a) * t, y = (d - b) * t, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * t) * Math.cos(c * t) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * R * Math.asin(Math.min(1, Math.sqrt(h))); }
  function stSl(st) { return slug(AM_ST_NAMES[st] || st); }
  var LOCAL_CH = [1230, 1240, 1340, 1400, 1450, 1490];
  var stCnt = {}; S.forEach(function (r) { stCnt[r[4]] = (stCnt[r[4]] || 0) + 1; });
  function stLink(r) { var t = esc(r[3]) + ", " + r[4]; return AM_ST_NAMES[r[4]] && stCnt[r[4]] >= 5 ? "<a href=\"/am/stations/" + stSl(r[4]) + "/\">" + t + "</a>" : t; }
  var src = "<p style=\"font-size:.85rem\">Station data: licensed US AM stations from the <a href=\"https://www.fcc.gov/media/radio/am-query\" target=\"_blank\" rel=\"noopener\">FCC AM Query</a>, retrieved " + esc(AMDB.retrieved) + ". Power is licensed day and night power; many stations use directional antennas, so coverage is not a simple circle.</p>" + AM_CHG_SRC;
  var amTags = "<h2>Browse More</h2><div class=\"tags\"><a href=\"/am/stations/\">AM Stations Near Me</a><a href=\"/am/frequency/\">AM Frequencies</a><a href=\"/am/stations/cities/\">AM Stations by City</a><a href=\"/am/log/\">My AM Log</a><a href=\"/am-radio-dx-guide/\">What Is AM Radio DXing?</a><a href=\"/am/clear-channel-stations/\">Clear-Channel Stations</a><a href=\"/am/best-radio-for-am-dx/\">Best AM DX Radios</a></div>";

  // ── Frequency pages ──
  var byF = {}, byFca = {};
  S.forEach(function (r) { (byF[r[2]] = byF[r[2]] || []).push(r); });
  if (AMCA) AMCA.stations.forEach(function (r) { (byFca[r[2]] = byFca[r[2]] || []).push(r); });
  var freqs = Object.keys(byF).map(Number).sort(function (a, b) { return a - b; });
  var guessJs = "<script>(function(){var F=+document.getElementById('amg').getAttribute('data-f'),D=null;"
    + "function $(i){return document.getElementById(i)}function e(s){return String(s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]})}"
    + "function mi(a,b,c,d){var R=3958.8,t=Math.PI/180,x=(c-a)*t,y=(d-b)*t,h=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*t)*Math.cos(c*t)*Math.sin(y/2)*Math.sin(y/2);return 2*R*Math.asin(Math.min(1,Math.sqrt(h)))}"
    + "function msg(t){$('amgout').innerHTML='<p style=\"font-size:.9rem\">'+t+'</p>'}"
    + "function run(z){if(!/^\\d{5}$/.test(z)){msg('Enter a 5-digit US ZIP code.');return}msg('Looking up\\u2026');"
    + "Promise.all([D?Promise.resolve(D):fetch('/am/data/stations.json').then(function(r){return r.json()}),fetch('/am/data/zip/'+z.charAt(0)+'.json').then(function(r){return r.json()})]).then(function(x){D=x[0];var c=x[1][z];if(!c){msg('ZIP code '+z+' was not found.');return}"
    + "var night=$('amgt').value==='night',L=[];for(var i=0;i<D.length;i++){var s=D[i];if(s[1]!==F)continue;var p=night?s[7]:s[6];if(!(p>0))continue;var m=Math.max(mi(c[0],c[1],s[4],s[5]),5);L.push([s,m,p,p/(m*m)])}"
    + "L.sort(function(a,b){return b[3]-a[3]});if(!L.length){msg('No stations on '+F+' kHz are licensed to broadcast '+(night?'at night':'in the daytime')+'.');return}"
    + "var h='<p style=\"font-size:.9rem\">Most likely first, ranked by licensed '+(night?'night':'day')+' power and distance from ZIP '+e(z)+'. This is a rough guess: antenna patterns and conditions change everything, so confirm with the station ID at the top of the hour.</p><div style=\"overflow-x:auto\"><table><thead><tr><th>#</th><th>Call sign</th><th>City</th><th>Distance</th><th>Power</th><th></th></tr></thead><tbody>';"
    + "for(var j=0;j<Math.min(L.length,10);j++){var s=L[j][0];h+='<tr><td>'+(j+1)+'</td><td><strong>'+e(s[0])+'</strong>'+(s[9]?' <span style=\"font-size:.72rem;color:#f0a35e\">'+e(s[9])+'*</span>':'')+'</td><td>'+e(s[2])+', '+s[3]+'</td><td>'+Math.round(L[j][1])+' mi</td><td>'+(L[j][2]>=1?+L[j][2].toFixed(1):+L[j][2].toFixed(3))+' kW</td><td><button type=\"button\" data-lg=\"'+e([s[0],s[1],s[2],s[3],Math.round(L[j][1])].join('|'))+'\" style=\"font:600 .62rem IBM Plex Mono,monospace;background:transparent;color:#66d98f;border:1px solid #2f6b3f;border-radius:4px;padding:4px 8px;cursor:pointer\">+ Log</button></td></tr>'}"
    + "$('amgout').innerHTML=h+'</tbody></table></div>'}).catch(function(){msg('Could not load station data. Please try again.')})}"
    + "$('amgf').onsubmit=function(){run(($('amgz').value||'').replace(/\\D/g,''));return false};"
    + "try{var z=localStorage.getItem('swhq_amzip');if(z)$('amgz').value=z}catch(x){}"
    + "$('amgz').addEventListener('change',function(){try{localStorage.setItem('swhq_amzip',this.value)}catch(x){}});"
    + "})();</script>";
  freqs.forEach(function (f) {
    var L = byF[f].slice().sort(function (a, b) { return (a[4] < b[4] ? -1 : a[4] > b[4] ? 1 : 0) || (a[3] < b[3] ? -1 : 1); });
    var night = L.filter(function (r) { return r[8] > 0; }), A = L.filter(function (r) { return r[9] === "A"; });
    var big = L.filter(function (r) { return r[8] >= 10; }).sort(function (a, b) { return b[8] - a[8]; });
    var qa = L.length + " licensed US AM station" + (L.length === 1 ? "" : "s") + " broadcast on " + f + " kHz (" + f + " AM). " + night.length + " " + (night.length === 1 ? "is" : "are") + " licensed to broadcast at night.";
    var CAf = (byFca[f] || []).slice().sort(function (a, b) { return b[8] - a[8]; });
    if (A.length) qa += " " + f + " AM is a clear channel, home to " + A.map(function (r) { return r[1] + " in " + r[3] + ", " + r[4]; }).join(" and ") + ".";
    else if (big.length) qa += " The strongest at night: " + big.slice(0, 3).map(function (r) { return r[1] + " (" + r[3] + ", " + r[4] + ", " + kwT(r[8]) + ")"; }).join(", ") + ".";
    if (CAf.length) qa += " In Canada, " + CAf.slice(0, 2).map(function (r) { return r[1] + " (" + r[3] + ", " + r[4] + ")"; }).join(" and ") + (CAf.length > 2 ? " and " + (CAf.length - 2) + " more" : "") + (CAf.length === 1 ? " is" : " are") + " also on " + f + " kHz.";
    var note = "";
    if (LOCAL_CH.indexOf(f) >= 0) note = "<p>" + f + " kHz is one of the US local (Class C) channels, shared by many low-power stations across the country. At night they pile up into a jumble, which makes this channel a classic test for nulling with a loop antenna and catching station IDs. See <a href=\"/am/graveyard-channels/\">DXing the graveyard channels</a>.</p>";
    else if (f >= 1610) note = "<p>" + f + " kHz is in the expanded AM band (1610\u20131700 kHz), opened in the 1990s with fewer stations per channel, so distant stations can be easier to hear here.</p>";
    var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + esc(qa) + "</p>"
      + "<div id=\"amg\" data-f=\"" + f + "\" style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px;padding:.9rem 1rem;margin:.6rem 0 1rem\"><strong>What station am I hearing on " + f + " AM?</strong><p style=\"font-size:.88rem;margin:.3rem 0 .6rem\">Enter your ZIP code to rank the stations on " + f + " kHz you are most likely hearing.</p>"
      + "<form id=\"amgf\" style=\"display:flex;flex-wrap:wrap;gap:.5rem\"><input id=\"amgz\" inputmode=\"numeric\" maxlength=\"5\" placeholder=\"ZIP code\" aria-label=\"ZIP code\" style=\"font-size:1rem;padding:9px;width:8rem;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px\"><select id=\"amgt\" aria-label=\"Time of day\" style=\"font-size:1rem;padding:9px;background:#111418;color:#ece6dc;border:1px solid #3a4252;border-radius:4px\"><option value=\"night\">Night</option><option value=\"day\">Daytime</option></select><button class=\"cta\" type=\"submit\" style=\"border:0;cursor:pointer;margin:0\">Find likely stations</button></form><div id=\"amgout\"></div></div>"
      + note
      + "<h2>All stations on " + f + " kHz</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Call sign</th><th>City</th><th>Day</th><th>Night</th><th>Class</th></tr></thead><tbody>"
      + L.map(function (r) { return "<tr><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + stLink(r) + "</td><td>" + kwT(r[7]) + "</td><td>" + kwT(r[8]) + "</td><td>" + (r[9] === "A" ? "<a href=\"/am/clear-channel-stations/\">A</a>" : esc(r[9])) + "</td></tr>"; }).join("")
      + "</tbody></table></div>" + hearBetter("am", "Hearing a jumble on " + f + " kHz? What actually helps")
      + (CAf.length ? "<h2>Canadian stations on " + f + " kHz</h2><p>" + CAf.length + " Canadian AM station" + (CAf.length === 1 ? " is" : "s are") + " listed as operational on this channel. They are included in the ZIP tool above.</p><div style=\"overflow-x:auto\"><table><thead><tr><th>Call sign</th><th>City</th><th>Day</th><th>Night</th><th>Class</th></tr></thead><tbody>"
        + CAf.map(function (r) { return "<tr><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + esc(r[3]) + ", " + r[4] + "</td><td>" + kwT(r[7]) + "</td><td>" + kwT(r[8]) + "</td><td>" + (r[9] ? esc(r[9]) : "\u2014") + "</td></tr>"; }).join("") + "</tbody></table></div>" : "")
      + "<p style=\"font-size:.85rem\">Nearby channels: " + (freqs.indexOf(f) > 0 ? "<a href=\"/am/frequency/" + freqs[freqs.indexOf(f) - 1] + "-khz/\">\u2190 " + freqs[freqs.indexOf(f) - 1] + " kHz</a>" : "") + (freqs.indexOf(f) < freqs.length - 1 ? " \u00b7 <a href=\"/am/frequency/" + freqs[freqs.indexOf(f) + 1] + "-khz/\">" + freqs[freqs.indexOf(f) + 1] + " kHz \u2192</a>" : "") + " \u00b7 <a href=\"/am/frequency/\">All AM frequencies</a></p>" + src + (CAf.length ? CA_SRC : "");
    var fq = [
      ["What station is " + f + " AM?", qa],
      ["How do I know which " + f + " AM station I'm hearing?", "Listen at the top of the hour, when US stations must give their call sign. Use the tool on this page to rank the " + f + " kHz stations by power and distance from your ZIP code, and turn your radio or loop antenna: the direction of the strongest signal points to the station."]
    ];
    b += seoFaqHtml(fq) + seoFaqLd(fq) + gearBox("Radios for AM DXing", "Each of these covers the full AM band. For distant stations at night, add an <a href=\"/am/loop-antennas/\">indoor loop antenna</a>.", 0, true) + amTags + guessJs + AMLOG_JS;
    write("am/frequency/" + f + "-khz/index.html", shell({
      title: f + " AM Radio Stations: Who's on " + f + " kHz?",
      desc: "Every US AM station on " + f + " kHz (" + L.length + "), with city and day and night power from FCC data, plus a ZIP tool to work out which " + f + " AM station you're hearing.",
      canonical: "/am/frequency/" + f + "-khz/", kicker: "AM Frequency \u00b7 " + f + " kHz",
      h1: f + " <span style=\"color:#c0392b\">AM</span>", bodyHtml: b,
      breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["AM Frequencies", "/am/frequency/"], [f + " kHz", "/am/frequency/" + f + "-khz/"]]
    }));
    urls.push("/am/frequency/" + f + "-khz/");
  });
  // frequency index
  var fi = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> US AM radio uses " + freqs.length + " frequencies from " + freqs[0] + " to " + freqs[freqs.length - 1] + " kHz, 10 kHz apart. Pick a frequency to see every station on it and work out which one you're hearing, or search below.</p>" + AM_QUICK_FORM + "<div class=\"grid\">"
    + freqs.map(function (f) { var A = byF[f].filter(function (r) { return r[9] === "A"; }); return "<a href=\"/am/frequency/" + f + "-khz/\"><strong>" + f + " kHz</strong><span>" + byF[f].length + " station" + (byF[f].length === 1 ? "" : "s") + (A.length ? " \u00b7 clear channel" : "") + "</span></a>"; }).join("") + "</div>" + src + amTags;
  write("am/frequency/index.html", shell({
    title: "AM Radio Frequencies: Every US AM Channel and Its Stations",
    desc: "Every US AM radio frequency from " + freqs[0] + " to " + freqs[freqs.length - 1] + " kHz, with the stations on each channel from FCC data and a tool to identify what you're hearing.",
    canonical: "/am/frequency/", kicker: "AM DXing \u00b7 Frequencies", h1: "AM Radio <span style=\"color:#c0392b\">Frequencies</span>", bodyHtml: fi,
    breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["AM Frequencies", "/am/frequency/"]]
  }));
  urls.push("/am/frequency/");

  // ── City pages ──
  var cityPages = [];
  AM_CITY_LIST.forEach(function (c) {
    var name = c.name, st = c.st, lat = c.lat, lon = c.lon, url = c.url;
    var near = c.near.slice().sort(function (a, b) { return a[0][2] - b[0][2] || a[1] - b[1]; });
    var nightN = near.filter(function (x) { return x[0][8] > 0; }).length;
    var strongest = near.filter(function (x) { return x[0][8] > 0; }).sort(function (a, b) { return b[0][8] - a[0][8]; }).slice(0, 3);
    var dx = AM_ALL.filter(function (r) { return r[9] === "A" && r[8] > 0; }).map(function (r) { return [r, miles(lat, lon, r[5], r[6])]; }).filter(function (x) { return x[1] > 150 && x[1] <= 1200; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, 10);
    var nm = name + ", " + st;
    var dayOnlyN = near.filter(function (x) { return !(x[0][8] > 0); }).length;
    var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var monRows = MON.map(function (m, i) { var s = sunT(lat, lon, 2027, i, 15); return [m, s ? utcHM(s[1]) : "none", s ? utcHM(s[0]) : "none"]; });
    var sunBox = "<div id=\"amsun\" data-lat=\"" + lat + "\" data-lon=\"" + lon + "\" style=\"background:#181c22;border:1px solid #3a4252;border-left:4px solid #FF9900;border-radius:6px;padding:.9rem 1rem;margin:.6rem 0 1rem\"><strong>Tonight's AM DX window in " + esc(name) + "</strong><div id=\"amsunout\"><p style=\"font-size:.88rem\">Today's sunset and sunrise times for " + esc(nm) + " appear here when JavaScript is on. Monthly times in UTC are in the table below.</p></div></div>"
      + "<h2>Sunset and sunrise in " + esc(nm) + " (UTC)</h2><p>AM reception changes most around sunset and sunrise. " + (dayOnlyN ? dayOnlyN + " of the " + near.length + " stations within 50 miles are daytime-only and leave the air around local sunset, which opens their frequencies for distant stations. " : "") + "Times below are for the 15th of each month, in UTC (the time DXers log in). <a href=\"/am/why-am-stations-change-at-night/\">Why AM changes at night</a>.</p>"
      + "<div style=\"overflow-x:auto\"><table><thead><tr><th>Month</th><th>Sunset (UTC)</th><th>Sunrise (UTC)</th></tr></thead><tbody>"
      + monRows.map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td><td>" + r[2] + "</td></tr>"; }).join("") + "</tbody></table></div>";
    var hasCA = near.some(function (x) { return CA_PROV[x[0][4]]; });
    var qa = near.length + " licensed AM radio stations are within 50 miles of " + nm + (hasCA ? " in FCC and ISED (Canada) data; " : " in FCC data; ") + nightN + " are licensed to broadcast at night." + (strongest.length ? " The strongest at night: " + strongest.map(function (x) { return x[0][1] + " " + x[0][2] + " (" + kwT(x[0][8]) + ")"; }).join(", ") + "." : "");
    var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + esc(qa) + "</p>"
      + "<p>Want the list from your exact location? <a href=\"/am/stations/?lat=" + lat + "&lon=" + lon + "&label=" + encodeURIComponent(nm) + "&mi=100\">Search around " + esc(nm) + "</a> or by ZIP code in the <a href=\"/am/stations/\">AM station finder</a>.</p>"
      + sunBox + AM_SUN_JS
      + "<h2>AM stations within 50 miles of " + esc(nm) + "</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th><th>Distance</th><th>Day</th><th>Night</th></tr></thead><tbody>"
      + near.map(function (x) { var r = x[0]; return "<tr><td><a href=\"/am/frequency/" + r[2] + "-khz/\">" + r[2] + " kHz</a></td><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + esc(r[3]) + ", " + r[4] + "</td><td>" + Math.round(x[1]) + " mi</td><td>" + kwT(r[7]) + "</td><td>" + kwT(r[8]) + "</td></tr>"; }).join("")
      + "</tbody></table></div>"
      + (dx.length ? "<h2>Distant clear-channel stations to try at night</h2><p>After dark, these clear-channel (Class A) stations, the most protected AM signals, can often be heard from " + esc(name) + ". Try them on a radio with a good ferrite antenna or an <a href=\"/am/loop-antennas/\">indoor loop</a>.</p><div style=\"overflow-x:auto\"><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th><th>Distance</th></tr></thead><tbody>"
        + dx.map(function (x) { var r = x[0]; return "<tr><td><a href=\"/am/frequency/" + r[2] + "-khz/\">" + r[2] + " kHz</a></td><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + esc(r[3]) + ", " + r[4] + "</td><td>" + Math.round(x[1]) + " mi</td></tr>"; }).join("") + "</tbody></table></div>" : "")
      + gearBox("Radios for AM listening", "Each of these covers the full AM band. For distant stations at night, add an <a href=\"/am/loop-antennas/\">indoor loop antenna</a>.", 0, true)
      + src + (hasCA || dx.some(function (x) { return CA_PROV[x[0][4]]; }) ? CA_SRC : "") + "<p style=\"font-size:.75rem\">City location: GeoNames (CC BY 4.0). Distances are measured from the city center.</p>";
    var fq = [
      ["What AM radio stations are in " + nm + "?", qa],
      ["What AM stations can I hear at night in " + nm + "?", "Local stations licensed for night power, plus distant clear-channel stations" + (dx.length ? " such as " + dx.slice(0, 3).map(function (x) { return x[0][1] + " (" + x[0][2] + " kHz, " + x[0][3] + ")"; }).join(", ") : "") + ". Reception depends on conditions, your radio and antenna."],
      ["When is the best time to hear distant AM stations in " + nm + "?", "From about an hour after sunset until about an hour before sunrise. In " + name + ", sunset is around " + monRows[11][1] + " UTC in mid-December and " + monRows[5][1] + " UTC in mid-June. The half hour around sunset and sunrise is also good, as stations switch between day and night power."]
    ];
    b += seoFaqHtml(fq) + seoFaqLd(fq) + amTags;
    write(url.slice(1) + "index.html", shell({
      title: "AM Radio Stations in " + nm + ": " + near.length + " Within 50 Miles",
      desc: "All " + near.length + " AM radio stations within 50 miles of " + nm + ": frequency, distance and day and night power from FCC data, plus distant stations to hear at night.",
      canonical: url, kicker: "AM Stations \u00b7 " + nm,
      h1: "AM Radio Stations <span style=\"color:#c0392b\">in " + esc(nm) + "</span>", bodyHtml: b,
      breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["AM Stations", "/am/stations/"], [AM_ST_NAMES[st], "/am/stations/" + stSl(st) + "/"], [name, url]]
    }));
    urls.push(url);
    cityPages.push([nm, url, near.length]);
  });
  var ci = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> Pick a city to see every AM station within 50 miles, with frequency and day and night power from FCC data. For any other location, use the <a href=\"/am/stations/\">AM station finder by ZIP code</a>.</p><div class=\"grid\">"
    + cityPages.slice().sort(function (a, b) { return a[0] < b[0] ? -1 : 1; }).map(function (c) { return "<a href=\"" + c[1] + "\"><strong>" + esc(c[0]) + "</strong><span>" + c[2] + " AM stations within 50 mi</span></a>"; }).join("") + "</div>" + src + amTags;
  write("am/stations/cities/index.html", shell({
    title: "AM Radio Stations by City: " + cityPages.length + " US Cities",
    desc: "AM radio stations near " + cityPages.length + " major US cities: every station within 50 miles with frequency, distance and day and night power from FCC data.",
    canonical: "/am/stations/cities/", kicker: "AM Stations \u00b7 Cities", h1: "AM Radio Stations <span style=\"color:#c0392b\">by City</span>", bodyHtml: ci,
    breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["AM Stations", "/am/stations/"], ["Cities", "/am/stations/cities/"]]
  }));
  urls.push("/am/stations/cities/");

  // ── Logbook ──
  var stList = Object.keys(AM_ST_NAMES).filter(function (s) { return s.length === 2 && !/^(PR|VI|GU|MP|AS)$/.test(s); });
  var lb = "<p style=\"" + AM_QA + "\"><strong>Your AM DX log:</strong> tap <strong>+ Log</strong> next to any station in the <a href=\"/am/stations/\">AM station finder</a> or on an <a href=\"/am/frequency/\">AM frequency page</a>, and it lands here with the date and distance. Save it online below and you can open it on any device.</p><div id=\"logsync\"></div><script src=\"/logsync.js?v=" + LOGSYNC_V + "\" defer></script>"
    + "<div id=\"lgstats\" class=\"grid\"></div><p style=\"font-size:.9rem\">Want to compare your catches with other DXers? Clubs like the <a href=\"https://www.ircaonline.org\" target=\"_blank\" rel=\"noopener\">International Radio Club of America (IRCA)</a> share members' logs and tips. <a href=\"/am/#clubs\">More about AM DX clubs</a>.</p><h2>States heard</h2><div id=\"lgstates\" style=\"display:flex;flex-wrap:wrap;gap:5px;margin:.4rem 0 1rem\"></div>"
    + "<h2>Logged stations</h2><div id=\"lgtable\"></div><p style=\"display:flex;gap:.6rem;flex-wrap:wrap\"><button id=\"lgcsv\" class=\"cta\" type=\"button\" style=\"border:0;cursor:pointer\">Export CSV</button><button id=\"lgclr\" type=\"button\" style=\"background:transparent;color:#b4c0d0;border:1px solid #3a4252;border-radius:4px;padding:10px 14px;cursor:pointer\">Clear log</button></p>"
    + "<script>(function(){var ST=" + JSON.stringify(stList) + ",CP=" + JSON.stringify(Object.keys(CA_PROV)) + ";function $(i){return document.getElementById(i)}function e(s){return String(s==null?'':s).replace(/[&<>\"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]})}"
    + "function draw(){var a=window.amLog.get(),seen={},far=null;a.forEach(function(x){seen[x.st]=1;if(x.mi!=null&&(!far||x.mi>far.mi))far=x});"
    + "$('lgstats').innerHTML='<a><strong>'+a.length+'</strong><span>stations logged</span></a><a><strong>'+Object.keys(seen).filter(function(s){return ST.indexOf(s)>=0}).length+' / '+ST.length+'</strong><span>states and DC heard</span></a><a><strong>'+Object.keys(seen).filter(function(s){return CP.indexOf(s)>=0}).length+'</strong><span>Canadian provinces heard</span></a><a><strong>'+(far?far.mi+' mi':'\\u2014')+'</strong><span>'+(far?e(far.call)+' ('+e(far.city)+', '+e(far.st)+')':'farthest station')+'</span></a>';"
    + "$('lgstates').innerHTML=ST.map(function(s){var h=seen[s];return '<span style=\"font:600 .7rem IBM Plex Mono,monospace;padding:5px 7px;border-radius:4px;border:1px solid '+(h?'#2f6b3f;background:#12301f;color:#66d98f':'#3a4252;color:#6f7d8f')+'\">'+s+'</span>'}).join('');"
    + "if(!a.length){$('lgtable').innerHTML='<p>No stations logged yet. Open the <a href=\"/am/stations/\">AM station finder</a> and tap + Log on a station you hear.</p>';return}"
    + "$('lgtable').innerHTML='<div style=\"overflow-x:auto\"><table><thead><tr><th>UTC</th><th>Frequency</th><th>Call sign</th><th>City</th><th>Distance</th><th></th></tr></thead><tbody>'+a.map(function(x,i){return '<tr><td>'+e(x.utc)+'</td><td>'+e(x.freq)+' kHz</td><td><strong>'+e(x.call)+'</strong></td><td>'+e(x.city)+', '+e(x.st)+'</td><td>'+(x.mi!=null?e(x.mi)+' mi':'')+'</td><td><button type=\"button\" data-del=\"'+i+'\" style=\"background:transparent;color:#b4c0d0;border:1px solid #3a4252;border-radius:4px;padding:3px 8px;cursor:pointer\">Remove</button></td></tr>'}).join('')+'</tbody></table></div>'}"
    + "document.addEventListener('click',function(ev){var t=ev.target;if(t.getAttribute&&t.getAttribute('data-del')!=null){var a=window.amLog.get();a.splice(+t.getAttribute('data-del'),1);window.amLog.put(a);draw()}});"
    + "$('lgcsv').onclick=function(){var a=window.amLog.get(),rows=[['utc','freq_khz','call','city','state','miles']].concat(a.map(function(x){return[x.utc,x.freq,x.call,x.city,x.st,x.mi==null?'':x.mi]}));var csv=rows.map(function(r){return r.map(function(v){return '\"'+String(v).replace(/\"/g,'\"\"')+'\"'}).join(',')}).join('\\n');var u=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));var l=document.createElement('a');l.href=u;l.download='am-dx-log.csv';document.body.appendChild(l);l.click();l.remove()};"
    + "var arm=0;$('lgclr').onclick=function(){if(!arm){arm=1;this.textContent='Tap again to delete everything';var b=this;setTimeout(function(){arm=0;b.textContent='Clear log'},4000);return}window.amLog.put([]);arm=0;this.textContent='Clear log';draw()};"
    + "addEventListener('swlogsync',draw);draw()})();</script>" + amTags;
  write("am/log/index.html", shell({
    title: "My AM DX Log: Track Stations and States Heard",
    desc: "A free AM DX logbook: log AM stations you hear from the station finder and frequency pages, track states heard and your farthest catch, and export to CSV.",
    canonical: "/am/log/", kicker: "AM DXing \u00b7 Logbook", h1: "My AM <span style=\"color:#c0392b\">DX Log</span>", bodyHtml: AMLOG_JS.replace(LOGSYNC_LD, "") + lb,
    breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["My AM Log", "/am/log/"]]
  }));
  urls.push("/am/log/");
  console.log("AM extras: " + freqs.length + " frequency pages, " + cityPages.length + " city pages, logbook");
})();

// 6) AM how-to articles (Dec 2026): graveyard channels, identify a station, night changes, TA DX
if (AMDB) (function () {
  var S = AMDB.stations; // [fac,call,freq,city,st,lat,lon,day,night,cls,nce]
  var n = function (x) { return x.toLocaleString("en-US"); };
  var src = "<p style=\"font-size:.85rem\">Station counts: licensed US AM stations from the <a href=\"https://www.fcc.gov/media/radio/am-query\" target=\"_blank\" rel=\"noopener\">FCC AM Query</a>, retrieved " + esc(AMDB.retrieved) + ".</p>" + AM_CHG_SRC;
  function art(o) {
    var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + o.qa + "</p>" + o.body + src + seoFaqHtml(o.faq) + seoFaqLd(o.faq) + AM_TAGS;
    write(o.url.slice(1) + "index.html", shell({ title: o.title, desc: o.desc, canonical: o.url, kicker: "AM DXing · " + o.kick, h1: o.h1, bodyHtml: b, breadcrumbs: amCrumbs(o.crumb, o.url) }));
    urls.push(o.url);
  }
  var total = S.length, dayOnly = S.filter(function (r) { return !(r[8] > 0); }).length;
  var lower = S.filter(function (r) { return r[8] > 0 && r[8] < r[7]; }).length;
  var clsN = { A: 0, B: 0, C: 0, D: 0 }; S.forEach(function (r) { if (clsN[r[9]] != null) clsN[r[9]]++; });

  // ── Graveyard channels ──
  var GY = [1230, 1240, 1340, 1400, 1450, 1490];
  var gy = GY.map(function (f) {
    var L = S.filter(function (r) { return r[2] === f; }), st = {};
    L.forEach(function (r) { st[r[4]] = 1; });
    return { f: f, n: L.length, night: L.filter(function (r) { return r[8] > 0; }).length, st: Object.keys(st).length, kw1: L.filter(function (r) { return r[8] > 0 && r[8] <= 1; }).length };
  });
  var gyTot = gy.reduce(function (a, x) { return a + x.n; }, 0), gyKw1 = gy.reduce(function (a, x) { return a + x.kw1; }, 0);
  var gyMax = gy.slice().sort(function (a, b) { return b.n - a.n; })[0];
  art({
    url: "/am/graveyard-channels/", crumb: "Graveyard Channels", kick: "Local Channels",
    title: "AM Graveyard Channels: 1230, 1240, 1340, 1400, 1450, 1490 kHz",
    desc: "The six AM graveyard channels share " + n(gyTot) + " low-power US stations. Why they turn into a jumble at night, and how DXers pull out distant stations.",
    h1: "AM <span style=\"color:#c0392b\">Graveyard</span> Channels",
    qa: "The graveyard channels are the six US AM local channels: 1230, 1240, 1340, 1400, 1450 and 1490 kHz. FCC data lists " + n(gyTot) + " licensed stations across them, most running 1,000 watts or less. At night their skywave signals pile up into a noisy jumble, which is why DXers call them the graveyard. The best time to pull out a distant one is around sunset or sunrise, with a loop antenna to null the local station.",
    body: "<h2>The six channels by the numbers</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Channel</th><th>Stations</th><th>On at night</th><th>States and territories</th></tr></thead><tbody>"
      + gy.map(function (x) { return "<tr><td><a href=\"/am/frequency/" + x.f + "-khz/\">" + x.f + " kHz</a></td><td>" + x.n + "</td><td>" + x.night + "</td><td>" + x.st + "</td></tr>"; }).join("")
      + "</tbody></table></div><p>" + gyMax.f + " kHz is the most crowded, with " + gyMax.n + " stations. Of the " + n(gyTot) + " graveyard stations, " + n(gyKw1) + " run 1 kW or less at night. Click a channel to see every station on it and rank the ones you are most likely hearing from your ZIP code.</p>"
      + "<h2>Why they are called the graveyard</h2><p>The FCC set these channels aside for local (Class C) stations, so hundreds of small-town stations share each one. In daytime you hear only the nearest station by ground wave. After dark, dozens of skywave signals arrive at once, and their slightly different carrier frequencies mix into a growl of overlapping audio. Picking one station out of that mess is a classic AM DX challenge.</p>"
      + "<h2>How to DX the graveyard channels</h2><ul>"
      + "<li><strong>Go at sunset or sunrise.</strong> In the transition, only a few distant stations are in darkness at once, so one can briefly rise above the rest. Check your local times on your <a href=\"/am/stations/cities/\">city page</a>.</li>"
      + "<li><strong>Null the local.</strong> Turn a <a href=\"/am/loop-antennas/\">loop antenna</a> or your radio's ferrite rod until your local station on the channel drops out, then listen underneath.</li>"
      + "<li><strong>Wait for the top of the hour.</strong> US stations must identify hourly, so legal IDs cluster around :00. See <a href=\"/am/identify-am-station/\">how to identify an AM station</a>.</li>"
      + "<li><strong>Use a narrow filter.</strong> A 2 to 3 kHz filter or SSB/sync AM helps separate one voice from the pile.</li>"
      + "<li><strong>Record it.</strong> A short recording lets you replay a weak ID several times.</li></ul>"
      + "<h2>A goal to try: one channel, many states</h2><p>Pick one graveyard channel and see how many states you can log on it. Each station you hear can go straight into <a href=\"/am/log/\">your AM DX log</a> from the frequency page.</p>"
      + gearBox("Radios with narrow filters for AM DX", "Narrow bandwidth and sync AM make the graveyard channels far easier. Add an <a href=\"/am/loop-antennas/\">indoor loop</a> for nulling.", 0, true),
    faq: [
      ["What are the AM graveyard channels?", "The six US AM local channels: 1230, 1240, 1340, 1400, 1450 and 1490 kHz. They are shared by " + n(gyTot) + " licensed low-power stations in FCC data."],
      ["Why are they called graveyard channels?", "At night so many low-power stations are heard on each channel at once that they blend into a noisy jumble. DXers nicknamed the channels the graveyard because individual stations are buried in it."],
      ["When is the best time to DX the graveyard channels?", "Around local sunset and sunrise, when only a few distant stations are in darkness and one can briefly dominate. Use a loop antenna to null the local station and listen for IDs at the top of the hour."]
    ]
  });

  // ── Identify an AM station ──
  art({
    url: "/am/identify-am-station/", crumb: "Identify a Station", kick: "How-To",
    title: "How to Identify an AM Radio Station You're Hearing",
    desc: "How to work out which AM station you're hearing: top-of-hour IDs, program clues, antenna direction and a ZIP-code tool that ranks every station on the frequency.",
    h1: "How to <span style=\"color:#c0392b\">Identify</span> an AM Station",
    qa: "Note the frequency, then listen at the top of the hour: FCC rules require US stations to give their call letters and city of license hourly, as close to the hour as practical. In between, use program clues (local ads, weather, sports teams), turn your radio to find the signal's direction, and enter your ZIP code on the <a href=\"/am/frequency/\">frequency page</a> to rank the stations you are most likely hearing.",
    body: "<h2>Step 1: Get the exact frequency</h2><p>US AM stations sit on 10 kHz channels from 530 to 1700 kHz. A digital radio shows the channel directly. If you hear a whistle under the audio, two stations on the same channel are beating against each other. A signal between US channels (for example 693 kHz) is probably not from the Americas: see <a href=\"/am/transatlantic-dx/\">trans-Atlantic DX</a>.</p>"
      + "<h2>Step 2: Narrow it down with the frequency page</h2><p>Open the <a href=\"/am/frequency/\">AM frequency list</a>, pick your channel, and enter your ZIP code. The tool ranks every US station on that channel by licensed power and distance, day or night. It is an estimate, but it usually puts the right station in the top few.</p>"
      + "<h2>Step 3: Listen for the legal ID</h2><p>Under FCC rules (47 CFR 73.1201), US stations must identify at sign-on, at sign-off, and hourly, as close to the top of the hour as feasible at a natural break. The ID is the call letters followed by the city of license, sometimes with the frequency or station name in between. Start listening a minute or two before :00.</p>"
      + "<h2>Step 4: Use program clues</h2><ul><li><strong>Local ads and phone numbers</strong> name towns and businesses you can search.</li><li><strong>Weather and traffic</strong> name the area the station serves.</li><li><strong>Sports</strong>: play-by-play usually comes from the team's flagship or network affiliate.</li><li><strong>Network news</strong> at the top of the hour is carried by many stations, so it alone does not identify one.</li><li><strong>Language and format</strong> (Spanish, religious, talk, sports) narrows the list on the frequency page.</li></ul>"
      + "<h2>Step 5: Find the direction</h2><p>A ferrite rod antenna (inside most portables) picks up the most signal when the rod is side-on to the station and drops to a null when the rod points at it. A <a href=\"/am/loop-antennas/\">loop antenna</a> works the other way round: strongest when its edge points at the station, weakest when its face does. The null is sharper than the peak, so use it to find the bearing, then compare with the cities on the frequency page.</p>"
      + "<h2>Step 6: Confirm and log it</h2><p>Compare what you hear with the station's online stream if it has one (streams run a few seconds to a minute behind the air signal). Once you are sure, tap <strong>+ Log</strong> on the frequency page to add it to <a href=\"/am/log/\">your AM DX log</a>. Many stations' engineers will confirm a detailed reception report: include the date, UTC time, frequency and what you heard.</p>"
      + gearBox("Radios that make IDs easier", "A digital display, narrow filters and sync AM help with weak IDs. For direction finding, add an <a href=\"/am/loop-antennas/\">indoor loop</a>.", 0, true),
    faq: [
      ["How do I find out what AM station I'm listening to?", "Note the frequency, then use the ZIP code tool on that frequency's page to rank the likely stations. Confirm by listening for the call letters and city at the top of the hour."],
      ["When do AM stations say their call letters?", "FCC rules require US stations to identify at sign-on, at sign-off and hourly, as close to the top of the hour as feasible at a natural break in programming."],
      ["How can I tell which direction an AM station is coming from?", "Turn the radio. With a built-in ferrite rod, the signal is weakest when the rod points toward the station. A loop antenna is weakest when its face points toward the station. The null gives a sharper bearing than the peak."]
    ]
  });

  // ── Why AM changes at night ──
  art({
    url: "/am/why-am-stations-change-at-night/", crumb: "Why AM Changes at Night", kick: "How It Works",
    title: "Why AM Stations Change Power or Go Off the Air at Night",
    desc: "Why AM radio travels farther at night, and why many stations cut power, change antenna pattern or sign off at sunset, with counts from FCC data.",
    h1: "Why AM Stations <span style=\"color:#c0392b\">Change at Night</span>",
    qa: "After sunset, AM signals bounce off the ionosphere and travel hundreds of miles, so they would interfere with stations on the same channel in other cities. To prevent this, the FCC requires many stations to cut power, switch to a directional antenna or leave the air at night. In FCC data, " + n(dayOnly) + " of " + n(total) + " US AM stations have no night authorization at all, and " + n(lower) + " more run lower power at night than in the day.",
    body: "<h2>Ground wave by day, skywave by night</h2><p>In daytime, the ionosphere's lowest region (the D layer) absorbs medium wave signals, so you hear AM stations only by ground wave, typically out to about 100 miles. After sunset the D layer fades away, and AM signals reflect off higher layers and come back to earth hundreds of miles away. That skywave is what makes AM DXing possible, and it is also why stations have to protect one another at night.</p>"
      + "<h2>What stations do at sunset</h2><ul><li><strong>Sign off.</strong> " + n(dayOnly) + " US AM stations are licensed for daytime only. Their sign-on and sign-off times are set month by month on their license, based on local sunrise and sunset.</li>"
      + "<li><strong>Cut power.</strong> " + n(lower) + " stations run lower power at night than in the day, some only a few watts.</li>"
      + "<li><strong>Change antenna pattern.</strong> Many stations switch to a directional array at night that sends less signal toward protected stations on the same or nearby channels. This is why a station can be strong in one direction and weak in another.</li>"
      + "<li><strong>Pre-sunrise and post-sunset power.</strong> Many daytime stations also hold FCC authority to run reduced power (no more than 500 watts) for a period before local sunrise or after local sunset.</li></ul>"
      + "<h2>The four AM station classes</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Class</th><th>What it means</th><th>US stations</th></tr></thead><tbody>"
      + "<tr><td>A</td><td>Clear channel: up to 50 kW, protected over a wide area by skywave at night</td><td>" + clsN.A + "</td></tr>"
      + "<tr><td>B</td><td>Regional: protected within its primary service area</td><td>" + n(clsN.B) + "</td></tr>"
      + "<tr><td>C</td><td>Local: up to 1 kW on the six <a href=\"/am/graveyard-channels/\">local channels</a></td><td>" + n(clsN.C) + "</td></tr>"
      + "<tr><td>D</td><td>Secondary: daytime or low night power, must not interfere with others</td><td>" + n(clsN.D) + "</td></tr>"
      + "</tbody></table></div><p>See the full <a href=\"/am/clear-channel-stations/\">list of Class A clear-channel stations</a>, the easiest distant catches at night.</p>"
      + "<h2>What this means for listeners</h2><p>Your favorite daytime station may fade or vanish after dark, even if you are close to it. In exchange, frequencies cleared by daytime-only stations open up for distant signals. The <a href=\"/am/stations/\">AM station finder</a> has a Night setting that shows only the stations licensed to broadcast after dark, and each <a href=\"/am/stations/cities/\">city page</a> shows tonight's sunset and sunrise times.</p>",
    faq: [
      ["Why does my AM station go off the air at night?", "It is probably a daytime-only station or one that must cut power at night. " + n(dayOnly) + " US AM stations have no night authorization in FCC data, and " + n(lower) + " more run lower power at night."],
      ["Why can I hear AM stations farther away at night?", "At night the ionosphere's D layer, which absorbs AM signals in daytime, disappears. Signals then reflect off higher layers and return to earth hundreds of miles away (skywave)."],
      ["What is a directional AM station?", "A station that uses two or more towers to shape its signal, sending less toward protected stations. Many switch to a different, often tighter, pattern at night."]
    ]
  });

  // ── Trans-Atlantic DX ──
  var splits = [];
  for (var f = 531; f <= 1602; f += 9) if (f % 10) splits.push(f);
  var usF = {}; S.forEach(function (r) { usF[r[2]] = 1; });
  art({
    url: "/am/transatlantic-dx/", crumb: "Trans-Atlantic DX", kick: "Advanced",
    title: "Trans-Atlantic AM DX: Hearing Europe and Africa on Medium Wave",
    desc: "How to hear European and African medium wave stations from North America: the 9 kHz split channels, the best times and seasons, and the gear that helps.",
    h1: "Trans-Atlantic <span style=\"color:#c0392b\">AM DX</span>",
    qa: "Europe, Africa and the Middle East space AM stations 9 kHz apart (531 to 1602 kHz), while the Americas use 10 kHz. Most of their channels land between US channels, so a trans-Atlantic (TA) station shows up as a carrier a few kHz off a US frequency, such as 693 or 1053 kHz. The best chances are from the US Northeast and Atlantic Canada, with darkness over the whole path, mainly from fall through early spring.",
    body: "<h2>Why the split channels matter</h2><p>Because the 9 kHz and 10 kHz channel plans only line up every 90 kHz, " + splits.length + " of the 120 channels from 531 to 1602 kHz fall between US channels. A TA station there is not buried under a US station on the same frequency; you only need to get it out from beside one. On a radio with SSB or a narrow filter, the off-channel carrier also makes a steady whistle against the US station next door, a quick sign that something is there.</p>"
      + "<h2>When to listen</h2><ul><li><strong>Darkness over the whole path.</strong> The window runs from your evening until European sunrise, which in winter is roughly 06:00 to 07:00 UTC (about 1 to 2 a.m. Eastern).</li>"
      + "<li><strong>Season.</strong> Fall through early spring, when nights are long on both sides of the Atlantic. Summer nights are short and noisier.</li>"
      + "<li><strong>Quiet geomagnetic conditions.</strong> High-latitude paths suffer most from geomagnetic storms; check <a href=\"/?page=propagation\">current propagation</a>.</li>"
      + "<li><strong>Location.</strong> The Atlantic coast, especially New England and Newfoundland, has the shortest path. Inland and western listeners can try a <a href=\"/listen-online/\">remote SDR</a> near the coast.</li></ul>"
      + "<h2>What you might hear</h2><p>Fewer European stations are on medium wave than a decade ago: public broadcasters in Germany and France, among others, closed their AM transmitters in the 2010s. Spain, parts of North Africa and the Middle East still run many powerful medium wave stations, so those regions are common catches. Station lists change often, so check a current schedule such as the <a href=\"https://www.mwlist.org/\" target=\"_blank\" rel=\"noopener\">MWList</a> database before you chase a frequency.</p>"
      + "<h2>Gear that helps</h2><ul><li>A radio that tunes in 1 kHz steps (or can switch to 9 kHz steps), with SSB or sync AM and narrow filters.</li><li>A <a href=\"/am/loop-antennas/\">loop antenna</a> to null the US station next door, or a long outdoor wire aimed northeast.</li><li>An SDR, which shows the TA carriers as spikes between US channels. See the <a href=\"/best-sdr-for-shortwave/\">best SDRs for shortwave</a>.</li></ul>"
      + "<h2>All 9 kHz split channels</h2><p>The " + splits.length + " channels between US channels, with the nearest US channel linked:</p><div class=\"tags\">"
      + splits.map(function (s) { var u = Math.round(s / 10) * 10; return usF[u] ? "<a href=\"/am/frequency/" + u + "-khz/\">" + s + " kHz (near " + u + ")</a>" : "<span>" + s + " kHz</span>"; }).join("") + "</div>"
      + "<p>West Coast listeners can try the same idea across the Pacific: Asia and Oceania also use 9 kHz channels.</p>"
      + gearBox("Radios with 1 kHz tuning and narrow filters", "Fine tuning and sync AM or SSB are what TA DX needs. An SDR shows the split carriers at a glance.", 0, true),
    faq: [
      ["What is trans-Atlantic DX?", "Hearing medium wave (AM) stations from Europe, Africa or the Middle East from North America. Their 9 kHz channels mostly fall between the 10 kHz US channels, which makes them possible to separate."],
      ["When is the best time to hear European AM stations in the US?", "From fall through early spring, when the whole path is dark: from your evening until European sunrise, roughly 06:00 to 07:00 UTC in winter. The US Northeast and Atlantic Canada have the best chances."],
      ["What is a split frequency in AM DX?", "A 9 kHz channel used outside the Americas, such as 693 or 1053 kHz, that falls between two 10 kHz US channels. " + splits.length + " of the 120 channels from 531 to 1602 kHz are splits."]
    ]
  });
  console.log("AM articles: 4");
})();

// 7) AM stations in Canada (/am/canada/ + province pages), from ISED operational records
if (AMDB && AMCA) (function () {
  var C = AMCA.stations; // [id,call,freq,city,prov,lat,lon,day,night,cls,0]
  function kwT(k) { return k > 0 ? (k >= 1 ? String(+k.toFixed(1)) : String(+k.toFixed(3))) + " kW" : "Off"; }
  function clsT(c) { return c === "A" ? "<a href=\"/am/clear-channel-stations/\">A</a>" : c === "LP" ? "LP (low power)" : c ? esc(c) : "\u2014"; }
  var usF = {}; AMDB.stations.forEach(function (r) { usF[r[2]] = 1; });
  var byP = {}; C.forEach(function (r) { (byP[r[4]] = byP[r[4]] || []).push(r); });
  var provs = Object.keys(byP).sort(function (a, b) { return byP[b].length - byP[a].length || (a < b ? -1 : 1); });
  var pageP = provs.filter(function (p) { return byP[p].length >= 5; });
  var big = C.filter(function (r) { return r[8] >= 50; }).sort(function (a, b) { return a[2] - b[2]; });
  var A = C.filter(function (r) { return r[9] === "A"; }).sort(function (a, b) { return a[2] - b[2]; });
  var tags = "<h2>Browse More</h2><div class=\"tags\"><a href=\"/am/stations/\">AM Stations Near Me</a><a href=\"/am/frequency/\">AM Frequencies</a><a href=\"/am/clear-channel-stations/\">Clear-Channel Stations</a><a href=\"/am-radio-dx-guide/\">What Is AM Radio DXing?</a><a href=\"/am/log/\">My AM Log</a><a href=\"/canada/\">Shortwave in Canada</a></div>";
  function table(L, showProv) {
    return "<div style=\"overflow-x:auto\"><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th><th>Day</th><th>Night</th><th>Class</th></tr></thead><tbody>"
      + L.map(function (r) { return "<tr><td>" + (usF[r[2]] ? "<a href=\"/am/frequency/" + r[2] + "-khz/\">" + r[2] + " kHz</a>" : r[2] + " kHz") + "</td><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + esc(r[3]) + (showProv ? ", " + r[4] : "") + "</td><td>" + kwT(r[7]) + "</td><td>" + kwT(r[8]) + "</td><td>" + clsT(r[9]) + "</td></tr>"; }).join("")
      + "</tbody></table></div>";
  }
  var note = "<p style=\"font-size:.85rem\">Class A stations are clear-channel stations; B regional; C local; LP low-power relay transmitters, mostly CBC/Radio-Canada in small and northern communities. Canada has moved many stations from AM to FM, so this list is much shorter than it once was. Government records can lag a recent closure or call-sign change, so confirm a catch by its on-air ID.</p>";
  var qa = "ISED Canada lists " + C.length + " AM radio stations as operational in Canada. " + byP[provs[0]].length + " are in " + CA_PROV[provs[0]] + " and " + byP[provs[1]].length + " in " + CA_PROV[provs[1]] + ". " + big.length + " run 50,000 watts, and " + A.length + " are Class A clear-channel stations, among them " + A.slice(0, 4).map(function (r) { return r[1] + " " + r[2] + " (" + r[3] + ")"; }).join(", ") + ".";
  var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + esc(qa) + "</p>"
    + "<p>Near the border, Canadian stations are some of the strongest AM signals you can hear at night. They are included in the <a href=\"/am/stations/\">AM station finder</a>, on each <a href=\"/am/frequency/\">frequency page</a> and in your <a href=\"/am/log/\">AM DX log</a>.</p>"
    + "<h2>By province and territory</h2><div class=\"grid\">" + provs.map(function (p) { var inner = "<strong>" + esc(CA_PROV[p]) + "</strong><span>" + byP[p].length + " AM station" + (byP[p].length === 1 ? "" : "s") + "</span>"; return pageP.indexOf(p) >= 0 ? "<a href=\"/am/canada/" + slug(CA_PROV[p]) + "/\">" + inner + "</a>" : "<a href=\"#all\">" + inner + "</a>"; }).join("") + "</div>"
    + "<h2>Canadian clear-channel (Class A) stations</h2><p>The easiest Canadian catches for US DXers after dark.</p>" + table(A, true)
    + "<h2 id=\"all\">All AM stations in Canada</h2>" + table(C, true) + note
    + gearBox("Radios for AM DXing", "Each of these covers the full AM band. For distant stations at night, add an <a href=\"/am/loop-antennas/\">indoor loop antenna</a>.", 0, true) + CA_SRC;
  var f = [
    ["How many AM radio stations are in Canada?", C.length + " AM stations are listed as operational in ISED Canada's Broadcasting Database, including " + byP.ON.length + " in Ontario, " + (byP.BC || []).length + " in British Columbia and " + (byP.QC || []).length + " in Quebec."],
    ["What are the clear-channel AM stations in Canada?", "Canada's Class A stations include " + A.map(function (r) { return r[1] + " " + r[2] + " kHz (" + r[3] + ")"; }).join(", ") + "."],
    ["Can I hear Canadian AM stations in the US?", "Yes, especially at night and near the border. 50,000-watt stations such as " + big.slice(0, 3).map(function (r) { return r[1] + " " + r[2] + " (" + r[3] + ")"; }).join(", ") + " can be heard hundreds of miles into the US after dark."]
  ];
  b += seoFaqHtml(f) + seoFaqLd(f) + tags;
  write("am/canada/index.html", shell({
    title: "AM Radio Stations in Canada: Full List by Province",
    desc: "All " + C.length + " operational AM radio stations in Canada by province, with frequency, city, day and night power and class, from ISED Canada data.",
    canonical: "/am/canada/", kicker: "AM Stations \u00b7 Canada", h1: "AM Radio Stations <span style=\"color:#c0392b\">in Canada</span>", bodyHtml: b,
    breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["Canada", "/am/canada/"]]
  }));
  urls.push("/am/canada/");
  pageP.forEach(function (p) {
    var nm = CA_PROV[p], L = byP[p].slice().sort(function (a, b) { return a[2] - b[2]; }), url = "/am/canada/" + slug(nm) + "/";
    var bg = L.filter(function (r) { return r[8] >= 50; }), lp = L.filter(function (r) { return r[9] === "LP"; }).length;
    var q = nm + " has " + L.length + " AM radio stations listed as operational by ISED Canada." + (bg.length ? " The 50,000-watt stations are " + bg.map(function (r) { return r[1] + " " + r[2] + " (" + r[3] + ")"; }).join(", ") + "." : "") + (lp ? " " + lp + " are low-power relay transmitters." : "");
    var bb = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + esc(q) + "</p>" + table(L, false) + note
      + "<p>See every <a href=\"/am/canada/\">AM station in Canada</a>, or find the stations in range of you with the <a href=\"/am/stations/\">AM station finder</a>.</p>" + CA_SRC;
    var fq = [["How many AM radio stations are in " + nm + "?", q]];
    bb += seoFaqHtml(fq) + seoFaqLd(fq) + tags;
    write(url.slice(1) + "index.html", shell({
      title: "AM Radio Stations in " + nm + ": Full List (" + L.length + ")",
      desc: "All " + L.length + " AM radio stations in " + nm + " by frequency, with city, day and night power and class, from ISED Canada's Broadcasting Database.",
      canonical: url, kicker: "AM Stations \u00b7 " + nm, h1: "AM Radio Stations <span style=\"color:#c0392b\">in " + esc(nm) + "</span>", bodyHtml: bb,
      breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["Canada", "/am/canada/"], [nm, url]]
    }));
    urls.push(url);
  });
  console.log("AM Canada: " + C.length + " stations, " + pageP.length + " province pages");
})();

// 7b) AM station changes page: what the build changed versus the FCC snapshot, credited to IRCA DX Monitor
if (AMDB && AM_CHG) (function () {
  function row(a) { return "<tr>" + a.map(function (x) { return "<td>" + x + "</td>"; }).join("") + "</tr>"; }
  var L = AM_CHG_LOG;
  var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> The FCC station list we use was retrieved " + esc(AMDB.retrieved) + ". Since then, " + L.removed.length + " AM licenses have been reported cancelled, " + L.silent.length + " stations reported silent and " + L.moved.length + " reported on a new frequency. We apply these changes across the AM section until the next FCC refresh catches up. Source: " + esc(AM_CHG.source) + ".</p>"
    + "<h2>Cancelled licenses (removed from our lists)</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th><th>Reported cancelled</th></tr></thead><tbody>"
    + L.removed.sort(function (a, b) { return a[1] - b[1]; }).map(function (r) { return row([r[1] + " kHz", "<strong>" + esc(r[0]) + "</strong>", esc(r[2]) + ", " + r[3], esc(r[4])]); }).join("") + "</tbody></table></div>"
    + "<h2>Silent stations (still licensed, reported off the air)</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Frequency</th><th>Call sign</th><th>City</th><th>Status</th></tr></thead><tbody>"
    + L.silent.sort(function (a, b) { return a[1] - b[1]; }).map(function (r) { return row(["<a href=\"/am/frequency/" + r[1] + "-khz/\">" + r[1] + " kHz</a>", "<strong>" + esc(r[0]) + "</strong>", esc(r[2]) + ", " + r[3], esc(r[4])]); }).join("") + "</tbody></table></div>"
    + (L.moved.length ? "<h2>Frequency changes</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Call sign</th><th>City</th><th>Was</th><th>Now</th></tr></thead><tbody>" + L.moved.map(function (r) { return row(["<strong>" + esc(r[0]) + "</strong>", esc(r[3]) + ", " + r[4], r[1] + " kHz", "<a href=\"/am/frequency/" + r[2] + "-khz/\">" + r[2] + " kHz</a>"]); }).join("") + "</tbody></table></div>" : "")
    + "<p>Silent stations stay in the finder and frequency pages with a note, because a silent station can return at any time. A silent frequency is also a chance to hear a distant station that is normally covered up.</p>"
    + "<h2>Where this comes from</h2><p>These reports are from the <a href=\"" + AM_CHG.source_url + "\" target=\"_blank\" rel=\"noopener\">DX Monitor</a>, the weekly bulletin of the <a href=\"https://www.ircaonline.org\" target=\"_blank\" rel=\"noopener\">International Radio Club of America</a>, whose members track station changes as they happen. Spotted a change we missed? <a href=\"/corrections/\">Tell us</a>.</p>"
    + ircaCard(true) + AM_TAGS;
  write("am/station-changes/index.html", shell({
    title: "AM Station Changes: Cancelled, Silent and Moved Stations",
    desc: "Recent US AM station changes: cancelled licenses, stations reported silent and frequency moves, newer than the FCC data. From IRCA's DX Monitor.",
    canonical: "/am/station-changes/", kicker: "AM DXing \u00b7 Station Changes", h1: "AM Station <span style=\"color:#c0392b\">Changes</span>", bodyHtml: b,
    breadcrumbs: [["Home", "/"], ["AM DXing", "/am/"], ["Station Changes", "/am/station-changes/"]]
  }));
  urls.push("/am/station-changes/");
  console.log("AM changes: removed " + L.removed.length + ", silent " + L.silent.length + ", moved " + L.moved.length);
})();

// 8) Regional US listening guides (/listening-guides/<region>/): rebuilt nightly from the live schedule + FCC/ISED AM data
if (AMDB) (function () {
  var R0 = Math.PI / 180;
  function mi(a, b, c, d) { var x = (c - a) * R0, y = (d - b) * R0, h = Math.sin(x / 2) * Math.sin(x / 2) + Math.cos(a * R0) * Math.cos(c * R0) * Math.sin(y / 2) * Math.sin(y / 2); return 2 * 3958.8 * Math.asin(Math.min(1, Math.sqrt(h))); }
  function lt(m, off) { var t = ((m + off * 60) % 1440 + 1440) % 1440, h = Math.floor(t / 60), mm = t % 60; return (h % 12 || 12) + ":" + ("0" + mm).slice(-2) + (h < 12 ? " AM" : " PM"); }
  function ut(m) { m = ((m % 1440) + 1440) % 1440; return ("0" + Math.floor(m / 60)).slice(-2) + ("0" + (m % 60)).slice(-2); }
  function khz(f) { return Math.round(parseFloat(f) * 1000); }
  function stnA(n) { var sl = slug(n); return fs.existsSync(path.join(OUT, "stations", sl, "index.html")) ? "<a href=\"/stations/" + sl + "/\">" + esc(n) + "</a>" : esc(n); }
  function overlap(r, a, b) { // UTC minutes; window [a,b) may wrap past midnight
    var segs = b > a ? [[a, b]] : [[a, 1440], [0, b]], rs = r.e > r.s ? [[r.s, r.e]] : [[r.s, 1440], [0, r.e]];
    return segs.some(function (w) { return rs.some(function (q) { return q[0] < w[1] && q[1] > w[0]; }); });
  }
  var NA_T = { "North America": 1, "E. North America": 1, "W. North America": 1, "C. North America": 1, "USA": 1, "Americas": 1, "Am": 1, "Worldwide": 1 };
  // Listener broadcasts only: drop aeronautical/maritime utility channels, the North American pirate range and numbers/trading traffic
  var UTIL = [[2850, 3025], [3400, 3500], [4063, 4438], [4650, 4700], [5450, 5730], [6200, 6525], [6525, 6765], [6850, 7000], [8195, 9040], [10005, 10100], [11175, 11400], [12230, 13360], [15010, 15100], [16360, 17410], [17900, 18030], [21924, 22000]];
  function isUtil(r) { var k = khz(r.freq); return UTIL.some(function (u) { return k >= u[0] && k <= u[1]; }) || /pirate|numbers|spy|trading|iqaluit|volmet|time signal/i.test(r.stn); }
  var INTL = SCH.filter(function (r) { return r.type === "International" && !isUtil(r); });
  var ORIGIN = { Asia: ["China", "Taiwan", "North Korea", "Japan", "Vietnam", "Philippines", "South Korea", "Indonesia", "India", "Myanmar", "MLA", "MNG", "Hong Kong", "Sri Lanka", "KGZ", "UZB", "TJK", "Thailand"],
    Pacific: ["Australia", "New Zealand", "Vanuatu", "Solomon Is.", "FJI", "OCE", "GUM", "PLW", "HWA"],
    "Latin America": ["Cuba", "Brazil", "Ecuador", "Peru", "Colombia", "Bolivia", "ARG", "CHL", "MEX", "TRD"],
    Europe: ["UK", "Romania", "CVA", "France", "Spain", "Netherlands", "Germany", "Russia", "Poland", "Czechia", "Slovakia", "Finland", "I", "Denmark", "NOR", "AZR", "Ukraine", "SUI", "BEL", "IRL", "Turkey", "Bulgaria", "LUX", "S", "Austria"],
    Africa: ["Eswatini", "Madagascar", "EGY", "Algeria", "Ethiopia", "Mali", "TCD", "Liberia", "COG", "KEN", "CTI", "ASC", "BOT"],
    "Middle East": ["Iran", "Kuwait", "UAE", "Oman", "ARM"] };
  var SITE_NM = { I: "Italy", IRL: "Ireland", MLA: "Malaysia", MNG: "Mongolia", KGZ: "Kyrgyzstan", UZB: "Uzbekistan", EGY: "Egypt", TCD: "Chad", COG: "Congo", KEN: "Kenya", CTI: "C\u00f4te d'Ivoire", ARG: "Argentina", CHL: "Chile", MEX: "Mexico", TRD: "Trinidad", FJI: "Fiji", OCE: "French Polynesia", GUM: "Guam", NOR: "Norway", AZR: "Azores", SUI: "Switzerland", BEL: "Belgium", CVA: "Vatican" };
  function originOf(site) { for (var k in ORIGIN) if (ORIGIN[k].indexOf(site) >= 0) return k; return null; }
  var GUIDES = [
    { slug: "pacific-northwest", name: "the Pacific Northwest", short: "Pacific Northwest", states: ["WA", "OR", "ID", "MT"], city: ["Seattle", 47.6062, -122.3321], off: -8, tzn: "Pacific Standard Time",
      dxReg: ["Asia", "Pacific"], dxName: "Asia and the Pacific",
      geo: "The Northwest is the closest part of the lower 48 to Asia and the Pacific, so Japan, Korea, China, Taiwan, Australia and New Zealand are your natural long-distance targets. Signals from Europe reach you on a path that runs close to the Arctic, which suffers first when the geomagnetic field is disturbed, so Europe is harder here than on the East Coast.",
      mw: "Along the coast you are well placed for trans-Pacific medium wave DX: stations in Asia and Oceania use 9 kHz channels, which fall between US channels. See <a href=\"/am/transatlantic-dx/\">the 9 kHz split channels</a>; the same idea works across the Pacific. Canadian stations in <a href=\"/am/canada/british-columbia/\">British Columbia</a> are strong locals for many of you.",
      noise: "Long winter nights make December to February the best season. Power-line noise is a common complaint in older neighborhoods; it often comes from faulty hardware on the line, and utilities generally have to fix interference from their own equipment." },
    { slug: "southwest-and-california", name: "the Southwest and California", short: "Southwest and California", states: ["CA", "NV", "AZ", "NM", "UT", "CO", "WY"], city: ["Phoenix", 33.4484, -112.074], off: -7, tzn: "Mountain Standard Time (subtract 1 hour for Pacific time)",
      dxReg: ["Pacific", "Asia", "Latin America"], dxName: "the Pacific, Asia and Latin America",
      geo: "From the Southwest you have open paths across the Pacific to Asia and Oceania, and south to Mexico and Latin America. Dry desert locations away from cities can be some of the quietest listening spots in the country.",
      mw: "At night, Mexican AM stations are a big part of the medium wave band here, alongside the US clear channels. The <a href=\"/am/stations/\">AM station finder</a> covers US and Canadian stations from your ZIP code.",
      noise: "Summer monsoon thunderstorms (roughly July to September in Arizona and New Mexico) bring heavy static crashes on the lower bands; winter nights are quieter and longer. In dry weather, arcing on power-line hardware is a common noise source." },
    { slug: "texas-and-south-central", name: "Texas and the South Central US", short: "Texas and South Central", states: ["TX", "OK", "LA", "AR"], city: ["Dallas", 32.7767, -96.797], off: -6, tzn: "Central Standard Time",
      dxReg: ["Latin America"], dxName: "Latin America and the Caribbean",
      geo: "Your closest neighbors on the dial are Mexico, Central America and the Caribbean, and South America comes in well across the Gulf. You are also central enough to hear broadcasts aimed at both coasts of North America.",
      mw: "Mexican and Cuban stations are common nighttime catches on medium wave here, along with the big US clear channels from the Midwest and Southeast.",
      noise: "Spring and summer thunderstorms bring static on the lower shortwave and AM bands; October to March is the best season. Run your radio on batteries when hunting for weak signals to rule out noisy power supplies." },
    { slug: "midwest", name: "the Midwest", short: "Midwest", states: ["ND", "SD", "NE", "KS", "MN", "IA", "MO", "WI", "IL", "MI", "IN", "OH"], city: ["Chicago", 41.8781, -87.6298], off: -6, tzn: "Central Standard Time (add 1 hour for Eastern time)",
      dxReg: ["Europe", "Latin America"], dxName: "Europe and Latin America",
      geo: "The Midwest sits in the middle of the continent, so broadcasts aimed at both eastern and western North America reach you. Europe comes in across the Atlantic in your evening, and Latin America from the south.",
      mw: "The Midwest is classic AM DX country: flat terrain and dozens of 50,000-watt clear-channel stations within range at night. Canadian stations in <a href=\"/am/canada/ontario/\">Ontario</a> and <a href=\"/am/canada/manitoba/\">Manitoba</a> are common catches in the northern states.",
      noise: "Summer thunderstorms bring static; winter nights are the quietest and longest. In the northern tier, geomagnetic storms can weaken signals from Europe that arrive on high-latitude paths." },
    { slug: "southeast", name: "the Southeast", short: "Southeast", states: ["KY", "TN", "MS", "AL", "GA", "FL", "SC", "NC", "VA", "WV"], city: ["Atlanta", 33.749, -84.388], off: -5, tzn: "Eastern Standard Time (subtract 1 hour for Central time)",
      dxReg: ["Latin America", "Africa", "Europe"], dxName: "the Caribbean, Latin America, Africa and Europe",
      geo: "The Southeast faces the Caribbean, Latin America and, across the Atlantic, Africa and Europe. Southern locations have shorter, lower-latitude paths to Africa and South America that hold up well when geomagnetic storms hurt northern paths.",
      mw: "Cuban and Caribbean stations are regular nighttime catches on medium wave, especially in Florida. Many US clear-channel stations are within range after dark.",
      noise: "The Southeast has some of the highest lightning activity in the country, especially Florida in summer, so static crashes are a real limit from late spring to early fall. Winter is the best season." },
    { slug: "northeast", name: "the Northeast", short: "Northeast", states: ["PA", "NY", "NJ", "DE", "MD", "DC", "CT", "RI", "MA", "VT", "NH", "ME"], city: ["New York", 40.7128, -74.006], off: -5, tzn: "Eastern Standard Time",
      dxReg: ["Europe", "Africa", "Middle East"], dxName: "Europe, Africa and the Middle East",
      geo: "The Northeast has the shortest path in the US to Europe, Africa and the Middle East, so it is the best place in the lower 48 for European shortwave and trans-Atlantic medium wave DX. Paths to Europe run at fairly high latitude and weaken during geomagnetic storms.",
      mw: "This is prime territory for <a href=\"/am/transatlantic-dx/\">trans-Atlantic DX</a>: European and African stations on 9 kHz split channels, best from the coast on long winter nights. Canadian stations in <a href=\"/am/canada/ontario/\">Ontario</a>, <a href=\"/am/canada/quebec/\">Quebec</a> and the Maritimes are strong neighbors.",
      noise: "Winter brings the longest dark paths to Europe and the least static. Dense suburbs mean lots of household electrical noise, so an outdoor wire or loop away from the house makes a big difference." }
  ];
  var built = [];
  GUIDES.forEach(function (G) {
    var off = G.off, url = "/listening-guides/" + G.slug + "/";
    // evening window 5 PM to 1 AM local, in UTC minutes
    var a = ((17 - off) * 60) % 1440, b = ((25 - off) * 60) % 1440;
    var eve = INTL.filter(function (r) { return NA_T[r.tgt] && overlap(r, a, b); });
    function eff(r) { var d = ((r.s - a) + 1440) % 1440; return d < 480 ? d : 0; } // minutes after 5 PM when it is first on in the window
    eve.sort(function (p, q) { var pe = p.lang === "English" ? 0 : 1, qe = q.lang === "English" ? 0 : 1; if (pe !== qe) return pe - qe; return eff(p) - eff(q) || khz(p.freq) - khz(q.freq); });
    var seen = {}, eveRows = eve.filter(function (r) { var k = r.stn + "|" + r.freq; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 28);
    var eveStn = {}; eve.forEach(function (r) { eveStn[r.stn] = 1; });
    var eveEn = eve.filter(function (r) { return r.lang === "English"; });
    var enStn = {}; eveEn.forEach(function (r) { enStn[r.stn] = 1; });
    // night window 7 PM to 7 AM local for DX targets
    var na = ((19 - off) * 60) % 1440, nb = ((31 - off) * 60) % 1440;
    var dxRows = INTL.filter(function (r) { return r.lang === "English" && G.dxReg.indexOf(originOf(txOf(r))) >= 0 && !NA_T[r.tgt] && overlap(r, na, nb); });
    var dxBy = {}; dxRows.forEach(function (r) { (dxBy[r.stn] = dxBy[r.stn] || []).push(r); });
    var dxList = Object.keys(dxBy).sort().slice(0, 14).map(function (n) { var L = dxBy[n].sort(function (p, q) { return p.s - q.s; }); return [n, L.slice(0, 3)]; });
    // AM: Class A clear channels within 1,000 miles of the reference city, after dark
    var c = G.city, amA = AM_ALL.filter(function (r) { return r[9] === "A" && r[8] > 0; }).map(function (r) { return [r, mi(c[1], c[2], r[5], r[6])]; })
      .filter(function (x) { return x[1] <= 1000; }).sort(function (p, q) { return q[0][8] - p[0][8] || p[1] - q[1]; }).slice(0, 12);
    var cities = AM_CITY_LIST.filter(function (x) { return G.states.indexOf(x.st) >= 0; }).sort(function (p, q) { return p.name < q.name ? -1 : 1; });
    var mons = ["Jan", "Mar", "Jun", "Sep", "Dec"].map(function (m) { var i = { Jan: 0, Mar: 2, Jun: 5, Sep: 8, Dec: 11 }[m], t = sunT(c[1], c[2], 2027, i, 15); return [m, t ? lt(Math.round(t[1] * 60), off) : "\u2014", t ? lt(Math.round(t[0] * 60), off) : "\u2014"]; });
    var qa = "From " + G.name + ", the best shortwave listening is in the evening and overnight, roughly 5 PM to 1 AM local time on the 49, 41 and 31 meter bands. In the current " + esc(SEASON.label) + " schedule, " + Object.keys(eveStn).length + " stations broadcast to North America in that window" + (Object.keys(enStn).length ? ", " + Object.keys(enStn).length + " of them in English" : "") + ". Your best long-distance targets are " + G.dxName + ". On AM, " + amA.length + " clear-channel stations are within 1,000 miles of " + c[0] + " after dark.";
    var b0 = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + qa + "</p>"
      + "<p>" + G.geo + "</p>"
      + "<h2>Your evening listening plan</h2><p>Broadcasts aimed at North America between 5 PM and 1 AM local time (" + esc(G.tzn) + "), from the current schedule. English first. Rebuilt every night from the <a href=\"/how-it-works/\">EiBi schedule</a>.</p>"
      + "<div style=\"overflow-x:auto\"><table><thead><tr><th>Local time</th><th>UTC</th><th>Station</th><th>Frequency</th><th>Language</th></tr></thead><tbody>"
      + eveRows.map(function (r) { var all = ((r.e - r.s) + 1440) % 1440 === 0; return "<tr><td>" + (all ? "24 hours" : lt(r.s, off) + "\u2013" + lt(r.e, off)) + "</td><td>" + (all ? "24 h" : ut(r.s) + "\u2013" + ut(r.e)) + "</td><td>" + stnA(r.stn) + "</td><td><a href=\"/frequency/" + khz(r.freq) + "-khz/\">" + khz(r.freq) + " kHz</a></td><td>" + esc(r.lang) + "</td></tr>"; }).join("")
      + "</tbody></table></div><p style=\"font-size:.85rem\">See every broadcast aimed at North America on the <a href=\"/regions/north-america/\">North America schedule</a>, or what is on right now with the <a href=\"/?page=now\">live tracker</a>.</p>"
      + "<h2>Long-distance targets: " + esc(G.dxName) + "</h2><p>English broadcasts from transmitters in " + esc(G.dxName) + " on the air during your night (7 PM to 7 AM local). They are aimed at other parts of the world, so reception depends on conditions and your antenna; treat these as targets to try, not sure things.</p>"
      + (dxList.length ? "<div style=\"overflow-x:auto\"><table><thead><tr><th>Station</th><th>Transmitter</th><th>Frequency and time (UTC)</th></tr></thead><tbody>" + dxList.map(function (x) { return "<tr><td>" + stnA(x[0]) + "</td><td>" + esc(SITE_NM[txOf(x[1][0])] || SITE_FULL[txOf(x[1][0])] || txOf(x[1][0])) + "</td><td>" + x[1].map(function (r) { return "<a href=\"/frequency/" + khz(r.freq) + "-khz/\">" + khz(r.freq) + " kHz</a> " + (((r.e - r.s) + 1440) % 1440 === 0 ? "24 h" : ut(r.s) + "\u2013" + ut(r.e)); }).join("<br>") + "</td></tr>"; }).join("") + "</tbody></table></div>" : "<p>No English broadcasts from these regions fall in your night hours in the current schedule.</p>")
      + "<h2>Sunset, sunrise and the gray line in " + esc(c[0]) + "</h2><p>Signals change fastest around sunset and sunrise, when the <a href=\"/?page=propagation\">gray line</a> crosses you. Local standard times on the 15th:</p>"
      + "<div style=\"overflow-x:auto\"><table><thead><tr><th>Month</th><th>Sunset</th><th>Sunrise</th></tr></thead><tbody>" + mons.map(function (m) { return "<tr><td>" + m[0] + "</td><td>" + m[1] + "</td><td>" + m[2] + "</td></tr>"; }).join("") + "</tbody></table></div>"
      + "<p>For your exact spot, open the <a href=\"/?page=propagation\">Propagation page</a> and tap <strong>Use my exact location</strong>: the band conditions and the live gray line map will use your location.</p>"
      + "<h2>AM (medium wave) DX from " + esc(G.short) + "</h2><p>" + G.mw + "</p>"
      + "<p>Clear-channel (Class A) stations within 1,000 miles of " + esc(c[0]) + ", the easiest distant AM catches after dark:</p><div style=\"overflow-x:auto\"><table><thead><tr><th>Frequency</th><th>Station</th><th>City</th><th>Distance</th></tr></thead><tbody>"
      + amA.map(function (x) { var r = x[0], us = AM_ST_NAMES[r[4]]; return "<tr><td><a href=\"/am/frequency/" + r[2] + "-khz/\">" + r[2] + " kHz</a></td><td><strong>" + esc(r[1]) + "</strong>" + amNote(r) + "</td><td>" + esc(r[3]) + ", " + r[4] + "</td><td>" + Math.round(x[1]) + " mi</td></tr>"; }).join("") + "</tbody></table></div>"
      + (cities.length ? "<p>Local AM station lists with tonight's sunset times: " + cities.map(function (x) { return "<a href=\"" + x.url + "\">" + esc(x.name) + ", " + x.st + "</a>"; }).join(" \u00b7 ") + ".</p>" : "")
      + "<h2>Noise, weather and season</h2><p>" + G.noise + "</p><ul>"
      + "<li><strong>Find household noise first:</strong> with a battery radio on a quiet frequency, switch breakers off one at a time until the noise drops.</li>"
      + "<li><strong>Get the antenna outside:</strong> even 20 to 30 feet of wire away from the house usually beats any indoor antenna.</li>"
      + "<li><strong>Try a loop:</strong> a <a href=\"/glossary/loop-antenna/\">loop antenna</a> picks up less local electrical noise and can be turned to null a noise source.</li>"
      + "<li><strong>Too noisy at home?</strong> Tune a remote receiver in a quiet spot through your browser: <a href=\"/listen-online/\">listen to shortwave online</a>.</li></ul>"
      + gearBox("Radios that suit " + G.short + " listeners", "Good sensitivity and filters matter more than features. Pair any of these with an outdoor wire or a loop.", 0, false)
      + src0();
    var f = [
      ["What can I hear on shortwave in " + G.short + "?", "In the evening (5 PM to 1 AM local) the current schedule has " + Object.keys(eveStn).length + " stations broadcasting to North America" + (Object.keys(enStn).length ? ", including " + Object.keys(enStn).slice(0, 4).join(", ") : "") + ". Long-distance targets from " + G.name + " are mainly " + G.dxName + "."],
      ["What is the best time for shortwave listening in " + G.short + "?", "Evening and overnight on the 49, 41 and 31 meter bands, plus the hour around sunset and sunrise. In " + c[0] + ", sunset is around " + mons[4][1] + " in mid-December and " + mons[2][1] + " in mid-June (local standard time). Winter nights are the longest and quietest."],
      ["Which AM stations can I hear at night in " + G.short + "?", "The easiest are the 50,000-watt clear-channel stations, such as " + amA.slice(0, 3).map(function (x) { return x[0][1] + " " + x[0][2] + " (" + x[0][3] + ")"; }).join(", ") + ". Use the AM station finder with your ZIP code for a full list."]
    ];
    b0 += seoFaqHtml(f) + seoFaqLd(f) + "<h2>Other regions</h2><div class=\"tags\">" + GUIDES.filter(function (g) { return g !== G; }).map(function (g) { return "<a href=\"/listening-guides/" + g.slug + "/\">" + esc(g.short) + "</a>"; }).join("") + "<a href=\"/listening-guides/\">All regional guides</a></div>";
    write(url.slice(1) + "index.html", shell({
      title: "Shortwave and AM DX in " + G.short + ": Listening Guide",
      desc: "When and what to listen for on shortwave and AM from " + G.name + ": an evening schedule in local time, long-distance targets, clear-channel AM and noise tips.",
      canonical: url, kicker: "Listening Guide \u00b7 " + G.short, h1: "Listening from " + (/^the /.test(G.name) ? "the " : "") + "<span style=\"color:#c0392b\">" + esc(G.name.replace(/^the /, "")) + "</span>", bodyHtml: b0,
      breadcrumbs: [["Home", "/"], ["Listening Guides", "/listening-guides/"], [G.short, url]]
    }));
    urls.push(url);
    built.push({ G: G, url: url, n: Object.keys(eveStn).length });
  });
  function src0() { return "<p style=\"font-size:.85rem\">Shortwave times from the EiBi schedule (" + esc(SEASON.label) + "), rebuilt nightly. AM data from the FCC and ISED Canada. Times shown in local standard time.</p>"; }
  var hb = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> Where you live changes what you hear. Each guide gives an evening listening plan in your local time, the long-distance targets your location favors, clear-channel AM stations in range, sunset times and local noise tips. Pick your region:</p>"
    + "<div class=\"grid\">" + built.map(function (x) { return "<a href=\"" + x.url + "\"><strong>" + esc(x.G.short) + "</strong><span>" + x.G.states.join(", ") + "</span></a>"; }).join("") + "</div>"
    + "<p>Outside the lower 48? See schedules by target region on the <a href=\"/regions/\">regions page</a>, or <a href=\"/am/canada/\">AM stations in Canada</a>.</p>";
  write("listening-guides/index.html", shell({
    title: "Shortwave and AM Listening Guides by US Region",
    desc: "Regional listening guides for US shortwave and AM DXers: evening schedules in local time, best DX targets, clear-channel AM and noise tips.",
    canonical: "/listening-guides/", kicker: "Listening Guides", h1: "Listening Guides <span style=\"color:#c0392b\">by Region</span>", bodyHtml: hb,
    breadcrumbs: [["Home", "/"], ["Listening Guides", "/listening-guides/"]]
  }));
  urls.push("/listening-guides/");
  console.log("Listening guides: " + built.length + " regions");
})();

// 9) "Got a new shortwave radio?" first-night page, rebuilt nightly from the schedule
(function () {
  function khz(f) { return Math.round(parseFloat(f) * 1000); }
  function ut(m) { m = ((m % 1440) + 1440) % 1440; return ("0" + Math.floor(m / 60)).slice(-2) + ("0" + (m % 60)).slice(-2); }
  function lt(m, off) { var t = ((m + off * 60) % 1440 + 1440) % 1440, h = Math.floor(t / 60), mm = t % 60; return (h % 12 || 12) + ":" + ("0" + mm).slice(-2) + (h < 12 ? " am" : " pm"); }
  function ov(r, a, b) { var rs = r.e > r.s ? [[r.s, r.e]] : [[r.s, 1440], [0, r.e]]; return rs.some(function (q) { return q[0] < b && q[1] > a; }); }
  var UTIL = [[2850, 3025], [3400, 3500], [4063, 4438], [4650, 4700], [5450, 5730], [6200, 6525], [6525, 6765], [6850, 7000], [8195, 9040], [10005, 10100], [11175, 11400], [12230, 13360], [15010, 15100], [16360, 17410], [17900, 18030], [21924, 22000]];
  function ok(r) { var k = khz(r.freq); return r.type === "International" && !UTIL.some(function (u) { return k >= u[0] && k <= u[1]; }) && !/pirate|numbers|spy|trading|iqaluit|volmet|time signal|mystery/i.test(r.stn); }
  var NA = { "North America": 1, "E. North America": 1, "W. North America": 1, "C. North America": 1, "USA": 1, "Americas": 1, "Am": 1, "Worldwide": 1 };
  // English, aimed at North America, on the air in the US evening (0000-0500 UTC = 7 pm-midnight Eastern, 4-9 pm Pacific)
  var R = SCH.filter(function (r) { return ok(r) && r.lang === "English" && NA[r.tgt] && ov(r, 0, 300); });
  var base = function (n) { return n.replace(/\s+\d+\s+Nashville, TN$/, " Nashville, TN").replace(/^WBCQ .*/, "WBCQ The Planet"); };
  var by = {}; R.forEach(function (r) { var k = base(r.stn); (by[k] = by[k] || []).push(r); });
  var picks = Object.keys(by).sort(function (a, b) { return by[b].length - by[a].length || (a < b ? -1 : 1); }).slice(0, 9).map(function (k) {
    var seen = {}, L = by[k].filter(function (r) { var q = khz(r.freq); if (seen[q]) return false; seen[q] = 1; return true; }).sort(function (a, b) { return khz(a.freq) - khz(b.freq); }).slice(0, 2);
    return [k, L];
  });
  function stnA(n) { var sl = slug(n); return fs.existsSync(path.join(OUT, "stations", sl, "index.html")) ? "<a href=\"/stations/" + sl + "/\">" + esc(n) + "</a>" : esc(n); }
  var rows = [];
  picks.forEach(function (x) { x[1].forEach(function (r, i) { rows.push("<tr><td>" + (i === 0 ? "<strong>" + stnA(x[0]) + "</strong>" : "") + "</td><td style=\"white-space:nowrap\"><a href=\"/frequency/" + khz(r.freq) + "-khz/\">" + khz(r.freq) + " kHz</a>" + swLogBtn(khz(r.freq), x[0], r.lang || "English") + "<br><span style=\"font-size:.75rem;color:#8a94a6\">" + (((r.e - r.s) + 1440) % 1440 === 0 ? "24 h" : ut(r.s) + "\u2013" + ut(r.e) + " UTC") + "</span></td><td style=\"white-space:nowrap\">" + (((r.e - r.s) + 1440) % 1440 === 0 ? "all evening" : lt(r.s, -5) + " ET<br>" + lt(r.s, -8) + " PT") + "</td></tr>"); }); });
  var h2 = function (t, id) { return "<h2" + (id ? " id=\"" + id + "\"" : "") + ">" + t + "</h2>"; };
  var revs = [["zhiwhis-zws-a330", "ZHIWHIS ZWS-A330"], ["xhdata-d-219", "XHDATA D-219"], ["zhiwhis-zws-802", "ZHIWHIS ZWS-802"], ["choyong-lc100", "Choyong LC100"], ["choyong-wt2", "Choyong WT2"], ["elecevolve-mlite-880", "Elecevolve MLite 880"], ["elecevolve-rt-880x", "Elecevolve RT-880X"], ["radioddity-gs-10b-pro", "Radioddity GS-10B Pro"]].filter(function (x) { return fs.existsSync(path.join(OUT, "reviews", x[0], "index.html")); });
  var qa = "Fully extend the telescopic antenna, stand near a window, and after dark tune the 49 meter band (5900 to 6200 kHz) and the 31 meter band (9400 to 9900 kHz) slowly. Tonight, " + picks.length + " English-language stations are scheduled for North America in the evening, including " + picks.slice(0, 3).map(function (x) { return x[0] + " on " + khz(x[1][0].freq) + " kHz"; }).join(", ") + ". On AM, set the tuning step to 10 kHz and look for distant stations after sunset.";
  var b = "<p style=\"" + AM_QA + "\"><strong>Quick answer:</strong> " + esc(qa) + "</p>"
    + "<p>Just unwrapped a shortwave radio? Welcome to the hobby. This page gets you from the box to your first distant station tonight. It takes about 15 minutes, and the station list below updates every night from the live schedule.</p>"
    + h2("1. The first 10 minutes", "setup") + "<ol style=\"line-height:1.75\">"
    + "<li><strong>Charge it or put in fresh batteries.</strong> Then unplug the USB cable before you listen: many chargers make a buzz that covers weak stations.</li>"
    + "<li><strong>Pull the telescopic antenna all the way out.</strong> Shortwave needs every inch of it. (For AM, the antenna is a ferrite rod inside the radio, so the whip doesn't matter there.)</li>"
    + "<li><strong>Set the AM tuning step to 10 kHz.</strong> In North and South America, AM stations are 10 kHz apart. Some radios ship set to 9 kHz for other parts of the world and then miss most stations here. Your manual explains how to change it; on many models it is a long press on a step or band button with the radio off.</li>"
    + "<li><strong>Set the clock.</strong> Shortwave schedules use UTC. Some radios show two clocks, so set one to UTC. Right now UTC is 5 hours ahead of Eastern time and 8 hours ahead of Pacific (one hour less during daylight time).</li>"
    + "<li><strong>Move away from electronics.</strong> TVs, LED bulbs, routers and computers all make radio noise. A window, a porch or a back yard makes a big difference.</li></ol>"
    + h2("2. Stations to try tonight", "tonight") + "<p>English broadcasts aimed at North America in the evening, from the current " + esc(SEASON.label) + " schedule. Times are when each broadcast starts, shown in UTC and in Eastern / Pacific time. Reception depends on conditions, so try several.</p>"
    + "<div style=\"overflow-x:auto\"><table><thead><tr><th>Station</th><th>Frequency</th><th>Starts</th></tr></thead><tbody>" + rows.join("") + "</tbody></table></div>"
    + "<p style=\"font-size:.9rem\">See everything on the air right now with the <a href=\"/?page=now\">live tracker</a>, or tonight's full list on the <a href=\"/tonight/\">tonight page</a>. For a plan in your own time zone, open your <a href=\"/listening-guides/\">regional listening guide</a>.</p>"
    + fbInvite("Stuck, or just heard your first station?", "Tell us in the HQ Shortwave Radio Listeners group. Say which radio you have and what you hear, and other listeners can help.")
    + h2("3. Where to tune, and when") + "<ul style=\"line-height:1.75\">"
    + "<li><strong>After dark:</strong> the 49 m band (5900 to 6200 kHz), 41 m (7200 to 7450 kHz) and 31 m (9400 to 9900 kHz). This is where most beginners hear their first stations.</li>"
    + "<li><strong>Daytime:</strong> the higher bands, 25 m (11600 to 12100 kHz), 19 m (15100 to 15800 kHz) and 16 m (17480 to 17900 kHz).</li>"
    + "<li><strong>Tune slowly.</strong> Use 5 kHz steps on shortwave and pause on anything that sounds like a voice or music. Then check what you heard on the <a href=\"/frequency/\">frequency pages</a>.</li></ul>"
    + "<p>Why the bands change with the time of day: <a href=\"/?page=propagation\">propagation and the gray line</a>.</p>"
    + h2("4. \"I only hear static\": quick fixes", "static") + "<ul style=\"line-height:1.75\">"
    + "<li><strong>Wrong band for the time of day.</strong> Higher bands go quiet at night; lower bands are weak in the middle of the day. Swap between 49 m and 19 m to test.</li>"
    + "<li><strong>Indoors near electronics.</strong> Walk the radio to a window or outside. If the noise drops, it was coming from inside the house.</li>"
    + "<li><strong>Charging while listening.</strong> Unplug the USB cable and run on battery.</li>"
    + "<li><strong>Antenna not extended,</strong> or folded down. Pull it all the way out and try different angles.</li>"
    + "<li><strong>Bad conditions.</strong> Geomagnetic storms can wipe out the bands for a day or two. Check <a href=\"/?page=propagation\">current conditions</a>, and try again tomorrow night.</li>"
    + "<li><strong>Still nothing?</strong> Add a few meters of wire clipped to the whip and run it out a window. It is the cheapest big upgrade there is. More ideas: <a href=\"/best-antennas-for-apartments/\">antennas for small spaces</a>.</li></ul>"
    + hearBetter("first", "Three small things that help beginners most")
    + h2("5. What the buttons mean") + "<ul style=\"line-height:1.75\">"
    + "<li><strong>ATS / ETM / auto scan:</strong> scans a band and stores what it finds. Run it after dark on shortwave so it catches the evening stations.</li>"
    + "<li><strong>Bandwidth / filter:</strong> narrower cuts interference from a station next door; wider sounds better on a strong signal.</li>"
    + "<li><strong>SSB (USB / LSB):</strong> for ham radio, aviation and marine voice. Broadcast stations use regular AM. See <a href=\"/best-ssb-shortwave-radio/\">SSB radios explained</a>.</li>"
    + "<li><strong>Sync AM:</strong> reduces fading distortion on weak broadcast stations, if your radio has it.</li>"
    + "<li><strong>Fine tune / 1 kHz step:</strong> centers a station exactly, useful for weak signals.</li>"
    + "<li><strong>LW and MW:</strong> MW is the regular AM band; LW (longwave) is mostly used outside the Americas.</li></ul>"
    + h2("6. Your first AM DX tonight", "am") + "<p>Your new radio is also an AM DX receiver. After sunset, AM signals travel hundreds of miles.</p><ol style=\"line-height:1.75\">"
    + "<li>Find the stations that reach you: search your ZIP in the <a href=\"/am/stations/\">AM station finder</a> with <strong>Night</strong> selected.</li>"
    + "<li>Hear something you don't recognize? Type the frequency in the finder with your ZIP code to see the most likely station.</li>"
    + "<li>Turn the radio slowly: AM signals fade and peak as the built-in antenna points different ways. Log what you hear in your free <a href=\"/am/log/\">AM DX log</a>.</li></ol>"
    + (revs.length ? h2("7. Got one of these radios?") + "<p>Our hands-on reviews include setup tips for each model:</p><div class=\"tags\">" + revs.map(function (x) { return "<a href=\"/reviews/" + x[0] + "/\">" + esc(x[1]) + "</a>"; }).join("") + "</div>" : "")
    + h2("Where to go next") + "<ul style=\"line-height:1.75\"><li><a href=\"/shortwave-listening-guide/\">The complete beginner's guide</a></li><li><a href=\"/listening-guides/\">Listening guide for your region</a></li><li><a href=\"/how-to-listen-to-shortwave-radio-online/\">Listen online through remote receivers</a></li><li><a href=\"/am/\">AM DXing</a> and clubs like <a href=\"/am/#clubs\">IRCA</a></li></ul>";
  var f = [
    ["How do I use my new shortwave radio?", "Charge it, pull the telescopic antenna all the way out, stand near a window, and after dark tune the 49 and 31 meter bands slowly in 5 kHz steps. Set the AM step to 10 kHz if you are in the Americas."],
    ["Why can't I hear anything on my new shortwave radio?", "The usual causes are listening on the wrong band for the time of day, being indoors near electronics, listening while it charges, or poor conditions. Try the 49 meter band after dark next to a window, on battery power."],
    ["What shortwave stations can I hear tonight?", "In the current schedule, English broadcasts aimed at North America in the evening include " + picks.slice(0, 5).map(function (x) { return x[0] + " (" + khz(x[1][0].freq) + " kHz)"; }).join(", ") + "."],
    ["Should I set my radio to 9 kHz or 10 kHz on AM?", "10 kHz in North, Central and South America, where AM stations are spaced 10 kHz apart. 9 kHz is used in Europe, Africa, Asia and Oceania."]
  ];
  b += seoFaqHtml(f) + seoFaqLd(f);
  write("new-shortwave-radio/index.html", shell({
    title: "Got a New Shortwave Radio? Your First Night (Start Here)",
    desc: "Just got a shortwave radio? Set it up in 10 minutes, see which stations you can hear tonight, fix static, and try your first AM DX.",
    canonical: "/new-shortwave-radio/", kicker: "Start Here \u00b7 New Radio", h1: "Got a New <span style=\"color:#c0392b\">Shortwave Radio?</span>", bodyHtml: b,
    breadcrumbs: [["Home", "/"], ["Beginner's Guide", "/shortwave-listening-guide/"], ["New Radio", "/new-shortwave-radio/"]]
  }));
  urls.push("/new-shortwave-radio/");
  XMAS.build();
  console.log("New radio page: " + picks.length + " stations tonight");
})();

// ── Handheld radios with shortwave (/handheld-radios-with-shortwave/) ──
var hhFaq = [
  ["Can a handheld radio receive shortwave?", "Some can. The Radioddity GS-10B Pro is a ham handheld transceiver that also receives AM, FM, shortwave, air band, weather and CB. Pocket receivers like the ZHIWHIS ZWS-A330 and Elecevolve MLite-880 cover shortwave but do not transmit."],
  ["Do I need a license to use a handheld radio?", "Listening needs no license. Transmitting on ham radio bands with a handheld such as the GS-10B Pro requires an amateur radio license in the United States. A receiver-only radio does not need one."],
  ["Which handheld radio is best for shortwave?", "For shortwave listening, a dedicated pocket receiver with SSB and a good antenna usually beats a ham handheld. A ham handheld is the better pick if you also want to transmit on VHF/UHF and use shortwave receive as a bonus."],
  ["Are handheld radios good for emergency kits?", "Yes. Pick one with weather reception, a replaceable or USB-C rechargeable battery, and a speaker you can hear outdoors. See the ZHIWHIS ZWS-A330 review for a go-bag perspective."]
];
var hhBody = "<p class=\"lede\">Most handheld radios are built for talking, not for shortwave. A few do both: they work as a two-way handheld or a pocket receiver, and also pick up shortwave, air band and weather. These are the handheld radios we have tested, with the trade-offs.</p>"
  + "<h2>Radioddity GS-10B Pro: Ham Handheld With Shortwave Receive</h2><p>A dual-band ham handheld transceiver (8 W high power, 1,000 channels, color TFT screen, USB-C charging) that also receives AM, FM, shortwave, air band, weather, VHF and UHF. You need an amateur license to transmit, but anyone can listen. <a href=\"/reviews/radioddity-gs-10b-pro/\">Read the full GS-10B Pro review</a>.</p>"
  + "<h2>ZHIWHIS ZWS-A330: Pocket Multi-Band Receiver</h2><p>A shirt-pocket radio with AM, FM, shortwave with SSB, air band, CB, NOAA weather with alerts, VHF/UHF, microSD recording and Bluetooth. It receives only. The air band is excellent, and a plug-in ferrite rod pulled in AM stations up to 814 miles away. <a href=\"/reviews/zhiwhis-zws-a330/\">Read the full A330 review</a>.</p>"
  + "<h2>Elecevolve MLite-880: Portable DSP Receiver</h2><p>A compact DSP receiver with a waterfall display and a numeric keypad. Air band came in clearly on the stock whip, and narrow filtering plus noise reduction made weak signals usable. <a href=\"/reviews/elecevolve-mlite-880/\">Read the MLite-880 review</a>.</p>"
  + "<h2>Elecevolve RT-880X: Coming Soon</h2><p>A pocket DSP receiver on the NXP TEF6686 chip with a 320\u00d7240 color touchscreen, air band, RDS and LW/MW/SW/FM. Our hands-on review is in progress. <a href=\"/reviews/elecevolve-rt-880x/\">See the RT-880X preview</a>.</p>"
  + "<h2>Which Should You Choose?</h2><ul>"
  + "<li><strong>You want to transmit and listen:</strong> a ham handheld such as the GS-10B Pro (needs a license to transmit).</li>"
  + "<li><strong>You want a go-bag or outdoor receiver:</strong> the ZHIWHIS ZWS-A330.</li>"
  + "<li><strong>You want DSP filtering and a waterfall:</strong> the Elecevolve MLite-880.</li></ul>"
  + "<p>New to shortwave? Start with our <a href=\"/best-shortwave-radios-for-beginners/\">best radios for beginners</a>, or try a WebSDR on the <a href=\"/listen-online/\">Listen Online</a> page first.</p>"
  + seoFaqHtml(hhFaq) + seoFaqLd(hhFaq)
  + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/?page=reviews\">All Reviews</a><a href=\"/am-radio-dx-guide/\">AM Radio DX Guide</a><a href=\"/listen-online/\">Listen Online</a><a href=\"/best-antennas-for-apartments/\">Antennas</a></div>";
write("handheld-radios-with-shortwave/index.html", shell({
  title: "Handheld Radios With Shortwave: Tested Picks (" + YR + ") | ShortwaveHQ",
  desc: "Handheld radios that also receive shortwave, air band and weather: the GS-10B Pro, ZWS-A330, MLite-880 and RT-880X, with honest trade-offs and who each suits.",
  canonical: "/handheld-radios-with-shortwave/", kicker: "Guide \u00b7 Handheld Radios \u00b7 " + YR,
  h1: "Handheld Radios <span style=\"color:#c0392b\">With Shortwave</span>", bodyHtml: hhBody,
  breadcrumbs: [["Home", "/"], ["Handheld Radios With Shortwave", "/handheld-radios-with-shortwave/"]]
}));
urls.push("/handheld-radios-with-shortwave/");

// ── Black Friday / holiday deals guide (/black-friday-shortwave-radio-deals/) ──
// No prices or discounts are stated: Amazon prices change hourly, so every
// pick links to the live listing and the page teaches how to judge a deal.
(function () {
  var BF = [
    ["tecsun-pl-330", "Best overall gift", "Covers the whole shortwave range with SSB and synchronous AM in a shirt-pocket radio, and charges over USB-C. A favorite in the hobby for good reason."],
    ["xhdata-d-219", "Best stocking stuffer", "The cheapest way to hear shortwave. A simple needle dial on two AA batteries, no screens or menus. We tested it.", "/reviews/xhdata-d-219/"],
    ["xhdata-d-808", "Best value with SSB", "Full shortwave with SSB, plus the aircraft band and RDS on FM, on a rechargeable 18650 cell. A lot of radio for a budget price."],
    ["c-crane-skywave-ssb-2", "Best for travelers", "Pocket-size and runs on two AA cells, with SSB, the aircraft band and NOAA weather alerts. A good pick for anyone who camps or travels."],
    ["tecsun-pl-990x", "Best for the serious listener", "Tecsun's flagship portable: SSB, synchronous AM and 3,150 memories in a radio built for long sessions at home."],
    ["sangean-ats-909x2", "Best premium portable", "A big tabletop-style portable with 1,674 memories, SSB, the aircraft band, and a wind-up wire antenna in the box."],
    ["zhiwhis-zws-a330", "Best do-everything receiver", "Shortwave with SSB, plus CB, aircraft, VHF/UHF and NOAA weather, and it records to a microSD card. We tested it.", "/reviews/zhiwhis-zws-a330/"],
    ["rtl-sdr-blog-v4l", "Best for computer tinkerers", "Plugs into a computer and shows the band as a live waterfall. Covers shortwave through its built-in upconverter, plus VHF and UHF."]
  ].filter(function (p) { var r = GEAR[p[0]]; return r && /amazon\.com\/(dp|s)/.test(r.buy || ""); });
  if (BF.length < 5) return;
  var body = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> The best shortwave radio gift for most people is the <strong>Tecsun PL-330</strong>, a pocket radio with full shortwave, SSB and synchronous AM. For a budget gift or stocking stuffer, the <strong>XHDATA D-219</strong> is simple and runs on AA batteries. Add a wire antenna kit and they're set.</p>"
    + "<p class=\"lede\">A shortwave radio is a great gift for anyone curious about what's on the air, from a teenager into gadgets to someone who grew up listening to world radio. These are the radios worth giving, who each one suits, and how to tell a real holiday deal from a fake one.</p>"
    + "<p style=\"font-size:.85rem\">We don't list prices here because Amazon's change by the hour. Every button opens the live listing, so you see today's real price. <strong>Ordering for the holidays?</strong> Check the delivery date on the Amazon listing before you buy, and look for the extended holiday return window on your order page.</p>"
    + "<h2>The picks</h2>"
    + BF.map(function (p) {
      var r = GEAR[p[0]];
      return "<div style=\"background:#181c22;border:1px solid #3a4252;border-radius:6px;padding:1rem 1.1rem;margin:0 0 1rem\">"
        + "<div class=\"kick\" style=\"margin:0 0 .25rem\">" + esc(p[1]) + "</div>"
        + "<h3 style=\"font-family:Syne,sans-serif;font-size:1.1rem;margin:0 0 .45rem\">" + esc(r.name) + "</h3>"
        + "<p style=\"margin:0 0 .55rem\">" + esc(p[2]) + "</p>"
        + "<p style=\"margin:0 0 .4rem;font-size:.82rem;color:#b4c0d0\">SSB: " + (r.ssb === true ? "yes" : r.ssb === "software" ? "yes (software)" : "no") + " · Power: " + esc(String(r.power || "see listing")) + "</p>"
        + "<p style=\"margin:0\"><a class=\"cta\" href=\"" + esc(r.buy) + "\" target=\"_blank\" rel=\"nofollow sponsored noopener\">Check today's price on Amazon</a>"
        + (p[3] ? "<a class=\"cta o\" href=\"" + p[3] + "\">Read our review</a>" : "<a class=\"cta o\" href=\"/radios/" + r.slug + "/\">Full specs</a>") + "</p></div>";
    }).join("")
    + "<h2>Don't forget an antenna</h2><p>The cheapest upgrade for any portable is a few meters of wire clipped to the antenna jack. It often makes more difference than the radio itself. <a href=\"https://www.amazon.com/s?tag=shortwave1877-20&k=shortwave+longwire+antenna+kit\" target=\"_blank\" rel=\"nofollow sponsored noopener\">Shortwave wire antenna kits on Amazon</a>. For apartments, see our <a href=\"/best-antennas-for-apartments/\">antenna guide</a>.</p>"
    + "<h2>How to tell if it's a real deal</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>Check the price history.</strong> Free tools like camelcamelcamel and Keepa show what an Amazon listing has actually sold for. A \"40% off\" sale is no deal if the price was raised the week before.</li>"
    + "<li><strong>Ignore the \"List Price.\"</strong> The crossed-out price is often a number the radio rarely sells for.</li>"
    + "<li><strong>Check who's selling it.</strong> Look for the brand's own store or Amazon itself, so returns and warranty are easy.</li>"
    + "<li><strong>Match the model exactly.</strong> Similar names hide different radios. Make sure the listing says the exact model, and whether a battery is included.</li>"
    + "<li><strong>Check the return date.</strong> Holiday orders often get a longer return window. Your order page shows the date, which matters for a gift.</li></ul>"
    + "<h2>Which one should I get?</h2><ul style=\"margin:0 0 1rem 1.2rem;line-height:1.75\">"
    + "<li><strong>A gift for someone new to radio:</strong> the XHDATA D-219 for simple, or the Tecsun PL-330 if they'll stick with it.</li>"
    + "<li><strong>You want to hear ham radio too:</strong> anything with SSB, like the PL-330, D-808 or Skywave SSB 2.</li>"
    + "<li><strong>For camping and emergencies:</strong> the C.Crane Skywave SSB 2, for its NOAA weather alerts on AA batteries.</li>"
    + "<li><strong>For a home listening setup:</strong> the Tecsun PL-990x or Sangean ATS-909X2, plus a wire antenna.</li></ul>"
    + "<p>Once it arrives, use our <a href=\"/\">live search</a> to see what's on the air right now, and <a href=\"/tonight/\">Tonight</a> for the best stations to try first. Comparing more models? See the <a href=\"/radios/\">radio database</a> and <a href=\"/best-shortwave-radios-for-beginners/\">best radios for beginners</a>.</p>"
    + "<p style=\"font-size:.75rem;color:#b4c0d0\">Amazon links are affiliate links: ShortwaveHQ earns from qualifying purchases at no extra cost to you. Specs come from manufacturer data in our <a href=\"/radios/\">radio database</a>.</p>";
  var bfFaq = [
    ["Is the holiday season a good time to buy a shortwave radio?", "Often, yes. Many radios sold on Amazon drop in price around Black Friday, Cyber Monday and the holidays. Check the listing's price history with a tool like camelcamelcamel or Keepa to confirm a discount is real."],
    ["What is the best shortwave radio to give as a gift?", "The Tecsun PL-330 is the best all-round pick: full shortwave coverage with SSB and synchronous AM in a pocket-size radio. For a low-cost stocking stuffer, the XHDATA D-219 is simple and runs on AA batteries."],
    ["Do I need SSB?", "Only if you want to hear ham radio and other voice traffic that uses single sideband. For international broadcast stations, a radio without SSB is fine."],
    ["Do I need an antenna?", "Every portable has a built-in telescopic antenna, but a few meters of wire clipped to the antenna jack is the cheapest upgrade and often improves reception a lot."]
  ];
  body += "<h2>Gift ideas by interest</h2><div class=\"tags\"><a href=\"/best-ssb-shortwave-radio/\">For the ham-curious: SSB radios</a><a href=\"/am/best-radio-for-am-dx/\">For night owls: AM DX radios</a><a href=\"/best-emergency-radio-with-shortwave/\">For preppers: emergency radios</a><a href=\"/best-sdr-for-shortwave/\">For techies: SDRs</a></div>";
  body += seoFaqHtml(bfFaq) + seoFaqLd(bfFaq)
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/?page=reviews\">All Reviews</a><a href=\"/radios/\">Radio Database</a><a href=\"/compare/\">Compare Radios</a><a href=\"/handheld-radios-with-shortwave/\">Handheld Radios With Shortwave</a><a href=\"/best-antennas-for-apartments/\">Antennas</a></div>";
  write("black-friday-shortwave-radio-deals/index.html", shell({
    title: "Best Shortwave Radio Gifts " + YR + ": Picks for Every Budget",
    desc: "The best shortwave radios to give as gifts in " + YR + ": pocket, budget, travel, emergency and serious-listener picks, plus how to spot a real holiday deal.",
    canonical: "/black-friday-shortwave-radio-deals/", kicker: "Gift Guide",
    h1: "Shortwave Radio <span style=\"color:#c0392b\">Gift Guide</span>", bodyHtml: body,
    breadcrumbs: [["Home", "/"], ["Shortwave Radio Gift Guide", "/black-friday-shortwave-radio-deals/"]]
  }));
  urls.push("/black-friday-shortwave-radio-deals/");
})();

// ── Numbers Stations Explained ───────────────────────────────────
// The "on the schedule now" list is generated from the live data, so it
// never links to a station page that doesn't exist this season.
var nsLiveHtml = "", nsLiveCount = 0;
(function () {
  var names = stationNames.filter(function (n) {
    if (isPlaceholder(n) || !stationSlug[n]) return false;
    return byStation[n].some(function (r) { return r.type === "Numbers"; }) || /Buzzer|UVB-76|Squeaky Wheel|Pip\b/i.test(n);
  });
  if (!names.length) { nsLiveHtml = "<p>No numbers stations are listed in the current " + SEASON.label + " schedule. Numbers stations don't publish schedules, so the hobby tracks them through listener logs.</p>"; return; }
  nsLiveCount = names.length;
  nsLiveHtml = "<h2>Numbers and mystery stations on the schedule now</h2><p>Listed in the current EIBI " + SEASON.label + " schedule, compiled from hobbyist logs. Times are UTC and these stations can change without notice.</p><table><thead><tr><th>Station</th><th>Frequencies (kHz)</th><th>Language</th></tr></thead><tbody>";
  names.forEach(function (n) {
    var rs = byStation[n];
    nsLiveHtml += "<tr><td><a href=\"/stations/" + stationSlug[n] + "/\">" + esc(n) + "</a></td><td>" + uniq(rs.map(function (r) { return String(kHz(r.freq)); })).sort(function (x, y) { return x - y; }).slice(0, 8).map(function (k) { return byFreq[k] ? "<a href=\"/frequency/" + k + "-khz/\">" + k + "</a>" : k; }).join(", ") + "</td><td>" + esc(uniq(rs.map(function (r) { return r.lang; }).filter(Boolean)).slice(0, 3).join(", ")) + "</td></tr>";
  });
  nsLiveHtml += "</tbody></table>";
})();
var nsBody = "<p style=\"font-size:.92rem;background:#181c22;border:1px solid #3a4252;border-radius:6px;padding:.7rem .9rem;margin:.6rem 0\"><strong>Quick answer:</strong> A numbers station is a shortwave broadcast that reads out strings of numbers or letters, widely believed to be one-time-pad coded messages for intelligence agents. They are still on the air" + (nsLiveCount ? ", and several are in this season's schedule" : "") + ". The most famous, <a href=\"/stations/uvb-76/\">UVB-76 \u201cThe Buzzer\u201d</a>, is a Russian military marker on 4625 kHz. See the <a href=\"/numbers-stations-list/\">full frequency list</a>.</p>"
  + "<p class=\"lede\">Tune across the shortwave bands at the right hour and you may stumble onto something genuinely eerie: a flat, robotic voice reading strings of numbers or letters, over and over, for no apparent audience. These are numbers stations \u2014 and despite decades of speculation, they're one of the few genuinely unresolved mysteries still broadcasting in the open, right now, on frequencies anyone can tune.</p>"
  + "<h2>What Are Numbers Stations?</h2><p>A numbers station is a shortwave broadcast, usually voice (sometimes Morse code or digital tones), that reads sequences of numbers, letters, or words in a fixed, repetitive format \u2014 often introduced by a distinctive tune or tone sequence, then groups of five digits read aloud, then silence until the next scheduled transmission.</p>"
  + "<h2>Who's Actually Behind Them?</h2><p>Intelligence agencies are the widely accepted explanation, and it's one of the rare conspiracy-adjacent theories with real, documented backing. Numbers stations are believed to transmit one-time-pad encoded messages to field agents \u2014 a system that's actually unbreakable if used correctly, because the encryption key is used only once and never reused. Several governments, including the US, UK, Cuba, and Russia, have been linked to specific stations over the decades, though none officially confirm it.</p>"
  + "<h2>Famous Numbers Stations</h2><p>Hobbyists identify numbers stations with the ENIGMA 2000 system: <strong>E</strong> for English voice, <strong>S</strong> for Slavic languages, <strong>V</strong> for other languages and <strong>M</strong> for Morse. A few are legendary. The <strong>Lincolnshire Poacher</strong> (E03), a British station named after the folk tune it played between messages, went silent in 2008. <strong>UVB-76 \u201cThe Buzzer\u201d</strong> on 4625 kHz, a Russian military channel, has sent a near-continuous buzzing tone since the Cold War, occasionally interrupted by cryptic voice messages.</p>"
  + nsLiveHtml
  + "<h2>How to Find and Listen to Them</h2><p>Numbers stations don't publish official schedules \u2014 everything known about their timing comes from decades of hobbyist logging. See the full <a href=\"/numbers-stations-list/\">numbers stations frequency list</a>, check our <a href=\"/\">live tracker</a> for currently scheduled transmissions, or browse frequencies directly on our <a href=\"/frequency/\">frequency list</a>. Any basic shortwave radio can pick these up; no special equipment is needed, just patience and the right time of day.</p>"
  + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/numbers-stations-list/\">Numbers Station Frequency List</a><a href=\"/stations/\">All Stations</a><a href=\"/listen-online/\">Listen Online Now</a><a href=\"/best-shortwave-radios-for-beginners/\">Best Beginner Radios</a></div>";
write("numbers-stations-explained/index.html", shell({
  title: "Number Stations Explained: What They Are & How to Listen",
  desc: "What numbers stations are, who broadcasts them and how to find them: the Lincolnshire Poacher, UVB-76 \u201cThe Buzzer\u201d and the ones on the schedule now.",
  canonical: "/numbers-stations-explained/", kicker: "Explainer \u00b7 Shortwave Mysteries",
  h1: "Numbers Stations, <span style=\"color:#c0392b\">Explained</span>", bodyHtml: nsBody,
  breadcrumbs: [["Home", "/"], ["Numbers Stations Explained", "/numbers-stations-explained/"]]
}));
urls.push("/numbers-stations-explained/");

// ── Best Antennas for Apartment Dwellers ─────────────────────────
var apBody = "<p class=\"lede\">Not having a backyard for a full-size wire antenna doesn't mean weak shortwave reception. Apartment and HOA-restricted listeners have real, effective options \u2014 you just need to pick the right category for your situation.</p>"
  + "<h2>Best Overall: Small Active Loop Antennas</h2><p>An active loop antenna (roughly 1\u20133 feet in diameter) sits on a desk, windowsill, or balcony rail and uses a small amplifier to make up for its compact size. This is the single best solution for most apartment dwellers \u2014 no permanent installation, no landlord conversation required, and genuinely competitive performance versus a large outdoor wire.</p>"
  + "<h2>Stealth Option: Compact/Concealed Antennas</h2><p>Purpose-built compact antennas designed to be inconspicuous \u2014 mounted behind furniture, along a windowsill, or disguised as ordinary household items \u2014 are worth considering if you're in a strict no-visible-antenna building. They trade a little performance for genuine invisibility.</p>"
  + "<h2>Budget Option: Longwire Indoor Antenna</h2><p>A simple length of wire run around a room (along a baseboard, behind curtains, up a wall) still meaningfully improves reception over a radio's stock telescopic whip, and costs almost nothing. It's the lowest-effort upgrade if you're not ready to invest in an active loop.</p>"
  + "<h2>What to Avoid</h2><p>Skip anything requiring permanent outdoor mounting or running wire outside a window if your lease or HOA prohibits visible modifications \u2014 not worth the conflict when indoor and balcony-friendly options perform well.</p>"
  + "<h2>Pairing With a Radio</h2><p>Any of these antennas noticeably improves reception on our <a href=\"/best-shortwave-radios-for-beginners/\">recommended beginner radios</a>, especially models with an external antenna jack rather than only a telescopic whip.</p>"
  + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/best-shortwave-radios-for-beginners/\">Best Beginner Radios</a><a href=\"/listen-online/\">Listen Online Now</a><a href=\"/stations/\">All Stations</a></div>";
write("best-antennas-for-apartments/index.html", shell({
  title: "Best Antennas for Apartment Dwellers & Small Spaces (" + YR + ") | ShortwaveHQ",
  desc: "The best shortwave antennas for apartments, HOAs, and small spaces \u2014 active loop antennas, stealth options, and budget indoor wire setups that actually work.",
  canonical: "/best-antennas-for-apartments/", kicker: "Buying Guide \u00b7 Small-Space Listening",
  h1: "Best Antennas for <span style=\"color:#c0392b\">Apartment Dwellers</span>", bodyHtml: apBody,
  breadcrumbs: [["Home", "/"], ["Antennas for Apartments", "/best-antennas-for-apartments/"]]
}));
urls.push("/best-antennas-for-apartments/");

// ── Shortwave Schedules by Country ───────────────────────────────
// ── Schedules by Country: built from the transmitter site in the schedule (EIBI), not a hand list ──
// A page exists for each country hosting transmitters used by at least CTRY_MIN broadcast stations.
var CTRY_MIN = 3;
var CTRY_UTIL = [[2850, 3025], [3400, 3500], [4063, 4438], [4650, 4700], [5450, 5730], [6200, 6525], [6525, 6765], [6850, 7000], [8195, 9040], [10005, 10100], [11175, 11400], [12230, 13360], [15010, 15100], [16360, 17410], [17900, 18030], [21924, 22000]];
function ctryBroadcast(r) {
  var t = txOf(r); if (!r || r.type !== "International" || !t || t === "Clandestine" || t === "XUU" || t === "Unknown") return false;
  if (isPlaceholder(r.stn)) return false;
  var k = kHz(r.freq);
  if (CTRY_UTIL.some(function (u) { return k >= u[0] && k < u[1]; })) return false;
  return !/pirate|numbers|spy|trading|iqaluit|volmet|time signal/i.test(r.stn);
}
var TXC = {};
SCH.forEach(function (r) {
  if (!ctryBroadcast(r) || !byStation[r.stn] || !stationSlug[r.stn]) return;
  var c = SITE_FULL[txOf(r)] || txOf(r);
  (TXC[c] = TXC[c] || {})[r.stn] = (TXC[c][r.stn] || []).concat([r]);
});
var countryNames = Object.keys(TXC).filter(function (c) { return Object.keys(TXC[c]).length >= CTRY_MIN; })
  .sort(function (a, b) { return Object.keys(TXC[b]).length - Object.keys(TXC[a]).length || (a < b ? -1 : 1); });
var countrySlug = {};
countryNames.forEach(function (c) { countrySlug[c] = slug(c); });
var cIndexGrid = "";
countryNames.forEach(function (cname) {
  var stMap = TXC[cname], cStations = Object.keys(stMap).sort();
  var nRows = cStations.reduce(function (t, n) { return t + stMap[n].length; }, 0);
  var allF = uniq([].concat.apply([], cStations.map(function (n) { return stMap[n].map(function (r) { return kHz(r.freq); }); })));
  cIndexGrid += "<a href=\"/schedules-by-country/" + countrySlug[cname] + "/\">" + esc(cname) + "<span>" + cStations.length + " stations</span></a>";
  var rows = cStations.map(function (n) {
    var rr = stMap[n];
    var fr = uniq(rr.map(function (r) { return kHz(r.freq); })).sort(function (a, b) { return a - b; });
    var lg = uniq(rr.map(function (r) { return r.lang || ""; }).filter(Boolean));
    return "<tr><td><a href=\"/stations/" + stationSlug[n] + "/\">" + esc(n) + "</a></td><td>" + fr.slice(0, 8).map(function (k) { return "<a href=\"/frequency/" + k + "-khz/\">" + k + "</a>"; }).join(", ") + (fr.length > 8 ? " +" + (fr.length - 8) + " more" : "") + "</td><td>" + esc(lg.slice(0, 4).join(", ") + (lg.length > 4 ? " +" + (lg.length - 4) : "")) + "</td></tr>";
  }).join("");
  var cBody = "<p class=\"lede\">" + cStations.length + " shortwave broadcasters use transmitters located in " + esc(cname) + " in the current EIBI " + SEASON.label + " schedule, on " + allF.length + " frequencies (" + nRows + " scheduled transmissions).</p>"
    + "<p>This list is grouped by <strong>where the transmitter is</strong>, not where the broadcaster is based. Broadcasters based elsewhere that rent airtime on transmitters in " + esc(cname) + " are included; a station's broadcasts from transmitters in other countries are listed under those countries. Utility, time-signal, numbers and pirate stations are not included.</p>"
    + "<table><thead><tr><th>Station</th><th>Frequencies from " + esc(cname) + " (kHz)</th><th>Languages</th></tr></thead><tbody>" + rows + "</tbody></table>"
    + "<p style=\"font-size:.8rem;color:#9c8e81\">Source: EIBI shortwave schedule (" + SEASON.label + "), updated daily. Open a station for its full schedule with UTC times.</p>"
    + "<h2>Browse More</h2><div class=\"tags\"><a href=\"/schedules-by-country/\">All Countries</a><a href=\"/stations/\">All Stations A\u2013Z</a><a href=\"/listen-online/\">Listen Online Now</a></div>";
  write("schedules-by-country/" + countrySlug[cname] + "/index.html", shell({
    title: "Shortwave Schedules from " + cname + " (" + YR + ") | ShortwaveHQ",
    desc: cStations.length + " shortwave stations broadcast from transmitters in " + cname + " in the " + SEASON.label + " schedule: frequencies and languages, updated daily.",
    canonical: "/schedules-by-country/" + countrySlug[cname] + "/", kicker: "Schedules by Country",
    h1: "Shortwave Broadcasts from <span style=\"color:#c0392b\">" + esc(cname) + "</span>", bodyHtml: cBody,
    breadcrumbs: [["Home", "/"], ["Schedules by Country", "/schedules-by-country/"], [cname, "/schedules-by-country/" + countrySlug[cname] + "/"]]
  }));
  urls.push("/schedules-by-country/" + countrySlug[cname] + "/");
});
var cxBody = "<p class=\"lede\">Shortwave broadcasts grouped by the country where the <strong>transmitter</strong> is located, from the current EIBI " + SEASON.label + " schedule. " + countryNames.length + " countries host transmitters used by " + CTRY_MIN + " or more broadcast stations.</p><div class=\"grid\">" + cIndexGrid + "</div>"
  + "<p style=\"font-size:.85rem\">Looking for stations aimed at your country instead? See <a href=\"/regions/\">shortwave by target region</a>.</p>";
write("schedules-by-country/index.html", shell({
  title: "Shortwave Schedules by Country (" + YR + ") | ShortwaveHQ",
  desc: "Shortwave broadcasts grouped by the country where the transmitter is located, with stations, frequencies and languages from the live " + SEASON.label + " schedule.",
  canonical: "/schedules-by-country/", kicker: "Schedules by Country",
  h1: "Shortwave Schedules by <span style=\"color:#c0392b\">Country</span>", bodyHtml: cxBody,
  breadcrumbs: [["Home", "/"], ["Schedules by Country", "/schedules-by-country/"]]
}));
urls.push("/schedules-by-country/");

// ── Language & region landing pages ──────────────────────────────
function segSchedTable(rows, max) {
  var sorted = rows.slice().sort(function (a, b) { return a.s - b.s || kHz(a.freq) - kHz(b.freq); });
  var seen = {}, uniqRows = [];
  for (var i = 0; i < sorted.length; i++) { var k0 = sorted[i].stn + "|" + sorted[i].freq + "|" + sorted[i].s; if (!seen[k0]) { seen[k0] = 1; uniqRows.push(sorted[i]); } }
  var shown = uniqRows.slice(0, max);
  var t = "<table><tr><th>Time (UTC)</th><th>Frequency</th><th>Station</th><th>Language</th><th>Target</th></tr>";
  for (var j = 0; j < shown.length; j++) {
    var r = shown[j], kk = String(kHz(r.freq));
    t += "<tr><td>" + fmtSched(r) + "</td><td>" + freqLinkHtml(kk) + "</td><td>" + stnLinkHtml(r.stn) + "</td><td>" + esc(r.lang || "—") + "</td><td>" + esc(r.tgt || "—") + "</td></tr>";
  }
  return { html: t + "</table>", shown: shown.length, total: uniqRows.length };
}
function segPage(kind, name, rows) {
  var isLang = kind === "language";
  var sl = slug(name), base = isLang ? "/languages/" : "/regions/";
  var stnCounts = {}, freqCounts = {}, i;
  for (i = 0; i < rows.length; i++) { stnCounts[rows[i].stn] = (stnCounts[rows[i].stn] || 0) + 1; var fk = String(kHz(rows[i].freq)); freqCounts[fk] = (freqCounts[fk] || 0) + 1; }
  var stnsSorted = Object.keys(stnCounts).sort(function (a, b) { return stnCounts[b] - stnCounts[a] || (a < b ? -1 : 1); });
  var freqsSorted = Object.keys(freqCounts).sort(function (a, b) { return freqCounts[b] - freqCounts[a] || a - b; });
  var nS = stnsSorted.length, nF = freqsSorted.length;
  var what = isLang ? "in " + name : "aimed at " + name;
  var lede = "<p class=\"lede\">In the " + SEASON.label + " schedule, <strong>" + nS + " shortwave stations</strong> broadcast " + esc(what) + " on <strong>" + nF + " different frequencies</strong>. Times are UTC. This page shows who is on the air now, the most-used frequencies, and the full schedule.</p>";
  // on air now
  var seenA = {}, act = [];
  for (i = 0; i < rows.length; i++) { var r = rows[i]; if (!rowActive(r)) continue; var ak = r.stn + "|" + kHz(r.freq); if (seenA[ak]) continue; seenA[ak] = 1; act.push(r); }
  act.sort(function (a, b) { return a.stn < b.stn ? -1 : a.stn > b.stn ? 1 : 0; });
  var onair = "<h2>On Air Now " + (isLang ? "in " + esc(name) : "to " + esc(name)) + "</h2>";
  if (act.length) {
    onair += "<p>As of <strong>" + BUILD_NOW_LABEL + "</strong>, " + act.length + " broadcast" + (act.length === 1 ? " is" : "s are") + " scheduled " + esc(what) + ". Rebuilt daily; use the <a href=\"/\">live tracker</a> for up-to-the-minute status.</p><table><tr><th>Station</th><th>Frequency</th><th>" + (isLang ? "Target" : "Language") + "</th><th>On air until</th></tr>";
    act.slice(0, 15).forEach(function (r2) { onair += "<tr><td>" + stnLinkHtml(r2.stn) + "</td><td>" + freqLinkHtml(String(kHz(r2.freq))) + "</td><td>" + esc((isLang ? r2.tgt : r2.lang) || "—") + "</td><td>" + onAirUntil(r2) + "</td></tr>"; });
    onair += "</table>";
  } else {
    onair += "<p>As of <strong>" + BUILD_NOW_LABEL + "</strong>, no broadcasts " + esc(what) + " are scheduled in the current time slot. See the full schedule below for the next transmissions.</p>";
  }
  // top frequencies + stations
  var topF = freqsSorted.slice(0, 10).map(function (k) { return freqLinkHtml(k).replace(/^<a /, "<a ").replace(/^(\d)/, "$1"); });
  var topFTags = "<div class=\"tags\">" + freqsSorted.slice(0, 10).map(function (k) { return (byFreq[k] && byFreq[k].length >= MIN_FREQ_ENTRIES) ? "<a href=\"/frequency/" + k + "-khz/\">" + k + " kHz</a>" : "<a href=\"/?q=" + k + "\">" + k + " kHz</a>"; }).join("") + "</div>";
  var grid = "<div class=\"grid\">" + stnsSorted.slice(0, 24).map(function (n) { return (stationSlug[n] && byStation[n].length >= MIN_STATION_ENTRIES ? "<a href=\"/stations/" + stationSlug[n] + "/\">" : "<a href=\"/?q=" + encodeURIComponent(n) + "\">") + esc(n) + "<span>" + stnCounts[n] + " scheduled transmission" + (stnCounts[n] === 1 ? "" : "s") + "</span></a>"; }).join("") + "</div>";
  var sched = segSchedTable(rows, 100);
  var schedNote = sched.total > sched.shown ? "<p>Showing the first " + sched.shown + " of " + sched.total + " transmissions, sorted by start time. Open a station or frequency page for its complete schedule.</p>" : "";
  var faq = [
    ["Which shortwave stations broadcast " + what + "?", "In the " + SEASON.label + " schedule, " + nS + " stations broadcast " + what + ". The most heavily scheduled include " + stnsSorted.slice(0, 4).join(", ") + "."],
    ["What frequencies are used for shortwave broadcasts " + what + "?", "The most-used frequencies are " + freqsSorted.slice(0, 5).join(", ") + " kHz. Which one is best depends on the time of day, the season and your location."],
    ["How can I listen without a shortwave radio?", "Use a free WebSDR or KiwiSDR receiver in your browser. Our Listen Online page links to receivers and explains how to tune. Schedules are in UTC, so convert to your local time first."]
  ];
  var body = lede + (/north-america/.test(String(typeof regSlug !== "undefined" ? regSlug : "")) || /North America/.test(what) ? "<p><strong>Listening from the US?</strong> The <a href=\"/listening-guides/\">regional listening guides</a> turn this schedule into an evening plan in your local time, with the long-distance targets and AM stations your region can hear.</p>" : "") + onair
    + "<h2>Most-Used Frequencies</h2>" + topFTags
    + "<h2>" + (isLang ? name + " Stations" : "Stations Aimed at " + name) + "</h2>" + grid
    + "<h2>Full Schedule (UTC)</h2>" + sched.html + schedNote
    + seoFaqHtml(faq) + seoFaqLd(faq)
    + "<p><a class=\"cta\" href=\"/listen-online/\">Listen online free — no radio needed</a></p>"
    + segBrowseHtml(12)
    + "<h2>Browse More</h2><div class=\"tags\">" + (isLang && name === "Japanese" ? "<a href=\"/ja/\">日本語ページ：短波放送 周波数一覧</a>" : "") + (isLang && name === "Mandarin" ? "<a href=\"/zh/\" lang=\"zh\">中文页面：短波广播频率表</a>" : "") + (isLang && name === "Spanish" ? "<a href=\"/es/\" lang=\"es\">Página en español: onda corta</a>" : "") + (isLang && name === "German" ? "<a href=\"/de/\" lang=\"de\">Deutsche Seite: Kurzwelle auf Deutsch</a>" : "") + (isLang && name === "French" ? "<a href=\"/fr/\" lang=\"fr\">Page en français : ondes courtes</a>" : "") + (isLang && name === "Portuguese" ? "<a href=\"/pt/\" lang=\"pt\">Página em português: ondas curtas</a>" : "") + (isLang && name === "Korean" ? "<a href=\"/ko/\" lang=\"ko\">한국어 페이지: 단파 방송</a>" : "") + (isLang && name === "Russian" ? "<a href=\"/ru/\" lang=\"ru\">Страница на русском: короткие волны</a>" : "") + "<a href=\"/stations/\">All Stations</a><a href=\"/frequency/\">All Frequencies</a><a href=\"/bands/\">Shortwave Bands</a><a href=\"/schedules-by-country/\">Schedules by Country</a></div>";
  var title = isLang ? "Shortwave Radio in " + name + " — Stations & Frequencies (" + YR + ") | ShortwaveHQ" : "Shortwave Radio to " + name + " — Frequencies & Times (" + YR + ") | ShortwaveHQ";
  var desc = isLang ? "Shortwave radio stations broadcasting in " + name + ": " + nS + " stations on " + nF + " frequencies with UTC times and who is on the air now. Updated daily."
    : "Shortwave radio stations aimed at " + name + ": " + nS + " stations on " + nF + " frequencies with UTC times and who is on the air now. Updated daily.";
  write((isLang ? "languages/" : "regions/") + sl + "/index.html", shell({
    title: title, desc: desc, canonical: base + sl + "/", kicker: (isLang ? "Shortwave by Language" : "Shortwave by Target Region") + " · EIBI " + SEASON.label,
    h1: isLang ? "Shortwave Radio in <span style=\"color:#c0392b\">" + esc(name) + "</span>" : "Shortwave Radio to <span style=\"color:#c0392b\">" + esc(name) + "</span>",
    bodyHtml: body,
    breadcrumbs: [["Home", "/"], [isLang ? "Languages" : "Regions", base], [name, base + sl + "/"]]
  }));
  urls.push(base + sl + "/");
  return { nS: nS, nF: nF };
}
var segLangBuilt = 0, segRegBuilt = 0, langIdx = "", regIdx = "";
SEG.langList.forEach(function (L) { var o = segPage("language", L, SEG.langs[L]); segLangBuilt++; langIdx += "<a href=\"/languages/" + slug(L) + "/\">" + esc(L) + "<span>" + o.nS + " stations · " + o.nF + " frequencies</span></a>"; });
SEG.regList.forEach(function (R) { var o = segPage("region", R, SEG.regs[R]); segRegBuilt++; regIdx += "<a href=\"/regions/" + slug(R) + "/\">To " + esc(R) + "<span>" + o.nS + " stations · " + o.nF + " frequencies</span></a>"; });
if (segLangBuilt) {
  write("languages/index.html", shell({
    title: "Shortwave Radio by Language — English, Spanish, Chinese & More (" + YR + ") | ShortwaveHQ",
    desc: "Browse shortwave radio stations by broadcast language. Pick a language to see which stations are on the air, their frequencies and UTC schedules for " + YR + ".",
    canonical: "/languages/", kicker: "Directory · " + segLangBuilt + " Languages",
    h1: "Shortwave Radio by <span style=\"color:#c0392b\">Language</span>",
    bodyHtml: "<p class=\"lede\">The " + segLangBuilt + " languages broadcast by at least three stations in the " + SEASON.label + " schedule, each with its stations, frequencies and who is on the air now. Languages with fewer stations are listed on each station's page.</p><div class=\"grid\">" + langIdx + "</div>",
    breadcrumbs: [["Home", "/"], ["Languages", "/languages/"]]
  }));
  urls.push("/languages/");
}
if (segRegBuilt) {
  write("regions/index.html", shell({
    title: "Shortwave Radio by Target Region — North America, Europe, Asia & More | ShortwaveHQ",
    desc: "Find shortwave broadcasts aimed at your part of the world. Pick a region to see stations, frequencies and UTC times targeting North America, Europe, Africa, Asia and more.",
    canonical: "/regions/", kicker: "Directory · " + segRegBuilt + " Regions",
    h1: "Shortwave Radio by <span style=\"color:#c0392b\">Target Region</span>",
    bodyHtml: "<p class=\"lede\">Stations aim their transmitters at specific parts of the world. Pick the region you are listening from to see the broadcasts aimed your way.</p><div class=\"grid\">" + regIdx + "</div>",
    breadcrumbs: [["Home", "/"], ["Regions", "/regions/"]]
  }));
  urls.push("/regions/");
}
console.log("Generated " + segLangBuilt + " language pages and " + segRegBuilt + " region pages");
if (SEG.langList.indexOf("English") < 0) console.warn("WARNING: no English language page generated (homepage footer links /languages/english/)");

// ── Japanese-language landing page (/ja/) ─────────────────────────
// Bing AI citations show steady demand from Japanese-language shortwave
// searches. All rows come from the same schedule data as the English
// language pages (SEG.langs.Japanese); only the wrapper text is Japanese.
var JA_BUILT = false;
(function () {
  var JR = (SEG.langs && SEG.langs["Japanese"]) || [];
  if (SEG.langList.indexOf("Japanese") < 0 || JR.length < 6) return;
  var JA_NAME = {
    "NHK Radio Japan": "NHKワールド・ラジオ日本", "Radio Nikkei 1": "ラジオNIKKEI第1", "Radio Nikkei 2": "ラジオNIKKEI第2",
    "China Radio International": "中国国際放送(CRI)", "KBS World Radio": "KBSワールドラジオ", "Voice of Korea": "朝鮮の声放送",
    "Radio Taiwan International": "台湾国際放送(RTI)", "Voice of Vietnam": "ベトナムの声放送(VOV)",
    "Voice of Indonesia": "インドネシア共和国放送(VOI)", "Shiokaze": "しおかぜ", "Furusato no Kaze": "ふるさとの風",
    "Voice of Mongolia": "モンゴルの声", "Reach Beyond Australia": "リーチ・ビヨンド・オーストラリア"
  };
  // Short factual introductions only. No commentary (Shiokaze / Furusato no Kaze
  // are broadcasts to abductees in North Korea, so keep to who/what).
  var JA_INTRO = {
    "NHK Radio Japan": "NHKワールド・ラジオ日本は、NHK（日本放送協会）が海外向けに行っている国際放送です。",
    "Radio Nikkei 1": "ラジオNIKKEI第1は、日経ラジオ社が日本国内向けに短波で放送している放送局です。",
    "Radio Nikkei 2": "ラジオNIKKEI第2は、日経ラジオ社が日本国内向けに短波で放送している放送局です。",
    "Shiokaze": "しおかぜは、特定失踪者問題調査会が北朝鮮にいる拉致被害者・特定失踪者に向けて送っている短波放送です。",
    "Furusato no Kaze": "ふるさとの風は、日本政府（拉致問題対策本部）が北朝鮮にいる拉致被害者に向けて送っている短波放送です。",
    "China Radio International": "中国国際放送（CRI）は、中国の国際放送局です。日本語放送も行っています。",
    "KBS World Radio": "KBSワールドラジオは、韓国放送公社（KBS）の国際放送です。日本語放送も行っています。",
    "Voice of Korea": "朝鮮の声放送は、北朝鮮の対外向け国際放送です。日本語放送も行っています。",
    "Voice of Vietnam": "ベトナムの声放送（VOV）は、ベトナムの国営放送による国際放送です。日本語放送も行っています。",
    "Voice of Indonesia": "インドネシア共和国放送（VOI）は、インドネシアの国営放送RRIによる国際放送です。日本語放送も行っています。",
    "Voice of Mongolia": "モンゴルの声は、モンゴルの国際放送です。日本語放送も行っています。",
    "Radio Taiwan International": "台湾国際放送（RTI）は、台湾の国際放送局です。日本語放送も行っています。",
    "Reach Beyond Australia": "リーチ・ビヨンドは、キリスト教系の国際放送団体です。オーストラリアの送信所から日本語放送を行っています。"
  };
  var JA_TGT = { "Japan": "日本", "Far East": "極東", "Korea": "朝鮮半島", "Middle East": "中東", "Indonesia": "インドネシア", "SE Asia": "東南アジア", "Pacific": "太平洋", "South Asia": "南アジア", "S. Africa": "南アフリカ", "As": "アジア", "Siberia": "シベリア", "South America": "南米", "W. Africa": "西アフリカ", "Central America": "中央アメリカ", "CAf": "中央アフリカ" };
  function jaN(n) { return JA_NAME[n] ? JA_NAME[n] + "（" + n + "）" : n; }
  function jaNPlain(n) { return JA_NAME[n] || n; }
  function jaHref(n) {
    if (JA_ST[n]) return "/ja/stations/" + stationSlug[n] + "/";
    return (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "/stations/" + stationSlug[n] + "/" : "";
  }
  function jaLink(n) {
    var label = esc(jaN(n)), h = jaHref(n);
    return h ? "<a href='" + h + "'>" + label + "</a>" : label;
  }
  function tm(m) { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
  function utcWin(r) { return (r.s === 0 && r.e >= 1440) ? "24時間" : tm(r.s) + "–" + tm(r.e); }
  function jstWin(r) {
    if (r.s === 0 && r.e >= 1440) return "24時間";
    return tm(r.s + 540) + "–" + tm(r.e + 540) + ((r.s + 540) >= 1440 ? "（翌日）" : "");
  }
  function jaTgt(t) { return JA_TGT[t] || t || "—"; }
  var cnt = {}, fcnt = {};
  JR.forEach(function (r) { cnt[r.stn] = (cnt[r.stn] || 0) + 1; var k = String(kHz(r.freq)); fcnt[k] = (fcnt[k] || 0) + 1; });
  var stns = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || (a < b ? -1 : 1); });
  var freqs = Object.keys(fcnt).sort(function (a, b) { return fcnt[b] - fcnt[a] || a - b; });
  var nS = stns.length, nF = freqs.length;
  var yr = BUILD_NOW.getUTCFullYear();
  var hh = BUILD_NOW.getUTCHours(), mm = BUILD_NOW.getUTCMinutes();
  var jpNow = BUILD_NOW.getUTCFullYear() + "年" + (BUILD_NOW.getUTCMonth() + 1) + "月" + BUILD_NOW.getUTCDate() + "日 " + pad(hh) + ":" + pad(mm) + " UTC（日本時間 " + pad((hh + 9) % 24) + ":" + pad(mm) + (hh + 9 >= 24 ? "、翌日" : "") + "）";

  var body = "<p class='lede'>" + SEASON.label + " の放送予定表では、<strong>" + nS + "局</strong>が<strong>" + nF + "の周波数</strong>で日本語の短波放送を行っています。このページでは、日本語で聞ける短波放送の周波数一覧、放送時間（UTC と日本時間）、現在放送中の局をまとめています。データは公開されている EIBI の放送予定表をもとに毎日更新しています。</p>";

  // on air now
  var seenA = {}, act = [];
  JR.forEach(function (r) {
    if (!rowActive(r)) return;
    var k = r.stn + "|" + kHz(r.freq); if (seenA[k]) return; seenA[k] = 1; act.push(r);
  });
  act.sort(function (a, b) { return a.stn < b.stn ? -1 : a.stn > b.stn ? 1 : kHz(a.freq) - kHz(b.freq); });
  body += "<h2>現在放送中の日本語短波放送</h2>";
  if (act.length) {
    body += "<p>" + jpNow + " 時点で、日本語放送の " + act.length + " 件が放送予定の時間帯です（毎日再生成。リアルタイムの状況は<a href='/'>ライブ検索</a>で確認できます）。</p><table><tr><th>放送局</th><th>周波数</th><th>放送終了（UTC）</th></tr>";
    act.slice(0, 15).forEach(function (r) {
      body += "<tr><td>" + jaLink(r.stn) + "</td><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + (r.s === 0 && r.e >= 1440 ? "24時間" : tm(r.e)) + "</td></tr>";
    });
    body += "</table>";
  } else {
    body += "<p>" + jpNow + " 時点では、日本語の短波放送は放送予定の時間帯にありません。下の一覧で次の放送時間を確認してください。</p>";
  }

  // main frequency list (all Japanese rows)
  var order = {}; stns.forEach(function (n, i) { order[n] = i; });
  var seenR = {}, uniqRows = [];
  JR.slice().sort(function (a, b) { return order[a.stn] - order[b.stn] || a.s - b.s || kHz(a.freq) - kHz(b.freq); }).forEach(function (r) {
    var k = r.stn + "|" + r.freq + "|" + r.s + "|" + r.e; if (seenR[k]) return; seenR[k] = 1; uniqRows.push(r);
  });
  body += "<h2>日本語短波放送 周波数一覧</h2><p>放送局ごとの周波数と放送時間です。UTC（協定世界時）に 9 時間を足すと日本時間（JST）になります。</p><table><tr><th>放送局</th><th>周波数</th><th>時間（UTC）</th><th>日本時間（JST）</th><th>対象地域</th></tr>";
  uniqRows.forEach(function (r) {
    body += "<tr><td>" + jaLink(r.stn) + "</td><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + utcWin(r) + "</td><td>" + jstWin(r) + "</td><td>" + esc(jaTgt(r.tgt)) + "</td></tr>";
  });
  body += "</table>";

  // 海外からの日本語放送 一覧 (foreign broadcasters only, JST, compact)
  var DOMESTIC = { "Radio Nikkei 1": 1, "Radio Nikkei 2": 1, "NHK Radio Japan": 1, "Shiokaze": 1, "Furusato no Kaze": 1 };
  var foreign = stns.filter(function (n) { return !DOMESTIC[n]; });
  if (foreign.length) {
    body += "<h2 id='kaigai'>海外からの日本語放送 一覧</h2><p>海外の放送局が日本向けに行っている日本語の短波放送です。放送時間は日本時間（JST）です。</p><table><tr><th>放送局</th><th>日本時間（JST）</th><th>周波数</th></tr>";
    foreign.forEach(function (n) {
      var rs = JR.filter(function (r) { return r.stn === n; });
      var times = uniq(rs.slice().sort(function (a, b) { return ((a.s + 540) % 1440) - ((b.s + 540) % 1440); }).map(function (r) { return (r.s === 0 && r.e >= 1440) ? "24時間" : tm(r.s + 540) + "–" + tm(r.e + 540); }));
      var fq = uniq(rs.map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
      body += "<tr><td>" + jaLink(n) + "</td><td>" + times.slice(0, 6).join("、") + (times.length > 6 ? " ほか" : "") + "</td><td>" + fq.slice(0, 6).join("、") + (fq.length > 6 ? " ほか" : "") + " kHz</td></tr>";
    });
    body += "</table><p style='font-size:.78rem;color:#6b5f52'>出典：EIBI " + SEASON.label + " 放送予定表（毎日更新）。日によって放送がない場合や、予告なく変更される場合があります。</p>";
  }

  // Radio Nikkei (domestic, transmitted from Japan)
  var NR = SCH.filter(function (r) { return r && /^Radio Nikkei/.test(r.stn || ""); });
  var nikkeiFreqs = [];
  if (NR.length) {
    var seenN = {}, nrows = [];
    NR.slice().sort(function (a, b) { return (a.stn < b.stn ? -1 : a.stn > b.stn ? 1 : 0) || a.s - b.s || kHz(a.freq) - kHz(b.freq); }).forEach(function (r) {
      var k = r.stn + "|" + r.freq + "|" + r.s + "|" + r.e; if (seenN[k]) return; seenN[k] = 1; nrows.push(r);
    });
    nikkeiFreqs = uniq(nrows.map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
    body += "<h2>日本国内の短波放送（ラジオNIKKEI）</h2><p>ラジオNIKKEI第1・第2は日本から送信される日本語の短波放送です。放送予定表に載っている周波数と時間は次のとおりです。</p><table><tr><th>放送局</th><th>周波数</th><th>時間（UTC）</th><th>日本時間（JST）</th></tr>";
    nrows.forEach(function (r) {
      body += "<tr><td>" + jaLink(r.stn) + "</td><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + utcWin(r) + "</td><td>" + jstWin(r) + "</td></tr>";
    });
    body += "</table>";
  }

  // most used frequencies
  body += "<h2>よく使われる周波数</h2><div class='tags'>" + freqs.slice(0, 12).sort(function (x, y) { return x - y; }).map(function (k) { return (byFreq[k] && byFreq[k].length >= MIN_FREQ_ENTRIES) ? "<a href='/frequency/" + k + "-khz/'>" + k + " kHz</a>" : "<a href='/?q=" + k + "'>" + k + " kHz</a>"; }).join("") + "</div>";

  // station grid
  body += "<h2>日本語放送を行っている放送局</h2><div class='grid'>" + stns.map(function (n) {
    var href = jaHref(n) || "/?q=" + encodeURIComponent(n);
    return "<a href='" + href + "'>" + esc(jaNPlain(n)) + "<span>" + esc(n) + " · " + cnt[n] + "件</span></a>";
  }).join("") + "</div>";

  // how to listen (general guidance)
  body += "<h2>日本で短波放送を聞くコツ</h2>"
    + "<p>短波放送は時間帯と季節によって聞こえやすい周波数が変わります。一般に、昼間は 15〜21MHz 帯（19・16・13メートルバンド）、夕方から夜は 9〜11MHz 帯、夜から早朝は 3〜7MHz 帯（49・60・75メートルバンド）が使われます。実際の受信状況は太陽活動や受信場所によって変わるため、放送予定はあくまで目安です。</p>"
    + "<p>放送時間は UTC で表記されています。日本時間（JST）は UTC + 9 時間です。たとえば UTC 12:00 は日本時間 21:00 です。</p>";

  var faq = [
    ["日本語で聞ける短波放送の周波数は？", SEASON.label + " の放送予定表では " + nS + " 局が日本語で放送しており、特に多く使われている周波数は " + freqs.slice(0, 5).join("、") + " kHz です。時間帯と季節によって聞こえやすい周波数は変わります。"],
    ["日本語の短波放送を行っている放送局は？", "放送予定表で日本語放送の件数が多い局は、" + stns.slice(0, 6).map(jaNPlain).join("、") + " などです。"],
    ["UTC を日本時間に変換するには？", "日本時間（JST）は UTC に 9 時間を足した時刻です。たとえば UTC 12:00 は日本時間 21:00、UTC 20:00 は日本時間の翌日 5:00 です。"],
    ["ラジオがなくても短波放送を聞けますか？", "インターネット経由で操作できる WebSDR や KiwiSDR の受信機を使えば、短波ラジオを持っていなくてもブラウザで短波放送を聞けます。当サイトの「Listen Online」ページから受信機に移動できます。"]
  ];
  if (nikkeiFreqs.length) faq.splice(2, 0, ["ラジオNIKKEIの短波周波数は？", "放送予定表に載っているラジオNIKKEIの周波数は " + nikkeiFreqs.join("、") + " kHz です。"]);
  body += seoFaqHtml(faq) + seoFaqLd(faq);
  body += "<p><a class='cta' href='/listen-online/'>ラジオなしで聞く（Listen Online）</a></p>";
  body += "<h2>関連ページ</h2><div class='tags'><a href='/languages/japanese/'>English: Shortwave in Japanese</a>"
    + (stationSlug["NHK Radio Japan"] && byStation["NHK Radio Japan"] && byStation["NHK Radio Japan"].length >= MIN_STATION_ENTRIES ? "<a href='/stations/" + stationSlug["NHK Radio Japan"] + "/'>NHK Radio Japan</a>" : "")
    + "<a href='/languages/'>Languages</a><a href='/stations/'>All Stations</a><a href='/frequency/'>All Frequencies</a><a href='/bands/'>Shortwave Bands</a></div>";

  // ── Japanese station pages (/ja/stations/<slug>/) ──
  // Radio NIKKEI's own published shortwave frequencies (JST). EIBI lists only
  // part of this, so the official table is shown as well, with its source.
  var NIKKEI_SRC = "<p style='font-size:.78rem;color:#6b5f52'>出典：<a href='https://www.radionikkei.jp/help/howto.html' rel='noopener' target='_blank'>ラジオNIKKEI公式「ラジオNIKKEIの聴き方」</a>（2026年11月確認）。大規模災害時などは、これ以外の周波数・時間で緊急放送を行うことがあります。</p>";
  var NIKKEI_OFFICIAL = {
    "Radio Nikkei 1": "<h2>ラジオNIKKEI第1 公式の短波周波数</h2><table><tr><th>周波数</th><th>時間（日本時間）</th></tr><tr><td>" + freqLinkHtml("6055") + "</td><td>終日</td></tr><tr><td>" + freqLinkHtml("3925") + "</td><td>朝と夕方以降（補強）</td></tr><tr><td>9595 kHz</td><td>予備周波数</td></tr></table>" + NIKKEI_SRC
      + "<p>短波ラジオがなくても、スマートフォンやパソコンの <strong>radiko</strong> でラジオNIKKEIを聞けます（ラジオNIKKEIは全国放送のため、エリア内として無料で聞けます。通信料は別）。</p>",
    "Radio Nikkei 2": "<h2>ラジオNIKKEI第2 公式の短波周波数</h2><table><tr><th>周波数</th><th>時間（日本時間）</th></tr><tr><td>" + freqLinkHtml("6115") + "</td><td>8:00〜19:00</td></tr><tr><td>3945 kHz</td><td>19:00〜23:00</td></tr><tr><td>9760 kHz</td><td>予備周波数</td></tr></table>" + NIKKEI_SRC
      + "<p>短波ラジオがなくても、スマートフォンやパソコンの <strong>radiko</strong> でラジオNIKKEIを聞けます（ラジオNIKKEIは全国放送のため、エリア内として無料で聞けます。通信料は別）。</p>"
  };
  var JA_TITLE_NAME = { "Radio Nikkei 1": "ラジオNIKKEI第1（ラジオ日経）", "Radio Nikkei 2": "ラジオNIKKEI第2（ラジオ日経）" };
  var jaStNames = Object.keys(JA_ST).sort(function (a, b) { return JA_ST[b] - JA_ST[a] || (a < b ? -1 : 1); });
  var nowJst = pad((hh + 9) % 24) + ":" + pad(mm);
  function jstStart(r) { return (r.s + 540) % 1440; }
  function jst2(r) { return (r.s === 0 && r.e >= 1440) ? "24時間" : tm(r.s + 540) + "–" + tm(r.e + 540); }
  jaStNames.forEach(function (n) {
    var sl = stationSlug[n], jn = jaNPlain(n), all = byStation[n] || [];
    var isNikkei = /^Radio Nikkei/.test(n);
    var jr = all.filter(function (r) { return r.lang === "Japanese" || isNikkei; });
    var other = all.filter(function (r) { return !(r.lang === "Japanese" || isNikkei); });
    var dd = function (rows) { var seen = {}, out = []; rows.slice().sort(function (a, b) { return jstStart(a) - jstStart(b) || kHz(a.freq) - kHz(b.freq); }).forEach(function (r) { var k = r.freq + "|" + r.s + "|" + r.e + "|" + r.lang; if (!seen[k]) { seen[k] = 1; out.push(r); } }); return out; };
    jr = dd(jr); other = dd(other);
    var jf = uniq(jr.map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
    var onNow = jr.filter(function (r) { return rowActive(r); });
    var nxt = null, best = 1e9;
    jr.forEach(function (r) { var d = ((r.s - BUILD_NOW_MIN) + 1440) % 1440; if (d > 0 && d < best) { best = d; nxt = r; } });
    var nearJp = isNikkei || jr.some(function (r) { return /Japan|Far East|Korea|Asia|Siberia|^As$|^FE$|^J$/i.test(r.tgt || ""); });

    var b = "<p class='lede'>" + esc(JA_INTRO[n] || (jn + "の日本語短波放送です。")) + " " + SEASON.label + " の放送予定表では、日本語放送を <strong>" + jf.length + " の周波数</strong>（" + jf.join("、") + " kHz）で行っています。放送時間は<strong>日本時間（JST）</strong>で掲載しています。</p>";
    // 早見表: the answer to "what frequency, what time" before anything else
    var jstList = uniq(jr.map(jst2));
    if (!NIKKEI_OFFICIAL[n]) b += "<div class='card' style='margin:0 0 1rem'><p style='margin:0 0 .3rem'><strong>" + esc(jn) + " 早見表</strong></p>"
      + "<p style='margin:0'>周波数：<strong>" + jf.join("、") + " kHz</strong></p>"
      + "<p style='margin:0'>" + (isNikkei ? "放送時間" : "日本語放送の時間") + "（日本時間）：<strong>" + jstList.slice(0, 6).join("、") + (jstList.length > 6 ? " ほか" : "") + "</strong></p>"
      + "<p style='margin:.3rem 0 0;font-size:.8rem'>出典：EIBI " + SEASON.label + " 放送予定表（毎日更新）</p></div>";
    if (NIKKEI_OFFICIAL[n]) b += NIKKEI_OFFICIAL[n];
    b += "<h2>現在の放送状況</h2><p>";
    if (onNow.length) b += "日本時間 " + nowJst + " 時点（このページの更新時刻）では、" + onNow.map(function (r) { return freqLinkHtml(String(kHz(r.freq))); }).join("・") + " で放送予定の時間帯です。";
    else b += "日本時間 " + nowJst + " 時点（このページの更新時刻）では、日本語放送の時間帯ではありません。" + (nxt ? "次の放送は日本時間 " + tm(nxt.s + 540) + " から " + freqLinkHtml(String(kHz(nxt.freq))) + " です。" : "");
    b += " 最新の状況は<a href='/?q=" + encodeURIComponent(n) + "'>ライブ検索</a>で確認できます。</p>";
    b += "<h2>" + esc(jn) + " 周波数と放送時間（日本時間）</h2><table><tr><th>日本時間（JST）</th><th>周波数</th><th>時間（UTC）</th><th>対象地域</th></tr>";
    jr.forEach(function (r) { b += "<tr><td>" + jst2(r) + "</td><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + utcWin(r) + "</td><td>" + esc(jaTgt(r.tgt)) + "</td></tr>"; });
    b += "</table><p style='font-size:.78rem;color:#6b5f52'>出典：EIBI " + SEASON.label + " 放送予定表（毎日更新）。放送局の都合で予告なく変更されることがあります。</p>";
    if (other.length) {
      var ol = uniq(other.map(function (r) { return r.lang; })).slice(0, 6).join("、");
      b += "<h2>その他の言語の放送</h2><p>" + esc(jn) + "は日本語以外に " + esc(ol) + " などでも放送しています（全 " + other.length + " 件）。英語版ページで<a href='/stations/" + sl + "/'>全スケジュール</a>を確認できます。</p>";
    }
    b += "<h2>日本で聞くコツ</h2><p>" + (nearJp ? esc(jn) + "の日本語放送は日本・東アジア方面に向けて送信されているため、一般的な短波ラジオと本体のロッドアンテナでも受信できることがあります。" : "受信状況は時間帯・季節・受信機によって大きく変わります。") + "一般に、夜から早朝は低い周波数（3〜7MHz帯）、昼間は高い周波数（15MHz帯以上）が聞こえやすくなります。屋外や窓際にアンテナを伸ばすと受信しやすくなります。</p>";
    var faqS = [
      [jn + "の周波数は？", n === "Radio Nikkei 1" ? "ラジオNIKKEI第1の公式周波数は 6055 kHz（終日）で、朝と夕方以降は 3925 kHz でも放送しています。予備周波数は 9595 kHz です。" : n === "Radio Nikkei 2" ? "ラジオNIKKEI第2の公式周波数は 6115 kHz（8:00〜19:00）と 3945 kHz（19:00〜23:00）です。予備周波数は 9760 kHz です。" : SEASON.label + " の放送予定表では、" + jn + "の日本語放送は " + jf.join("、") + " kHz で放送されています。"],
      [jn + "は何時に放送していますか？", "日本時間で " + uniq(jr.map(jst2)).slice(0, 5).join("、") + (uniq(jr.map(jst2)).length > 5 ? " など" : "") + " に放送予定です（UTC + 9 時間 = 日本時間）。"],
      [jn + "は日本で聞けますか？", nearJp ? "日本・東アジア向けに送信されているため、短波ラジオがあれば日本国内でも受信できることがあります。受信状況は時間帯や季節、太陽活動によって変わります。" : "日本向けの送信ではないため、受信は時間帯や伝搬状況によります。インターネット経由の WebSDR を使えば、送信地域に近い受信機で聞くこともできます。"],
      isNikkei ? ["ラジオ日経は短波ラジオがなくても聞けますか？", "はい。ラジオNIKKEIは radiko でも配信されており、スマートフォンやパソコンで聞けます。短波で聞く場合の公式周波数は、第1が 6055 kHz（朝と夕方以降は 3925 kHz も）、第2が 6115 kHz（19時以降は 3945 kHz）です。"]
        : ["ラジオがなくても聞けますか？", "WebSDR や KiwiSDR を使えば、ブラウザから世界各地の短波受信機を操作して聞くことができます。当サイトの Listen Online ページから利用できます。"]
    ];
    b += seoFaqHtml(faqS) + seoFaqLd(faqS);
    b += "<p><a class='cta' href='/ja/'>日本語短波放送 周波数一覧へ</a> <a class='cta o' href='/listen-online/'>ラジオなしで聞く</a></p>";
    b += "<p style='font-size:.85rem'>" + esc(jn) + "を聞いたら、<a href='/ja/verification-cards/'>受信報告書を送ってベリカードをもらいましょう（書き方と例文）</a>。</p>";
    b += "<h2>ほかの日本語放送</h2><div class='grid'>" + jaStNames.filter(function (x) { return x !== n; }).map(function (x) { return "<a href='/ja/stations/" + stationSlug[x] + "/'>" + esc(jaNPlain(x)) + "<span>" + esc(x) + "</span></a>"; }).join("") + "</div>";
    var hasEn = all.length >= MIN_STATION_ENTRIES;
    if (hasEn) b += "<p style='font-size:.8rem'><a href='/stations/" + sl + "/' lang='en' hreflang='en'>English: " + esc(n) + " shortwave frequencies</a></p>";
    write("ja/stations/" + sl + "/index.html", shell({
      lang: "ja",
      title: (JA_TITLE_NAME[n] || jn) + " 周波数・放送時間（" + yr + "年）" + (isNikkei ? "短波" : "短波 日本語放送") + " | ShortwaveHQ",
      desc: jn + "の短波周波数（" + jf.slice(0, 4).join("、") + (jf.length > 4 ? "…" : "") + " kHz）と日本語放送の時間を日本時間（JST）で掲載。現在の放送状況、日本での聞き方。" + SEASON.label + " 対応・毎日更新。",
      canonical: "/ja/stations/" + sl + "/", kicker: "日本語放送 · 放送局 · EIBI " + SEASON.label,
      h1: "<span style=\"color:#c0392b\">" + esc(jn) + "</span> 周波数と放送時間",
      bodyHtml: b,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], [jn, "/ja/stations/" + sl + "/"]],
      alts: hasEn ? [["ja", "/ja/stations/" + sl + "/"], ["en", "/stations/" + sl + "/"]] : [["ja", "/ja/stations/" + sl + "/"]]
    }));
    urls.push("/ja/stations/" + sl + "/");
  });
  console.log("Japanese station pages: " + jaStNames.length);

  body += "<h2>\u6642\u9593\u5272\u30fb\u30ec\u30d3\u30e5\u30fc</h2><div class='tags'><a href='/ja/timetable/'>\u65e5\u672c\u8a9e\u77ed\u6ce2\u653e\u9001 \u6642\u9593\u5272\uff08\u65e5\u672c\u6642\u9593\uff09</a><a href='/ja/reviews/'>\u77ed\u6ce2\u30e9\u30b8\u30aa \u30ec\u30d3\u30e5\u30fc</a><a href='/ja/radios/'>短波ラジオ スペック比較</a><a href='/ja/verification-cards/'>受信報告書の書き方・ベリカード</a><a href='/ja/bcl/'>BCL入門</a><a href='/ja/best-radios/'>短波ラジオ おすすめ</a><a href='/ja/numbers-stations/'>乱数放送</a><a href='/ja/nhk/'>NHKラジオ 周波数</a><a href='/ja/#kaigai'>海外からの日本語放送 一覧</a></div>";
  // ── /ja/verification-cards/ 受信報告書とベリカード ──
  (function () {
    var sinpo = [["S", "信号の強さ（Signal）", "5＝非常に強い ／ 1＝ほとんど聞き取れない"], ["I", "混信（Interference）", "5＝混信なし ／ 1＝非常に強い混信"], ["N", "雑音（Noise）", "5＝雑音なし ／ 1＝非常に強い雑音"], ["P", "フェージング（Propagation）", "5＝フェージングなし ／ 1＝非常に激しい"], ["O", "総合評価（Overall）", "5＝非常に良い ／ 1＝聞き取れない"]];
    var vb = "<p class='lede'>ベリカード（ベリ）は、放送局が受信報告書の内容を確認して送ってくれる受信確認証です。BCL（短波放送の受信）の楽しみのひとつで、海外の日本語放送を聞いたら受信報告書を送ってみましょう。このページでは受信報告書の書き方と、SINPO コードの付け方を説明します。</p>"
      + "<h2>受信報告書に書くこと</h2><ul style='margin:0 0 1rem 1.2rem'>"
      + "<li><strong>受信日時</strong>：UTC（協定世界時）で書くのが基本です。日本時間（JST）は UTC + 9 時間なので、日本時間 21:00 は UTC 12:00 です。併記すると親切です。</li>"
      + "<li><strong>周波数</strong>：kHz で書きます（例：9750 kHz）。</li>"
      + "<li><strong>受信状態</strong>：SINPO コード（下の表）で 5 段階評価します。</li>"
      + "<li><strong>番組の内容</strong>：何時何分にどんな話題・曲が流れたかを具体的に書きます。放送局が本当に受信したかを確認する一番の決め手です。</li>"
      + "<li><strong>受信設備</strong>：ラジオの機種名とアンテナ（例：本体ロッドアンテナ、10m のワイヤーアンテナ）。</li>"
      + "<li><strong>受信場所</strong>：都道府県・市区町村まで。</li>"
      + "<li><strong>番組の感想</strong>：よかった番組やリクエストを書くと、放送局にとって励みになります。</li></ul>"
      + "<h2>SINPO コードの付け方</h2><table><tr><th>記号</th><th>意味</th><th>評価</th></tr>" + sinpo.map(function (x) { return "<tr><td><strong>" + x[0] + "</strong></td><td>" + x[1] + "</td><td>" + x[2] + "</td></tr>"; }).join("") + "</table>"
      + "<p>たとえば「SINPO 44444」は、少し弱いものの混信・雑音・フェージングが少なく、全体として良好に聞こえた、という意味です。迷ったら正直に低めに付けて構いません。</p>"
      + "<h2>受信報告書の例</h2><div class='card'><p style='margin:0;white-space:pre-line;font-size:.9rem'>受信報告書\n"
      + "放送局：○○放送 日本語放送\n受信日時：2026年11月16日 12:00–12:30 UTC（日本時間 21:00–21:30）\n周波数：9750 kHz\nSINPO：4 4 4 4 4\n"
      + "番組内容：12:00 ニュース（○○について）、12:10 音楽番組（○○の曲）、12:25 リスナーからのお便り紹介\n受信機：○○（機種名）／アンテナ：10m ワイヤーアンテナ\n受信地：○○県○○市\n感想：○○のコーナーが楽しかったです。</p></div>"
      + "<h2>送り方</h2><p>現在は、各放送局の公式サイトの受信報告フォームや電子メールで受け付けている局が多く、郵送のみの局もあります。受付方法、送付先、ベリカードの発行状況は局によって異なり、変わることもあるため、送る前に必ず各局の公式サイトで最新情報を確認してください。日本語放送を行っている局の多くは、日本語で書いた受信報告書を受け付けています。</p>"
      + "<h2>日本語放送の局と周波数</h2><div class='grid'>" + jaStNames.map(function (x) { return "<a href='/ja/stations/" + stationSlug[x] + "/'>" + esc(jaNPlain(x)) + "<span>" + esc(x) + "</span></a>"; }).join("") + "</div>";
    var vfaq = [
      ["ベリカードとは何ですか？", "放送局が、リスナーから届いた受信報告書の内容を確認して発行する受信確認証です。カードの絵柄は局や年によって異なり、集めることも BCL の楽しみのひとつです。"],
      ["受信報告書の時間は日本時間で書いてもいいですか？", "国際放送では UTC（協定世界時）で書くのが基本です。日本時間を併記すると間違いを防げます。日本時間から 9 時間を引くと UTC になります。"],
      ["SINPO はどう付ければいいですか？", "信号の強さ・混信・雑音・フェージング・総合評価の 5 項目を、それぞれ 5（最良）〜1（最悪）で評価します。迷ったら正直に低めに付けて構いません。"],
      ["受信報告書はどこに送ればいいですか？", "各放送局の公式サイトで受付方法を確認してください。フォームや電子メールで受け付ける局が多く、郵送のみの局もあります。送付先は変わることがあります。"]
    ];
    vb += seoFaqHtml(vfaq) + seoFaqLd(vfaq);
    vb += "<p><a class='cta' href='/ja/'>日本語短波放送 周波数一覧</a> <a class='cta o' href='/ja/timetable/'>時間割（日本時間）</a></p>";
    write("ja/verification-cards/index.html", shell({
      lang: "ja",
      title: "受信報告書の書き方とベリカード（" + yr + "年）SINPO・例文つき | ShortwaveHQ",
      desc: "短波放送の受信報告書の書き方。受信日時（UTC）、周波数、SINPOコード、番組内容の書き方と例文、ベリカードをもらうための送り方を解説します。",
      canonical: "/ja/verification-cards/", kicker: "日本語 · BCL ガイド",
      h1: "受信報告書の書き方と<span style=\"color:#c0392b\">ベリカード</span>",
      bodyHtml: vb,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["受信報告書とベリカード", "/ja/verification-cards/"]]
    }));
    urls.push("/ja/verification-cards/");
  })();

  // ── /ja/radios/ 短波ラジオ スペック比較 ──
  (function () {
    var RD; try { RD = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "radios.json"), "utf8")); } catch (e) { return; }
    var RS = (RD && RD.radios) || []; if (!RS.length) return;
    var TYPE = { Pocket: "ポケット・携帯型", Portable: "据え置き・ポータブル型", Emergency: "防災ラジオ", SDR: "SDR（ソフトウェア無線）" };
    var TSHORT = { Pocket: "携帯", Portable: "据置", Emergency: "防災", SDR: "SDR" };
    function yn(v) { return v === true ? "あり" : v === "software" ? "あり（ソフトウェア）" : v === false ? "なし" : "記載なし"; }
    function sw(r) { var t = String(r.sw || "記載なし"); var m = t.match(/^Covered \((.*)\)$/); return esc(m ? "対応（" + m[1].replace("HF via built-in upconverter", "短波はアップコンバーター内蔵").replace("HF to", "短波〜") + "）" : t.split(" (")[0]); }
    var rb = "<p class='lede'>短波ラジオと SDR " + RS.length + " 機種のスペックを日本語で比較できる一覧です。短波の受信範囲、SSB（アマチュア無線などの受信）、同期検波（フェージング対策）、電源、重さをまとめています。数値はメーカー・販売店の仕様表にもとづき、記載のない項目は推測せず「記載なし」としています。</p>"
      + "<h2>スペック比較表</h2><div style='overflow-x:auto'><table><tr><th>機種</th><th>タイプ</th><th>短波</th><th>SSB</th><th>同期検波</th><th>重さ</th></tr>"
      + RS.map(function (r) { return "<tr><td><a href='/radios/" + r.slug + "/' lang='en'>" + esc(r.name) + "</a></td><td>" + esc(TSHORT[r.type] || r.type) + "</td><td>" + sw(r) + "</td><td>" + yn(r.ssb) + "</td><td>" + yn(r.sync) + "</td><td>" + esc(r.weight || "記載なし") + "</td></tr>"; }).join("")
      + "</table></div>"
      + ["Pocket", "Portable", "Emergency", "SDR"].map(function (ty) {
        var l = RS.filter(function (r) { return r.type === ty; }); if (!l.length) return "";
        return "<h2>" + TYPE[ty] + "</h2><ul style='margin:0 0 1rem 1.2rem'>" + l.map(function (r) {
          return "<li><strong><a href='/radios/" + r.slug + "/' lang='en'>" + esc(r.name) + "</a></strong>：短波 " + sw(r) + "、SSB " + yn(r.ssb) + "、同期検波 " + yn(r.sync) + (/Discontinued/i.test(r.status || "") ? "（生産終了）" : "") + (r.review ? "。<a href='" + (JA_REV_SLUGS.some(function (s) { return r.review.indexOf(s) >= 0; }) ? r.review.replace("/reviews/", "/ja/reviews/") : r.review) + "'>レビューあり</a>" : "") + "</li>";
        }).join("") + "</ul>";
      }).join("")
      + "<h2>選び方のポイント</h2><p><strong>SSB</strong> があると、アマチュア無線や航空・船舶の音声通信も聞けます。<strong>同期検波</strong>は、短波放送でよくある音のゆがみ（選択性フェージング）を減らします。どの機種でも、本体のロッドアンテナより<strong>外部アンテナ</strong>（窓の外に張った数メートルの電線など）をつないだほうが、はるかによく聞こえます。</p>"
      + "<p>各機種の詳しいスペックと出典は、機種名のリンク先（英語）で確認できます。2 機種を並べて比べるときは<a href='/radios/#compare' lang='en'>比較ツール（英語）</a>を使ってください。</p>"
      + "<p style='font-size:.78rem;color:#6b5f52'>リンク先の Amazon はアソシエイトリンクです（米国 Amazon）。</p>";
    var rfaq = [
      ["初心者におすすめの短波ラジオは？", "まずは SSB と同期検波を備えた小型機が扱いやすく、" + RS.filter(function (r) { return r.type === "Pocket" && r.ssb === true && r.sync === true; }).map(function (r) { return r.name; }).slice(0, 3).join("、") + " などがあります。予算と使い方に合わせて比較表で選んでください。"],
      ["SSB とは何ですか？", "単側波帯（Single Sideband）という変調方式です。アマチュア無線や航空・船舶の通信で使われ、SSB 対応のラジオで受信できます。"],
      ["同期検波は必要ですか？", "必須ではありませんが、遠くの放送でフェージングによる音のゆがみが起きるときに聞きやすくなります。"]
    ];
    rb += seoFaqHtml(rfaq) + seoFaqLd(rfaq);
    rb += "<p><a class='cta' href='/ja/'>日本語短波放送 周波数一覧</a> <a class='cta o' href='/ja/reviews/'>レビュー一覧</a></p>";
    write("ja/radios/index.html", shell({
      lang: "ja",
      title: "短波ラジオ スペック比較（" + yr + "年）SSB・同期検波・" + RS.length + "機種 | ShortwaveHQ",
      desc: "短波ラジオと SDR " + RS.length + " 機種のスペックを日本語で比較。短波の受信範囲、SSB、同期検波、重さを一覧表で。Tecsun、XHDATA、Sangean、SDRplay など。",
      canonical: "/ja/radios/", kicker: "日本語 · 短波ラジオ",
      h1: "短波ラジオ <span style=\"color:#c0392b\">スペック比較</span>",
      bodyHtml: rb,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["短波ラジオ スペック比較", "/ja/radios/"]]
    }));
    urls.push("/ja/radios/");
  })();

  // ── Shared bits for the BCL / おすすめ / 乱数放送 pages ──
  var JA_RD = {}; try { JSON.parse(fs.readFileSync(path.join(__dirname, "data", "radios.json"), "utf8")).radios.forEach(function (r) { JA_RD[r.slug] = r; }); } catch (e) {}
  function jpAmz(name) { return "https://www.amazon.co.jp/s?k=" + encodeURIComponent(name) + (JP_TAG ? "&tag=" + encodeURIComponent(JP_TAG) : ""); }
  var JP_DISC = JP_TAG ? "<p style='font-size:.78rem;color:#6b5f52'>Amazonのアソシエイトとして、ShortwaveHQは適格販売により収入を得ています。</p>" : "";
  function jaFmOk(r) { var t = String(r.fm || ""); if (/(^|[^\d.])76\s*[–-]/.test(t)) return true; var m = t.match(/(\d+(?:\.\d+)?)\s*[–-]/); return m ? parseFloat(m[1]) <= 76 : null; }
  var JA_MORE = "<h2>日本語ガイド</h2><div class='tags'><a href='/ja/bcl/'>BCL入門</a><a href='/ja/best-radios/'>短波ラジオ おすすめ</a><a href='/ja/numbers-stations/'>乱数放送</a><a href='/ja/nhk/'>NHKラジオ 周波数</a><a href='/ja/'>日本語短波放送 周波数一覧</a><a href='/ja/timetable/'>時間割（日本時間）</a><a href='/ja/radios/'>スペック比較</a><a href='/ja/verification-cards/'>受信報告書・ベリカード</a></div>";

  // ── /ja/bcl/ BCL入門 ──
  (function () {
    var b = "<p class='lede'>BCL（Broadcasting Listening / Broadcast Listener）は、海外の短波放送などを受信して楽しむ趣味です。1970年代の日本では「BCLブーム」が起こり、ソニーの「スカイセンサー」やナショナルの「クーガ」といったラジオが人気を集めました。現在も短波ラジオ1台あれば、日本にいながら世界の放送を聞くことができます。このページでは、これから BCL を始める人に必要なことをまとめています。</p>"
      + "<h2>BCL に必要なもの</h2><ul style='margin:0 0 1rem 1.2rem'>"
      + "<li><strong>短波ラジオ</strong>：短波（SW）の受信範囲が広く、周波数を数字で直接入力できるデジタル選局の機種が便利です。→ <a href='/ja/best-radios/'>短波ラジオ おすすめ</a></li>"
      + "<li><strong>アンテナ</strong>：本体のロッドアンテナでも聞けますが、窓の外に数メートルの電線を張って外部アンテナ端子につなぐと、受信状態が大きく良くなります。</li>"
      + "<li><strong>放送予定表</strong>：どの局が、いつ、どの周波数で放送しているかの一覧です。→ <a href='/ja/'>日本語短波放送 周波数一覧</a>・<a href='/ja/timetable/'>時間割（日本時間）</a></li>"
      + "<li><strong>記録用のノート</strong>：受信日時・周波数・内容を書いておくと、<a href='/ja/verification-cards/'>受信報告書</a>を書くときに役立ちます。</li></ul>"
      + "<h2>時刻は UTC で書かれている</h2><p>国際放送の予定表は UTC（協定世界時）で書かれるのが普通です。<strong>日本時間（JST）＝ UTC ＋ 9時間</strong>です。たとえば「12:00–13:00 UTC」は日本時間の 21:00–22:00、「22:00 UTC」は翌日の日本時間 7:00 です。このサイトの日本語ページは、UTC と日本時間を並べて表示しています。</p>"
      + "<h2>時間帯とバンドの目安</h2><table><tr><th>時間帯（日本時間）</th><th>聞きやすいバンド</th></tr>"
      + "<tr><td>日中</td><td>19m（15 MHz 台）・16m（17 MHz 台）・13m（21 MHz 台）など高い周波数</td></tr>"
      + "<tr><td>夕方</td><td>25m（11–12 MHz 台）・31m（9 MHz 台）</td></tr>"
      + "<tr><td>夜〜早朝</td><td>41m（7 MHz 台）・49m（6 MHz 台）・90m／60m（3–5 MHz 台）など低い周波数</td></tr></table>"
      + "<p>短波は電離層で反射して遠くまで届くため、時間帯・季節・太陽活動によって聞こえ方が変わります。冬は夜が長く、低いバンドが長時間使えます。聞こえない日があっても、時間や周波数を変えて試してみてください。</p>"
      + "<h2>まず聞いてみたい日本語放送</h2><p>最初は日本語の放送から始めると、内容が分かり、受信報告書も書きやすくなります。</p><div class='grid'>" + jaStNames.map(function (x) { return "<a href='/ja/stations/" + stationSlug[x] + "/'>" + esc(jaNPlain(x)) + "<span>" + esc(x) + "</span></a>"; }).join("") + "</div>"
      + "<h2>慣れてきたら</h2><ul style='margin:0 0 1rem 1.2rem'>"
      + "<li><strong>ベリカードを集める</strong>：受信報告書を送ると、放送局から受信確認証（ベリカード）が届くことがあります。→ <a href='/ja/verification-cards/'>受信報告書の書き方</a></li>"
      + "<li><strong>英語や外国語の放送</strong>：言葉が分からなくても、どこの国の放送かを当てるのは BCL の大きな楽しみです。→ <a href='/' lang='en'>放送中の局を検索（英語）</a></li>"
      + "<li><strong>乱数放送</strong>：数字を読み上げるだけの正体不明の放送です。→ <a href='/ja/numbers-stations/'>乱数放送とは</a></li>"
      + "<li><strong>SSB の受信</strong>：SSB 対応のラジオなら、アマチュア無線の交信も聞けます。</li>"
      + "<li><strong>ネットで海外の受信機を使う</strong>：WebSDR や KiwiSDR を使うと、海外に置かれた受信機の音をブラウザで聞けます。→ <a href='/listen-online/' lang='en'>Listen Online（英語）</a></li></ul>";
    var f = [
      ["BCL とは何ですか？", "海外の短波放送などを受信して楽しむ趣味です。Broadcasting Listening（放送を聞くこと）の略で、聞く人を BCL と呼ぶこともあります。"],
      ["短波ラジオを聞くのに免許は必要ですか？", "ラジオ放送を受信するだけなら免許はいりません。ただし、放送以外の特定の相手に向けた無線通信の内容を他人に漏らしたり利用したりすることは、電波法で禁止されています。"],
      ["日本から海外の放送は聞けますか？", "聞けます。短波は電離層で反射して数千キロ先まで届くため、日本でもアジアや世界各地の放送を受信できます。日本語放送を行っている海外の局もあります。"],
      ["時刻の UTC とは何ですか？", "協定世界時のことで、国際放送の予定表はこの時刻で書かれます。日本時間は UTC に 9 時間を足した時刻です。"]
    ];
    b += seoFaqHtml(f) + seoFaqLd(f) + JA_MORE;
    write("ja/bcl/index.html", shell({
      lang: "ja",
      title: "BCL入門（" + yr + "年）短波放送の聞き方・始め方 | ShortwaveHQ",
      desc: "BCL（短波放送の受信）の始め方。必要なラジオとアンテナ、UTC と日本時間の換算、時間帯ごとのバンド、まず聞きたい日本語放送、ベリカードまでを解説します。",
      canonical: "/ja/bcl/", kicker: "日本語 · BCL ガイド",
      h1: "<span style=\"color:#c0392b\">BCL</span>入門：短波放送の聞き方",
      bodyHtml: b,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["BCL入門", "/ja/bcl/"]]
    }));
    urls.push("/ja/bcl/");
  })();

  // ── /ja/best-radios/ 短波ラジオ おすすめ ──
  (function () {
    var PICKS = [
      ["tecsun-pl-330", "初心者・持ち歩きに", "手のひらサイズで短波の全域を受信でき、SSB と同期検波にも対応します。迷ったらまずこの 1 台です。"],
      ["tecsun-pl-990x", "据え置きで本格的に", "SSB・同期検波を備えた据え置き型の本格派です。自宅でじっくり聞きたい人に向いています。"],
      ["xhdata-d-808", "SSB と航空無線も聞きたい人に", "SSB に加えて航空無線のバンドも受信できます。いろいろな電波を聞いてみたい人に向いています。"],
      ["xhdata-d-219", "とにかく手軽に", "単3電池で動く小型機です。SSB はありませんが、短波放送を気軽に聞くには十分です。", "/reviews/xhdata-d-219/"],
      ["zhiwhis-zws-a330", "ShortwaveHQ でテスト済み", "短波・SSB に加えて VHF/UHF も受信でき、録音もできます。", "/ja/reviews/zhiwhis-zws-a330/"],
      ["rtl-sdr-blog-v4l", "パソコンで聞く SDR", "パソコンにつなぐ受信機です。広い範囲の電波を画面で見ながら探せます。"]
    ].filter(function (p) { return JA_RD[p[0]]; });
    if (PICKS.length < 4) return;
    function yn(v) { return v === true ? "あり" : v === "software" ? "あり（ソフト）" : v === false ? "なし" : "記載なし"; }
    function fmJa(r) { var ok = jaFmOk(r); return ok === true ? "○（日本の FM 可）" : ok === false ? "×（" + esc(String(r.fm).split(" (")[0]) + "）" : "記載なし"; }
    var b = "<p class='lede'>BCL（短波放送の受信）を始めたい人向けに、おすすめの短波ラジオを目的別に選びました。スペックはメーカー・販売店の仕様表にもとづいています。日本で使うときに見落としがちな <strong>FM の受信範囲</strong>も確認しています。</p>"
      + "<h2>目的別のおすすめ</h2>"
      + PICKS.map(function (p) {
        var r = JA_RD[p[0]];
        return "<div style='margin:0 0 .9rem;background:#181c22;border:1px solid #3a4252;border-radius:6px;padding:.9rem 1rem'><div class='kick' style='margin:0 0 .2rem'>" + esc(p[1]) + "</div><h3 style='font-family:Syne,sans-serif;font-size:1.05rem;margin:0 0 .4rem'><a href='/radios/" + r.slug + "/' lang='en'>" + esc(r.name) + "</a></h3>"
          + "<p style='margin:0 0 .4rem'>" + p[2] + "</p>"
          + "<p style='margin:0 0 .5rem;font-size:.85rem'>短波：" + (/^Covered/.test(String(r.sw)) ? "対応（パソコンで受信）" : esc(String(r.sw || "記載なし").split(" (")[0])) + "　SSB：" + yn(r.ssb) + "　同期検波：" + yn(r.sync) + (r.type === "SDR" ? "" : "　FM：" + fmJa(r)) + "</p>"
          + "<p style='margin:0'><a class='cta' href='" + jpAmz(r.name) + "' target='_blank' rel='nofollow sponsored noopener'>Amazon.co.jp で探す</a>" + (p[3] ? " <a class='cta o' href='" + p[3] + "'>レビューを読む</a>" : "") + "</p></div>";
      }).join("");
    var noFm = Object.keys(JA_RD).map(function (k) { return JA_RD[k]; }).filter(function (r) { return r.type !== "SDR" && jaFmOk(r) === false; });
    b += "<h2>日本で選ぶときの注意：FM の受信範囲</h2><p>日本の FM 放送は <strong>76–95 MHz</strong>（ワイド FM を含む）を使っています。海外向けのラジオには FM が 87.5 MHz や 88 MHz からしか受信できない機種があり、その場合は日本の FM 局のほとんどが聞けません。購入前に仕様表の FM 範囲を確認してください。</p>"
      + (noFm.length ? "<p>当サイトのデータベースで FM が 76 MHz より上から始まる機種：" + noFm.map(function (r) { return "<a href='/radios/" + r.slug + "/' lang='en'>" + esc(r.name) + "</a>（" + esc(String(r.fm).split(" (")[0]) + "）"; }).join("、") + "。短波を聞く目的なら問題ありませんが、FM も日本で使いたい場合は注意してください。</p>" : "")
      + "<h2>選び方のポイント</h2><ul style='margin:0 0 1rem 1.2rem'>"
      + "<li><strong>デジタル選局</strong>：周波数を数字で入力できると、予定表を見ながらすぐに合わせられます。</li>"
      + "<li><strong>SSB</strong>：アマチュア無線や船舶・航空の音声通信を聞くのに必要です。</li>"
      + "<li><strong>同期検波</strong>：遠くの放送で起きる音のゆがみ（フェージング）を減らします。</li>"
      + "<li><strong>外部アンテナ端子</strong>：電線をつなげると受信状態が大きく良くなります。</li>"
      + "<li><strong>AM（中波）の 9 kHz ステップ</strong>：日本の AM 局は 9 kHz 間隔です。海外向けの機種は 10 kHz 間隔の設定になっていることがあるので、設定で切り替えられるか確認してください。</li></ul>"
      + "<p>ソニーの <a href='/radios/sony-icf-sw7600gr/' lang='en'>ICF-SW7600GR</a> は日本の BCL に長く愛された機種ですが、2018年に生産を終了しています。中古で探す場合は、動作確認済みのものを選びましょう。</p>"
      + "<p>全 " + Object.keys(JA_RD).length + " 機種のスペックは<a href='/ja/radios/'>短波ラジオ スペック比較</a>で一覧できます。</p>"
      + JP_DISC;
    var f = [
      ["初心者におすすめの短波ラジオは？", "短波の全域を受信でき、SSB と同期検波を備えた " + JA_RD[PICKS[0][0]].name + " のような小型機が扱いやすくおすすめです。"],
      ["海外製のラジオは日本の FM が聞けますか？", "機種によります。FM が 87.5 MHz や 88 MHz からの機種では、76–95 MHz を使う日本の FM 局のほとんどが聞けません。仕様表の FM 範囲を確認してください。"],
      ["SSB は必要ですか？", "短波放送を聞くだけなら必須ではありません。アマチュア無線や航空・船舶の通信も聞きたい場合は SSB 対応の機種を選んでください。"]
    ];
    b += seoFaqHtml(f) + seoFaqLd(f) + JA_MORE;
    write("ja/best-radios/index.html", shell({
      lang: "ja",
      title: "短波ラジオ おすすめ（" + yr + "年）BCL初心者向け・目的別 | ShortwaveHQ",
      desc: "BCL 初心者におすすめの短波ラジオを目的別に紹介。SSB・同期検波の有無と、日本で見落としがちな FM 受信範囲（76–95 MHz）もチェックしています。",
      canonical: "/ja/best-radios/", kicker: "日本語 · 短波ラジオ",
      h1: "短波ラジオ <span style=\"color:#c0392b\">おすすめ</span>",
      bodyHtml: b,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["短波ラジオ おすすめ", "/ja/best-radios/"]]
    }));
    urls.push("/ja/best-radios/");
  })();

  // ── /ja/numbers-stations/ 乱数放送 ──
  (function () {
    var rows = SCH.filter(function (r) { return r && r.type === "Numbers" && r.stn && r.freq && !isPlaceholder(r.stn); });
    if (rows.length < 5) return;
    var LANGJ = { English: "英語", Russian: "ロシア語", Spanish: "スペイン語", Various: "信号", "Morse/CW": "モールス" };
    function nmJa(n) {
      var m = n.match(/^([A-Z]\d+[a-z]?) (Russian|Polish) Spy Numbers$/);
      if (m) return m[1] + "（" + (m[2] === "Russian" ? "ロシア系" : "ポーランド系") + "）";
      if (/Channel Marker/.test(n)) return n + "（チャンネルマーカー）";
      return n;
    }
    var by = {};
    rows.forEach(function (r) { (by[r.stn] = by[r.stn] || []).push(r); });
    var names = Object.keys(by).sort(function (a, b) { return by[b].length - by[a].length || (a < b ? -1 : 1); });
    var tbl = "<div style='overflow-x:auto'><table><tr><th>局（通称）</th><th>周波数</th><th>UTC</th><th>日本時間</th><th>言語</th></tr>"
      + names.map(function (n) {
        var rs = by[n].slice().sort(function (a, b) { return a.s - b.s || kHz(a.freq) - kHz(b.freq); }).slice(0, 4);
        return rs.map(function (r, i) {
          return "<tr><td>" + (i === 0 ? "<strong>" + esc(nmJa(n)) + "</strong>" + (by[n].length > 4 ? "<br><span style='font-size:.75rem'>ほか " + (by[n].length - 4) + " 件</span>" : "") : "") + "</td><td>" + kHz(r.freq) + " kHz</td><td>" + utcWin(r) + "</td><td>" + jstWin(r) + "</td><td>" + esc(LANGJ[r.lang] || r.lang || "—") + "</td></tr>";
        }).join("");
      }).join("") + "</table></div>";
    var b = "<p class='lede'>乱数放送（ナンバーズ・ステーション）は、数字や文字の列を読み上げるだけの、送り主が名乗らない短波放送です。各国の情報機関が、海外にいる工作員へ暗号の指令を送るために使っていると考えられています。暗号は使い捨ての乱数表で作られているとされ、受信しても内容を解読することはできません。</p>"
      + "<h2>北朝鮮の乱数放送</h2><p>日本で乱数放送といえば、北朝鮮の平壌放送が流していた放送がよく知られています。北朝鮮は数十年にわたってこの種の放送を続けていましたが、2000年の南北首脳会談のころに中止しました。</p>"
      + "<p>2016年6月、平壌放送で約16年ぶりに乱数放送が再開され、大きく報道されました。女性のアナウンサーが、番号で呼ばれる「探査隊員」に向けた「復習課題」として、ページ番号と問題番号の組み合わせを読み上げる形式で、短波では 3320 kHz、6400 kHz などが使われました。毎週の放送は2019年6月まで続き、その後は不定期になり、<strong>2020年3月を最後に確認されていません</strong>。</p>"
      + "<p>韓国側にも同じような放送（通称 V24）があり、2015年6月にいったん止まったあと、2016年2月に再開したことが確認されています。</p>"
      + "<h2>今も聞ける乱数放送（" + esc(SEASON.label) + "）</h2><p>EIBI の放送予定表に載っている乱数放送・謎の局です。乱数放送は予定を公表しないため、これは世界の愛好家の受信記録にもとづく情報で、時間や周波数は予告なく変わります。送信所はロシアやポーランドとされており、日本で受信できるかは時間帯や電波の状態によります。</p>"
      + tbl
      + "<p>英語版の<a href='/numbers-stations-list/' lang='en'>周波数一覧（全件）</a>と<a href='/numbers-stations-explained/' lang='en'>乱数放送の解説</a>もあります。</p>"
      + "<h2>受信のコツ</h2><ul style='margin:0 0 1rem 1.2rem'>"
      + "<li>放送時間が短く、10 分ほどで終わるものが多いので、開始時刻の少し前から周波数を合わせて待ちます。</li>"
      + "<li>AM では聞こえず、SSB（USB）で送られるものもあります。<a href='/ja/best-radios/'>SSB 対応のラジオ</a>があると受信できる局が増えます。</li>"
      + "<li>日本で受信しにくい場合は、ヨーロッパやロシアに近い場所の受信機をネットで使う方法もあります。→ <a href='/listen-online/' lang='en'>Listen Online（英語）</a></li></ul>"
      + "<p style='font-size:.78rem;color:#6b5f52'>出典：<a href='https://priyom.org/number-stations/other/v15' target='_blank' rel='noopener'>Priyom（V15）</a>、<a href='https://38north.org/2016/08/mwilliams08092016' target='_blank' rel='noopener'>38 North（2016年8月）</a>、EIBI。</p>";
    var f = [
      ["乱数放送とは何ですか？", "数字や文字の列を読み上げるだけの、送り主が名乗らない短波放送です。各国の情報機関が工作員に暗号の指令を送るために使っていると考えられています。"],
      ["北朝鮮の乱数放送は今も聞けますか？", "平壌放送の乱数放送は2016年6月に再開されましたが、2020年3月を最後に確認されていません。"],
      ["乱数放送は解読できますか？", "使い捨ての乱数表で暗号化されているとされ、受信しても内容を解読することはできません。"],
      ["乱数放送を聞くのは違法ですか？", "ラジオで受信するだけなら免許はいりません。ただし、放送以外の特定の相手に向けた無線通信の内容を他人に漏らしたり利用したりすることは、電波法で禁止されています。"]
    ];
    b += seoFaqHtml(f) + seoFaqLd(f) + JA_MORE;
    write("ja/numbers-stations/index.html", shell({
      lang: "ja",
      title: "乱数放送とは？北朝鮮の乱数放送と今聞ける周波数（" + yr + "年） | ShortwaveHQ",
      desc: "乱数放送（ナンバーズ・ステーション）とは何か。北朝鮮・平壌放送の乱数放送の歴史と、今も聞ける乱数放送の周波数と時間（UTC・日本時間）を一覧で紹介します。",
      canonical: "/ja/numbers-stations/", kicker: "日本語 · 短波のなぞ",
      h1: "<span style=\"color:#c0392b\">乱数放送</span>とは",
      bodyHtml: b,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["乱数放送", "/ja/numbers-stations/"]]
    }));
    urls.push("/ja/numbers-stations/");
  })();
  // ── /ja/nhk/ NHKラジオ 周波数一覧 ──
  // Domestic AM frequencies: Wikipedia "NHK AM" station table; Tokyo also MIC Kanto
  // list. FM only where verified (Tokyo 82.5 MIC Kanto, Osaka 88.1). NHK AM =
  // former Radio 1 frequencies from 2026-03-30 (AV Watch, NHK announcement 2026-02-12).
  (function () {
    var nr = SCH.filter(function (r) { return r && r.stn === "NHK Radio Japan" && r.lang === "Japanese"; })
      .sort(function (a, b) { return a.s - b.s || kHz(a.freq) - kHz(b.freq); });
    if (nr.length < 2) return;
    var AMC = [["東京", "JOAK", 594, "82.5"], ["大阪", "JOBK", 666, "88.1"], ["名古屋", "JOCK", 729, ""], ["札幌", "JOIK", 567, ""], ["仙台", "JOHK", 891, ""], ["広島", "JOFK", 1071, ""], ["松山", "JOZK", 963, ""], ["福岡", "JOLK", 612, ""]];
    var swF = uniq(nr.map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
    var swC = {}; nr.forEach(function (r) { var k = String(kHz(r.freq)); swC[k] = (swC[k] || 0) + (r.e - r.s + 1440) % 1440; });
    var swTop = Object.keys(swC).sort(function (a, b) { return swC[b] - swC[a] || a - b; }).slice(0, 4).sort(function (a, b) { return a - b; });
    var b = "<p class='lede'>NHK のラジオには、国内向けの <strong>NHK AM</strong>（中波）と <strong>NHK FM</strong>、そして海外向けの短波放送 <strong>NHKワールド・ラジオ日本</strong>があります。国内の AM・FM の周波数は地域ごとに違います。このページでは主な地域の周波数と、ラジオ日本の日本語短波の周波数・時間をまとめています。</p>"
      + "<p style='font-size:.92rem;background:#181c22;border:1px solid #3a4252;border-radius:6px;padding:.7rem .9rem;margin:.6rem 0'><strong>結論：</strong>東京の NHK AM は <strong>594 kHz</strong>、NHK FM は <strong>82.5 MHz</strong>、大阪は AM <strong>666 kHz</strong>・FM <strong>88.1 MHz</strong> です。海外向けのラジオ日本（日本語）は短波 " + swTop.join("・") + " kHz など " + swF.length + " の周波数で放送しています。</p>"
      + "<h2>NHK AM・NHK FM の周波数（主な地域）</h2>"
      + "<p>2026年3月30日から、NHK ラジオ第1 は <strong>NHK AM</strong> になりました。周波数はラジオ第1 と同じです。ラジオ第2 は 2026年3月29日で放送を終了しました。</p>"
      + "<div style='overflow-x:auto'><table><tr><th>地域</th><th>コールサイン</th><th>NHK AM</th><th>NHK FM</th></tr>"
      + AMC.map(function (c) { return "<tr><td>" + c[0] + "</td><td>" + c[1] + "</td><td>" + c[2] + " kHz</td><td>" + (c[3] ? c[3] + " MHz" : "公式サイトで確認") + "</td></tr>"; }).join("")
      + "</table></div>"
      + "<p style='font-size:.85rem'>上の表は各地域の親局の周波数です。同じ県内でも中継局によって周波数が違うことがあります。お住まいの地域の正確な周波数は、NHK の公式サイトで確認してください。→ <a href='https://www.nhk.or.jp/radio/saihen/' target='_blank' rel='noopener'>NHK 音声波再編のお知らせ（公式）</a></p>"
      + "<h2>NHKワールド・ラジオ日本（短波・日本語）</h2>"
      + "<p>ラジオ日本は、海外にいる日本人や日本に関心のある人に向けた短波放送です。日本国内向けではないため、日本では受信しにくいことがありますが、時間帯によっては国内でも聞こえます。" + esc(SEASON.label) + " の放送予定表にある日本語放送は次のとおりです。</p>"
      + "<div style='overflow-x:auto'><table><tr><th>周波数</th><th>UTC</th><th>日本時間</th><th>対象地域</th></tr>"
      + nr.map(function (r) { return "<tr><td>" + kHz(r.freq) + " kHz</td><td>" + utcWin(r) + "</td><td>" + jstWin(r) + "</td><td>" + esc(JA_TGT[r.tgt] || r.tgt || "—") + "</td></tr>"; }).join("")
      + "</table></div>"
      + "<p>英語・中国語・韓国語などを含む全言語の時間表は <a href='/ja/stations/nhk-radio-japan/'>NHKワールド・ラジオ日本の周波数・時間表</a>にあります。</p>"
      + "<h2>あわせて読みたい</h2><ul style='margin:0 0 1rem 1.2rem'>"
      + "<li><a href='/ja/stations/radio-nikkei-1/'>ラジオNIKKEI 第1</a>・<a href='/ja/stations/radio-nikkei-2/'>第2</a>：国内向けの短波放送</li>"
      + "<li><a href='/ja/'>日本で聞ける短波放送 周波数一覧</a></li>"
      + "<li><a href='/ja/bcl/'>BCL入門：短波放送の聞き方</a></li></ul>"
      + "<p style='font-size:.78rem;color:#6b5f52'>出典：NHK（2026年2月12日発表）、<a href='https://av.watch.impress.co.jp/docs/news/2085462.html' target='_blank' rel='noopener'>AV Watch</a>、<a href='https://www.soumu.go.jp/soutsu/kanto/bc/radio/list/index.html' target='_blank' rel='noopener'>総務省 関東総合通信局</a>、EIBI 放送予定表。</p>";
    var f = [
      ["NHK ラジオの周波数は？", "地域によって違います。東京は NHK AM が 594 kHz、NHK FM が 82.5 MHz、大阪は NHK AM が 666 kHz、NHK FM が 88.1 MHz です。ほかの地域は上の表と NHK の公式サイトで確認してください。"],
      ["NHK ラジオ第1 と第2 はどうなりましたか？", "2026年3月30日から、ラジオ第1 は NHK AM になりました（周波数は同じ）。ラジオ第2 は 2026年3月29日で放送を終了しました。"],
      ["NHK の短波放送の周波数は？", "海外向けの NHKワールド・ラジオ日本の日本語放送は、" + esc(SEASON.label) + " の予定表で " + swTop.join("・") + " kHz など " + swF.length + " の周波数を使っています。時間と対象地域は上の表を見てください。"],
      ["NHK ラジオはネットでも聞けますか？", "国内向けの番組は NHK の公式ネット配信で聞くことができます。短波のラジオ日本は WebSDR などのオンライン受信機でも聞けます。"]
    ];
    b += seoFaqHtml(f) + seoFaqLd(f) + JA_MORE;
    write("ja/nhk/index.html", shell({
      lang: "ja",
      title: "NHKラジオ 周波数一覧（" + yr + "年）NHK AM・FM・短波ラジオ日本 | ShortwaveHQ",
      desc: "NHK ラジオの周波数一覧。東京・大阪など主な地域の NHK AM（旧ラジオ第1）と NHK FM、海外向け短波 NHKワールド・ラジオ日本の日本語放送の周波数と時間を掲載。",
      canonical: "/ja/nhk/", kicker: "日本語 · NHK ラジオ",
      h1: "<span style=\"color:#c0392b\">NHK</span>ラジオ 周波数一覧",
      bodyHtml: b,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["NHKラジオ 周波数", "/ja/nhk/"]]
    }));
    urls.push("/ja/nhk/");
  })();
  var JA_PRINT = "<p class=\"noprint\" style=\"margin:.4rem 0 1rem\"><button type=\"button\" onclick=\"window.print()\" class=\"cta o\" style=\"cursor:pointer;font:inherit;font-family:'IBM Plex Mono',monospace;font-size:.72rem;font-weight:600\">\uD83D\uDDA8 印刷・PDFで保存</button> <span style=\"font-size:.8rem\">一覧を印刷したり、PDFとして保存したりできます（印刷画面で「PDFに保存」を選択）。</span>" + (fs.existsSync(path.join(__dirname, "media", "shortwave-frequency-list-ja.pdf")) ? " <a class=\"cta\" href=\"/media/shortwave-frequency-list-ja.pdf\" download style=\"font-size:.72rem\">PDF版をダウンロード（" + esc(SEASON.label) + "）</a>" : "") + "</p><style>@media print{.mast,.crumbs,.noprint,footer,.cta{display:none!important}body{background:#fff!important;color:#000!important}table,th,td{color:#000!important;background:#fff!important;border-color:#999!important}a{color:#000!important;text-decoration:none}}</style>";
  write("ja/index.html", shell({
    lang: "ja",
    title: "短波放送 周波数一覧（" + yr + "年）日本語放送・NHK・ラジオNIKKEI | ShortwaveHQ",
    desc: "短波放送の周波数一覧。日本語で聞ける短波放送 " + nS + " 局・" + nF + " 周波数を、UTC と日本時間の時刻表つきで掲載。NHKワールド・ラジオ日本、ラジオNIKKEI、中国国際放送など。毎日更新。",
    canonical: "/ja/", kicker: "日本語 · EIBI " + SEASON.label,
    h1: "短波放送 <span style=\"color:#c0392b\">周波数一覧</span>",
    bodyHtml: JA_PRINT + body,
    breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"]]
  }));
  urls.push("/ja/");
  JA_BUILT = true;

  // ── Japanese timetable (/ja/timetable/) ──
  (function () {
    var NRx = (typeof nrows !== "undefined" && nrows) ? nrows : [];
    var seenT = {}, trows = [];
    JR.concat(NRx).forEach(function (r) {
      var k = r.stn + "|" + r.freq + "|" + r.s + "|" + r.e; if (seenT[k]) return; seenT[k] = 1; trows.push(r);
    });
    trows.sort(function (a, b) { return jstStart(a) - jstStart(b) || kHz(a.freq) - kHz(b.freq); });
    var groups = [
      ["早朝（日本時間 4:00〜9:00）", 240, 540, "3〜7MHz帯（49・60・75メートルバンド）から、日の出とともに 9〜11MHz帯へ移っていく時間帯です。"],
      ["日中（日本時間 9:00〜17:00）", 540, 1020, "15〜21MHz帯（19・16・13メートルバンド）が中心です。"],
      ["夕方（日本時間 17:00〜21:00）", 1020, 1260, "9〜11MHz帯が聞こえやすくなる時間帯です。"],
      ["夜〜深夜（日本時間 21:00〜翌4:00）", 1260, 1680, "3〜7MHz帯が中心です。夜間は近くの局も遠くの局もよく入ります。"]
    ];
    var tb = "<p class='lede'>" + SEASON.label + " の放送予定表にある日本語の短波放送（海外局＋ラジオNIKKEI）を、<strong>日本時間（JST）の開始時刻順</strong>に並べた時間割です。全 <strong>" + trows.length + " 件</strong>。UTC に 9 時間を足したものが日本時間です。</p>";
    groups.forEach(function (g) {
      var rows = trows.filter(function (r) { var st = jstStart(r); var s2 = (st < 240) ? st + 1440 : st; return s2 >= g[1] && s2 < g[2]; });
      tb += "<h2>" + g[0] + "</h2><p>" + g[3] + "</p>";
      if (!rows.length) { tb += "<p>この時間帯に開始する日本語放送は、現在の放送予定表にありません。</p>"; return; }
      tb += "<table><tr><th>日本時間（JST）</th><th>放送局</th><th>周波数</th><th>対象地域</th></tr>";
      rows.forEach(function (r) {
        tb += "<tr><td>" + jst2(r) + "</td><td>" + jaLink(r.stn) + "</td><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + esc(jaTgt(r.tgt)) + "</td></tr>";
      });
      tb += "</table>";
    });
    tb += "<p style='font-size:.78rem;color:#6b5f52'>出典：EIBI " + SEASON.label + " 放送予定表（毎日更新）。放送局の都合で予告なく変更されることがあります。24時間放送の項目は「24時間」と表示しています。</p>";
    var tfaq = [
      ["日本語の短波放送は何時にありますか？", "放送予定表には日本語放送が " + trows.length + " 件あり、早朝・日中・夕方・夜に分かれています。このページの時間割で、日本時間の開始時刻順に確認できます。"],
      ["日本時間とUTCの違いは？", "日本時間（JST）は UTC に 9 時間を足した時刻です。たとえば UTC 12:00 は日本時間 21:00、UTC 20:00 は日本時間の翌日 5:00 です。"],
      ["日本語の短波放送を聞くのに最適な時間帯は？", "時間帯によって聞こえやすい周波数が変わります。昼間は 15〜21MHz 帯、夕方は 9〜11MHz 帯、夜から早朝は 3〜7MHz 帯が中心です。"],
      ["時間割は毎日更新されますか？", "はい。当サイトは毎日、最新の EIBI 放送予定表から時間割を再生成しています。"]
    ];
    tb += seoFaqHtml(tfaq) + seoFaqLd(tfaq);
    tb += "<p><a class='cta' href='/ja/'>日本語短波放送 周波数一覧へ</a> <a class='cta o' href='/listen-online/'>ラジオなしで聞く</a></p>";
    write("ja/timetable/index.html", shell({
      lang: "ja",
      title: "日本語 短波放送 番組表・時間割（日本時間・" + yr + "年）| ShortwaveHQ",
      desc: "日本語で聞ける短波放送の時間割を日本時間（JST）で一覧。NHKワールド・ラジオ日本、ラジオNIKKEI、中国国際放送など。早朝・日中・夕方・夜の時間帯別。毎日更新。",
      canonical: "/ja/timetable/", kicker: "日本語 · 番組表 · EIBI " + SEASON.label,
      h1: "日本語 短波放送 <span style=\"color:#c0392b\">時間割</span>（日本時間）",
      bodyHtml: JA_PRINT + tb,
      breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["時間割", "/ja/timetable/"]]
    }));
    urls.push("/ja/timetable/");
    console.log("Japanese timetable: " + trows.length + " rows");
  })();

  // ── Japanese review pages (/ja/reviews/<slug>/) ──
  (function () {
    function li(a) { return "<ul>" + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }
    function ytId(u) { var m = /(?:shorts\/|watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(u || ""); return m ? m[1] : null; }
    var JAREV = {
      "zhiwhis-zws-a330": {
        name: "ZHIWHIS ZWS-A330", rating: 4, ratingMax: 5, date: "2026-10-27", enUrl: "/reviews/zhiwhis-zws-a330/",
        title: "ZHIWHIS ZWS-A330 レビュー：ポケットサイズの短波・SSB・エアバンドラジオ",
        desc: "ZHIWHIS ZWS-A330を実機テスト。短波・SSB・エアバンド・AMのDXを検証。短波で約11,300km先の中国国際放送、AMで約1,300km先の局も受信。長所・短所・評価（5点中4点）。",
        kicker: "ラジオレビュー · ポケット型マルチバンド受信機",
        lede: "ZHIWHIS ZWS-A330は、シャツのポケットに入るサイズのマルチバンドラジオです。AM、FM、SSB対応の短波、エアバンド（航空無線）、CB、NOAA気象ラジオ（警報機能つき）、広帯域のVHF/UHFまでカバーします。録音、Bluetooth、アプリ操作、USB-C充電にも対応し、アウトドアや車、非常用の持ち出し袋に入れて持ち歩けます。アリゾナ州で実際に使ってテストしました（レビュー：Michael Smith / KM7FMJ）。",
        note: "※ NOAA気象ラジオとCBバンドは米国向けの機能で、日本では使えません。短波・AM・FM・エアバンドは日本でも受信できます。",
        specs: [["受信周波数", "AM 520〜1710kHz ・ 短波 2.3〜30MHz ・ FM 64〜108MHz ・ エアバンド 118〜138MHz ・ CB 25〜28MHz ・ VHF 20〜250MHz ・ UHF〜999MHz ・ NOAA気象 162.400〜162.550MHz"], ["長波", "153〜522kHz（別売のZWS-W3信号リピーターが必要）"], ["受信モード", "AM、FM、NFM、SSB（USB/LSB）"], ["帯域幅", "短波AM：1、1.8、2、2.5、3、4、6kHz ・ SSB：0.5、1、1.2、2.2、3、4kHz"], ["選局", "テンキー入力、チューニングノブ、上下スキャン、ATS自動保存、プリセット、短波メーターバンド選局"], ["スケルチ／ATT", "短波・VHF・UHF・エアバンド・CBで9段階スケルチ ・ ローカル/DXアッテネーター"], ["録音・再生", "microSDカード（最大256GB）に録音（日時と周波数がファイル名に入る）・ MP3/WMA/WAV/APE/FLAC再生"], ["接続", "Bluetoothスピーカー、アプリ操作、USBスピーカー、ヘッドホン端子"], ["アンテナ", "細い伸縮式ロッド ・ 3.5mm外部アンテナ端子 ・ AM用の差し込み式ループアンテナ付属"], ["電源", "BL-5C着脱式リチウム電池 ・ USB-C充電"], ["サイズ", "約 136 × 60 × 35 mm（シャツのポケットサイズ）"]],
        pros: [
          "ポケットサイズなのに受信範囲が広い。短波、SSB、エアバンド、CB、NOAA気象、VHF/UHFを、シャツのポケットに入る本体で受信できます。",
          "アウトドアや持ち歩きに向いています。軽く、片手で操作でき（操作部は前面・上面・右側面）、自立するのでテーブルの上にも置けます。",
          "防災・持ち出し袋用のラジオとして優秀です。AM/FMのニュース、短波の海外放送、エアバンドやVHF/UHFのワッチを、充電式のこれ1台でまとめて使えます。",
          "電池のBL-5Cは入手しやすく安価で交換可能。予備を持てば充電を待つ必要がなく、USB-Cなのでモバイルバッテリーやソーラーパネルからも充電できます。",
          "短波のバンドスキャン（アリゾナ州サンタンバレー）：WRMI 5850kHz（フロリダ、約2,990km）、WWCR 5935kHz（テネシー、約2,270km）、Radio Martí 6030kHz（ノースカロライナ、約3,140km）、そして中国・金華から送信される中国国際放送（CRI）15160kHz（約11,300km）まで受信できました。",
          "AM（中波）のDXにも驚きました。差し込み式のフェライトアンテナを使うと、深夜にサンフランシスコのKNBR 680（約1,080km）、ソルトレイクシティのKSL 1160（約840km）、オクラホマシティのKOKC 1520（約1,310km）を受信。アンテナを回して信号のピークを探し、帯域幅を3.0kHzから2.0kHzに狭めると、740kHzのような混信しやすい周波数も分離できました。",
          "SSBに対応し、帯域幅は6段階。アマチュア無線の40m・80mバンドや業務局も、放送だけでなく聞けます。",
          "エアバンドが非常に優秀です。標準のアンテナでも管制塔とパイロットの交信が非常にクリアで聞き取りやすく、9段階のスケルチで交信のない間は静かなまま。空港のフェンス際、航空ショー、ハイキングで頼もしい1台です。",
          "小さなスピーカーでも音量が大きく、聞き取りやすい。キャンプ場や風のある屋外でも聞こえます。",
          "聞いた内容をmicroSDに録音でき、日時と周波数がファイル名に入るため、受信記録や緊急放送の保存に便利です。",
          "Bluetooth、アプリ操作、USBスピーカーモードで、旅行中は音楽プレーヤーやスマホ・PCのスピーカーにもなります。",
          "3.5mmの外部アンテナ端子があり、簡単なクリップ式のワイヤーで屋外でも短波の感度を上げられます。"
        ],
        cons: [
          "伸縮式アンテナがとても細く、壊れやすい印象です。バッグのストラップや枝に引っかかると曲がるため、収納時は縮めて丁寧に扱う必要があります。屋外で本格的に使うなら、3.5mm端子に接続するクリップ式ワイヤーアンテナがおすすめです。",
          "ホルスター／ベルトクリップは今ひとつです。かさばって厚みが増し、電池カバーの上にかぶさるため、電池交換の邪魔になります。ハイキング用には保持力に不安があり、小さなパッド入りポーチのほうが本体とアンテナを守れます。",
          "短波は十分な性能ですが、Tecsun PL-330のような専用ポータブルは、このラジオで拾えない弱い局を受信できます。",
          "画面は屋外の光の下で見づらい場合があり、バックライトを消すと全く読めません。",
          "ボタンが小さくて硬く、チューニングノブもやや硬いため、手袋をしていると操作しにくいです。",
          "設定の操作と周波数入力でボタンが共用されており、間違って設定を変えてしまいがちです。画面上の設定の文字も小さいです。",
          "CBバンドは10kHzステップに対応せず、CB帯を手動で選局するのに時間がかかります。",
          "ライトやスタンドがありません。アウトドア用・防災用のラジオには付いていることが多い機能です。",
          "長波は、別売のW3リピーターを使った場合のみ受信できます。"
        ],
        verdict: [
          "ZHIWHIS ZWS-A330は、実際に持ち出して使いたくなるラジオです。シャツのポケットやバックパックのサイドポケットに入るサイズでありながら、AM、FM、SSB対応の短波、エアバンド、CB、NOAA気象、広帯域のVHF/UHFをカバーします。サンタンバレーでのバンドスキャンでは、短波でWRMI、WWCR、Radio Martí、中国国際放送を受信。AMでは差し込み式フェライトアンテナのおかげで、深夜にサンフランシスコ、ソルトレイクシティ、オクラホマシティ（最大約1,310km）を受信できる本格的なDXラジオになりました。この小さな本体にこれだけの受信範囲と性能が入っていることが、A330の最大の強みです。",
          "アウトドアや持ち歩きには、片手操作、大きな音量、microSDへの録音、USB-Cで充電できる交換式のBL-5C電池と、必要なものが揃っています。防災・持ち出し袋用としても有力です。1台でAM/FMのニュース、地域外の短波ニュース、エアバンドやVHF/UHFを聞けます。特にエアバンドは際立っており、クリアで聞き取りやすい受信でした。予備のBL-5Cと短いワイヤーアンテナを追加すれば万全です。",
          "完璧ではありません。伸縮アンテナは細く丁寧な扱いが必要で、ベルトクリップ／ホルスターは、かさばり、電池カバーの邪魔になる最も弱い部分です。それでも、機能と携帯性のバランスを考えると、5点中4点の価値があります。"
        ],
        faq: [
          ["ZHIWHIS ZWS-A330は日本で使えますか？", "短波、AM（中波）、FM、エアバンドは日本でも受信できます。一方、NOAA気象ラジオとCBバンドは米国向けの機能のため、日本では使えません。"],
          ["A330で短波放送はどのくらい遠くまで聞こえましたか？", "アリゾナ州で、フロリダのWRMI（約2,990km）、テネシーのWWCR（約2,270km）、そして中国・金華から送信される中国国際放送（約11,300km）を受信しました。受信状況は時間帯や季節で変わります。"],
          ["A330はSSBに対応していますか？", "はい。USB/LSBに対応し、帯域幅は0.5〜4kHzの6段階です。アマチュア無線や業務局を聞くことができます。"],
          ["A330のエアバンドの受信はどうですか？", "標準のアンテナでも管制塔とパイロットの交信がクリアに聞き取れ、9段階のスケルチで交信のない間は静かです。空港や航空ショーでの使用に向いています。"]
        ]
      },
      "choyong-lc100": {
        name: "ChoYong LC100", rating: 7.7, ratingMax: 10, date: "2026-09-30", enUrl: "/reviews/choyong-lc100/",
        title: "ChoYong LC100 レビュー：短波・SSB・Wi-Fiインターネットラジオ",
        desc: "ChoYong LC100を実機テスト。ファームウェア2.0対応。短波・SSB、Wi-Fiインターネットラジオ、ラジオアーカイブ、音声検索を検証。長所・短所と評価（10点中7.7）。",
        kicker: "ラジオレビュー · スマートインターネットラジオ / 短波 / SSB",
        lede: "ChoYong LC100は、これまでレビューした中で最も機能が豊富なラジオです。Wi-Fi 6、セルラー／eSIM、AI音声検索に、短波・SSBまで1台で対応するインターネットラジオです。大きなカラー画面、ラジオアーカイブ、そして試したポータブルラジオの中で最高の音質を備えています（レビュー：Michael Smith / KM7FMJ）。",
        note: "【2027年1月更新】ファームウェア2.0が公開され、インターネットラジオの曲名とアーティスト名を表示できるようになりました（局が情報を送信している場合）。以下の受信テストは2.0より前のファームウェアで行ったものです。",
        specs: [["ディスプレイ", "3.5インチ高解像度カラー画面"], ["受信バンド", "FM、AM/MW、短波、SSB"], ["接続", "Wi-Fi 6（2.4GHz + 5GHz、WPA3）、4G/eSIM/SIMスロット、Bluetooth"], ["放送局", "40,000以上のインターネットラジオ局とポッドキャスト、ラジオアーカイブ再生"], ["AI機能", "音声検索、AIアシスタント"], ["電池", "交換可能な18650"], ["カラー", "ブラック、シルバー"]],
        pros: [
          "同価格帯のポータブルラジオでトップクラスの画面。大きく鮮明で操作しやすく、小さなモノクロ画面が多いポータブルラジオから大きく進化しています。",
          "インターネットラジオの完成度が高い。Wi-Fiで40,000以上の局をストリーミングでき、短波専用ラジオにはできない聞き方が可能です。Wi-Fi 6（2.4/5GHz）で屋内外とも快適に再生できます。",
          "ラジオアーカイブが目玉機能。聞き逃した放送をさかのぼって聞けるのは、このカテゴリーでは他に見たことがありません。",
          "音声検索がきちんと使えます。「BBC」のような省略した言い方でも、該当する局がすぐ正確に表示されます。",
          "FM RDSが優秀。局名や曲名の情報が素早く確実に表示されます。",
          "音質は他のポータブルラジオより明らかに良好。3ドライバー・10Wスピーカーで奥行きと音量があり、特にFMでは、このサイズのラジオにありがちな薄っぺらい音ではありません。",
          "低音の調整がしっかり効きます。Tecsun PL990XやChoYongの前モデルLC90より低音が明らかに豊かです。",
          "TEF6686チップとSI4735の組み合わせにより、MW/FM/LWの感度はTecsun PL990Xに引けを取りません。弱いアナログチューナーを付け足しただけのインターネットラジオではありません。",
          "Bluetoothスピーカーとしても使え、SDカードの音楽再生も簡単。画面上のファイルブラウザで曲を探すのも楽です。",
          "デザインが洗練されています。大きなロータリーダイヤルと見やすいボタン表示、Icom IC-705のような無線機と比較されるほどの作りです。",
          "発売後のファームウェア更新が速く、初期のユーザーの声に対応した重要なアップデートがすぐに配信されました。今も改良が続いています。",
          "多機能でありながら持ち運べます。据え置き専用ではなく、持ち歩けるラジオです。"
        ],
        cons: [
          "MW/AMのDXは得意分野ではありません。普段聞きには十分ですが、専用のDXラジオは最も弱い信号でこれを上回ります。",
          "短波の選局表示が、設定のオフセット調整をしてもわずかにずれて読めました。ファームウェア更新後に既知の周波数で確認することをおすすめします（ChoYongは修正が早いです）。",
          "SSBやアマチュア無線を聞くユーザーから、短波の選局中に小さな「ザッザッ」というノイズが出るとの報告があります。AMスケルチの設定で緩和できますが、上げすぎると音量が下がります。今後のアップデートでの改善に期待します。",
          "アンテナの3.5mmコネクターがやや繊細です。ChoYongは、引っ張らず軽量のパッチケーブルを使うことを推奨しています。",
          "アンテナは上下にしか動かず、左右には動かせません。そのため、弱い信号のピークを探すには、角度が自由な機種より少し根気が必要です。",
          "エアバンドは非搭載で、この価格帯でスタンドやキャリングケースも付属しません。プレミアムな印象のラジオとしては小さな欠点です。",
          "まずオールラウンドなスマートラジオ、次に専用DXラジオと考えるのが適切です。弱い信号の短波・AM DXが主な趣味なら、良い外部アンテナと組み合わせるか、専用のDXラジオも併用してください。"
        ],
        verdict: [
          "ChoYongのFloraさんとチームの皆さん、LC100をレビュー用に送っていただきありがとうございます。これはこれまでテストした中で最も野心的なラジオの1つであり、その野心をほぼ実現しています。",
          "インターネットラジオ、FM、短波を、ラジオ3台を持ち歩かず1台で楽しみたい人には、LC100は強力な選択肢です。画面、音質、ラジオアーカイブ、音声検索のおかげで、Wi-Fiを付け足しただけのポータブルラジオとは別のカテゴリーの製品だと感じます。特にアーカイブ機能には感心しました。聞き逃した放送をさかのぼれるラジオは他にありません。受信部も予想以上で、MW/FMの感度はTecsun PL990Xと並べて語れるレベルです。",
          "従来型の短波・AMのDXでは、専用DXラジオに一歩及びません。MWの性能は良いが傑出してはおらず、短波の選局表示にわずかなずれがあり、アンテナの可動域が限られるため弱い信号を探すのに少し手間がかかります。いずれも決定的な欠点ではなく、これだけ多機能なラジオに付きものの妥協点です。ChoYongは発売以来、ファームウェアの修正も素早く行っています。",
          "結論：これまでテストした中で最高のオールラウンド・スマートラジオですが、最高の専用DXラジオではありません。その必要もなく、別の仕事をうまくこなしています。多様性、利便性、本当に良い音を1台に求める大半のリスナーには、10点中7.7の価値があります。ChoYongがファームウェアを更新するたびに、この評価を見直していきます。"
        ],
        faq: [
          ["ChoYong LC100の価格はいくらですか？", "SWLing Postによると、標準版は2026年10月の時点で約300ドルでした。DAB+版はこれより高価です。購入時の価格は販売ページで確認してください。"],
          ["LC100でインターネットラジオは聞けますか？", "はい。Wi-Fi 6に対応し、40,000以上のインターネットラジオ局とポッドキャストを聞けるほか、ラジオアーカイブの再生や音声検索にも対応しています。"],
          ["LC100の短波・AMの性能は？", "MW/FM/LWの感度はTecsun PL990Xと並べて語れるレベルですが、弱い局のAM DXでは専用DXラジオに及びません。普段聞きや多機能さを重視するラジオです。"],
          ["LC100にエアバンドはありますか？", "いいえ、エアバンドは搭載されていません。受信バンドはFM、AM/MW、短波、SSBです。"]
        ]
      }
    };
    var built = [];
    Object.keys(JAREV).forEach(function (slug) {
      var J = JAREV[slug], rev = null;
      for (var i = 0; i < REVIEWS.length; i++) { if (REVIEWS[i] && REVIEWS[i].url === J.enUrl) { rev = REVIEWS[i]; break; } }
      if (!rev || rev.status !== "Published") { console.log("WARNING: JA review skipped (no Published EN review): " + slug); return; }
      var id = ytId(rev.youtube), buyUrl = rev.buyUrl || rev.amazonUrl, jUrl = "/ja/reviews/" + slug + "/";
      var ld = { "@context": "https://schema.org", "@type": "Review", "inLanguage": "ja", "name": J.title,
        "itemReviewed": { "@type": "Product", "name": J.name, "category": rev.cat || undefined },
        "author": { "@type": "Person", "@id": SITE + "/about/#michael", "name": "Michael Smith (KM7FMJ)", "url": SITE + "/about/" }, "datePublished": J.date,
        "reviewBody": J.verdict[0].slice(0, 400),
        "reviewRating": { "@type": "Rating", "ratingValue": String(J.rating), "bestRating": String(J.ratingMax) } };
      var b = "<script type=\"application/ld+json\">" + JSON.stringify(ld) + "</script>";
      b += "<p style=\"font-size:.8rem;margin-bottom:.8rem\"><a href=\"" + J.enUrl + "\" lang=\"en\" hreflang=\"en\">English: " + esc(J.name) + " full review (video, specs, pros and cons) →</a></p>";
      if (id) b += "<div style=\"max-width:360px;margin:0 auto 1.2rem\"><div style=\"position:relative;padding-top:177.78%;border-radius:8px;overflow:hidden;background:#000\"><iframe src=\"https://www.youtube.com/embed/" + id + "\" title=\"" + esc(J.name) + " レビュー動画\" loading=\"lazy\" style=\"position:absolute;inset:0;width:100%;height:100%;border:0\" allow=\"accelerometer; encrypted-media; gyroscope; picture-in-picture\" allowfullscreen></iframe></div></div>";
      var stars = Math.round(J.rating / J.ratingMax * 5);
      b += "<div style=\"display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:.4rem 0 .7rem\"><span style=\"color:#FF9900;font-size:1.1rem;letter-spacing:1px\">" + "★".repeat(stars) + "☆".repeat(5 - stars) + "</span><span style=\"font-family:'IBM Plex Mono',monospace;font-size:.75rem;color:#6b5f52\">" + J.rating + "/" + J.ratingMax + "</span><span style=\"font-size:.7rem;color:#2f6b3f;border:1px solid #bfe0c8;background:#eaf7ee;padding:3px 9px;border-radius:20px\">✓ 実機テスト済み（スペック表だけのレビューではありません）</span></div>";
      b += "<p class=\"lede\">" + esc(J.lede) + "</p>";
      b += RV_CSS;
      if (J.note) b += "<p style=\"font-size:.95rem;color:#d5dde8;background:#10151d;border-left:4px solid #5bd67f;padding:.7rem .9rem\">" + esc(J.note) + "</p>";
      // Japanese readers buy on Amazon.co.jp (tag shortwave1877-22); the US link stays as a second option.
      b += "<p><a class=\"cta\" href=\"https://www.amazon.co.jp/s?k=" + encodeURIComponent(J.name) + "&amp;tag=shortwave1877-22\" rel=\"nofollow sponsored noopener\" target=\"_blank\">Amazon.co.jp で探す</a>"
        + (buyUrl ? " <a class=\"cta o\" href=\"" + esc(buyUrl) + "\" rel=\"nofollow sponsored noopener\" target=\"_blank\">米国Amazonで見る</a>" : "") + "</p>"
        + "<p style=\"font-size:.78rem;color:#6b5f52\">Amazonのアソシエイトとして、ShortwaveHQは適格販売により収入を得ています。</p>";
      b += "<h2>主な仕様</h2><table><tbody>" + J.specs.map(function (sp) { return "<tr><td><strong>" + esc(sp[0]) + "</strong></td><td>" + esc(sp[1]) + "</td></tr>"; }).join("") + "</tbody></table>";
      b += "<h2>よかった点</h2>" + li(J.pros) + "<h2>気になる点</h2>" + li(J.cons);
      b += "<h2>総評</h2>" + J.verdict.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      b += "<p style=\"font-size:.78rem;color:#9c8e81\">Michael Smith / KM7FMJ（ShortwaveHQ）による実機テストのレビューです。本ページは英語版レビューを日本語にしたもので、広告（アフィリエイトリンク）を含みます。</p>";
      b += seoFaqHtml(J.faq) + seoFaqLd(J.faq);
      b += "<p><a class=\"cta o\" href=\"/ja/reviews/\">レビュー一覧</a> <a class=\"cta o\" href=\"/ja/\">日本語短波放送 周波数一覧</a></p>";
      write("ja/reviews/" + slug + "/index.html", shell({
        lang: "ja", title: J.title + " | ShortwaveHQ", desc: J.desc, canonical: jUrl, kicker: J.kicker,
        h1: esc(J.name) + " <span style=\"color:#c0392b\">レビュー</span>",
        bodyHtml: b,
        breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["レビュー", "/ja/reviews/"], [J.name, jUrl]],
        alts: [["ja", jUrl], ["en", J.enUrl], ["es", "/es/reviews/" + slug + "/"]]
      }));
      urls.push(jUrl); built.push([slug, J]);
    });
    if (built.length) {
      var ib = "<p class=\"lede\">実際に使ってテストした短波ラジオのレビューです。アリゾナ州での受信テストをもとに、長所と短所を正直に書いています。英語版にはこれ以外のレビューもあります。</p><div class=\"grid\">"
        + built.map(function (x) { return "<a href=\"/ja/reviews/" + x[0] + "/\">" + esc(x[1].name) + "<span>" + x[1].rating + "/" + x[1].ratingMax + "</span></a>"; }).join("") + "</div>"
        + "<p><a class=\"cta o\" href=\"/?page=reviews\" lang=\"en\">All radio reviews (English) →</a></p>";
      write("ja/reviews/index.html", shell({
        lang: "ja", title: "短波ラジオ レビュー一覧（実機テスト）| ShortwaveHQ",
        desc: "短波ラジオの実機レビュー。ZHIWHIS ZWS-A330、ChoYong LC100の長所・短所を、受信テストの結果とともに日本語で紹介します。",
        canonical: "/ja/reviews/", kicker: "日本語 · レビュー",
        h1: "短波ラジオ <span style=\"color:#c0392b\">レビュー</span>",
        bodyHtml: ib,
        breadcrumbs: [["ホーム", "/"], ["短波放送 周波数一覧", "/ja/"], ["レビュー", "/ja/reviews/"]]
      }));
      urls.push("/ja/reviews/");
    }
    console.log("Japanese review pages: " + built.length);
  })();
  console.log("Japanese page: " + nS + " stations, " + nF + " frequencies, " + uniqRows.length + " rows");
})();

// ── Numbers stations frequency list (/numbers-stations-list/) ──────
// Same data as the "numbers and mystery stations" table on the explainer,
// laid out as a frequency list (what searchers ask for) with UTC times.
var NSL_BUILT = false;
(function () {
  var rows = SCH.filter(function (r) { return r && r.type === "Numbers" && r.stn && r.freq && !isPlaceholder(r.stn); });
  var nm = uniq(rows.map(function (r) { return r.stn; }));
  if (rows.length < 5 || nm.length < 2) return;
  var byF = {}, byS = {};
  rows.forEach(function (r) {
    var k = String(kHz(r.freq));
    (byF[k] = byF[k] || []).push(r);
    (byS[r.stn] = byS[r.stn] || []).push(r);
  });
  var fk = Object.keys(byF).sort(function (a, b) { return a - b; });
  var nF = fk.length, nS = nm.length;
  function wins(rs) { return uniq(rs.map(fmtSched)).slice(0, 3).join("; "); }
  function stnLk(n) { return stnLinkHtml(n); }

  var body = "<p class='lede'>The " + esc(SEASON.label) + " EIBI schedule lists <strong>" + nS + " numbers and mystery stations</strong> on <strong>" + nF + " frequencies</strong>. Numbers stations don't publish schedules, so these entries come from hobbyist logs. Times are UTC and can change without notice. For what they are and who runs them, read <a href='/numbers-stations-explained/'>Numbers Stations Explained</a>.</p>";
  (function () {
    var e = ["E06", "E07", "E11", "S06"].filter(function (c) { return nm.some(function (n) { return n.indexOf(c + " ") === 0; }); });
    body += "<p style=\"font-size:.92rem;background:#181c22;border:1px solid #3a4252;border-radius:6px;padding:.7rem .9rem;margin:.6rem 0\"><strong>Quick answer:</strong> Yes, numbers stations are still active. This season's schedule lists " + nS + " of them on " + nF + " shortwave frequencies" + (e.length ? ", including " + e.join(", ") : "") + ". The best-known military marker, <a href=\"/stations/uvb-76/\">UVB-76 \u201cThe Buzzer\u201d</a>, is on 4625 kHz around the clock. Times below are UTC.</p>";
  })();

  // on air now
  var seenA = {}, act = [];
  rows.forEach(function (r) {
    if (!rowActive(r)) return;
    var k = r.stn + "|" + kHz(r.freq); if (seenA[k]) return; seenA[k] = 1; act.push(r);
  });
  act.sort(function (a, b) { return kHz(a.freq) - kHz(b.freq); });
  body += "<h2>Numbers Stations Scheduled On Air Now</h2>";
  if (act.length) {
    body += "<p>As of <strong>" + BUILD_NOW_LABEL + "</strong>, " + act.length + " numbers-station slot" + (act.length === 1 ? " is" : "s are") + " scheduled in the current time window. Rebuilt daily.</p><table><tr><th>Frequency</th><th>Station</th><th>On air until</th></tr>";
    act.slice(0, 15).forEach(function (r) { body += "<tr><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + stnLk(r.stn) + "</td><td>" + onAirUntil(r) + "</td></tr>"; });
    body += "</table>";
  } else {
    body += "<p>As of <strong>" + BUILD_NOW_LABEL + "</strong>, no numbers-station entries fall in the current time window. See the full list below.</p>";
  }

  // by frequency
  body += "<h2>Numbers Stations by Frequency (kHz)</h2><table><tr><th>Frequency</th><th>Station</th><th>Times (UTC)</th><th>Language</th><th>Site</th></tr>";
  var shownRows = 0;
  fk.forEach(function (k) {
    var grp = {};
    byF[k].forEach(function (r) { (grp[r.stn] = grp[r.stn] || []).push(r); });
    Object.keys(grp).sort().forEach(function (n) {
      var rs = grp[n];
      body += "<tr><td>" + freqLinkHtml(k) + "</td><td>" + stnLk(n) + "</td><td>" + esc(wins(rs)) + "</td><td>" + esc(uniq(rs.map(function (r) { return r.lang; })).slice(0, 2).join(", ") || "—") + "</td><td>" + esc(uniq(rs.map(function (r) { return r.site; })).slice(0, 2).join(", ") || "—") + "</td></tr>";
      shownRows++;
    });
  });
  body += "</table>";

  // by station
  var names = Object.keys(byS).sort();
  body += "<h2>Numbers Stations by Name</h2><div class='grid'>" + names.map(function (n) {
    var href = (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "/stations/" + stationSlug[n] + "/" : "/?q=" + encodeURIComponent(n);
    var ks = uniq(byS[n].map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
    return "<a href='" + href + "'>" + esc(n) + "<span>" + ks.slice(0, 4).join(", ") + (ks.length > 4 ? " +" + (ks.length - 4) : "") + " kHz</span></a>";
  }).join("") + "</div>";

  // reading the list
  body += "<h2>Reading Numbers Station Names</h2><p>Hobbyists identify numbers stations with the ENIGMA 2000 system: <strong>E</strong> for English voice, <strong>S</strong> for Slavic languages, <strong>V</strong> for other languages and <strong>M</strong> for Morse. Entries labelled as channel markers, buzzers or pips are mystery and utility transmitters rather than voice number readers.</p>";

  var topF = fk.slice().sort(function (a, b) { return byF[b].length - byF[a].length || a - b; }).slice(0, 5);
  var faq = [
    ["Are numbers stations still on the air?", "The " + SEASON.label + " EIBI schedule still lists " + nS + " numbers and mystery stations on " + nF + " frequencies, compiled from hobbyist logs. Individual stations can go silent, move or change times without notice, so treat the list as a guide."],
    ["What frequencies do numbers stations use?", "They are spread across the shortwave bands. The frequencies with the most logged entries in the schedule are " + topF.join(", ") + " kHz."],
    ["How can I listen to numbers stations online?", "Open a free WebSDR or KiwiSDR receiver in your browser and tune to a listed frequency at the listed UTC time. Our Listen Online page links to receivers and explains how to tune."],
    ["Do numbers stations publish a schedule?", "No. Their operators do not publish schedules, so every time in this list comes from listener observations compiled in the EIBI database."]
  ];
  body += seoFaqHtml(faq) + seoFaqLd(faq);
  body += "<p><a class='cta' href='/listen-online/'>Listen online free — no radio needed</a></p>"
    + "<h2>Browse More</h2><div class='tags'><a href='/numbers-stations-explained/'>Numbers Stations Explained</a><a href='/stations/'>All Stations</a><a href='/frequency/'>All Frequencies</a><a href='/bands/'>Shortwave Bands</a><a href='/listen-online/'>Listen Online</a></div>";

  write("numbers-stations-list/index.html", shell({
    title: "Numbers Stations Frequency List — Active Stations & Times (" + BUILD_NOW.getUTCFullYear() + ") | ShortwaveHQ",
    desc: "Numbers stations frequency list: " + nS + " numbers and mystery stations on " + nF + " shortwave frequencies with UTC times and who is scheduled on air now. Updated daily.",
    canonical: "/numbers-stations-list/", kicker: "Numbers Stations · EIBI " + SEASON.label,
    h1: "Numbers Stations <span style=\"color:#c0392b\">Frequency List</span>",
    bodyHtml: body,
    breadcrumbs: [["Home", "/"], ["Numbers Stations Explained", "/numbers-stations-explained/"], ["Frequency List", "/numbers-stations-list/"]]
  }));
  urls.push("/numbers-stations-list/");
  NSL_BUILT = true;
  console.log("Numbers stations list: " + nS + " stations, " + nF + " frequencies, " + shownRows + " rows");
})();

// ── Chinese (/zh/) and Spanish (/es/) landing pages ───────────────
// Same data-driven approach as /ja/: the tables come from the schedule
// (SEG.langs); only the wrapper text is translated. Chinese = Mandarin rows
// (jamming entries and numbers stations excluded); Spanish = Spanish rows.
var ZH_BUILT = false, ES_BUILT = false, DE_BUILT = false, KO_BUILT = false, PT_BUILT = false, FR_BUILT = false, RU_BUILT = false;
(function () {
  function localePage(C) {
    var rows = [];
    C.keys.forEach(function (k) { rows = rows.concat((SEG.langs && SEG.langs[k]) || []); });
    rows = rows.filter(function (r) { return r && r.stn && r.type !== "Numbers" && !(C.exclude && C.exclude.test(r.stn)); });
    if (rows.length < 6) return false;
    function tm(m) { m = ((m % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ":" + pad(m % 60); }
    function is24(r) { return r.s === 0 && r.e >= 1440; }
    function LT(x) { return C.rtl ? "<span dir='ltr'>" + x + "</span>" : x; }
    function utcWin(r) { return is24(r) ? C.t24 : LT(tm(r.s) + "–" + tm(r.e)); }
    function locWin(r) {
      if (is24(r)) return C.t24;
      return LT(tm(r.s + C.off) + "–" + tm(r.e + C.off)) + ((r.s + C.off) >= 1440 ? C.nextDay : (r.s + C.off) < 0 ? (C.prevDay || "") : "");
    }
    function nm(n) { return C.names[n] ? C.names[n] + (C.nameKeepEn ? "（" + n + "）" : "") : n; }
    function nmPlain(n) { return C.names[n] || n; }
    function link(n) {
      var label = esc(nm(n));
      return (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "<a href='/stations/" + stationSlug[n] + "/'>" + label + "</a>" : label;
    }
    function tg(t) { return C.tgt[t] || t || "—"; }
    var cnt = {}, fcnt = {}, groups = {};
    rows.forEach(function (r) {
      cnt[r.stn] = (cnt[r.stn] || 0) + 1;
      var k = String(kHz(r.freq)); fcnt[k] = (fcnt[k] || 0) + 1;
      var g = groups[r.stn] || (groups[r.stn] = { f: {}, w: {}, wr: {}, t: {} });
      g.f[k] = (g.f[k] || 0) + 1;
      var wk = r.s + "-" + r.e; g.w[wk] = (g.w[wk] || 0) + 1; g.wr[wk] = r;
      if (r.tgt) g.t[r.tgt] = (g.t[r.tgt] || 0) + 1;
    });
    var pref = {}; (C.pref || []).forEach(function (n, i) { pref[n] = i + 1; });
    var stns = Object.keys(cnt).sort(function (a, b) {
      var pa = pref[a] || 999, pb = pref[b] || 999;
      return pa - pb || cnt[b] - cnt[a] || (a < b ? -1 : 1);
    });
    var freqs = Object.keys(fcnt).sort(function (a, b) { return fcnt[b] - fcnt[a] || a - b; });
    var nS = stns.length, nF = freqs.length;
    var hh = BUILD_NOW.getUTCHours(), mm = BUILD_NOW.getUTCMinutes();
    var nowStr = C.nowFmt(BUILD_NOW, hh, mm);

    var body = "<p class='lede'>" + C.lede(nS, nF) + "</p>";

    // on air now
    var seenA = {}, act = [];
    rows.forEach(function (r) {
      if (!rowActive(r)) return;
      var k = r.stn + "|" + kHz(r.freq); if (seenA[k]) return; seenA[k] = 1; act.push(r);
    });
    act.sort(function (a, b) { return a.stn < b.stn ? -1 : a.stn > b.stn ? 1 : kHz(a.freq) - kHz(b.freq); });
    body += "<h2>" + C.hOnAir + "</h2>";
    if (act.length) {
      var ag = {}, aord = [];
      act.forEach(function (r) { if (!ag[r.stn]) { ag[r.stn] = []; aord.push(r.stn); } ag[r.stn].push(r); });
      aord.sort(function (a, b) { return (pref[a] || 999) - (pref[b] || 999) || ag[b].length - ag[a].length || (a < b ? -1 : 1); });
      body += "<p>" + C.onAirIntro(nowStr, act.length, aord.length) + "</p><table><tr><th>" + C.thOnAir[0] + "</th><th>" + C.thOnAir[1] + "</th><th>" + C.thOnAir[2] + "</th></tr>";
      aord.slice(0, 15).forEach(function (n) {
        var fr = uniq(ag[n].map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
        var en = uniq(ag[n].map(function (r) { return is24(r) ? C.t24 : tm(r.e); })).sort();
        body += "<tr><td>" + link(n) + "</td><td>" + (C.rtl ? "<span dir='ltr'>" : "") + fr.slice(0, 6).map(function (k) { return freqLinkHtml(k); }).join(", ") + (C.rtl ? "</span>" : "") + (fr.length > 6 ? " " + C.moreN(fr.length - 6) : "") + "</td><td>" + en.slice(0, 3).join(", ") + (en.length > 3 ? " " + C.moreN(en.length - 3) : "") + "</td></tr>";
      });
      body += "</table>";
    } else {
      body += "<p>" + C.onAirNone(nowStr) + "</p>";
    }

    // main table: one row per station
    body += "<h2>" + C.hMain + "</h2><p>" + C.mainIntro + "</p><table><tr>" + C.thMain.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr>";
    stns.slice(0, 40).forEach(function (n) {
      var g = groups[n];
      var fl = Object.keys(g.f).sort(function (a, b) { return g.f[b] - g.f[a] || a - b; });
      var shown = fl.slice(0, 8).sort(function (a, b) { return a - b; }).map(function (k) { return freqLinkHtml(k); });
      var fcell = LT(shown.join(", ")) + (fl.length > 8 ? " " + C.moreN(fl.length - 8) : "");
      var wl = Object.keys(g.w).sort(function (a, b) { return g.w[b] - g.w[a] || (a < b ? -1 : 1); });
      var wShow = wl.slice(0, 3).map(function (k) { return g.wr[k]; }).sort(function (a, b) { return a.s - b.s; });
      var wMore = wl.length > 3 ? " " + C.moreN(wl.length - 3) : "";
      var tl = Object.keys(g.t).sort(function (a, b) { return g.t[b] - g.t[a] || (a < b ? -1 : 1); }).slice(0, 2).map(tg).join(", ");
      var cells = "<td>" + link(n) + "</td><td>" + fcell + "</td><td>" + wShow.map(utcWin).join("<br>") + wMore + "</td>";
      if (C.off != null) cells += "<td>" + wShow.map(locWin).join("<br>") + wMore + "</td>";
      cells += "<td>" + esc(tl || "—") + "</td>";
      body += "<tr>" + cells + "</tr>";
    });
    body += "</table>";
    if (stns.length > 40) body += "<p>" + C.moreStations(stns.length - 40) + "</p>";

    // extra section (e.g. NHK Chinese service)
    var extra = C.extra ? C.extra(rows, { tm: tm, utcWin: utcWin, locWin: locWin, link: link }) : { html: "", faq: null };
    body += extra.html;

    // most used frequencies
    body += "<h2>" + C.hTags + "</h2><div class='tags'>" + freqs.slice(0, 12).sort(function (x, y) { return x - y; }).map(function (k) {
      return (byFreq[k] && byFreq[k].length >= MIN_FREQ_ENTRIES) ? "<a href='/frequency/" + k + "-khz/'>" + k + " kHz</a>" : "<a href='/?q=" + k + "'>" + k + " kHz</a>";
    }).join("") + "</div>";

    // station grid
    body += "<h2>" + C.hGrid + "</h2><div class='grid'>" + stns.map(function (n) {
      var href = (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "/stations/" + stationSlug[n] + "/" : "/?q=" + encodeURIComponent(n);
      return "<a href='" + href + "'>" + esc(nmPlain(n)) + "<span>" + esc(n) + " · " + C.countLabel(cnt[n]) + "</span></a>";
    }).join("") + "</div>";

    body += "<h2>" + C.hHow + "</h2>" + C.howHtml;

    var faq = C.faq({ nS: nS, nF: nF, stns: stns, freqs: freqs, nmPlain: nmPlain });
    if (extra.faq) { var xf = Array.isArray(extra.faq[0]) ? extra.faq : [extra.faq]; Array.prototype.splice.apply(faq, [Math.min(2, faq.length), 0].concat(xf)); }
    body += seoFaqHtml(faq) + seoFaqLd(faq);
    body += "<p><a class='cta' href='/listen-online/'>" + C.cta + "</a></p>";
    body += "<h2>" + C.hRel + "</h2><div class='tags'>" + C.related + "</div>";

    write(C.dir + "/index.html", shell({
      lang: C.lang, title: C.title(nS, nF, stns), desc: C.desc(nS, nF, stns), canonical: C.path, kicker: C.kicker,
      h1: C.h1, bodyHtml: body, breadcrumbs: C.crumbs
    }));
    urls.push(C.path);
    console.log("Localized page " + C.path + ": " + nS + " stations, " + nF + " frequencies");
    return true;
  }

  // ── Chinese ──
  var yr = BUILD_NOW.getUTCFullYear();
  var ZH_NAMES = {
    "China Radio International": "中国国际广播电台", "China National Radio 1": "中央人民广播电台中国之声", "CNR 2 China Business Radio": "中央人民广播电台经济之声", "Sound of Hope": "希望之声",
    "NHK Radio Japan": "NHK 世界广播（日本）",
    "Voice of America": "美国之音", "Voice of Korea": "朝鲜之声", "Voice of Vietnam": "越南之声",
    "Radio Vaticana": "梵蒂冈广播电台", "KBS World Radio": "KBS 世界广播", "Radio Romania International": "罗马尼亚国际广播电台",
    "Voice of Indonesia": "印度尼西亚之声"
  };
  var ZH_TGT = {
    "Far East": "远东", "China": "中国", "Pacific": "太平洋", "SE Asia": "东南亚", "Taiwan": "台湾", "South Asia": "南亚",
    "Europe": "欧洲", "Indonesia": "印度尼西亚", "Middle East": "中东", "Central Asia": "中亚", "Siberia": "西伯利亚",
    "South America": "南美洲", "S. Africa": "南非", "E. Africa": "东非", "North America": "北美洲", "E. North America": "北美洲东部",
    "W. North America": "北美洲西部", "Africa": "非洲", "Philippines": "菲律宾", "Japan": "日本", "Korea": "朝鲜半岛"
  };
  var ZH_PREF = ["China Radio International", "China National Radio 1", "Radio Taiwan International", "NHK Radio Japan", "Voice of America", "Voice of Korea"];
  var zhCfg = {
    lang: "zh", dir: "zh", path: "/zh/", keys: ["Mandarin"], exclude: /jammer/i, names: ZH_NAMES, nameKeepEn: true, tgt: ZH_TGT, pref: ZH_PREF,
    off: 480, t24: "24小时", nextDay: "（次日）",
    nowFmt: function (d, h, m) { return d.getUTCFullYear() + "年" + (d.getUTCMonth() + 1) + "月" + d.getUTCDate() + "日 " + pad(h) + ":" + pad(m) + " UTC（北京时间 " + pad((h + 8) % 24) + ":" + pad(m) + (h + 8 >= 24 ? "，次日" : "") + "）"; },
    lede: function (nS, nF) { return SEASON.label + " 播出季的广播时刻表中，共有 <strong>" + nS + " 个电台</strong>在 <strong>" + nF + " 个频率</strong>上用普通话进行短波广播。本页汇总中文短波广播的频率、播出时间（UTC 和北京时间）以及当前正在播出的电台。数据来自公开的 EIBI 广播时刻表，每日更新；时刻表中标注为干扰信号（jammer）的条目不计入。"; },
    hOnAir: "现在正在播出的中文短波广播",
    onAirIntro: function (now, n, nst) { return "截至 " + now + "，时刻表中有 " + nst + " 个电台（共 " + n + " 个频率）的中文广播处于播出时段（每日重新生成；实时状态请使用<a href='/'>实时搜索</a>）。"; },
    onAirNone: function (now) { return "截至 " + now + "，时刻表中暂无处于播出时段的中文广播。请查看下方的频率表了解下次播出时间。"; },
    thOnAir: ["电台", "频率", "播出结束（UTC）"],
    hMain: "中文短波广播频率表",
    mainIntro: "按电台列出常用频率和播出时间。北京时间（CST）= UTC + 8 小时，例如 UTC 12:00 即北京时间 20:00。",
    thMain: ["电台", "频率", "播出时间（UTC）", "北京时间", "对象地区"],
    moreN: function (n) { return "等 " + n + " 项"; },
    moreStations: function (n) { return "另有 " + n + " 个电台见下方的电台列表。"; },
    hTags: "常用频率", hGrid: "提供中文短波广播的电台", countLabel: function (n) { return n + " 条"; },
    hHow: "如何收听中文短波广播",
    howHtml: "<p>短波广播的可听频段因时间和季节而异：白天多用 15–21 MHz（19、16、13 米波段），傍晚用 9–11 MHz，夜间到清晨用 3–7 MHz（49、60、75 米波段）。实际接收情况取决于太阳活动、所在地点和天线，时刻表仅供参考。</p>"
      + "<p>时刻表使用 UTC（协调世界时），北京时间为 UTC + 8。例如 UTC 12:00 = 北京时间 20:00，UTC 20:00 = 北京时间次日 04:00。</p>"
      + "<p>没有收音机也可以：通过网络上的 WebSDR 或 KiwiSDR 接收机，在浏览器中即可收听真实的短波信号。</p>",
    extra: function (allRows, h) {
      var nr = allRows.filter(function (r) { return r.stn === "NHK Radio Japan"; });
      if (nr.length < 2) return { html: "", faq: null };
      var seen = {}, list = [];
      nr.slice().sort(function (a, b) { return a.s - b.s || kHz(a.freq) - kHz(b.freq); }).forEach(function (r) {
        var k = r.freq + "|" + r.s + "|" + r.e; if (seen[k]) return; seen[k] = 1; list.push(r);
      });
      var fl = uniq(list.map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
      var t = "<h2>NHK 世界广播（日本）中文短波频率</h2><p>时刻表中 NHK 世界广播（NHK Radio Japan）安排了 " + list.length + " 个中文短波时段，频率和时间如下。</p><table><tr><th>频率</th><th>播出时间（UTC）</th><th>北京时间</th><th>对象地区</th></tr>";
      list.forEach(function (r) { t += "<tr><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + h.utcWin(r) + "</td><td>" + h.locWin(r) + "</td><td>" + esc(ZH_TGT[r.tgt] || r.tgt || "—") + "</td></tr>"; });
      t += "</table>";
      var cri = uniq(allRows.filter(function (r) { return r.stn === "China Radio International"; }).map(function (r) { return String(kHz(r.freq)); })).sort(function (a, b) { return a - b; });
      var fq = [["NHK 中文短波频率是多少？", "时刻表中 NHK 世界广播的中文短波频率有 " + fl.join("、") + " kHz。不同频率对应不同的播出时段和对象地区，请参考上表。"]];
      if (cri.length >= 3) fq.push(["中国国际广播电台的中文短波频率是多少？", "本季时刻表中，中国国际广播电台（CRI）的中文短波广播使用 " + cri.slice(0, 8).join("、") + (cri.length > 8 ? " 等" : "") + " kHz。具体播出时间见上方的频率表。"]);
      return { html: t, faq: fq };
    },
    faq: function (c) {
      return [
        ["中文短波广播有哪些频率？", SEASON.label + " 时刻表中有 " + c.nS + " 个电台用中文广播，较常用的频率包括 " + c.freqs.slice(0, 5).join("、") + " kHz。不同时间和季节适合收听的频率不同。"],
        ["哪些电台提供中文短波广播？", "时刻表中中文播出较多的电台包括 " + c.stns.slice(0, 6).map(c.nmPlain).join("、") + " 等。"],
        ["UTC 如何换算成北京时间？", "北京时间 = UTC + 8 小时。例如 UTC 12:00 即北京时间 20:00，UTC 20:00 即北京时间次日 04:00。"],
        ["没有收音机能收听短波广播吗？有哪些短波收听网站？", "可以。用网络上的 WebSDR 或 KiwiSDR 接收机，在浏览器中即可收听真实的短波信号，例如荷兰特文特大学的 WebSDR。本站的 “Listen Online” 页面提供接收机链接。"]
      ];
    },
    cta: "没有收音机？在线收听（Listen Online）", hRel: "相关页面",
    related: "<a href='/languages/mandarin/'>English: Shortwave in Mandarin</a><a href='/ja/' lang='ja'>日本語</a><a href='/stations/'>所有电台</a><a href='/frequency/'>所有频率</a><a href='/bands/'>短波波段</a>",
    title: function () { return "短波广播频率表（" + yr + "年）中文短波电台 · 中国国际广播电台 · NHK | ShortwaveHQ"; },
    desc: function (nS, nF) { return "中文短波广播频率表：" + nS + " 个电台、" + nF + " 个频率，附 UTC 与北京时间换算。含中国国际广播电台、中央人民广播电台、NHK 世界广播、美国之音等。每日更新。"; },
    kicker: "中文 · EIBI " + SEASON.label,
    h1: "短波广播 <span style=\"color:#c0392b\">频率表</span>",
    crumbs: [["首页", "/"], ["短波广播频率表", "/zh/"]]
  };
  ZH_BUILT = localePage(zhCfg);

  // ── Spanish ──
  var ES_TGT = {
    "South America": "Sudamérica", "North America": "Norteamérica", "Caribbean": "Caribe", "Cuba": "Cuba", "Europe": "Europa", "LAm": "América Latina",
    "Middle East": "Oriente Medio", "Africa": "África", "Peru": "Perú", "Brazil": "Brasil", "S. Europe": "Europa meridional", "Am": "América",
    "E. North America": "Este de Norteamérica", "Central America": "Centroamérica", "Bolivia": "Bolivia", "Indonesia": "Indonesia",
    "C. North America": "Centro de Norteamérica", "Spain": "España", "Far East": "Extremo Oriente", "CHL": "Chile", "Colombia": "Colombia",
    "W. North America": "Oeste de Norteamérica", "VEN": "Venezuela", "C. Europe": "Europa central"
  };
  var esCfg = {
    lang: "es", dir: "es", path: "/es/", keys: ["Spanish"], exclude: null, names: {}, nameKeepEn: false, tgt: ES_TGT, pref: [],
    off: null, t24: "24 horas", nextDay: "",
    nowFmt: function (d, h, m) { var M = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]; return d.getUTCDate() + " de " + M[d.getUTCMonth()] + " de " + d.getUTCFullYear() + ", " + pad(h) + ":" + pad(m) + " UTC"; },
    lede: function (nS, nF) { return "En el horario " + SEASON.label + " hay <strong>" + nS + " emisoras</strong> con programas en español en onda corta, en <strong>" + nF + " frecuencias</strong>. Esta página reúne las frecuencias, los horarios (UTC) y las emisoras que están en el aire ahora. Los datos proceden del horario público EIBI y se actualizan cada día."; },
    hOnAir: "Emisoras en español en el aire ahora",
    onAirIntro: function (now, n, nst) { return "A fecha de " + now + ", " + nst + " emisoras (" + n + " frecuencias) tienen programas en español dentro de su horario previsto (se regenera a diario; para el estado en tiempo real use la <a href='/'>búsqueda en vivo</a>)."; },
    onAirNone: function (now) { return "A fecha de " + now + ", ninguna emisión en español está dentro de su horario previsto. Consulte la tabla siguiente para ver la próxima emisión."; },
    thOnAir: ["Emisora", "Frecuencia", "Hasta (UTC)"],
    hMain: "Frecuencias de onda corta en español",
    mainIntro: "Frecuencias y horarios por emisora. Los horarios están en UTC (Tiempo Universal Coordinado). Para pasar a la hora local, aplique la diferencia de su país: España peninsular UTC+1 en invierno y UTC+2 en verano, México (centro) UTC−6, Colombia y Perú UTC−5, Argentina UTC−3, Chile UTC−4 o UTC−3 según la época del año.",
    thMain: ["Emisora", "Frecuencias", "Horario (UTC)", "Destino"],
    moreN: function (n) { return "y " + n + " más"; },
    moreStations: function (n) { return "Otras " + n + " emisoras aparecen en la lista de emisoras más abajo."; },
    hTags: "Frecuencias más usadas", hGrid: "Emisoras con programas en español", countLabel: function (n) { return n + (n === 1 ? " horario" : " horarios"); },
    hHow: "Cómo escuchar onda corta en español",
    howHtml: "<p>Las bandas que mejor se oyen cambian con la hora y la estación del año: de día suelen funcionar mejor las de 15–21 MHz (19, 16 y 13 metros); al anochecer, 9–11 MHz; de noche y de madrugada, 3–7 MHz (49, 60 y 75 metros). La recepción real depende de la actividad solar, de su ubicación y de la antena, así que el horario es solo una guía.</p>"
      + "<p>Si no tiene receptor, puede escuchar en el navegador con un WebSDR o un KiwiSDR, que son receptores reales conectados a internet. Desde la página «Listen Online» llega a los receptores.</p>",
    extra: null,
    faq: function (c) {
      return [
        ["¿Qué frecuencias de onda corta emiten en español?", "En el horario " + SEASON.label + " hay " + c.nS + " emisoras con programas en español. Las frecuencias más usadas son " + c.freqs.slice(0, 5).join(", ") + " kHz. La frecuencia que mejor se oye cambia según la hora y la estación."],
        ["¿Qué emisoras transmiten en español por onda corta?", "Las que más horarios en español tienen en el horario son " + c.stns.slice(0, 6).join(", ") + ", entre otras."],
        ["¿Cómo paso de UTC a mi hora local?", "Sume o reste la diferencia de su zona horaria a la hora UTC. Por ejemplo, 12:00 UTC son las 14:00 en la España peninsular en verano (UTC+2), las 6:00 en el centro de México (UTC−6) y las 9:00 en Argentina (UTC−3)."],
        ["¿Se puede escuchar onda corta sin radio?", "Sí. Con un WebSDR o un KiwiSDR se escucha en el navegador una señal de onda corta real. En la página «Listen Online» de este sitio están los enlaces a los receptores."]
      ];
    },
    cta: "Escuchar sin radio (Listen Online)", hRel: "Páginas relacionadas",
    related: "<a href='/es/horario/'>Horario de onda corta en español</a><a href='/es/reviews/'>Reseñas de radios</a><a href='/languages/spanish/'>English: Shortwave in Spanish</a><a href='/stations/'>Todas las emisoras</a><a href='/frequency/'>Todas las frecuencias</a><a href='/bands/'>Bandas de onda corta</a>",
    title: function () { return "Onda corta en español: frecuencias y horarios (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF, stns) { return "Onda corta en español: " + nS + " emisoras y " + nF + " frecuencias con horarios en UTC, como " + stns.slice(0, 3).join(", ") + ". Se actualiza a diario."; },
    kicker: "Español · EIBI " + SEASON.label,
    h1: "Radio de onda corta <span style=\"color:#c0392b\">en español</span>",
    crumbs: [["Inicio", "/"], ["Onda corta en español", "/es/"]]
  };
  ES_BUILT = localePage(esCfg);

  // ── German (/de/): hub page. B season runs with European winter time, so
  // the local column is MEZ (UTC+1); the intro says to add one more hour in summer.
  var DE_TGT = { "Europe": "Europa", "W. Europe": "Westeuropa", "C. Europe": "Mitteleuropa", "E. Europe": "Osteuropa", "N. Europe": "Nordeuropa", "S. Europe": "Südeuropa", "Indonesia": "Indonesien", "Germany": "Deutschland" };
  var DE_NAMES = {
    "Voice of Korea": "Stimme Koreas", "Radio Romania International": "Radio Rumänien International", "Voice of Vietnam": "Stimme Vietnams",
    "Voice of Turkey": "Stimme der Türkei", "Voice of Indonesia": "Stimme Indonesiens", "China Radio International": "China Radio International (CRI)"
  };
  var DE_M = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
  var deCfg = {
    lang: "de", dir: "de", path: "/de/", keys: ["German"], exclude: /jammer|pinneberg|various stations/i, names: DE_NAMES, nameKeepEn: false, tgt: DE_TGT,
    pref: ["Radio Romania International", "Shortwave Radio Gold", "Channel 292", "SM Radio Dessau", "Voice of Vietnam", "China Radio International"],
    off: 60, t24: "rund um die Uhr", nextDay: " (Folgetag)",
    nowFmt: function (d, h, m) { var t = (h * 60 + m + 60) % 1440; return d.getUTCDate() + ". " + DE_M[d.getUTCMonth()] + " " + d.getUTCFullYear() + ", " + pad(h) + ":" + pad(m) + " UTC (" + pad(Math.floor(t / 60)) + ":" + pad(t % 60) + " MEZ)"; },
    lede: function (nS, nF) { return "Im Sendeplan " + SEASON.label + " senden <strong>" + nS + " Stationen</strong> Programme auf Deutsch über Kurzwelle, auf <strong>" + nF + " Frequenzen</strong>. Diese Seite zeigt Frequenzen, Sendezeiten in UTC und MEZ und welche deutschsprachigen Sender gerade laufen. Die Daten stammen aus dem öffentlichen EIBI-Sendeplan und werden täglich aktualisiert."; },
    hOnAir: "Deutschsprachige Sender, die jetzt laufen",
    onAirIntro: function (now, n, nst) { return "Stand " + now + ": " + nst + " Stationen (" + n + " Frequenzen) senden laut Sendeplan gerade auf Deutsch. Die Seite wird täglich neu erstellt; den Live-Stand zeigt die Suche auf der Startseite."; },
    onAirNone: function (now) { return "Stand " + now + ": Laut Sendeplan läuft gerade keine deutschsprachige Sendung. Die nächsten Sendungen stehen in der Tabelle unten."; },
    thOnAir: ["Sender", "Frequenz", "Bis (UTC)"],
    hMain: "Deutschsprachige Kurzwellenfrequenzen",
    mainIntro: "Frequenzen und Sendezeiten je Sender. Die Zeiten stehen in UTC und in MEZ (UTC+1). Während der Sommerzeit (MESZ) gilt UTC+2: dann eine Stunde dazurechnen. Viele kleine Sender strahlen nur an bestimmten Wochentagen oder einmal im Monat aus.",
    thMain: ["Sender", "Frequenzen (kHz)", "Zeit (UTC)", "MEZ", "Zielgebiet"],
    moreN: function (n) { return "und " + n + " weitere"; },
    moreStations: function (n) { return n + " weitere Sender stehen in der Liste unten."; },
    hTags: "Meistgenutzte Frequenzen", hGrid: "Sender mit deutschsprachigen Programmen", countLabel: function (n) { return n + (n === 1 ? " Sendung" : " Sendungen"); },
    hHow: "So hören Sie Kurzwelle auf Deutsch",
    howHtml: "<p>Für den Anfang reicht jeder Weltempfänger mit Kurzwelle. Welches Band am besten geht, hängt von der Tageszeit ab: tagsüber meist 13 bis 19 MHz, abends 6 bis 10 MHz, nachts das 49-Meter-Band (5,9 bis 6,2 MHz) und darunter.</p>"
      + "<p>Ziehen Sie die Teleskopantenne ganz aus und gehen Sie ans Fenster. Ein paar Meter Draht, nach draußen geführt, bringen mehr als ein teureres Radio. Ohne Radio hören Sie über ein WebSDR oder KiwiSDR im Browser: echte Empfänger, die mit dem Internet verbunden sind. Die Seite „Listen Online“ führt direkt dorthin.</p>",
    extra: null,
    faq: function (c) {
      return [
        ["Welche Kurzwellenfrequenzen senden auf Deutsch?", "Im Sendeplan " + SEASON.label + " senden " + c.nS + " Stationen Programme auf Deutsch. Die meistgenutzten Frequenzen sind " + c.freqs.slice(0, 5).join(", ") + " kHz."],
        ["Welche Sender gibt es auf Deutsch auf Kurzwelle?", "Die meisten deutschsprachigen Sendungen im Plan haben " + c.stns.slice(0, 6).map(function (n) { return DE_NAMES[n] || n; }).join(", ") + "."],
        ["Wie rechne ich UTC in deutsche Zeit um?", "Im Winter (MEZ) eine Stunde zu UTC addieren, im Sommer (MESZ) zwei Stunden. 18:00 UTC sind also 19:00 MEZ oder 20:00 MESZ."],
        ["Kann man Kurzwelle ohne Radio hören?", "Ja. Mit einem WebSDR oder KiwiSDR hören Sie im Browser echte Kurzwellensignale. Die Links stehen auf der Seite „Listen Online“."]
      ];
    },
    cta: "Ohne Radio hören (Listen Online)", hRel: "Verwandte Seiten",
    related: "<a href='/languages/german/'>English: Shortwave in German</a><a href='/radios/'>Radio-Datenbank (Englisch)</a><a href='/shortwave-closures/'>Eingestellte Sender</a><a href='/stations/'>Alle Sender</a><a href='/listen-online/'>Listen Online</a>",
    title: function () { return "Kurzwelle auf Deutsch: Frequenzen und Sendezeiten (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF, stns) { return "Kurzwelle auf Deutsch: " + nS + " Sender, " + nF + " Frequenzen, Sendezeiten in UTC und MEZ, z. B. " + stns.slice(0, 2).map(function (n) { return DE_NAMES[n] || n; }).join(", ") + ". Täglich aktualisiert."; },
    kicker: "Deutsch · EIBI " + SEASON.label,
    h1: "Kurzwellenradio <span style=\"color:#c0392b\">auf Deutsch</span>",
    crumbs: [["Start", "/"], ["Kurzwelle auf Deutsch", "/de/"]]
  };
  DE_BUILT = localePage(deCfg);

  // ── Korean, Portuguese (Brazil), French, Russian hubs (same template as /es/ and /de/) ──
  function locClock(d, h, m, off) { var x = ((h * 60 + m + off) % 1440 + 1440) % 1440; return pad(Math.floor(x / 60)) + ":" + pad(x % 60); }
  function nmList(names, arr, n) { return arr.slice(0, n).map(function (x) { return names[x] || x; }).join(", "); }

  var KO_NAMES = {
    "Voice of Korea": "조선의 소리", "Voice of Korea KCBS": "조선중앙방송(KCBS)", "KCBS Pyongyang": "조선중앙방송(평양)", "KCBS DIGITAL": "조선중앙방송(디지털)",
    "KBS World Radio": "KBS 월드라디오", "KBS Hanminjok": "KBS 한민족방송", "Voice of America": "미국의 소리(VOA)", "NHK Radio Japan": "NHK 월드 라디오 재팬",
    "Nippon no Kaze": "일본의 바람", "Shiokaze": "시오카제", "China Radio International": "중국국제방송(CRI)", "China National Radio 8": "중국중앙인민방송 8",
    "Unification Media Group": "국민통일방송", "North Korea Reform Radio": "북한개혁방송", "Adventist World Radio": "AWR", "Trans World Radio": "TWR"
  };
  var koCfg = {
    lang: "ko", dir: "ko", path: "/ko/", keys: ["Korean"], exclude: /jammer/i, names: KO_NAMES, nameKeepEn: false,
    tgt: { "Far East": "극동", "Korea": "한반도", "Europe": "유럽", "SE Asia": "동남아시아", "China": "중국", "LAm": "중남미", "Middle East": "중동", "North America": "북미", "S. Africa": "남아프리카", "South America": "남미" },
    pref: ["KBS World Radio", "Voice of Korea", "Voice of America", "NHK Radio Japan", "BBC", "KBS Hanminjok"],
    off: 540, t24: "24시간", nextDay: " (다음 날)",
    nowFmt: function (d, h, m) { return d.getUTCFullYear() + "년 " + (d.getUTCMonth() + 1) + "월 " + d.getUTCDate() + "일 " + pad(h) + ":" + pad(m) + " UTC (한국 시간 " + locClock(d, h, m, 540) + ")"; },
    lede: function (nS, nF) { return SEASON.label + " 편성표 기준으로 <strong>" + nS + "개 방송국</strong>이 <strong>" + nF + "개 주파수</strong>로 단파 한국어 방송을 하고 있습니다. 이 페이지에서 주파수, 방송 시간(UTC와 한국 시간), 지금 방송 중인 한국어 방송을 확인할 수 있습니다. 데이터는 공개 EIBI 편성표를 바탕으로 매일 갱신됩니다."; },
    hOnAir: "지금 방송 중인 한국어 단파 방송",
    onAirIntro: function (now, n, nst) { return now + " 기준, 편성표상 " + nst + "개 방송국(" + n + "개 주파수)이 한국어 방송을 하고 있습니다. 이 페이지는 매일 새로 만들어지며, 실시간 상태는 홈페이지 검색에서 확인할 수 있습니다."; },
    onAirNone: function (now) { return now + " 기준, 편성표상 방송 중인 한국어 방송이 없습니다. 다음 방송은 아래 표를 확인하세요."; },
    thOnAir: ["방송국", "주파수", "종료 (UTC)"],
    hMain: "한국어 단파 방송 주파수",
    mainIntro: "방송국별 주파수와 방송 시간입니다. 시간은 UTC와 한국 시간(KST, UTC+9)으로 표시합니다. 한국은 서머타임이 없으므로 항상 UTC에 9시간을 더하면 됩니다.",
    thMain: ["방송국", "주파수 (kHz)", "시간 (UTC)", "한국 시간", "대상 지역"],
    moreN: function (n) { return "외 " + n + "개"; },
    moreStations: function (n) { return "그 밖의 방송국 " + n + "곳은 아래 목록에 있습니다."; },
    hTags: "많이 쓰이는 주파수", hGrid: "한국어 방송이 있는 방송국", countLabel: function (n) { return n + "개 편성"; },
    hHow: "단파로 한국어 방송 듣는 법",
    howHtml: "<p>단파(SW) 밴드가 있는 라디오라면 무엇이든 시작할 수 있습니다. 잘 들리는 대역은 시간대에 따라 다릅니다. 낮에는 13~19 MHz, 저녁에는 6~10 MHz, 밤에는 49미터 대역(5.9~6.2 MHz)과 그 아래가 잘 들리는 편입니다.</p>"
      + "<p>안테나를 끝까지 뽑고 창가에서 들어 보세요. 몇 미터의 전선을 창밖으로 늘어뜨리면 수신이 크게 좋아집니다. 라디오가 없다면 WebSDR이나 KiwiSDR로 브라우저에서 실제 단파 수신기를 이용할 수 있습니다. 「Listen Online」 페이지에서 바로 연결됩니다.</p>",
    extra: null,
    faq: function (c) {
      return [
        ["한국어 단파 방송 주파수는 무엇인가요?", SEASON.label + " 편성표 기준 " + c.nS + "개 방송국이 한국어 방송을 합니다. 많이 쓰이는 주파수는 " + c.freqs.slice(0, 5).join(", ") + " kHz입니다."],
        ["어떤 방송국이 단파로 한국어 방송을 하나요?", "편성이 많은 곳은 " + nmList(KO_NAMES, c.stns, 6) + " 등입니다."],
        ["UTC를 한국 시간으로 바꾸려면?", "UTC에 9시간을 더하세요. 예를 들어 12:00 UTC는 한국 시간 21:00입니다. 한국은 서머타임이 없습니다."],
        ["라디오 없이도 단파를 들을 수 있나요?", "네. WebSDR이나 KiwiSDR을 쓰면 브라우저에서 실제 단파 신호를 들을 수 있습니다. 이 사이트의 「Listen Online」 페이지에 링크가 있습니다."]
      ];
    },
    cta: "라디오 없이 듣기 (Listen Online)", hRel: "관련 페이지",
    related: "<a href='/languages/korean/'>English: Shortwave in Korean</a><a href='/stations/kbs-world-radio/'>KBS World Radio</a><a href='/stations/'>모든 방송국</a><a href='/listen-online/'>Listen Online</a>",
    title: function () { return "한국어 단파 방송 주파수와 방송 시간 (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF, stns) { return "한국어 단파 방송 " + nS + "개 방송국, " + nF + "개 주파수와 방송 시간(UTC·한국 시간). " + nmList(KO_NAMES, stns, 3) + " 등. 매일 갱신."; },
    kicker: "한국어 · EIBI " + SEASON.label,
    h1: "한국어 <span style=\"color:#c0392b\">단파 방송</span>",
    crumbs: [["홈", "/"], ["한국어 단파 방송", "/ko/"]]
  };
  KO_BUILT = localePage(koCfg);

  var PT_NAMES = { "China Radio International": "Rádio Internacional da China", "Radio Habana Cuba": "Rádio Havana Cuba", "Radio Vaticana": "Rádio Vaticano", "Radio Argentina al Exterior": "Rádio Argentina ao Exterior", "Radio Cairo": "Rádio Cairo", "Trans World Radio": "Rádio Trans Mundial (TWR)" };
  var ptCfg = {
    lang: "pt", dir: "pt", path: "/pt/", keys: ["Portuguese"], exclude: /jammer/i, names: PT_NAMES, nameKeepEn: false,
    tgt: { "Brazil": "Brasil", "South America": "América do Sul", "S. Africa": "África Austral", "S. Europe": "Sul da Europa", "E. Africa": "África Oriental", "AGL": "Angola", "Central America": "América Central", "Am": "Américas", "North America": "América do Norte", "MOZ": "Moçambique", "E. North America": "Leste da América do Norte", "W. Africa": "África Ocidental" },
    pref: ["Rádio Nacional Amazônia", "Rádio Inconfidência", "Rádio Brasil Central", "Radio Vaticana", "China Radio International", "Radio Habana Cuba"],
    off: -180, t24: "24 horas", nextDay: " (dia seguinte)", prevDay: " (dia anterior)",
    nowFmt: function (d, h, m) { var M = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"]; return d.getUTCDate() + " de " + M[d.getUTCMonth()] + " de " + d.getUTCFullYear() + ", " + pad(h) + ":" + pad(m) + " UTC (" + locClock(d, h, m, -180) + " em Brasília)"; },
    lede: function (nS, nF) { return "Na grade " + SEASON.label + ", <strong>" + nS + " emissoras</strong> transmitem em português nas ondas curtas, em <strong>" + nF + " frequências</strong>. Esta página reúne frequências, horários (UTC e horário de Brasília) e as emissoras no ar agora, incluindo as rádios brasileiras em ondas tropicais. Os dados vêm da grade pública EIBI e são atualizados diariamente."; },
    hOnAir: "Emissoras em português no ar agora",
    onAirIntro: function (now, n, nst) { return "Em " + now + ", " + nst + " emissoras (" + n + " frequências) estão transmitindo em português segundo a grade. A página é gerada todos os dias; para o estado em tempo real, use a busca da página inicial."; },
    onAirNone: function (now) { return "Em " + now + ", nenhuma transmissão em português está no ar segundo a grade. Veja a próxima transmissão na tabela abaixo."; },
    thOnAir: ["Emissora", "Frequência", "Até (UTC)"],
    hMain: "Frequências de ondas curtas em português",
    mainIntro: "Frequências e horários por emissora, em UTC e no horário de Brasília (UTC−3). Em Portugal, use UTC no inverno e UTC+1 no verão. Muitas emissoras brasileiras transmitem em ondas tropicais (faixas de 60 e 90 metros) e em 49 metros.",
    thMain: ["Emissora", "Frequências (kHz)", "Horário (UTC)", "Brasília", "Destino"],
    moreN: function (n) { return "e mais " + n; },
    moreStations: function (n) { return "Outras " + n + " emissoras estão na lista abaixo."; },
    hTags: "Frequências mais usadas", hGrid: "Emissoras com programas em português", countLabel: function (n) { return n + (n === 1 ? " horário" : " horários"); },
    hHow: "Como ouvir ondas curtas em português",
    howHtml: "<p>Qualquer rádio com ondas curtas (OC/SW) serve para começar. A melhor faixa muda com a hora: de dia, 13 a 19 MHz; ao anoitecer, 6 a 10 MHz; à noite, 49 metros (5,9 a 6,2 MHz) e as ondas tropicais abaixo disso, onde estão várias rádios brasileiras.</p>"
      + "<p>Estique a antena toda e fique perto da janela. Alguns metros de fio do lado de fora melhoram muito a recepção. Sem rádio, dá para ouvir no navegador com um WebSDR ou KiwiSDR, receptores de verdade ligados à internet. A página «Listen Online» leva até eles.</p>",
    extra: null,
    faq: function (c) {
      return [
        ["Quais frequências de ondas curtas transmitem em português?", "Na grade " + SEASON.label + ", " + c.nS + " emissoras transmitem em português. As frequências mais usadas são " + c.freqs.slice(0, 5).join(", ") + " kHz."],
        ["Quais emissoras transmitem em português nas ondas curtas?", "As que têm mais horários em português são " + nmList(PT_NAMES, c.stns, 6) + ", entre outras."],
        ["Como converto UTC para o horário de Brasília?", "Subtraia 3 horas do horário UTC. Por exemplo, 22:00 UTC são 19:00 em Brasília."],
        ["Dá para ouvir ondas curtas sem rádio?", "Sim. Com um WebSDR ou KiwiSDR você ouve sinais reais de ondas curtas no navegador. Os links estão na página «Listen Online»."]
      ];
    },
    cta: "Ouvir sem rádio (Listen Online)", hRel: "Páginas relacionadas",
    related: "<a href='/languages/portuguese/'>English: Shortwave in Portuguese</a><a href='/radios/'>Banco de dados de rádios (inglês)</a><a href='/stations/'>Todas as emissoras</a><a href='/listen-online/'>Listen Online</a>",
    title: function () { return "Ondas curtas em português: frequências e horários (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF, stns) { return "Ondas curtas em português: " + nS + " emissoras e " + nF + " frequências com horários em UTC e de Brasília, como " + nmList(PT_NAMES, stns, 2) + "."; },
    kicker: "Português · EIBI " + SEASON.label,
    h1: "Rádio em ondas curtas <span style=\"color:#c0392b\">em português</span>",
    crumbs: [["Início", "/"], ["Ondas curtas em português", "/pt/"]]
  };
  PT_BUILT = localePage(ptCfg);

  var FR_NAMES = { "Radio France International": "RFI (Radio France Internationale)", "Voice of Korea": "La Voix de la Corée", "China Radio International": "Radio Chine Internationale", "Radio Romania International": "Radio Roumanie Internationale", "Voice of Vietnam": "La Voix du Vietnam", "Radio Vaticana": "Radio Vatican", "Radio Habana Cuba": "Radio Havane Cuba", "Voice of Turkey": "La Voix de la Turquie", "Voice of Indonesia": "La Voix de l'Indonésie", "NHK Radio Japan": "NHK World Radio Japon", "Radio Taiwan International": "Radio Taïwan International" };
  var frCfg = {
    lang: "fr", dir: "fr", path: "/fr/", keys: ["French"], exclude: /jammer/i, names: FR_NAMES, nameKeepEn: false,
    tgt: { "W. Africa": "Afrique de l'Ouest", "CAf": "Afrique centrale", "Europe": "Europe", "S. Europe": "Europe du Sud", "LAm": "Amérique latine", "SE Asia": "Asie du Sud-Est", "Middle East": "Moyen-Orient", "N. Africa": "Afrique du Nord", "E. Africa": "Afrique de l'Est", "North America": "Amérique du Nord", "Indonesia": "Indonésie", "E. North America": "Est de l'Amérique du Nord", "S. Africa": "Afrique australe", "W. Europe": "Europe de l'Ouest", "Central America": "Amérique centrale" },
    pref: ["Radio France International", "BBC", "Radio Romania International", "Radio Vaticana", "Voice of Vietnam", "China Radio International"],
    off: 60, t24: "24 h/24", nextDay: " (lendemain)",
    nowFmt: function (d, h, m) { var M = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"]; return d.getUTCDate() + " " + M[d.getUTCMonth()] + " " + d.getUTCFullYear() + ", " + pad(h) + ":" + pad(m) + " UTC (" + locClock(d, h, m, 60) + " à Paris)"; },
    lede: function (nS, nF) { return "Dans la grille " + SEASON.label + ", <strong>" + nS + " stations</strong> diffusent en français sur ondes courtes, sur <strong>" + nF + " fréquences</strong>. Cette page réunit les fréquences, les horaires (UTC et heure de Paris) et les émissions en cours. Les données viennent de la grille publique EIBI et sont mises à jour chaque jour."; },
    hOnAir: "Émissions en français en ce moment",
    onAirIntro: function (now, n, nst) { return "Le " + now + ", " + nst + " stations (" + n + " fréquences) diffusent en français selon la grille. Cette page est régénérée chaque jour ; pour l'état en temps réel, utilisez la recherche de la page d'accueil."; },
    onAirNone: function (now) { return "Le " + now + ", aucune émission en français n'est à l'antenne selon la grille. Consultez le tableau ci-dessous pour la prochaine."; },
    thOnAir: ["Station", "Fréquence", "Jusqu'à (UTC)"],
    hMain: "Fréquences ondes courtes en français",
    mainIntro: "Fréquences et horaires par station, en UTC et à l'heure de Paris (UTC+1 en hiver). En été, ajoutez une heure. En Afrique de l'Ouest et centrale, l'heure locale est UTC ou UTC+1 toute l'année.",
    thMain: ["Station", "Fréquences (kHz)", "Horaire (UTC)", "Heure de Paris", "Zone cible"],
    moreN: function (n) { return "et " + n + " autres"; },
    moreStations: function (n) { return n + " autres stations figurent dans la liste ci-dessous."; },
    hTags: "Fréquences les plus utilisées", hGrid: "Stations avec des émissions en français", countLabel: function (n) { return n + (n === 1 ? " créneau" : " créneaux"); },
    hHow: "Comment écouter les ondes courtes en français",
    howHtml: "<p>N'importe quel récepteur avec ondes courtes (OC/SW) suffit pour commencer. La meilleure bande dépend de l'heure : en journée 13 à 19 MHz, en soirée 6 à 10 MHz, la nuit la bande des 49 mètres (5,9 à 6,2 MHz) et en dessous.</p>"
      + "<p>Déployez entièrement l'antenne et placez-vous près d'une fenêtre. Quelques mètres de fil à l'extérieur améliorent nettement la réception. Sans radio, écoutez dans le navigateur avec un WebSDR ou un KiwiSDR, de vrais récepteurs reliés à Internet : la page « Listen Online » y mène directement.</p>",
    extra: null,
    faq: function (c) {
      return [
        ["Quelles fréquences ondes courtes diffusent en français ?", "Dans la grille " + SEASON.label + ", " + c.nS + " stations diffusent en français. Les fréquences les plus utilisées sont " + c.freqs.slice(0, 5).join(", ") + " kHz."],
        ["Quelles stations émettent en français sur ondes courtes ?", "Celles qui ont le plus d'émissions en français sont " + nmList(FR_NAMES, c.stns, 6) + ", entre autres."],
        ["Comment convertir l'heure UTC en heure de Paris ?", "Ajoutez une heure en hiver et deux heures en été. Par exemple, 18:00 UTC correspond à 19:00 à Paris en hiver."],
        ["Peut-on écouter les ondes courtes sans radio ?", "Oui. Avec un WebSDR ou un KiwiSDR, vous écoutez de vrais signaux ondes courtes dans le navigateur. Les liens sont sur la page « Listen Online »."]
      ];
    },
    cta: "Écouter sans radio (Listen Online)", hRel: "Pages associées",
    related: "<a href='/languages/french/'>English: Shortwave in French</a><a href='/stations/'>Toutes les stations</a><a href='/shortwave-closures/'>Stations fermées</a><a href='/listen-online/'>Listen Online</a>",
    title: function () { return "Ondes courtes en français : fréquences et horaires (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF, stns) { return "Ondes courtes en français : " + nS + " stations et " + nF + " fréquences avec horaires en UTC et heure de Paris, dont " + nmList(FR_NAMES, stns, 1) + ". Mis à jour chaque jour."; },
    kicker: "Français · EIBI " + SEASON.label,
    h1: "Radio ondes courtes <span style=\"color:#c0392b\">en français</span>",
    crumbs: [["Accueil", "/"], ["Ondes courtes en français", "/fr/"]]
  };
  FR_BUILT = localePage(frCfg);

  function ruPl(n, one, few, many) { var a = n % 10, b = n % 100; return n + " " + (a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many); }
  var RU_NAMES = { "China Radio International": "Международное радио Китая", "Voice of Korea": "Голос Кореи", "Radio Vaticana": "Радио Ватикана", "Radio Exterior España": "Радио Экстериор де Эспанья", "Radio Romania International": "Радио Румыния Интернэшнл", "NHK Radio Japan": "NHK Радио Японии", "Voice of Turkey": "Голос Турции", "Voice of Vietnam": "Голос Вьетнама", "Radio Liberty": "Радио Свобода", "BBC": "Би-би-си", "Radio Prague": "Радио Прага", "Radio Cairo": "Радио Каир" };
  var ruCfg = {
    lang: "ru", dir: "ru", path: "/ru/", keys: ["Russian"], exclude: /jammer|numbers/i, names: RU_NAMES, nameKeepEn: false,
    tgt: { "E. Europe": "Восточная Европа", "Central Asia": "Центральная Азия", "Siberia": "Сибирь", "Far East": "Дальний Восток", "Europe": "Европа", "Worldwide": "Весь мир", "Russia": "Россия", "Caucasus": "Кавказ", "North America": "Северная Америка", "Middle East": "Ближний Восток", "Africa": "Африка", "E. North America": "Восток Северной Америки", "South America": "Южная Америка" },
    pref: ["Radio Romania International", "Radio Vaticana", "Radio Exterior España", "NHK Radio Japan", "China Radio International", "Voice of Korea"],
    off: 180, t24: "круглосуточно", nextDay: " (следующий день)",
    nowFmt: function (d, h, m) { var M = ["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"]; return d.getUTCDate() + " " + M[d.getUTCMonth()] + " " + d.getUTCFullYear() + " г., " + pad(h) + ":" + pad(m) + " UTC (" + locClock(d, h, m, 180) + " по Москве)"; },
    lede: function (nS, nF) { return "Сезонное расписание " + SEASON.label + ": передачи на русском языке на коротких волнах — <strong>" + ruPl(nS, "станция", "станции", "станций") + "</strong>, <strong>" + ruPl(nF, "частота", "частоты", "частот") + "</strong>. Здесь собраны частоты, время передач (UTC и московское) и станции, которые в эфире сейчас. Данные взяты из открытого расписания EIBI и обновляются ежедневно."; },
    hOnAir: "Передачи на русском языке в эфире сейчас",
    onAirIntro: function (now, n, nst) { return "На " + now + " по расписанию в эфире на русском языке: " + ruPl(nst, "станция", "станции", "станций") + " (" + ruPl(n, "частота", "частоты", "частот") + "). Страница обновляется ежедневно; актуальное состояние показывает поиск на главной странице."; },
    onAirNone: function (now) { return "На " + now + " по расписанию передач на русском языке нет. Ближайшие передачи указаны в таблице ниже."; },
    thOnAir: ["Станция", "Частота", "До (UTC)"],
    hMain: "Частоты коротковолнового вещания на русском языке",
    mainIntro: "Частоты и время передач по станциям, в UTC и по московскому времени (UTC+3, без перехода на летнее время). Для других часовых поясов прибавьте свою разницу с UTC.",
    thMain: ["Станция", "Частоты (кГц)", "Время (UTC)", "Москва", "Зона вещания"],
    moreN: function (n) { return "и ещё " + n; },
    moreStations: function (n) { return "Остальные станции (" + n + ") приведены в списке ниже."; },
    hTags: "Самые используемые частоты", hGrid: "Станции с передачами на русском языке", countLabel: function (n) { return ruPl(n, "передача", "передачи", "передач"); },
    hHow: "Как слушать короткие волны на русском",
    howHtml: "<p>Для начала подойдёт любой приёмник с коротковолновым диапазоном (КВ/SW). Лучший диапазон зависит от времени суток: днём 13–19 МГц, вечером 6–10 МГц, ночью диапазон 49 метров (5,9–6,2 МГц) и ниже.</p>"
      + "<p>Полностью выдвиньте антенну и устройтесь у окна. Несколько метров провода, выведенного наружу, заметно улучшают приём. Без приёмника можно слушать в браузере через WebSDR или KiwiSDR — это настоящие приёмники, подключённые к интернету. Ссылки есть на странице «Listen Online».</p>",
    extra: null,
    faq: function (c) {
      return [
        ["На каких частотах идут передачи на русском языке?", "В расписании " + SEASON.label + " передачи на русском языке: " + ruPl(c.nS, "станция", "станции", "станций") + ". Чаще всего используются частоты " + c.freqs.slice(0, 5).join(", ") + " кГц."],
        ["Какие станции вещают на русском языке на коротких волнах?", "Больше всего передач у станций " + nmList(RU_NAMES, c.stns, 6) + " и других."],
        ["Как перевести UTC в московское время?", "Прибавьте 3 часа: 17:00 UTC — это 20:00 по Москве. Летнего времени в России нет."],
        ["Можно ли слушать короткие волны без приёмника?", "Да. Через WebSDR или KiwiSDR в браузере слышны настоящие коротковолновые сигналы. Ссылки есть на странице «Listen Online»."]
      ];
    },
    cta: "Слушать без приёмника (Listen Online)", hRel: "Связанные страницы",
    related: "<a href='/languages/russian/'>English: Shortwave in Russian</a><a href='/stations/'>Все станции</a><a href='/listen-online/'>Listen Online</a>",
    title: function () { return "Короткие волны на русском: частоты и расписание (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF, stns) { return "Коротковолновое вещание на русском: " + ruPl(nS, "станция", "станции", "станций") + ", " + ruPl(nF, "частота", "частоты", "частот") + ", время UTC и московское. Обновляется ежедневно."; },
    kicker: "Русский · EIBI " + SEASON.label,
    h1: "Короткие волны <span style=\"color:#c0392b\">на русском</span>",
    crumbs: [["Главная", "/"], ["Короткие волны на русском", "/ru/"]]
  };
  RU_BUILT = localePage(ruCfg);

  // ── Persian (Farsi + Dari) and Arabic: hub pages, hour-by-hour timetables, Persian internet-shutdown guide ──
  var FA_NAMES = {
    "BBC": "بی‌بی‌سی", "Radio Farda": "رادیو فردا", "VoA Radio Ashna": "رادیو آشنا (صدای آمریکا)", "Voice of America": "صدای آمریکا",
    "IRIB Voice of I.Radio Iran": "صدای جمهوری اسلامی ایران", "Iran International TV": "ایران اینترنشنال", "China Radio International": "رادیو بین‌المللی چین",
    "AIR Akashvani Ext.Service": "آکاشوانی (رادیو سراسری هند)", "Voice of Turkey": "صدای ترکیه", "IBRA Radio": "رادیو ایبرا"
  };
  var FA_TGT = { "Iran": "ایران", "Middle East": "خاورمیانه", "Afghanistan": "افغانستان", "Central Asia": "آسیای میانه" };
  var FA_M = ["ژانویه", "فوریه", "مارس", "آوریل", "مه", "ژوئن", "ژوئیه", "اوت", "سپتامبر", "اکتبر", "نوامبر", "دسامبر"];
  function faName(n) { return FA_NAMES[n] || n; }
  var faCfg = {
    lang: "fa", dir: "fa", path: "/fa/", keys: ["Farsi", "Dari"], exclude: /jammer/i, names: FA_NAMES, nameKeepEn: false, tgt: FA_TGT, rtl: true,
    pref: ["BBC", "Radio Farda", "Iran International TV", "VoA Radio Ashna", "Voice of America", "IRIB Voice of I.Radio Iran"],
    off: 210, t24: "۲۴ ساعته", nextDay: " (روز بعد)",
    nowFmt: function (d, h, m) { var t = (h * 60 + m + 210) % 1440; return d.getUTCDate() + " " + FA_M[d.getUTCMonth()] + " " + d.getUTCFullYear() + "، ساعت <span dir='ltr'>" + pad(h) + ":" + pad(m) + " UTC</span> (به وقت تهران <span dir='ltr'>" + pad(Math.floor(t / 60)) + ":" + pad(t % 60) + "</span>)"; },
    lede: function (nS, nF) { return "در جدول پخش فصل " + SEASON.label + "، <strong>" + nS + " ایستگاه</strong> روی <strong>" + nF + " فرکانس</strong> برنامه‌های فارسی و دری در موج کوتاه پخش می‌کنند. این صفحه فرکانس‌ها، ساعت‌های پخش (به وقت UTC و تهران) و ایستگاه‌هایی را که همین حالا روی آنتن هستند نشان می‌دهد. داده‌ها از جدول عمومی EIBI گرفته شده و هر روز به‌روز می‌شوند. رادیو موج کوتاه به اینترنت نیاز ندارد و هنگام قطع اینترنت هم کار می‌کند."; },
    hOnAir: "برنامه‌های فارسی که همین حالا پخش می‌شوند",
    onAirIntro: function (now, n, nst) { return "در " + now + "، طبق جدول " + nst + " ایستگاه (" + n + " فرکانس) در حال پخش برنامه به زبان فارسی یا دری هستند. این صفحه روزانه به‌روز می‌شود؛ برای وضعیت لحظه‌ای از <a href='/'>جست‌وجوی زنده</a> استفاده کنید."; },
    onAirNone: function (now) { return "در " + now + "، طبق جدول هیچ برنامهٔ فارسی در حال پخش نیست. زمان پخش بعدی را در جدول زیر ببینید."; },
    thOnAir: ["ایستگاه", "فرکانس (کیلوهرتز)", "پایان پخش (UTC)"],
    hMain: "فرکانس‌های موج کوتاه فارسی و دری",
    mainIntro: "فرکانس‌ها و ساعت‌های پخش هر ایستگاه، به وقت هماهنگ جهانی (UTC) و به وقت تهران (UTC+3:30). وقت کابل UTC+4:30 است. جدول ساعت‌به‌ساعت را در <a href='/fa/timetable/'>جدول پخش فارسی</a> ببینید.",
    thMain: ["ایستگاه", "فرکانس‌ها (کیلوهرتز)", "ساعت (UTC)", "به وقت تهران", "منطقهٔ هدف"],
    moreN: function (n) { return "و " + n + " مورد دیگر"; },
    moreStations: function (n) { return n + " ایستگاه دیگر در فهرست پایین آمده است."; },
    hTags: "پرکاربردترین فرکانس‌ها", hGrid: "ایستگاه‌های دارای برنامهٔ فارسی و دری", countLabel: function (n) { return n + " نوبت پخش"; },
    hHow: "چطور موج کوتاه فارسی گوش کنیم",
    howHtml: "<p>هر رادیویی که باند موج کوتاه (SW) دارد برای شروع کافی است. بهترین باند به ساعت روز بستگی دارد: در روز معمولاً باندهای ۱۵ تا ۲۱ مگاهرتز (۱۹، ۱۶ و ۱۳ متر) بهتر شنیده می‌شوند، نزدیک غروب ۹ تا ۱۲ مگاهرتز، و شب‌ها ۵٫۹ تا ۷٫۶ مگاهرتز (باندهای ۴۹ و ۴۱ متر). کیفیت دریافت به فعالیت خورشید، محل شما و آنتن بستگی دارد، پس جدول فقط راهنماست.</p>"
      + "<p>آنتن رادیو را کامل باز کنید و کنار پنجره بنشینید. چند متر سیم که به آنتن وصل شود دریافت را بسیار بهتر می‌کند. اگر فرکانسی پارازیت داشت، فرکانس دیگر همان ایستگاه را امتحان کنید. راهنمای کامل: <a href='/fa/internet-shutdown/'>گوش دادن به موج کوتاه هنگام قطع اینترنت</a>.</p>",
    extra: null,
    faq: function (c) {
      return [
        ["کدام فرکانس‌های موج کوتاه برنامهٔ فارسی پخش می‌کنند؟", "در جدول فصل " + SEASON.label + "، " + c.nS + " ایستگاه برنامه‌های فارسی و دری پخش می‌کنند. پرکاربردترین فرکانس‌ها " + c.freqs.slice(0, 5).join("، ") + " کیلوهرتز هستند. بهترین فرکانس به ساعت روز و فصل بستگی دارد."],
        ["کدام ایستگاه‌ها به زبان فارسی در موج کوتاه پخش می‌کنند؟", "بیشترین ساعت پخش فارسی و دری را " + c.stns.slice(0, 6).map(faName).join("، ") + " دارند."],
        ["آیا رادیو موج کوتاه بدون اینترنت کار می‌کند؟", "بله. امواج موج کوتاه از لایهٔ یونسفر بازتاب می‌شوند و از هزاران کیلومتر دورتر به رادیوی شما می‌رسند. به اینترنت، سیم‌کارت یا ماهواره نیازی نیست؛ فقط یک رادیوی دارای باند موج کوتاه و باتری لازم است."],
        ["ساعت UTC را چطور به وقت تهران تبدیل کنم؟", "به ساعت UTC سه ساعت و نیم اضافه کنید؛ مثلاً 16:00 UTC برابر با 19:30 به وقت تهران است. برای وقت کابل چهار ساعت و نیم اضافه کنید."]
      ];
    },
    cta: "گوش دادن آنلاین (Listen Online)", hRel: "صفحه‌های مرتبط",
    related: "<a href='/fa/timetable/'>جدول پخش ساعت‌به‌ساعت</a><a href='/fa/internet-shutdown/'>موج کوتاه هنگام قطع اینترنت</a><a href='/print/?lang=Farsi' rel='nofollow'>چاپ جدول فرکانس‌ها</a><a href='/languages/farsi/' lang='en'>English: Shortwave in Farsi</a><a href='/languages/dari/' lang='en'>English: Shortwave in Dari</a><a href='/radios/' lang='en'>Radio database (English)</a>",
    title: function () { return "رادیو موج کوتاه فارسی: فرکانس‌ها و ساعت پخش (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF) { return "فرکانس‌های موج کوتاه فارسی و دری: " + nS + " ایستگاه و " + nF + " فرکانس با ساعت پخش به وقت تهران، از جمله بی‌بی‌سی و رادیو فردا. بدون نیاز به اینترنت. به‌روزرسانی روزانه."; },
    kicker: "فارسی · EIBI " + SEASON.label,
    h1: "رادیو موج کوتاه <span style=\"color:#c0392b\">فارسی</span>",
    crumbs: [["خانه", "/"], ["موج کوتاه فارسی", "/fa/"]]
  };
  var FA_BUILT = localePage(faCfg);

  var AR_NAMES = {
    "Radio Romania International": "إذاعة رومانيا الدولية", "IRIB Voice of I.Radio Iran": "إذاعة صوت الجمهورية الإسلامية في إيران", "Ifrikya FM": "إفريقيا إف إم",
    "China Radio International": "إذاعة الصين الدولية", "Radio Vaticana": "إذاعة الفاتيكان", "Voice of Korea": "صوت كوريا", "Voice of Indonesia": "صوت إندونيسيا",
    "Voice of Turkey": "صوت تركيا", "BBC": "بي بي سي", "MWV Radio Feda": "راديو فدى", "IBRA Radio Sama": "راديو سما (إبرا)",
    "AIR Akashvani Ext.Service": "آكاشفاني (إذاعة عموم الهند)", "KBS World Radio": "إذاعة كي بي إس العالمية"
  };
  var AR_TGT = { "Middle East": "الشرق الأوسط", "N. Africa": "شمال أفريقيا", "E. Africa": "شرق أفريقيا", "W. Africa": "غرب أفريقيا", "CAf": "وسط أفريقيا", "Indonesia": "إندونيسيا", "South America": "أمريكا الجنوبية" };
  var AR_M = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
  function arName(n) { return AR_NAMES[n] || n; }
  var arCfg = {
    lang: "ar", dir: "ar", path: "/ar/", keys: ["Arabic"], exclude: /jammer/i, names: AR_NAMES, nameKeepEn: false, tgt: AR_TGT, rtl: true,
    pref: ["BBC", "Radio Romania International", "Voice of Turkey", "China Radio International", "Radio Vaticana", "IRIB Voice of I.Radio Iran"],
    off: 180, t24: "على مدار الساعة", nextDay: " (اليوم التالي)",
    nowFmt: function (d, h, m) { var t = (h * 60 + m + 180) % 1440; return d.getUTCDate() + " " + AR_M[d.getUTCMonth()] + " " + d.getUTCFullYear() + "، الساعة <span dir='ltr'>" + pad(h) + ":" + pad(m) + " UTC</span> (بتوقيت مكة المكرمة <span dir='ltr'>" + pad(Math.floor(t / 60)) + ":" + pad(t % 60) + "</span>)"; },
    lede: function (nS, nF) { return "في جدول البث لموسم " + SEASON.label + "، تبث <strong>" + nS + " محطة</strong> برامج باللغة العربية على الموجات القصيرة عبر <strong>" + nF + " تردداً</strong>. تجمع هذه الصفحة الترددات ومواعيد البث (بالتوقيت العالمي UTC وبتوقيت مكة المكرمة) والمحطات التي تبث الآن. البيانات مأخوذة من جدول EIBI العام وتُحدَّث يومياً. لا يحتاج راديو الموجات القصيرة إلى الإنترنت."; },
    hOnAir: "محطات عربية تبث الآن",
    onAirIntro: function (now, n, nst) { return "في " + now + "، تبث " + nst + " محطة (" + n + " تردداً) برامج عربية ضمن مواعيدها المجدولة. تُحدَّث هذه الصفحة يومياً؛ للحالة المباشرة استخدم <a href='/'>البحث المباشر</a>."; },
    onAirNone: function (now) { return "في " + now + "، لا يوجد بث عربي ضمن المواعيد المجدولة. راجع الجدول أدناه لمعرفة موعد البث التالي."; },
    thOnAir: ["المحطة", "التردد (كيلوهرتز)", "ينتهي (UTC)"],
    hMain: "ترددات الموجات القصيرة باللغة العربية",
    mainIntro: "الترددات ومواعيد البث لكل محطة، بالتوقيت العالمي المنسق (UTC) وبتوقيت مكة المكرمة (UTC+3). توقيت القاهرة UTC+2 في الشتاء. اطلع على <a href='/ar/timetable/'>جدول البث العربي ساعة بساعة</a>.",
    thMain: ["المحطة", "الترددات (كيلوهرتز)", "الموعد (UTC)", "بتوقيت مكة", "المنطقة المستهدفة"],
    moreN: function (n) { return "و" + n + " أخرى"; },
    moreStations: function (n) { return "توجد " + n + " محطة أخرى في القائمة أدناه."; },
    hTags: "الترددات الأكثر استخداماً", hGrid: "محطات تبث بالعربية", countLabel: function (n) { return n + " فترة بث"; },
    hHow: "كيف تستمع إلى الموجات القصيرة بالعربية",
    howHtml: "<p>يكفي أي راديو فيه نطاق الموجات القصيرة (SW). يتغير أفضل نطاق حسب الوقت: في النهار تُسمع عادةً نطاقات 15 إلى 21 ميغاهرتز (19 و16 و13 متراً) بشكل أفضل، وقرب المساء 9 إلى 12 ميغاهرتز، وفي الليل 5.9 إلى 7.6 ميغاهرتز (نطاقا 49 و41 متراً). يعتمد الاستقبال على النشاط الشمسي وموقعك والهوائي، فالجدول دليل تقريبي.</p>"
      + "<p>افتح الهوائي بالكامل واجلس قرب النافذة، وإضافة بضعة أمتار من السلك إلى الهوائي تحسّن الاستقبال كثيراً. إذا لم يكن لديك راديو، يمكنك الاستماع عبر المتصفح من خلال أجهزة استقبال WebSDR وKiwiSDR المتصلة بالإنترنت.</p>",
    extra: null,
    faq: function (c) {
      return [
        ["ما ترددات الموجات القصيرة التي تبث باللغة العربية؟", "في جدول موسم " + SEASON.label + " تبث " + c.nS + " محطة برامج عربية. أكثر الترددات استخداماً: " + c.freqs.slice(0, 5).join("، ") + " كيلوهرتز. يتغير أفضل تردد حسب الوقت والموسم."],
        ["ما المحطات التي تبث بالعربية على الموجات القصيرة؟", "أكثر المحطات بثاً بالعربية في الجدول: " + c.stns.slice(0, 6).map(arName).join("، ") + "."],
        ["كيف أحوّل التوقيت العالمي UTC إلى توقيتي المحلي؟", "أضف 3 ساعات للحصول على توقيت مكة المكرمة وبغداد والكويت، وساعتين لتوقيت القاهرة في الشتاء، و4 ساعات لتوقيت دبي. مثلاً 17:00 UTC هي 20:00 بتوقيت مكة."],
        ["هل يعمل راديو الموجات القصيرة دون إنترنت؟", "نعم. تنعكس الموجات القصيرة عن طبقة الأيونوسفير وتصل من آلاف الكيلومترات دون الحاجة إلى إنترنت أو شبكة جوال أو قمر صناعي."]
      ];
    },
    cta: "الاستماع عبر الإنترنت (Listen Online)", hRel: "صفحات ذات صلة",
    related: "<a href='/ar/timetable/'>جدول البث ساعة بساعة</a><a href='/print/?lang=Arabic' rel='nofollow'>طباعة جدول الترددات</a><a href='/languages/arabic/' lang='en'>English: Shortwave in Arabic</a><a href='/radios/' lang='en'>Radio database (English)</a><a href='/stations/' lang='en'>All stations (English)</a>",
    title: function () { return "راديو الموجات القصيرة بالعربية: ترددات ومواعيد (" + yr + ") | ShortwaveHQ"; },
    desc: function (nS, nF) { return "ترددات الموجات القصيرة بالعربية: " + nS + " محطة و" + nF + " تردداً مع مواعيد البث بتوقيت مكة المكرمة، منها بي بي سي وإذاعة رومانيا الدولية. تحديث يومي."; },
    kicker: "العربية · EIBI " + SEASON.label,
    h1: "راديو الموجات القصيرة <span style=\"color:#c0392b\">بالعربية</span>",
    crumbs: [["الرئيسية", "/"], ["الموجات القصيرة بالعربية", "/ar/"]]
  };
  var AR_BUILT = localePage(arCfg);

  // Hour-by-hour timetables in local time (RTL-safe: times and frequencies are LTR-isolated)
  function rtlTimetable(T) {
    function p2(n) { return (n < 10 ? "0" : "") + n; }
    function tmm(m) { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ":" + p2(m % 60); }
    function win(r, off) { return (r.s === 0 && r.e >= 1440) ? T.t24 : "<span dir='ltr'>" + tmm(r.s + off) + "–" + tmm(r.e + off) + "</span>"; }
    var seen = {}, rows = [];
    T.keys.forEach(function (L) { ((SEG.langs && SEG.langs[L]) || []).forEach(function (r) {
      if (!r || !r.stn || r.type === "Numbers" || /jammer/i.test(r.stn)) return;
      var k = r.stn + "|" + kHz(r.freq) + "|" + r.s + "|" + r.e; if (seen[k]) return; seen[k] = 1; rows.push(r);
    }); });
    if (rows.length < 6) return false;
    rows.sort(function (a, b) { return ((a.s + T.offs[0][1]) % 1440) - ((b.s + T.offs[0][1]) % 1440) || kHz(a.freq) - kHz(b.freq); });
    var tb = "<p class='lede'>" + T.lede(rows.length) + "</p>";
    T.blocks.forEach(function (g) {
      var rs = rows.filter(function (r) { var l = ((r.s + T.offs[0][1]) % 1440 + 1440) % 1440; return l >= g[1] && l < g[2]; });
      tb += "<h2>" + g[0] + "</h2><p>" + g[3] + "</p>";
      if (!rs.length) { tb += "<p>" + T.none + "</p>"; return; }
      tb += "<table><tr>" + T.offs.map(function (o) { return "<th>" + o[0] + "</th>"; }).join("") + "<th>UTC</th><th>" + T.thStn + "</th><th>" + T.thFreq + "</th><th>" + T.thLang + "</th><th>" + T.thTgt + "</th></tr>";
      rs.forEach(function (r) {
        var st = (stationSlug[r.stn] && byStation[r.stn] && byStation[r.stn].length >= MIN_STATION_ENTRIES) ? "<a href='/stations/" + stationSlug[r.stn] + "/'>" + esc(T.name(r.stn)) + "</a>" : esc(T.name(r.stn));
        tb += "<tr>" + T.offs.map(function (o) { return "<td>" + win(r, o[1]) + "</td>"; }).join("") + "<td>" + win(r, 0) + "</td><td>" + st + "</td><td><span dir='ltr'>" + freqLinkHtml(String(kHz(r.freq))) + "</span></td><td>" + esc(T.langName[r.lang] || r.lang) + "</td><td>" + esc(T.tgt[r.tgt] || r.tgt || "—") + "</td></tr>";
      });
      tb += "</table>";
    });
    tb += "<p style='font-size:.78rem;color:#b4c0d0'>" + T.source + "</p>" + seoFaqHtml(T.faq(rows.length)) + seoFaqLd(T.faq(rows.length)) + T.after;
    write(T.dir + "/timetable/index.html", shell({ lang: T.lang, title: T.title, desc: T.desc, canonical: "/" + T.dir + "/timetable/", kicker: T.kicker, h1: T.h1, bodyHtml: tb, breadcrumbs: T.crumbs }));
    urls.push("/" + T.dir + "/timetable/");
    console.log("RTL timetable /" + T.dir + "/timetable/: " + rows.length + " rows");
    return rows;
  }
  var FA_ROWS = FA_BUILT && rtlTimetable({
    lang: "fa", dir: "fa", keys: ["Farsi", "Dari"], t24: "۲۴ ساعته", name: faName, tgt: FA_TGT, langName: { "Farsi": "فارسی", "Dari": "دری" },
    offs: [["تهران", 210], ["کابل", 270]],
    thStn: "ایستگاه", thFreq: "کیلوهرتز", thLang: "زبان", thTgt: "منطقهٔ هدف",
    blocks: [["بامداد (۰۰:۰۰ تا ۰۶:۰۰ به وقت تهران)", 0, 360, "پیش از طلوع آفتاب باندهای ۵ تا ۷ مگاهرتز (۴۹ و ۴۱ متر) بهتر شنیده می‌شوند."],
      ["صبح (۰۶:۰۰ تا ۱۲:۰۰ به وقت تهران)", 360, 720, "با بالا آمدن خورشید باندهای بالاتر، ۱۱ تا ۱۷ مگاهرتز، بهتر کار می‌کنند."],
      ["بعدازظهر (۱۲:۰۰ تا ۱۸:۰۰ به وقت تهران)", 720, 1080, "در روز باندهای ۱۵ تا ۲۱ مگاهرتز (۱۹، ۱۶ و ۱۳ متر) را امتحان کنید."],
      ["شب (۱۸:۰۰ تا ۲۴:۰۰ به وقت تهران)", 1080, 1440, "پرمخاطب‌ترین ساعت‌ها. شب‌ها باندهای ۵٫۹ تا ۷٫۶ مگاهرتز بهترین دریافت را دارند."]],
    none: "در این بازهٔ زمانی هیچ برنامهٔ فارسی یا دری شروع نمی‌شود.",
    lede: function (n) { return "همهٔ <strong>" + n + " نوبت پخش</strong> فارسی و دری در جدول " + SEASON.label + "، به ترتیب ساعت شروع به وقت تهران و گروه‌بندی‌شده بر اساس بخش‌های روز. ساعت کابل و UTC هم آمده است. این صفحه هر روز به‌روز می‌شود."; },
    source: "منبع: جدول EIBI فصل " + SEASON.label + " (به‌روزرسانی روزانه). ایستگاه‌ها ممکن است بدون اطلاع قبلی فرکانس یا ساعت پخش را تغییر دهند. ساعت‌ها به وقت تهران (UTC+3:30) و کابل (UTC+4:30) هستند.",
    faq: function (n) { return [
      ["رادیو فارسی در موج کوتاه چه ساعتی پخش می‌شود؟", "جدول فعلی " + n + " نوبت پخش فارسی و دری در سراسر شبانه‌روز دارد. شب‌ها به وقت تهران بیشترین برنامه‌ها روی آنتن هستند. در این صفحه همهٔ برنامه‌ها به ترتیب ساعت شروع به وقت تهران آمده‌اند."],
      ["چرا ساعت‌ها به UTC هم نوشته شده؟", "ایستگاه‌های بین‌المللی جدول خود را به وقت جهانی (UTC) اعلام می‌کنند. وقت تهران سه ساعت و نیم و وقت کابل چهار ساعت و نیم جلوتر از UTC است."],
      ["آیا این جدول به‌روز است؟", "بله. این صفحه هر روز از جدول فعلی EIBI دوباره ساخته می‌شود."]]; },
    after: "<p><a class='cta' href='/fa/'>فرکانس‌های فارسی</a> <a class='cta o' href='/fa/internet-shutdown/'>موج کوتاه هنگام قطع اینترنت</a> <a class='cta o' href='/print/?lang=Farsi' rel='nofollow'>چاپ جدول</a></p>",
    title: "جدول پخش رادیو موج کوتاه فارسی (به وقت تهران) | ShortwaveHQ",
    desc: "جدول ساعت‌به‌ساعت برنامه‌های موج کوتاه فارسی و دری به وقت تهران و کابل: ایستگاه، فرکانس و منطقهٔ هدف. به‌روزرسانی روزانه از جدول EIBI.",
    kicker: "فارسی · جدول پخش · EIBI " + SEASON.label, h1: "جدول پخش موج کوتاه <span style=\"color:#c0392b\">فارسی</span>",
    crumbs: [["خانه", "/"], ["موج کوتاه فارسی", "/fa/"], ["جدول پخش", "/fa/timetable/"]]
  });
  var AR_ROWS = AR_BUILT && rtlTimetable({
    lang: "ar", dir: "ar", keys: ["Arabic"], t24: "على مدار الساعة", name: arName, tgt: AR_TGT, langName: { "Arabic": "العربية" },
    offs: [["مكة المكرمة", 180], ["القاهرة", SEASON.code.charAt(0) === "b" ? 120 : 180]],
    thStn: "المحطة", thFreq: "كيلوهرتز", thLang: "اللغة", thTgt: "المنطقة المستهدفة",
    blocks: [["الفجر (00:00 إلى 06:00 بتوقيت مكة)", 0, 360, "قبل الشروق تُسمع نطاقات 5 إلى 7 ميغاهرتز (49 و41 متراً) بشكل أفضل."],
      ["الصباح (06:00 إلى 12:00 بتوقيت مكة)", 360, 720, "مع شروق الشمس تتحسن النطاقات الأعلى من 11 إلى 17 ميغاهرتز."],
      ["بعد الظهر (12:00 إلى 18:00 بتوقيت مكة)", 720, 1080, "في النهار جرّب نطاقات 15 إلى 21 ميغاهرتز (19 و16 و13 متراً)."],
      ["المساء (18:00 إلى 24:00 بتوقيت مكة)", 1080, 1440, "أكثر الأوقات استماعاً. في الليل تعطي نطاقات 5.9 إلى 7.6 ميغاهرتز أفضل استقبال."]],
    none: "لا يبدأ أي بث عربي في هذه الفترة.",
    lede: function (n) { return "جميع فترات البث العربي البالغة <strong>" + n + "</strong> في جدول " + SEASON.label + "، مرتبة حسب موعد البدء بتوقيت مكة المكرمة ومقسمة حسب أوقات اليوم، مع توقيت القاهرة والتوقيت العالمي UTC. تُحدَّث الصفحة يومياً."; },
    source: "المصدر: جدول EIBI لموسم " + SEASON.label + " (تحديث يومي). قد تغيّر المحطات تردداتها أو مواعيدها دون إشعار مسبق. توقيت مكة المكرمة UTC+3، وتوقيت القاهرة " + (SEASON.code.charAt(0) === "b" ? "UTC+2 (التوقيت الشتوي)" : "UTC+3 (التوقيت الصيفي)") + ".",
    faq: function (n) { return [
      ["متى تبث الإذاعات العربية على الموجات القصيرة؟", "يضم الجدول الحالي " + n + " فترة بث عربي موزعة على مدار اليوم، وأكثرها في المساء بتوقيت مكة المكرمة. تجدها في هذه الصفحة مرتبة حسب موعد البدء."],
      ["لماذا تُكتب المواعيد بالتوقيت العالمي UTC؟", "تعلن المحطات الدولية جداولها بالتوقيت العالمي المنسق. توقيت مكة المكرمة يسبقه بثلاث ساعات، وتوقيت القاهرة بساعتين في الشتاء."],
      ["هل الجدول محدَّث؟", "نعم، يُعاد إنشاء هذه الصفحة يومياً من جدول EIBI الحالي."]]; },
    after: "<p><a class='cta' href='/ar/'>الترددات العربية</a> <a class='cta o' href='/print/?lang=Arabic' rel='nofollow'>طباعة الجدول</a> <a class='cta o' href='/listen-online/'>الاستماع عبر الإنترنت</a></p>",
    title: "جدول بث الموجات القصيرة بالعربية (بتوقيت مكة) | ShortwaveHQ",
    desc: "جدول البث العربي على الموجات القصيرة ساعة بساعة بتوقيت مكة المكرمة والقاهرة: المحطة والتردد والمنطقة المستهدفة. تحديث يومي من جدول EIBI.",
    kicker: "العربية · جدول البث · EIBI " + SEASON.label, h1: "جدول بث الموجات القصيرة <span style=\"color:#c0392b\">بالعربية</span>",
    crumbs: [["الرئيسية", "/"], ["الموجات القصيرة بالعربية", "/ar/"], ["جدول البث", "/ar/timetable/"]]
  });

  // Persian guide: listening to shortwave during internet shutdowns
  if (FA_ROWS && FA_ROWS.length) {
    (function () {
      function p2(n) { return (n < 10 ? "0" : "") + n; }
      function tmm(m) { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ":" + p2(m % 60); }
      var ir = FA_ROWS.filter(function (r) { return r.lang === "Farsi"; });
      var g = {}, ord = [];
      ir.forEach(function (r) { if (!g[r.stn]) { g[r.stn] = { f: {}, w: [] }; ord.push(r.stn); } g[r.stn].f[kHz(r.freq)] = 1; g[r.stn].w.push(r); });
      var pref = ["BBC", "Radio Farda", "Iran International TV", "Voice of America", "IRIB Voice of I.Radio Iran"];
      ord.sort(function (a, b) { var pa = pref.indexOf(a), pb = pref.indexOf(b); pa = pa < 0 ? 99 : pa; pb = pb < 0 ? 99 : pb; return pa - pb || g[b].w.length - g[a].w.length; });
      var tbl = "<table><tr><th>ایستگاه</th><th>فرکانس‌ها (کیلوهرتز)</th><th>ساعت پخش به وقت تهران</th></tr>" + ord.map(function (n) {
        var fr = Object.keys(g[n].f).map(Number).sort(function (a, b) { return a - b; });
        var ws = uniq(g[n].w.slice().sort(function (a, b) { return ((a.s + 210) % 1440) - ((b.s + 210) % 1440); }).map(function (r) { return (r.s === 0 && r.e >= 1440) ? "۲۴ ساعته" : "<span dir='ltr'>" + tmm(r.s + 210) + "–" + tmm(r.e + 210) + "</span>"; }));
        var st = (stationSlug[n] && byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) ? "<a href='/stations/" + stationSlug[n] + "/'>" + esc(faName(n)) + "</a>" : esc(faName(n));
        return "<tr><td>" + st + "</td><td><span dir='ltr'>" + fr.slice(0, 10).map(function (k) { return freqLinkHtml(String(k)); }).join(", ") + "</span></td><td>" + ws.slice(0, 6).join("، ") + (ws.length > 6 ? " …" : "") + "</td></tr>";
      }).join("") + "</table>";
      var gf = [
        ["آیا هنگام قطع اینترنت می‌توان رادیو فارسی گوش داد؟", "بله. رادیو موج کوتاه سیگنال را مستقیماً از فرستنده‌هایی در کشورهای دیگر دریافت می‌کند و به اینترنت، سیم‌کارت یا ماهواره نیازی ندارد. چند ایستگاه هر روز برنامهٔ فارسی پخش می‌کنند؛ فهرست و ساعت‌ها در همین صفحه آمده است."],
        ["چه رادیویی برای موج کوتاه لازم است؟", "هر رادیویی که باند SW یا موج کوتاه داشته باشد. رادیوهای دیجیتال پیدا کردن فرکانس را آسان‌تر می‌کنند و رادیوهای دینامی و خورشیدی هنگام قطع برق هم کار می‌کنند."],
        ["اگر صدای برنامه با پارازیت همراه بود چه کنم؟", "فرکانس دیگر همان ایستگاه را امتحان کنید، کنار پنجره یا در فضای باز گوش دهید و چند متر سیم به آنتن وصل کنید. دریافت در ساعت‌های مختلف شب هم متفاوت است."],
        ["بهترین ساعت برای گوش دادن چه زمانی است؟", "شب‌ها به وقت تهران بیشترین برنامهٔ فارسی پخش می‌شود و باندهای ۴۹ و ۴۱ متر (حدود ۶ و ۷ مگاهرتز) بهترین دریافت را دارند. در روز باندهای ۱۹ و ۱۶ متر را امتحان کنید."]
      ];
      var body = "<p class='lede'>وقتی اینترنت قطع می‌شود، رادیو موج کوتاه هنوز کار می‌کند. امواج موج کوتاه از لایهٔ یونسفر بازتاب می‌شوند و از فرستنده‌هایی در هزاران کیلومتر دورتر به رادیوی شما می‌رسند؛ بدون اینترنت، بدون سیم‌کارت و بدون ماهواره. این راهنما می‌گوید کدام ایستگاه‌ها به فارسی پخش می‌کنند، چه ساعتی، و چطور بهتر دریافت کنید.</p>"
        + "<h2>کدام ایستگاه‌ها به فارسی پخش می‌کنند</h2><p>برنامه‌های فارسی با منطقهٔ هدف ایران در جدول فعلی (" + SEASON.label + ")، به وقت تهران. هر روز به‌روز می‌شود.</p>" + tbl
        + "<p>جدول کامل ساعت‌به‌ساعت، همراه با برنامه‌های دری برای افغانستان: <a href='/fa/timetable/'>جدول پخش فارسی</a>.</p>"
        + "<h2>از همین حالا آماده شوید</h2><ul><li>فرکانس‌ها را <strong>پیش از قطع اینترنت</strong> یادداشت یا چاپ کنید: <a href='/print/?lang=Farsi' rel='nofollow'>چاپ جدول فرکانس‌های فارسی</a>.</li><li>یک رادیوی دارای باند موج کوتاه (SW) تهیه کنید و یک بار آن را امتحان کنید.</li><li>باتری اضافه نگه دارید. رادیوهای دینامی و خورشیدی هنگام قطع برق هم کار می‌کنند.</li></ul>"
        + "<h2>چه رادیویی لازم است</h2><p>هر رادیویی که باند SW داشته باشد کافی است. رادیوهای دیجیتال با نمایشگر فرکانس، پیدا کردن ایستگاه را بسیار ساده‌تر می‌کنند. مشخصات چند رادیوی رایج را در <a href='/radios/' lang='en'>پایگاه دادهٔ رادیوها</a> (به انگلیسی) ببینید؛ برای نمونه <a href='/radios/tecsun-pl-330/' lang='en'>Tecsun PL-330</a>، <a href='/radios/xhdata-d-808/' lang='en'>XHDATA D-808</a> و رادیوی اضطراری دینامی <a href='/radios/kaito-ka500/' lang='en'>Kaito KA500</a>.</p>"
        + "<h2>نکته‌هایی برای دریافت بهتر</h2><ul><li>آنتن رادیو را کامل باز کنید و کنار پنجره یا در بالکن گوش دهید.</li><li>چند متر سیم معمولی را به سر آنتن وصل کنید و از پنجره بیرون ببرید؛ دریافت بسیار بهتر می‌شود.</li><li>شب‌ها باندهای ۴۹ و ۴۱ متر (۵٫۹ تا ۷٫۶ مگاهرتز) و روزها باندهای ۱۹ و ۱۶ متر (۱۵ تا ۱۸ مگاهرتز) را امتحان کنید.</li><li>اگر یک فرکانس پارازیت یا نویز داشت، فرکانس دیگر همان ایستگاه را امتحان کنید.</li><li>رادیو را از شارژر، تلویزیون و لامپ‌های LED دور نگه دارید؛ این وسایل نویز تولید می‌کنند.</li></ul>"
        + seoFaqHtml(gf) + seoFaqLd(gf)
        + "<p><a class='cta' href='/fa/'>همهٔ فرکانس‌های فارسی</a> <a class='cta o' href='/fa/timetable/'>جدول پخش</a></p>"
        + "<p style='font-size:.78rem;color:#b4c0d0'>منبع: جدول EIBI فصل " + SEASON.label + " (به‌روزرسانی روزانه). ایستگاه‌ها ممکن است بدون اطلاع قبلی فرکانس یا ساعت پخش را تغییر دهند.</p>";
      write("fa/internet-shutdown/index.html", shell({ lang: "fa",
        title: "موج کوتاه هنگام قطع اینترنت: فرکانس‌های فارسی | ShortwaveHQ",
        desc: "هنگام قطع اینترنت با رادیو موج کوتاه برنامه‌های فارسی را بشنوید: ایستگاه‌ها، فرکانس‌ها و ساعت پخش به وقت تهران، و نکته‌هایی برای دریافت بهتر.",
        canonical: "/fa/internet-shutdown/", kicker: "فارسی · راهنما · EIBI " + SEASON.label,
        h1: "گوش دادن به رادیو موج کوتاه <span style=\"color:#c0392b\">هنگام قطع اینترنت</span>", bodyHtml: body,
        breadcrumbs: [["خانه", "/"], ["موج کوتاه فارسی", "/fa/"], ["هنگام قطع اینترنت", "/fa/internet-shutdown/"]] }));
      urls.push("/fa/internet-shutdown/");
      console.log("Persian internet-shutdown guide: " + ord.length + " stations");
    })();
  }

  // ── Spanish timetable + review pages (/es/horario/, /es/reviews/<slug>/) ──
  (function () {
    if (!ES_BUILT) return;
    function p2(n) { return (n < 10 ? "0" : "") + n; }
    function tmm(m) { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + ":" + p2(m % 60); }
    function win(r, off) { return (r.s === 0 && r.e >= 1440) ? "24 horas" : tmm(r.s + off) + "–" + tmm(r.e + off); }
    var seen = {}, trows = [];
    ((SEG.langs && SEG.langs["Spanish"]) || []).forEach(function (r) {
      if (!r || !r.stn || r.type === "Numbers") return;
      var k = r.stn + "|" + kHz(r.freq) + "|" + r.s + "|" + r.e; if (seen[k]) return; seen[k] = 1; trows.push(r);
    });
    if (trows.length >= 6) {
      trows.sort(function (a, b) { return a.s - b.s || kHz(a.freq) - kHz(b.freq); });
      var blocks = [
        ["Madrugada (00:00–06:00 UTC)", 0, 360, "De noche y de madrugada suelen oírse mejor las bandas de 3–7 MHz (49, 60 y 75 metros)."],
        ["Mañana (06:00–12:00 UTC)", 360, 720, "Con el amanecer se pasa de los 3–7 MHz a los 9–11 MHz."],
        ["Tarde (12:00–18:00 UTC)", 720, 1080, "De día funcionan mejor las bandas de 15–21 MHz (19, 16 y 13 metros)."],
        ["Noche (18:00–24:00 UTC)", 1080, 1440, "Al anochecer vuelven a oírse bien los 9–11 MHz y, más tarde, los 3–7 MHz."]
      ];
      var tb = "<p class='lede'>Las <strong>" + trows.length + " emisiones</strong> en español del horario " + SEASON.label + ", ordenadas por hora de inicio en UTC y agrupadas por franja del día. Se muestra también la hora de Ciudad de México (UTC−6), Bogotá (UTC−5) y Buenos Aires (UTC−3), que no cambian de hora en verano.</p>";
      tb += "<p style='font-size:.85rem;color:#6b5f52'>España peninsular: UTC+1 en invierno y UTC+2 en verano. Canarias: UTC+0 en invierno y UTC+1 en verano.</p>";
      blocks.forEach(function (g) {
        var rs = trows.filter(function (r) { return r.s >= g[1] && r.s < g[2]; });
        tb += "<h2>" + g[0] + "</h2><p>" + g[3] + "</p>";
        if (!rs.length) { tb += "<p>Ninguna emisión en español empieza en esta franja en el horario actual.</p>"; return; }
        tb += "<table><tr><th>UTC</th><th>México</th><th>Colombia</th><th>Argentina</th><th>Emisora</th><th>Frecuencia</th><th>Destino</th></tr>";
        rs.forEach(function (r) {
          var st = (stationSlug[r.stn] && byStation[r.stn] && byStation[r.stn].length >= MIN_STATION_ENTRIES) ? "<a href='/stations/" + stationSlug[r.stn] + "/'>" + esc(r.stn) + "</a>" : esc(r.stn);
          tb += "<tr><td>" + win(r, 0) + "</td><td>" + win(r, -360) + "</td><td>" + win(r, -300) + "</td><td>" + win(r, -180) + "</td><td>" + st + "</td><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + esc(ES_TGT[r.tgt] || r.tgt || "—") + "</td></tr>";
        });
        tb += "</table>";
      });
      tb += "<p style='font-size:.78rem;color:#6b5f52'>Fuente: horario EIBI " + SEASON.label + " (se regenera a diario). Las emisoras pueden cambiar frecuencias y horarios sin previo aviso. Las emisiones de 24 horas se indican como «24 horas».</p>";
      var tfaq = [
        ["¿A qué hora hay onda corta en español?", "El horario actual incluye " + trows.length + " emisiones en español repartidas durante todo el día. En esta página están ordenadas por hora de inicio en UTC, con la hora equivalente en México, Colombia y Argentina."],
        ["¿Cómo paso de UTC a la hora de México, Colombia o Argentina?", "Ciudad de México es UTC−6, Bogotá UTC−5 y Buenos Aires UTC−3. Por ejemplo, 12:00 UTC son las 6:00 en Ciudad de México, las 7:00 en Bogotá y las 9:00 en Buenos Aires."],
        ["¿Cuál es la mejor hora para escuchar onda corta en español?", "Depende de la banda: de día suelen oírse mejor 15–21 MHz, al anochecer 9–11 MHz y de noche y madrugada 3–7 MHz. La propagación cambia con la estación del año."],
        ["¿Se actualiza el horario?", "Sí. El sitio regenera cada día esta página a partir del horario EIBI vigente."]
      ];
      tb += seoFaqHtml(tfaq) + seoFaqLd(tfaq);
      tb += "<p><a class='cta' href='/es/'>Frecuencias en español</a> <a class='cta o' href='/listen-online/'>Escuchar sin radio</a></p>";
      write("es/horario/index.html", shell({
        lang: "es",
        title: "Horario de onda corta en español (UTC, México) | ShortwaveHQ",
        desc: "Horario de las emisiones de onda corta en español por franja del día, en UTC y en hora de México, Colombia y Argentina. Se actualiza a diario.",
        canonical: "/es/horario/", kicker: "Español · Horario · EIBI " + SEASON.label,
        h1: "Horario de onda corta <span style=\"color:#c0392b\">en español</span>",
        bodyHtml: tb,
        breadcrumbs: [["Inicio", "/"], ["Onda corta en español", "/es/"], ["Horario", "/es/horario/"]]
      }));
      urls.push("/es/horario/");
      console.log("Spanish timetable: " + trows.length + " rows");
    }

    function li(a) { return "<ul>" + a.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>"; }
    function ytId(u) { var m = /(?:shorts\/|watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(u || ""); return m ? m[1] : null; }
    var ESREV = {
      "zhiwhis-zws-a330": {
        name: "ZHIWHIS ZWS-A330", rating: 4, ratingMax: 5, date: "2026-10-27", enUrl: "/reviews/zhiwhis-zws-a330/",
        title: "ZHIWHIS ZWS-A330: reseña de radio de bolsillo",
        desc: "Reseña del ZHIWHIS ZWS-A330 probado: onda corta, SSB, banda aérea y DX de AM. Captó Radio Internacional de China a 11 300 km. Pros, contras y nota 4/5.",
        kicker: "Reseña de radio · Receptor multibanda de bolsillo",
        lede: "La ZHIWHIS ZWS-A330 es una radio multibanda del tamaño de un bolsillo de camisa. Cubre AM, FM, onda corta con SSB, banda aérea, banda ciudadana (CB), radio meteorológica NOAA con alertas y VHF/UHF de banda ancha. Graba, tiene Bluetooth, control por app y carga por USB-C, y cabe en la mochila, el coche o el equipo de emergencia. La probé en Arizona (reseña de Michael Smith, KM7FMJ).",
        note: "Nota: la radio meteorológica NOAA y la banda CB son funciones pensadas para Estados Unidos y no sirven en España ni en Latinoamérica. La onda corta, AM, FM y banda aérea sí se reciben en cualquier país.",
        specs: [["Frecuencias", "AM 520–1710 kHz · Onda corta 2,3–30 MHz · FM 64–108 MHz · Banda aérea 118–138 MHz · CB 25–28 MHz · VHF 20–250 MHz · UHF hasta 999 MHz · NOAA 162,400–162,550 MHz"], ["Onda larga", "153–522 kHz (requiere el repetidor de señal ZWS-W3, se vende aparte)"], ["Modos", "AM, FM, NFM, SSB (USB/LSB)"], ["Ancho de banda", "AM en onda corta: 1, 1,8, 2, 2,5, 3, 4 y 6 kHz · SSB: 0,5, 1, 1,2, 2,2, 3 y 4 kHz"], ["Sintonía", "Teclado numérico, rueda de sintonía, búsqueda arriba/abajo, memoria automática ATS, presintonías, selección de bandas de onda corta por metros"], ["Squelch / ATT", "Squelch de 9 niveles en onda corta, VHF, UHF, banda aérea y CB · Atenuador local/DX"], ["Grabación", "Graba en tarjeta microSD (hasta 256 GB) con fecha y frecuencia en el nombre del archivo · Reproduce MP3/WMA/WAV/APE/FLAC"], ["Conexión", "Altavoz Bluetooth, control por app, altavoz USB, salida de auriculares"], ["Antena", "Varilla telescópica fina · Entrada de antena externa de 3,5 mm · Antena de ferrita enchufable para AM incluida"], ["Alimentación", "Batería de litio BL-5C extraíble · Carga por USB-C"], ["Tamaño", "Unos 136 × 60 × 35 mm (tamaño de bolsillo de camisa)"]],
        pros: [
          "Mucho alcance en poco tamaño: onda corta, SSB, banda aérea, CB, NOAA y VHF/UHF en un equipo que cabe en el bolsillo de la camisa.",
          "Ideal para llevar al aire libre: pesa poco, se maneja con una mano (controles delante, arriba y a la derecha) y se sostiene solo sobre una mesa.",
          "Buena radio para la mochila de emergencia: noticias en AM/FM, emisoras internacionales en onda corta, banda aérea y VHF/UHF en un solo equipo recargable.",
          "La batería BL-5C es barata, fácil de encontrar y reemplazable. Con una de repuesto no hay que esperar a que cargue, y el USB-C permite cargarla con una batería externa o un panel solar.",
          "Barrido de onda corta desde San Tan Valley, Arizona: WRMI 5850 kHz (Florida, unos 2990 km), WWCR 5935 kHz (Tennessee, unos 2270 km), Radio Martí 6030 kHz (Carolina del Norte, unos 3140 km) y Radio Internacional de China (CRI) 15160 kHz, emitida desde Jinhua, China, a unos 11 300 km.",
          "También sorprende en el DX de AM (onda media). Con la antena de ferrita enchufable, de madrugada entró KNBR 680 de San Francisco (unos 1080 km), KSL 1160 de Salt Lake City (unos 840 km) y KOKC 1520 de Oklahoma City (unos 1310 km). Girando la antena para buscar el máximo y reduciendo el ancho de banda de 3,0 a 2,0 kHz se separan frecuencias con interferencias como 740 kHz.",
          "Admite SSB con seis anchos de banda, así que además de emisoras de radiodifusión se escuchan los 40 y 80 metros de radioaficionados y estaciones de servicio.",
          "La banda aérea es excelente. Incluso con la antena de serie, las comunicaciones entre torre y pilotos se oyen muy claras, y el squelch de 9 niveles mantiene el silencio entre transmisiones. Muy útil junto a la valla de un aeropuerto, en un festival aéreo o de excursión.",
          "El altavoz es pequeño pero con buen volumen y se entiende bien, incluso en un camping o con viento.",
          "Graba lo que escuchas en microSD con fecha y frecuencia en el nombre del archivo, útil para llevar un registro de recepciones o guardar emisiones de emergencia.",
          "Con Bluetooth, control por app y modo altavoz USB, también sirve como reproductor de música o altavoz del móvil o el ordenador en viajes.",
          "La entrada de antena externa de 3,5 mm permite mejorar la recepción de onda corta al aire libre con un simple cable con pinza."
        ],
        cons: [
          "La antena telescópica es muy fina y parece frágil. Se dobla si se engancha en la correa de una mochila o en una rama, así que hay que guardarla recogida y tratarla con cuidado. Para uso serio al aire libre conviene un cable de antena con pinza en la entrada de 3,5 mm.",
          "La funda con clip de cinturón es mediocre: añade volumen, tapa la tapa de la batería y estorba para cambiarla. Para excursiones no da confianza; una bolsita acolchada protege mejor el equipo y la antena.",
          "La onda corta es suficiente, pero una portátil específica como la Tecsun PL-330 capta emisoras débiles que esta radio no consigue.",
          "La pantalla cuesta leerla a plena luz y, con la retroiluminación apagada, no se lee.",
          "Los botones son pequeños y duros y la rueda de sintonía también es algo dura, lo que dificulta el manejo con guantes.",
          "Algunos botones sirven a la vez para ajustes y para teclear frecuencias, así que es fácil cambiar un ajuste sin querer. El texto de los ajustes en pantalla también es pequeño.",
          "La banda CB no admite pasos de 10 kHz, por lo que sintonizarla a mano lleva su tiempo.",
          "No tiene linterna ni soporte, algo habitual en radios de exterior y de emergencia.",
          "La onda larga solo se recibe con el repetidor W3, que se vende aparte."
        ],
        verdict: [
          "La ZHIWHIS ZWS-A330 es una radio que apetece llevarse. Cabe en el bolsillo de la camisa o en el lateral de una mochila y aun así cubre AM, FM, onda corta con SSB, banda aérea, CB, NOAA y VHF/UHF de banda ancha. En el barrido desde San Tan Valley recibió WRMI, WWCR, Radio Martí y Radio Internacional de China en onda corta; y en AM, gracias a la antena de ferrita enchufable, se convierte en una radio de DX de verdad, con San Francisco, Salt Lake City y Oklahoma City de madrugada (hasta unos 1310 km). Tanto alcance y rendimiento en un equipo tan pequeño es su mayor virtud.",
          "Para el exterior y para llevar encima tiene lo necesario: manejo con una mano, buen volumen, grabación en microSD y batería BL-5C reemplazable con carga USB-C. También es candidata para la mochila de emergencia: noticias en AM/FM, onda corta de fuera de la zona, banda aérea y VHF/UHF en un solo equipo. La banda aérea destaca por su recepción clara y nítida. Con una BL-5C de repuesto y un cable de antena corto queda completa.",
          "No es perfecta. La antena telescópica es fina y exige cuidado, y la funda con clip es lo más flojo: abulta y estorba para cambiar la batería. Aun así, por el equilibrio entre funciones y portabilidad, merece un 4 sobre 5."
        ],
        faq: [
          ["¿Sirve la ZHIWHIS ZWS-A330 en España y Latinoamérica?", "La onda corta, AM (onda media), FM y banda aérea se reciben en cualquier país. La radio meteorológica NOAA y la banda CB son funciones para Estados Unidos y no se pueden aprovechar en España ni en Latinoamérica."],
          ["¿Hasta dónde llegó la A330 en onda corta?", "Desde Arizona recibió WRMI de Florida (unos 2990 km), WWCR de Tennessee (unos 2270 km) y Radio Internacional de China, emitida desde Jinhua (unos 11 300 km). La recepción cambia según la hora y la estación del año."],
          ["¿La A330 admite SSB?", "Sí. Admite USB/LSB con seis anchos de banda de 0,5 a 4 kHz, por lo que se pueden escuchar radioaficionados y estaciones de servicio."],
          ["¿Cómo se oye la banda aérea en la A330?", "Incluso con la antena de serie las comunicaciones entre torre y pilotos se oyen claras, y el squelch de 9 niveles mantiene el silencio entre transmisiones. Es muy adecuada para aeropuertos y festivales aéreos."]
        ]
      },
      "choyong-lc100": {
        name: "ChoYong LC100", rating: 7.7, ratingMax: 10, date: "2026-09-30", enUrl: "/reviews/choyong-lc100/",
        title: "ChoYong LC100: reseña de radio por internet y onda corta",
        desc: "Reseña de la ChoYong LC100 probada, con firmware 2.0: onda corta, SSB, radio por internet Wi-Fi, archivo de radio y búsqueda por voz. Pros, contras, nota 7,7/10.",
        kicker: "Reseña de radio · Radio inteligente por internet / onda corta / SSB",
        lede: "La ChoYong LC100 es la radio con más funciones que he reseñado. Es una radio por internet con Wi-Fi 6, conexión móvil/eSIM y búsqueda por voz con IA que, además, trae onda corta y SSB. Tiene una pantalla grande a color, archivo de radio y el mejor sonido de todas las portátiles que he probado (reseña de Michael Smith, KM7FMJ).",
        note: "Actualizado en enero de 2027: ya está disponible el firmware 2.0, que muestra el título de la canción y el artista en la radio por internet cuando la emisora envía esos datos. Las pruebas de recepción de abajo se hicieron con un firmware anterior a la 2.0.",
        specs: [["Pantalla", "Pantalla a color de alta resolución de 3,5 pulgadas"], ["Bandas", "FM, AM/onda media, onda corta, SSB"], ["Conexión", "Wi-Fi 6 (2,4 GHz + 5 GHz, WPA3), 4G/eSIM/ranura SIM, Bluetooth"], ["Emisoras", "Más de 40 000 emisoras de radio por internet y pódcast, reproducción del archivo de radio"], ["IA", "Búsqueda por voz, asistente de IA"], ["Batería", "18650 reemplazable"], ["Colores", "Negro, plateado"]],
        pros: [
          "Una de las mejores pantallas en una radio portátil de este precio: grande, nítida y fácil de manejar, un gran salto frente a las pantallas pequeñas y monocromas de muchas portátiles.",
          "La radio por internet está muy lograda: por Wi-Fi se pueden escuchar más de 40 000 emisoras, algo imposible en una radio solo de onda corta. El Wi-Fi 6 (2,4/5 GHz) funciona bien dentro y fuera de casa.",
          "El archivo de radio es la función estrella: permite escuchar emisiones que ya pasaron. No lo he visto en ninguna otra radio de esta categoría.",
          "La búsqueda por voz funciona de verdad: incluso con una abreviatura como «BBC» muestra enseguida la emisora correcta.",
          "El RDS de FM es excelente: el nombre de la emisora y los datos de la canción aparecen rápido y de forma fiable.",
          "El sonido es claramente mejor que el de otras portátiles. El altavoz de 10 W con tres transductores da profundidad y volumen, y en FM no suena delgado como suelen sonar las radios de este tamaño.",
          "El control de graves funciona: hay bastante más grave que en la Tecsun PL990X o en el modelo anterior de ChoYong, la LC90.",
          "Con el chip TEF6686 y el SI4735, la sensibilidad en onda media, FM y onda larga está a la altura de la Tecsun PL990X. No es una radio por internet con un sintonizador analógico flojo añadido.",
          "También funciona como altavoz Bluetooth y reproduce música de la tarjeta SD con un explorador de archivos en pantalla cómodo.",
          "El diseño está muy cuidado: rueda de sintonía grande y botones claros, a un nivel que se compara con equipos como el Icom IC-705.",
          "Tras el lanzamiento ha recibido actualizaciones de firmware rápidas, con cambios importantes en respuesta a los primeros usuarios, y sigue mejorando.",
          "Pese a tener tantas funciones, es portátil: no es una radio de sobremesa, se puede llevar a cualquier sitio."
        ],
        cons: [
          "El DX de onda media/AM no es su fuerte. Basta para el uso diario, pero una radio de DX específica la supera con las señales más débiles.",
          "La indicación de sintonía en onda corta se leía algo desviada incluso ajustando el desfase. Conviene comprobarla con una frecuencia conocida tras actualizar el firmware (ChoYong corrige rápido).",
          "Usuarios de SSB y radioaficionados reportan un pequeño ruido de «chasquidos» al sintonizar en onda corta. Se puede reducir con el ajuste de squelch de AM, aunque si se sube demasiado baja el volumen. Espero que se mejore en futuras actualizaciones.",
          "El conector de antena de 3,5 mm es algo delicado. ChoYong recomienda usar un cable de conexión ligero y no tirar de él.",
          "La antena solo se mueve arriba y abajo, no de lado a lado. Buscar el máximo de una señal débil exige algo más de paciencia que en modelos con orientación libre.",
          "No tiene banda aérea ni trae soporte o funda de transporte a este precio, un detalle menor en una radio de aspecto premium.",
          "Conviene verla como una radio inteligente todoterreno primero y una radio de DX después. Si tu afición principal es el DX de señales débiles en onda corta y AM, combínala con una buena antena externa o usa también una radio de DX específica."
        ],
        verdict: [
          "Gracias a Flora y a todo el equipo de ChoYong por enviar la LC100 para esta reseña. Es una de las radios más ambiciosas que he probado y casi siempre cumple lo que promete.",
          "Para quien quiera radio por internet, FM y onda corta en un solo equipo, sin llevar tres radios, la LC100 es una opción muy sólida. Por la pantalla, el sonido, el archivo de radio y la búsqueda por voz, se siente de otra categoría frente a las portátiles a las que solo se ha añadido Wi-Fi. El archivo me impresionó especialmente: no hay otra radio que permita volver atrás en una emisión. La parte de recepción también supera lo esperado: en onda media y FM su sensibilidad se puede comparar con la Tecsun PL990X.",
          "Para el DX tradicional de onda corta y AM se queda un paso por detrás de una radio de DX específica. La onda media es buena pero no sobresaliente, la indicación de sintonía en onda corta se desvía un poco y la antena, de recorrido limitado, exige algo más de esfuerzo con señales débiles. Ninguno es un defecto decisivo; son las concesiones típicas de una radio con tantas funciones. ChoYong ha corregido el firmware con rapidez desde el lanzamiento.",
          "En resumen: la mejor radio inteligente todoterreno que he probado, aunque no la mejor radio de DX específica. No lo necesita: hace bien otro trabajo. Para la mayoría de oyentes que quieren variedad, comodidad y un sonido realmente bueno en un solo equipo, merece un 7,7 sobre 10. Revisaré esta nota con cada actualización de firmware de ChoYong."
        ],
        faq: [
          ["¿Cuánto cuesta la ChoYong LC100?", "Según SWLing Post, la versión estándar costaba unos 300 dólares en octubre de 2026. La versión con DAB+ cuesta más. Consulta el precio actual en la página de venta."],
          ["¿Se puede escuchar radio por internet con la LC100?", "Sí. Tiene Wi-Fi 6, reproduce más de 40 000 emisoras de radio por internet y pódcast, y admite el archivo de radio y la búsqueda por voz."],
          ["¿Cómo es la onda corta y la AM de la LC100?", "La sensibilidad en onda media, FM y onda larga está a la altura de la Tecsun PL990X, pero para el DX de AM con emisoras débiles se queda por detrás de una radio de DX específica. Está pensada para el uso diario y la versatilidad."],
          ["¿Tiene banda aérea la LC100?", "No. Las bandas son FM, AM/onda media, onda corta y SSB."]
        ]
      }
    };
    var built = [];
    Object.keys(ESREV).forEach(function (slug) {
      var J = ESREV[slug], rev = null;
      for (var i = 0; i < REVIEWS.length; i++) { if (REVIEWS[i] && REVIEWS[i].url === J.enUrl) { rev = REVIEWS[i]; break; } }
      if (!rev || rev.status !== "Published") { console.log("WARNING: ES review skipped (no Published EN review): " + slug); return; }
      var id = ytId(rev.youtube), buyUrl = rev.buyUrl || rev.amazonUrl, eUrl = "/es/reviews/" + slug + "/";
      var ld = { "@context": "https://schema.org", "@type": "Review", "inLanguage": "es",
        "name": J.title, "itemReviewed": { "@type": "Product", "name": J.name, "category": rev.cat || undefined },
        "author": { "@type": "Person", "@id": SITE + "/about/#michael", "name": "Michael Smith (KM7FMJ)", "url": SITE + "/about/" }, "datePublished": J.date,
        "reviewBody": J.verdict[0].slice(0, 400),
        "reviewRating": { "@type": "Rating", "ratingValue": String(J.rating), "bestRating": String(J.ratingMax) } };
      var b = "<script type=\"application/ld+json\">" + JSON.stringify(ld) + "</script>";
      b += "<p style=\"font-size:.8rem;margin-bottom:.8rem\"><a href=\"" + J.enUrl + "\" lang=\"en\" hreflang=\"en\">English: " + esc(J.name) + " full review (video, specs, pros and cons) →</a></p>";
      if (id) b += "<div style=\"max-width:360px;margin:0 auto 1.2rem\"><div style=\"position:relative;padding-top:177.78%;border-radius:8px;overflow:hidden;background:#000\"><iframe src=\"https://www.youtube.com/embed/" + id + "\" title=\"" + esc(J.name) + " (vídeo de la reseña, en inglés)\" loading=\"lazy\" style=\"position:absolute;inset:0;width:100%;height:100%;border:0\" allowfullscreen></iframe></div><p style=\"font-size:.75rem;color:#6b5f52;text-align:center\">Vídeo en inglés.</p></div>";
      var stars = Math.round(J.rating / J.ratingMax * 5);
      b += "<div style=\"display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:.4rem 0 .7rem\"><span style=\"color:#FF9900;font-size:1.1rem;letter-spacing:1px\">" + "★".repeat(stars) + "☆".repeat(5 - stars) + "</span><span style=\"font-family:'IBM Plex Mono',monospace;font-size:.75rem;color:#6b5f52\">" + String(J.rating).replace(".", ",") + " / " + J.ratingMax + "</span></div>";
      b += "<p class=\"lede\">" + esc(J.lede) + "</p>";
      b += RV_CSS;
      if (J.note) b += "<p style=\"font-size:.95rem;color:#d5dde8;background:#10151d;border-left:4px solid #5bd67f;padding:.7rem .9rem\">" + esc(J.note) + "</p>";
      if (buyUrl) b += "<p><a class=\"cta\" href=\"" + esc(buyUrl) + "\" rel=\"nofollow sponsored noopener\" target=\"_blank\">Ver precio en Amazon EE. UU. (enlace de afiliado)</a></p>";
      b += "<h2>Especificaciones principales</h2><table><tbody>" + J.specs.map(function (sp) { return "<tr><td><strong>" + esc(sp[0]) + "</strong></td><td>" + esc(sp[1]) + "</td></tr>"; }).join("") + "</tbody></table>";
      b += "<h2>Lo bueno</h2>" + li(J.pros) + "<h2>Lo mejorable</h2>" + li(J.cons);
      b += "<h2>Veredicto</h2>" + J.verdict.map(function (p) { return "<p>" + esc(p) + "</p>"; }).join("");
      b += "<p style=\"font-size:.78rem;color:#9c8e81\">Reseña basada en pruebas reales de Michael Smith / KM7FMJ (ShortwaveHQ). Esta página es la versión en español de la reseña en inglés e incluye enlaces de afiliado.</p>";
      b += seoFaqHtml(J.faq) + seoFaqLd(J.faq);
      b += "<p><a class=\"cta o\" href=\"/es/reviews/\">Todas las reseñas</a> <a class=\"cta o\" href=\"/es/\">Frecuencias en español</a></p>";
      write("es/reviews/" + slug + "/index.html", shell({
        lang: "es", title: J.title + " | ShortwaveHQ", desc: J.desc, canonical: eUrl, kicker: J.kicker,
        h1: esc(J.name) + " <span style=\"color:#c0392b\">reseña</span>",
        bodyHtml: b,
        breadcrumbs: [["Inicio", "/"], ["Onda corta en español", "/es/"], ["Reseñas", "/es/reviews/"], [J.name, eUrl]],
        alts: [["es", eUrl], ["en", J.enUrl], ["ja", "/ja/reviews/" + slug + "/"]]
      }));
      urls.push(eUrl); built.push([slug, J]);
    });
    if (built.length) {
      var ib = "<p class=\"lede\">Reseñas de radios de onda corta probadas de verdad en Arizona, con lo bueno y lo malo. La versión en inglés incluye más reseñas.</p><div class=\"grid\">"
        + built.map(function (x) { return "<a href=\"/es/reviews/" + x[0] + "/\">" + esc(x[1].name) + "<span>" + String(x[1].rating).replace(".", ",") + "/" + x[1].ratingMax + "</span></a>"; }).join("") + "</div>"
        + "<p><a class=\"cta o\" href=\"/?page=reviews\" lang=\"en\">All radio reviews (English) →</a></p>";
      write("es/reviews/index.html", shell({
        lang: "es", title: "Reseñas de radios de onda corta (probadas) | ShortwaveHQ",
        desc: "Reseñas de radios de onda corta probadas en la práctica: ZHIWHIS ZWS-A330 y ChoYong LC100, con resultados de recepción, pros y contras.",
        canonical: "/es/reviews/", kicker: "Español · Reseñas",
        h1: "Reseñas de radios <span style=\"color:#c0392b\">de onda corta</span>",
        bodyHtml: ib,
        breadcrumbs: [["Inicio", "/"], ["Onda corta en español", "/es/"], ["Reseñas", "/es/reviews/"]]
      }));
      urls.push("/es/reviews/");
    }
    console.log("Spanish review pages: " + built.length);
  })();
})();

// ── Embeddable "On Air Now" widget ────────────────────────────────
// /embed/on-air/ is a standalone, noindex iframe page. It computes who is on
// air in the visitor's browser from /data/schedule.json (same file the main
// app uses), so it is live, not a build-time snapshot.
var EMBED_STN = {};
Object.keys(stationSlug).forEach(function (n) { if (byStation[n] && byStation[n].length >= MIN_STATION_ENTRIES) EMBED_STN[n] = stationSlug[n]; });
var EMBED_PAGE = "<!DOCTYPE html>\n<html lang=\"en\"><head><meta charset=\"UTF-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Shortwave On Air Now — ShortwaveHQ widget</title>\n<meta name=\"robots\" content=\"noindex,follow\">\n<link rel=\"canonical\" href=\"" + SITE + "/embed/\">\n<style>\n*{box-sizing:border-box;margin:0;padding:0}\nhtml,body{max-width:100%;overflow-x:hidden}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Segoe UI\",Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.4;background:#fff;color:#0a0b0e}\nbody.dark{background:#0d1422;color:#e8ecf4}\n.hd{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;background:#0a0b0e;border-bottom:3px solid #c0392b;color:#fff}\n.hd b{font-size:13px;letter-spacing:.02em}\n.hd span{font:11px ui-monospace,Menlo,Consolas,monospace;color:rgba(255,255,255,.7);white-space:nowrap}\nul{list-style:none}\nli{display:flex;justify-content:space-between;gap:10px;padding:8px 12px;border-bottom:1px solid #e2dbd0}\nbody.dark li{border-color:rgba(255,255,255,.12)}\nli a{color:inherit;text-decoration:none;font-weight:600;min-width:0;overflow-wrap:anywhere}\nli a:hover{text-decoration:underline}\nli small{display:block;font-weight:400;font-size:11px;color:#6b5f52}\nbody.dark li small{color:#9fb0c8}\nli em{font:600 12px ui-monospace,Menlo,Consolas,monospace;font-style:normal;color:#c0392b;white-space:nowrap}\nbody.dark li em{color:#ff7a68}\n.ft{padding:8px 12px;font-size:11px;color:#6b5f52;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}\nbody.dark .ft{color:#9fb0c8}\n.ft a{color:#c0392b;font-weight:600;text-decoration:none}\nbody.dark .ft a{color:#ff7a68}\n.msg{padding:14px 12px;color:#6b5f52}\n</style></head>\n<body>\n<div class=\"hd\"><b>📡 Shortwave On Air Now</b><span id=\"clk\">--:-- UTC</span></div>\n<ul id=\"list\"><li><span class=\"msg\">Loading…</span></li></ul>\n<div class=\"ft\"><span id=\"cnt\"></span><a href=\"" + SITE + "/listen-online/\" target=\"_blank\" rel=\"noopener\">Powered by ShortwaveHQ</a></div>\n<script>\n(function(){\nvar q=new URLSearchParams(location.search);\nvar N=Math.max(1,Math.min(25,parseInt(q.get('n'),10)||8));\nvar LANG=(q.get('lang')||'').trim().toLowerCase();\nvar REG=(q.get('region')||'').trim().toLowerCase();\nif(q.get('theme')==='dark')document.body.className='dark';\nvar STN=" + JSON.stringify(EMBED_STN) + ";\nfunction pad(n){return n<10?'0'+n:''+n;}\nfunction act(s,e,m){if(e>=1440)return m>=s||m<e-1440;if(e<s)return m>=s||m<e;return s<=m&&m<e;}\nfunction until(r){if(r.s===0&&r.e>=1440)return 'all day';var e=r.e>=1440?r.e-1440:r.e;return 'until '+pad(Math.floor(e/60))+pad(e%60)+'z';}\nfunction render(rows){\n var d=new Date(),m=d.getUTCHours()*60+d.getUTCMinutes();\n document.getElementById('clk').textContent=pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+' UTC';\n var seen={},out=[];\n for(var i=0;i<rows.length;i++){var r=rows[i];if(!r||!r.stn||!r.freq)continue;\n  if(LANG&&String(r.lang||'').toLowerCase()!==LANG)continue;\n  if(REG&&String(r.reg||'').toLowerCase()!==REG)continue;\n  if(!act(r.s,r.e,m))continue;\n  if(/^NDR Gru/.test(r.stn)&&!(d.getUTCMonth()===11&&d.getUTCDate()===24))continue;\n  var fq=parseFloat(r.freq);if(!isNaN(fq)&&fq<100)fq=Math.round(fq*1000);var k=r.stn+'|'+fq;if(seen[k])continue;seen[k]=1;out.push(r);}\n out.sort(function(a,b){var ae=a.lang==='English'?0:1,be=b.lang==='English'?0:1;return ae-be||(a.stn<b.stn?-1:a.stn>b.stn?1:0);});\n var ul=document.getElementById('list');ul.innerHTML='';\n if(!out.length){var li=document.createElement('li');li.innerHTML='<span class=\"msg\">Nothing matching is scheduled right now.</span>';ul.appendChild(li);}\n out.slice(0,N).forEach(function(r){\n  var li=document.createElement('li'),a=document.createElement('a'),sm=document.createElement('small'),em=document.createElement('em'),w=document.createElement('div');\n  a.href=STN[r.stn]?'/stations/'+STN[r.stn]+'/':'/?q='+encodeURIComponent(r.stn);a.target='_blank';a.rel='noopener';a.textContent=r.stn;\n  sm.textContent=(r.lang||'')+(r.tgt?' → '+r.tgt:'')+' · '+until(r);\n  w.appendChild(a);w.appendChild(sm);\n  var f=parseFloat(r.freq);if(!isNaN(f)&&f<100)f=Math.round(f*1000);em.textContent=(isNaN(f)?r.freq:f)+' kHz';\n  li.appendChild(w);li.appendChild(em);ul.appendChild(li);});\n document.getElementById('cnt').textContent=out.length+' broadcast'+(out.length===1?'':'s')+' on air';\n}\nfetch('/data/schedule.json',{cache:'no-cache'}).then(function(r){return r.json();}).then(function(j){\n var rows=Array.isArray(j)?j:(j.sch||[]);window.__rows=rows;render(rows);setInterval(function(){render(rows);},60000);\n}).catch(function(){document.getElementById('list').innerHTML='<li><span class=\"msg\">Schedule unavailable. Open <a href=\"'+SITE+'/listen-online/\" target=\"_blank\" rel=\"noopener\">ShortwaveHQ</a>.</span></li>';});\n})();\n</script>\n</body></html>";
write("embed/on-air/index.html", EMBED_PAGE);

(function () {
  var code = "<iframe src=\"" + SITE + "/embed/on-air/\" width=\"100%\" height=\"420\" style=\"border:1px solid #c8c0b0;max-width:480px\" loading=\"lazy\" title=\"Shortwave radio stations on air now\"></iframe>";
  var codeDark = "<iframe src=\"" + SITE + "/embed/on-air/?theme=dark&n=10\" width=\"100%\" height=\"480\" style=\"border:0;max-width:480px\" loading=\"lazy\" title=\"Shortwave radio stations on air now\"></iframe>";
  var codeLang = "<iframe src=\"" + SITE + "/embed/on-air/?lang=English&n=6\" width=\"100%\" height=\"340\" style=\"border:0;max-width:480px\" loading=\"lazy\" title=\"English shortwave broadcasts on air now\"></iframe>";
  var linkCode = "<a href=\"" + SITE + "/listen-online/\">Shortwave radio on air now — ShortwaveHQ</a>";
  function pre(c) { return "<pre style=\"background:#fff;border:1px solid #c8c0b0;padding:10px;overflow-x:auto;font-size:.72rem;white-space:pre-wrap;word-break:break-all\">" + esc(c) + "</pre>"; }
  var body = "<p class=\"lede\">Add a free, live <strong>shortwave “on air now” widget</strong> to your radio blog, club page or forum signature. It shows which international broadcasters are on the air this minute (UTC), with frequencies, and updates by itself. No account, no cost, no script to install.</p>"
    + "<h2>Live preview</h2><iframe src=\"/embed/on-air/\" width=\"100%\" height=\"420\" style=\"border:1px solid #c8c0b0;max-width:480px;display:block\" title=\"Shortwave on air now preview\"></iframe>"
    + "<h2>Copy this code</h2>" + pre(code)
    + "<h2>Options</h2><p>Add these to the end of the <code>src</code> address.</p><table><tr><th>Option</th><th>What it does</th><th>Example</th></tr>"
    + "<tr><td>n</td><td>Number of rows (1–25, default 8)</td><td>?n=10</td></tr>"
    + "<tr><td>lang</td><td>Only one broadcast language</td><td>?lang=Spanish</td></tr>"
    + "<tr><td>region</td><td>Only broadcasts aimed at one region</td><td>?region=Europe</td></tr>"
    + "<tr><td>theme</td><td>Dark background</td><td>?theme=dark</td></tr></table>"
    + "<h2>Dark theme, 10 rows</h2>" + pre(codeDark)
    + "<h2>English only, 6 rows</h2>" + pre(codeLang)
    + "<h2>Prefer a plain link?</h2><p>If you cannot embed iframes, link straight to the live page:</p>" + pre(linkCode)
    + "<h2>How it works</h2><p>Schedules come from the EIBI broadcast database for the " + esc(SEASON.label) + " season and refresh daily. The widget compares each broadcast’s UTC start and end with the current UTC time in your visitor’s browser. Station names link to their full schedules on ShortwaveHQ. Please keep the “Powered by ShortwaveHQ” link visible.</p>"
    + "<p><a class=\"cta\" href=\"/listen-online/\">See everything on air now</a><a class=\"cta o\" href=\"/stations/\">Browse all stations</a></p>";
  write("embed/index.html", shell({
    title: "Free Shortwave Radio Widget — Live “On Air Now” Embed | ShortwaveHQ",
    desc: "Embed a free live shortwave radio “on air now” widget on your website. Copy-paste iframe, no account needed, updates automatically in UTC.",
    canonical: "/embed/", kicker: "Free Tool · Embed",
    h1: "Free Shortwave <span style=\"color:#c0392b\">On Air Now</span> Widget",
    bodyHtml: body,
    breadcrumbs: [["Home", "/"], ["Embed Widget", "/embed/"]]
  }));
  urls.push("/embed/");
})();

// ── Enthusiast of the Month (static, shareable page) ─────────────
(function () {
  var ej;
  try { ej = JSON.parse(fs.readFileSync(path.join(__dirname, "data", "enthusiasts.json"), "utf8")); } catch (e) { return; }
  if (!Array.isArray(ej)) return;
  // Entries with a future "start" date (YYYY-MM-DD) stay hidden until then.
  ej = ej.filter(function (x) { return x && (!x.start || new Date(x.start + "T00:00:00Z") <= BUILD_NOW); });
  if (!ej.length || !ej[0].name) return;
  var enthSlug = function (x) { return slug(String(x.name).normalize("NFD").replace(/[\u0300-\u036f]/g, "")) || "enthusiast"; };
  var render = function (e, isCurrent) {
  var b = "";
  var photo = e.photo && !/^data:/.test(e.photo) ? "<img src=\"" + esc(e.photo) + "\" alt=\"" + esc(e.name) + ", shortwave listener\" width=\"200\" height=\"200\" style=\"display:block;margin:0 auto 1rem;width:200px;height:200px;border-radius:50%;object-fit:cover;border:3px solid #c0392b\">" : "";
  b += photo;
  if (e.tagline) b += "<p class=\"lede\"><em>" + esc(e.tagline) + "</em></p>";
  if (e.stats && e.stats.length) b += "<p>" + e.stats.map(function (t) { return "<strong>" + esc(t.v) + "</strong> " + esc(t.l); }).join(" · ") + "</p>";
  if (e.quote) b += "<blockquote style=\"border-left:4px solid #c0392b;background:#fdecea;padding:.8rem 1rem;margin:1rem 0;font-style:italic\">“" + esc(e.quote) + "”<br><small>— " + esc(e.name) + "</small></blockquote>";
  if (e.radio) b += "<p><strong>Radios:</strong> " + esc(e.radio) + ".</p>";
  if (e.antenna) b += "<p><strong>Antenna:</strong> " + esc(e.antenna) + ".</p>";
  (e.story || []).forEach(function (sec) {
    b += "<h2>" + esc(sec.h) + "</h2>";
    if (sec.p) b += "<p>" + esc(sec.p) + "</p>";
    if (sec.list) b += "<ul style=\"margin:0 0 1rem 1.2rem\">" + sec.list.map(function (li) { return "<li>" + esc(li) + "</li>"; }).join("") + "</ul>";
  });
  if (!e.story) {
    if (e.why) b += "<h2>Why shortwave?</h2><p>" + esc(e.why) + "</p>";
    if (e.best_catch) b += "<h2>Legacy</h2><p>" + esc(e.best_catch) + "</p>";
  }
  if (e.gallery && e.gallery.length) b += "<div style=\"display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.6rem;margin:1rem 0\">" + e.gallery.map(function (g) { return "<img src=\"" + esc(g.src) + "\" alt=\"" + esc(g.alt || e.name) + "\" loading=\"lazy\" width=\"1200\" height=\"900\" style=\"width:100%;height:auto;border-radius:6px;display:block\">"; }).join("") + "</div>";
  if (e.ask) b += "<p>" + esc(e.ask) + "</p>";
  b += "<p><a class=\"cta\" href=\"/?page=memories\">Share a radio memory</a><a class=\"cta o\" href=\"/?page=enthusiast\">Open in the live app</a></p>";
  var past = ej.filter(function (x) { return x !== e; });
  if (past.length) b += "<h2>" + (isCurrent ? "Past Enthusiasts of the Month" : "More Enthusiasts of the Month") + "</h2><div style=\"display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:.8rem;margin:.6rem 0 1.2rem\">" + past.map(function (x) { var ph = x.photo && !/^data:/.test(x.photo) ? "<img src=\"" + esc(x.photo) + "\" alt=\"" + esc(x.name) + "\" width=\"96\" height=\"96\" loading=\"lazy\" style=\"width:96px;height:96px;border-radius:50%;object-fit:cover;border:2px solid #c0392b;display:block;margin:0 auto .45rem\">" : ""; return "<a href=\"/enthusiast-of-the-month/" + enthSlug(x) + "/\" style=\"display:block;text-align:center;text-decoration:none;color:inherit;background:#fff;border:1px solid #c8c0b0;border-radius:8px;padding:.8rem .5rem\">" + ph + "<strong style=\"display:block;font-size:.9rem\">" + esc(x.name) + "</strong><span style=\"font-size:.75rem;color:#6b5f52\">" + esc(x.month) + "</span></a>"; }).join("") + "</div>";
  b += "<p style=\"font-size:.85rem\">Share this feature: <a href=\"/enthusiast-of-the-month/" + enthSlug(e) + "/\">" + SITE.replace(/^https?:\/\//, "") + "/enthusiast-of-the-month/" + enthSlug(e) + "/</a></p>";
  b += "<p>Want to be featured? Email <a href=\"mailto:Hqshortwaveradio@gmail.com\">Hqshortwaveradio@gmail.com</a>.</p>";
  b += "<h2>Browse ShortwaveHQ</h2><div class=\"tags\"><a href=\"/stations/\">All Stations</a><a href=\"/listen-online/\">Listen Online</a><a href=\"/languages/\">By Language</a><a href=\"/regions/\">By Region</a></div>";
  return b;
  };
  var pageOpts = function (e, canonical, crumbs) {
    return {
      title: ((e.name + " \u2014 Shortwave Enthusiast of the Month (" + e.month + ")").length <= 70 ? e.name + " \u2014 Shortwave Enthusiast of the Month (" + e.month + ")" : e.name + " \u2014 Enthusiast of the Month (" + e.month + ")") + " | ShortwaveHQ",
      desc: e.name + " is ShortwaveHQ\u2019s Enthusiast of the Month for " + e.month + ". " + (e.tagline || "A lifelong shortwave listener\u2019s story.").slice(0, 140),
      canonical: canonical, kicker: "Community \u00b7 " + e.month,
      h1: "Enthusiast of the Month: <span style=\"color:#c0392b\">" + esc(e.name) + "</span>" + (e.callsign ? " <small style=\"font-size:.5em;color:#6b5f52\">" + esc(e.callsign) + "</small>" : ""),
      breadcrumbs: crumbs
    };
  };
  // Current feature at /enthusiast-of-the-month/
  var cur = ej[0], o = pageOpts(cur, "/enthusiast-of-the-month/", [["Home", "/"], ["Enthusiast of the Month", "/enthusiast-of-the-month/"]]);
  o.bodyHtml = render(cur, true);
  write("enthusiast-of-the-month/index.html", shell(o));
  urls.push("/enthusiast-of-the-month/");
  // Permanent, shareable page for every enthusiast: /enthusiast-of-the-month/<name>/
  ej.forEach(function (x) {
    var sl = enthSlug(x), po = pageOpts(x, "/enthusiast-of-the-month/" + sl + "/", [["Home", "/"], ["Enthusiast of the Month", "/enthusiast-of-the-month/"], [x.name, "/enthusiast-of-the-month/" + sl + "/"]]);
    po.bodyHtml = render(x, x === cur);
    write("enthusiast-of-the-month/" + sl + "/index.html", shell(po));
    urls.push("/enthusiast-of-the-month/" + sl + "/");
  });
  console.log("Generated /enthusiast-of-the-month/ (" + cur.name + ", " + cur.month + ") + " + ej.length + " permanent pages");
})();

// ── Shortwave Radio Articles ──────────────────────────────────────
var ARTICLES = [
  {"slug": "this-week-in-shortwave-2026-12-28", "title": "This Week in Shortwave: One-Tap Web Receiver Tuner", "date": "2026-12-28", "author": "Michael Smith", "readMins": 6, "summary": "A one-tap web receiver tuner, the year's last EIBI update, DP-666 firmware 3.0, holiday shows, a free SDR decoder app and solar flux back up in the 90s.", "bodyHtml": "<p class=\"lede\">The week between Christmas and New Year brought a new way to hear shortwave without a radio: a live tuner on our Listen Online page that opens a web receiver already tuned to a station it can hear right now. The last EIBI update of the year added Pop Shop Radio, Radio 60! and Texas Radio Shortwave, the DEEPELEC DP-666 got a major firmware update, and solar flux climbed back into the 90s.</p><p><em>Heard something this week? Send your catch to <a href=\"mailto:hqshortwaveradio@gmail.com\">hqshortwaveradio@gmail.com</a> and it may appear in next week's issue.</em></p><h2>Top story: hear a station now, no radio needed</h2><p>Our <a href=\"/listen-online/\">Listen Online</a> page now has a live tuner. For every half hour of the UTC day it works out which broadcasts two free web receivers can realistically hear, the University of Twente WebSDR in the Netherlands and the Northern Utah WebSDR in the USA, using the EIBI schedule, transmitter power and day or night along the signal path. Your clock picks the current set, and <strong>Listen</strong> opens the receiver in a new tab, already tuned. The picks are good bets, not guarantees, and some stations skip certain days. <strong>Why it matters:</strong> if someone in the family wants to hear what shortwave sounds like before the new radio is charged, or you want to compare your reception with a receiver on another continent, it takes one tap. New to web receivers? Start with <a href=\"/how-to-listen-to-shortwave-radio-online/\">how to listen to shortwave online</a> or our <a href=\"/glossary/websdr/\">WebSDR</a> glossary entry.</p><h2>On the schedule tracker</h2><p>The Dec 21 EIBI update landed just after last week's issue, and the schedule has been stable since. It added 20 entries, several of them returning after leaving the list on Nov 1: <a href=\"/stations/pop-shop-radio/\">Pop Shop Radio</a> on 7365 kHz (0300&ndash;0400 UTC, aimed at North America), <a href=\"/stations/radio-60/\">Radio 60!</a> on 7425 kHz (2100&ndash;2200 UTC, Europe), <a href=\"/stations/radio-nacional-brasil/\">Radio Nacional Brasil</a> on 21610 kHz and <a href=\"/stations/c-m-obrecht/\">C.M. Obrecht</a> on 3955 kHz. New names include <a href=\"/stations/texas-radio-shortwave/\">Texas Radio Shortwave</a> on 9670 kHz (1600&ndash;1700 UTC, Europe), <a href=\"/stations/birinchi-radio/\">Birinchi Radio</a> of Kyrgyzstan on 4010 kHz, <a href=\"/stations/ebible-fellowship/\">eBible Fellowship</a> on 6150 kHz and <a href=\"/stations/wrmi-wavescan/\">WRMI/Wavescan</a> on 7425 kHz. Free North Korea Radio and Voice of Vietnam&rsquo;s domestic services 3, 4 and 5 are no longer listed in EIBI; Welle 370 is now listed as <a href=\"/stations/welle370/\">welle370</a>. We also now cross-check the schedule against the HFCC B26 file: 2,678 of 4,746 entries are confirmed there. <a href=\"/shortwave-schedule/\">Hour-by-hour schedule &rarr;</a></p><h2>Band conditions</h2><p>As of Dec 27 (11:47 UTC, NOAA SWPC): solar flux <strong>92</strong>, sunspot number <strong>52</strong>, K-index <strong>1</strong>, A-index <strong>5</strong>. Flux bottomed out at 82 last week and has climbed back to 92&ndash;96, still well below the 137 of early December. The geomagnetic field stayed quiet. By day, 19 m rates excellent and 13, 16, 22 and 25 m good, so try 13 and 16 m around local noon. After dark, 31 m is the best band, with 41 m and 49 m fair; the long winter nights still favor the low bands and AM DX. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>New on ShortwaveHQ</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>Online log backup:</strong> <a href=\"/?page=log\">My Shack Log</a> can now be saved online with a private code, encrypted in your browser, so the same log opens on any device. One code also covers the <a href=\"/am/log/\">AM log</a>. Without a code your log stays in one browser, and the page now says so plainly.</li><li><strong>HFCC check and real transmitter countries:</strong> schedule tables now show the country the signal is transmitted from, and entries are checked against the HFCC B26 file.</li><li><strong>Christmas Eve on shortwave:</strong> our <a href=\"/christmas/\">Christmas Eve page</a> corrected NDR Gru&szlig; an Bord to 1900&ndash;2200 UTC from the HFCC file, an hour later than first announced.</li><li><strong>Station corrections:</strong> <a href=\"/stations/alcaravan-radio/\">Alcaravan Radio</a> on 5910 kHz is now shown in Spanish, not English, based on listener logs. WBCQ&rsquo;s World&rsquo;s Last Chance on 9330 kHz is removed until it returns, because the 500 kW transmitter has been silent since January (see the <a href=\"/shortwave-closures/\">closures tracker</a>).</li><li><strong>New radio help:</strong> the <a href=\"/new-shortwave-radio/\">first-night guide</a> now has a short list of the three things that help beginners most: a longwire antenna, wired headphones and rechargeable batteries.</li></ul><h2>News roundup</h2><p><strong>Big firmware update for the DP-666.</strong> Paul Walker reports for the SWLing Post (Dec 24) on firmware 3.0 from PE5PVB&rsquo;s TEF6686_ESP32 project for the DEEPELEC DP-666 portable. It adds AM bandwidths from 1.8 to 17 kHz, <a href=\"/glossary/ssb/\">SSB</a>, a spectrum display, VHF coverage and better RDS, and it can show EIBI schedules over Wi-Fi. He tested it on Radio Nacional da Amaz&ocirc;nia on 11780 kHz from southeast Wyoming. <strong>Why it matters:</strong> a free update turns an inexpensive TEF-based radio into a more capable shortwave receiver.</p><p><strong>Holiday shows run through the weekend.</strong> Alan Roe issued version 4.0 of his free <em>Holiday Programmes on Shortwave</em> guide on Dec 22, likely the last update of the season. Imaginary Stations and Skybird Radio aired holiday programs via WRMI on 9395 kHz and Shortwave Gold on 3975 and 6160 kHz, and a Skybird Radio Christmas special ran in <a href=\"/glossary/drm/\">DRM</a> on 6195 kHz from Europasender Waldheim on Dec 27. <a href=\"/stations/radio-northern-europe-international/\">Radio Northern Europe International</a> announced a Yule Marathon and a three-hour Christmas Day party on 1467 kHz medium wave. <strong>Why it matters:</strong> New Year&rsquo;s shows are still to come, and Roe&rsquo;s guide is the quickest way to find them.</p><p><strong>qFT8: a free multi-platform receiver app.</strong> RTL-SDR.com (Dec 23) covers qFT8 by Luis, HB9IPH, a free app for Android, iOS, Windows, macOS and Linux that works with an RTL-SDR and needs no call sign to receive. Its experimental listener tab adds decoders for DRM, weather fax, NAVTEX, ADS-B, AIS and more. It is not open source. <strong>Why it matters:</strong> one inexpensive dongle and a phone can now decode several digital signals you find while tuning.</p><p><strong>Stations we miss.</strong> In a guest post for the SWLing Post (Dec 21), Dan Greenall remembers KYOI Saipan on 11900 kHz in the 1980s, Radio Tahiti on 15170 kHz and the Windward Islands Broadcasting Service of Grenada. <strong>Why it matters:</strong> old recordings and logs are often all that is left of a station, which is a good reason to keep your own.</p><h2>Your turn</h2><p>A new year of listening starts Friday. <strong>What is one listening goal you are setting for 2027: a new country, a first QSL card, a better antenna?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Your%20turn\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://swling.com/blog/2026/12/major-firmware-update-for-dp-666-radios/\" target=\"_blank\" rel=\"noopener\">SWLing Post (DP-666 firmware)</a>, <a href=\"https://swling.com/blog/2026/12/alan-roes-b-26-holiday-programmes-on-shortwave-version-4-0/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Alan Roe holiday guide v4.0)</a>, <a href=\"https://swling.com/blog/2026/12/its-that-time-of-year-again/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Imaginary Stations / Skybird Radio)</a>, <a href=\"https://swling.com/blog/2026/12/rneis-festive-programming/\" target=\"_blank\" rel=\"noopener\">SWLing Post (RNEI)</a>, <a href=\"https://www.rtl-sdr.com/qft8-a-free-multi-platform-ft8-app-with-built-in-rtl-sdr-support-and-experimental-ads-b-ais-dab-and-radiosonde-decoders/\" target=\"_blank\" rel=\"noopener\">RTL-SDR.com (qFT8)</a>, <a href=\"https://swling.com/blog/2026/12/a-few-shortwave-stations-i-really-miss/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Dan Greenall)</a>, <a href=\"https://www.bangordailynews.com/?p=3744879\" target=\"_blank\" rel=\"noopener\">Bangor Daily News (WBCQ)</a>, <a href=\"https://www.hfcc.org/\" target=\"_blank\" rel=\"noopener\">HFCC</a>, NOAA SWPC, EIBI.</p>"},
  {"slug": "this-week-in-shortwave-2026-12-21", "title": "This Week in Shortwave: New Radio Under the Tree?", "date": "2026-12-21", "author": "Michael Smith", "readMins": 6, "summary": "New radio for Christmas? Our first-night guide, holiday shows on shortwave, the XHDATA DE-18, a free DRM app and new regional listening guides for the US.", "bodyHtml": "<p class=\"lede\">If there is a radio under the tree this week, this issue is for you. We built a first-night guide for new shortwave owners, holiday shows fill the bands through Christmas Eve, and the debate about shortwave's decline continued in Radio World. The EIBI schedule was quiet and solar flux kept sliding.</p><p><em>Heard something this week? Send your catch to <a href=\"mailto:hqshortwaveradio@gmail.com\">hqshortwaveradio@gmail.com</a> and it may appear in next week's issue.</em></p><h2>Top story: got a new radio? Start here</h2><p>Our new <a href=\"/new-shortwave-radio/\">Got a New Shortwave Radio?</a> page takes you from the box to your first distant station in about 15 minutes. It covers the first ten minutes (unplug the charger, extend the whip, set AM to 10 kHz steps, set a UTC clock), what the buttons do, how to beat household noise and how to log your first AM DX. Its list of English-language stations for North America tonight updates every night from the live schedule, with picks such as <a href=\"/stations/wrmi-radio-miami-international/\">WRMI</a> on 5850 kHz and <a href=\"/stations/wbcq-the-planet/\">WBCQ The Planet</a> on 3265 kHz. Each station has a + Log button that saves it to <a href=\"/?page=log\">My Shack Log</a>. <strong>Why it matters:</strong> Christmas is when many people get their first shortwave radio, and the first night decides whether they keep listening. If someone in your family just unwrapped one, send them the link.</p><h2>On the schedule tracker</h2><p>No changes in EIBI this week: nothing added, nothing removed and no frequency moves since the Dec 6 update. A few broadcasts worth trying now: <a href=\"/stations/ndr-gru-an-bord/\">NDR Gru&szlig; an Bord</a> is three days out (Dec 24, 1900&ndash;2200 UTC; <a href=\"/christmas/\">updated December 23</a> from the 1800&ndash;2100 first announced); from North America, 15770 kHz is the best bet, with 6040 kHz also aimed at the North Atlantic. <a href=\"/stations/channel-292/\">Channel 292</a> in Germany is listed around the clock on 6070 and 9670 kHz. <a href=\"/shortwave-schedule/\">Hour-by-hour schedule &rarr;</a></p><h2>Band conditions</h2><p>As of Dec 20 (10:49 UTC, NOAA SWPC): solar flux <strong>84</strong>, sunspot number <strong>43</strong>, K-index <strong>1</strong>, A-index <strong>5</strong>. Flux has slid steadily from its early-December peak of 137. The geomagnetic field stayed quiet, so signals are steady but the upper bands are weaker. By day, 19 m rates excellent and 22, 25, 16 and 13 m good; expect 13 m to open later and close earlier than two weeks ago. After dark, 31 m is the best band, then 41 m and 49 m. These are the longest nights of the year in the Northern Hemisphere, which helps the low bands and AM DX. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>New on ShortwaveHQ</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>Regional listening guides:</strong> six <a href=\"/listening-guides/\">US regional guides</a>, each with an evening plan in your local time, the DX targets your location favors, clear-channel AM in range, a sunset table and noise tips. They rebuild nightly from the schedule.</li><li><strong>A better grey line map:</strong> the <a href=\"/tools/grey-line-map/\">grey line map</a> now draws the day/night terminator from the real sun position, with civil-twilight shading and your location marked.</li><li><strong>AM station finder:</strong> one search box on the <a href=\"/am/\">AM hub</a> takes a frequency, call sign or ZIP code. Results are ranked by power and distance and can be shared as a link.</li><li><strong>Canadian AM stations:</strong> 165 operational Canadian stations from ISED are now in the finder, frequency, city and clear-channel pages, with a new <a href=\"/am/canada/\">Canada page</a> and province pages.</li><li><strong>AM station changes:</strong> a new <a href=\"/am/station-changes/\">station changes page</a> applies reports from IRCA's DX Monitor (Dec 19): 9 licenses cancelled, 9 stations reported silent and KLAV Las Vegas moved from 1230 to 1240 kHz.</li><li><strong>AM DX reading:</strong> new guides on <a href=\"/am/graveyard-channels/\">graveyard channels</a>, <a href=\"/am/identify-am-station/\">identifying an AM station</a>, <a href=\"/am/why-am-stations-change-at-night/\">why AM changes at night</a> and <a href=\"/am/transatlantic-dx/\">trans-Atlantic DX</a>.</li><li><strong>One-tap logging:</strong> + Log buttons on shortwave frequency, station and country pages save straight to <a href=\"/?page=log\">My Shack Log</a>, which now also counts transmitter countries heard.</li><li><strong>Glossary:</strong> new entry for <a href=\"/glossary/meter-band/\">meter band</a>.</li></ul><h2>News roundup</h2><p><strong>Holiday shows on shortwave.</strong> Alan Roe has updated his free <em>B-26 Holiday Programmes on Shortwave</em> guide (version 2.0, Dec 19), the easiest way to find Christmas and New Year specials by date and frequency. Tonight (Dec 21) at 2000 UTC, The Shed FM's Christmas special airs live on 3975 kHz. Imaginary Stations and Skybird Radio also ran holiday broadcasts this week via WRMI and Shortwave Gold, and past shows are on the Internet Archive. <strong>Why it matters:</strong> the holidays bring some of the most varied programming of the year, and much of it is on frequencies that North American and European listeners can hear easily.</p><p><strong>XHDATA DE-18 reviewed.</strong> Paul Jamet reviews XHDATA's new DE-18 emergency radio for the SWLing Post (Dec 17): a DSP receiver with an analog dial, FM, AM and shortwave from 3.2 to 22 MHz, and power from a USB-C Li-ion battery, AAA cells, a solar panel or a hand crank. He found FM excellent, AM good to very good and shortwave decent. <strong>Why it matters:</strong> it is a low-cost option in the crank-radio class. For more choices, see our <a href=\"/best-emergency-radio-with-shortwave/\">best emergency radio with shortwave</a> guide.</p><p><strong>A free DRM receiver for Windows.</strong> Newglee released Type 5 Receiver Free 0.4.0 (Dec 15), a free Windows app for <a href=\"/glossary/drm/\">Digital Radio Mondiale</a> that works with Airspy HF+, SDRplay and RTL-SDR Blog V4 receivers. The new version adds a frequency list with distance and bearing to transmitter sites and QSL-style cards with a QR code. <strong>Why it matters:</strong> stations such as China National Radio and Radio Romania International still broadcast in DRM, and if you already own an SDR this is a free way to decode it.</p><p><strong>The decline debate, continued.</strong> Two more Radio World letters answered last week's pieces. Michael Murray (Dec 15) argues that shortwave \"offers genuine informational, cultural and entertainment value for money.\" Bill Tilford (Dec 19), who produces shortwave programs and writes for the NASWA Journal, says the biggest loss from moving to the internet is \"the loss of serendipity.\" <strong>Why it matters:</strong> finding something by turning the dial is exactly what a new listener gets on their first night.</p><h2>Your turn</h2><p>New radios are being unwrapped all week. <strong>What was your first shortwave radio, and what was the first station you heard on it?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Your%20turn\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://swling.com/blog/2026/12/alan-roes-b-26-holiday-programmes-on-shortwave-version-2-0/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Alan Roe holiday guide v2.0)</a>, <a href=\"https://swling.com/blog/2026/12/cosmic-carols-the-shed-fm-christmas-special-returns-on-december-21-2026/\" target=\"_blank\" rel=\"noopener\">SWLing Post (The Shed FM)</a>, <a href=\"https://swling.com/blog/2026/12/keep-warm-with-a-kzoo/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Imaginary Stations / Skybird Radio)</a>, <a href=\"https://swling.com/blog/2026/12/discovering-the-de-18-xhdatas-latest-release/\" target=\"_blank\" rel=\"noopener\">SWLing Post (XHDATA DE-18)</a>, <a href=\"https://swling.com/blog/2026/12/digital-radio-mondiale-a-free-windows-receiver-application-from-newglee/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Newglee DRM receiver)</a>, <a href=\"https://www.radioworld.com/columns-and-views/letter-shortwave-radio-delivers-cultural-value-for-the-money\" target=\"_blank\" rel=\"noopener\">Radio World (Michael Murray)</a>, <a href=\"https://www.radioworld.com/columns-and-views/readers-forum/letter-what-shortwaves-decline-cost-us\" target=\"_blank\" rel=\"noopener\">Radio World (Bill Tilford)</a>, <a href=\"https://swling.com/blog/2026/12/gruss-an-bord-ndr-sends-2026-christmas-greetings-across-all-seven-seas-via-shortwave/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Gruss an Bord)</a>, <a href=\"https://www.ircaonline.org/editor_upload/File/webby/Vol_64_No_17.pdf\" target=\"_blank\" rel=\"noopener\">IRCA DX Monitor Vol. 64 No. 17</a>, NOAA SWPC, EIBI, FCC, ISED.</p>"},
  {"slug": "this-week-in-shortwave-2026-12-14", "title": "This Week in Shortwave: A Self-Fulfilling Decline?", "date": "2026-12-14", "author": "Michael Smith", "readMins": 6, "summary": "WRMI's Jeff White asks if shortwave's decline is self-inflicted, SAQ plans a Christmas telegram, our AM tools grow, and ShortwaveHQ is in AAR Bulletin #14.", "bodyHtml": "<p class=\"lede\">Is shortwave fading because listeners left, or because broadcasters switched off first? WRMI's Jeff White takes up that question in Radio World this week. The schedule was quiet, solar flux eased back from its peak, and ShortwaveHQ added AM tools for working out what you're hearing and logging it.</p><p><em>Heard something this week? Send your catch to <a href=\"mailto:hqshortwaveradio@gmail.com\">hqshortwaveradio@gmail.com</a> and it may appear in next week's issue.</em></p><h2>Top story: a self-fulfilling decline?</h2><p>In a Radio World piece published today, Jeff White (general manager of WRMI and chairman of the HFCC) asks whether shortwave's decline is a self-fulfilling prophecy. Broadcasters usually give two reasons for closing: falling listenership and high costs. White's answer: \"when the stations cut back on shortwave, obviously their shortwave listenership goes down.\" He points to WEWN's closure at the end of October and to FEBC's plan to close its shortwave sites in the Philippines in 2027. He also notes that there is no reliable survey of how many shortwave listeners there are. The same week, a reader's letter to Radio World (Dec 9) argued that cost was only part of the story, and that the internet, satellite TV, stations dropping paper QSLs and the end of <em>Passport to World Band Radio</em> all played a part. <strong>Why it matters:</strong> broadcasters decide where shortwave money goes, and listener reports are some of the little evidence they have. Every closure is logged on our <a href=\"/shortwave-closures/\">closures tracker</a>.</p><h2>On the schedule tracker</h2><p>No changes in EIBI this week: nothing added, nothing removed and no frequency moves since the Dec 6 update. A few broadcasts worth trying now: <a href=\"/stations/radio-azadi/\">Radio Azadi</a> to Afghanistan on 15225, 17720 and 21720 kHz from 0230 UTC and on 9350 kHz from 1330 UTC; <a href=\"/stations/wrmi-radio-miami-international/\">WRMI</a> around the clock on 7730 and 9395 kHz for North America; and <a href=\"/stations/ndr-gru-an-bord/\">NDR Gruß an Bord</a>, now ten days out (Dec 24, 1900&ndash;2200 UTC, <a href=\"/christmas/\">updated December 23</a>; 15770 kHz is the best bet from North America). One correction of our own: <a href=\"/stations/iran-international-tv/\">Iran International</a> now shows <strong>5880 kHz, 1500&ndash;0400 UTC</strong> (50 kW from Bulgaria) instead of EIBI's 5890 and 5900 kHz. That comes from the WRTH frequency list and off-air reports, with thanks to Rob Wagner, VK3BVW. <a href=\"/shortwave-schedule/\">Hour-by-hour schedule &rarr;</a></p><h2>Band conditions</h2><p>As of Dec 13 (19:55 UTC, NOAA SWPC): solar flux <strong>106</strong>, sunspot number <strong>53</strong>, K-index <strong>1</strong>, A-index <strong>3</strong>. Flux eased all week from last week's peak of 137, but the geomagnetic field stayed quiet, so signals are steady. Daytime is still best: 22 m and 19 m rate excellent, 25, 16 and 13 m good. Try 13&ndash;16 MHz around midday for long-haul DX, and expect 21 MHz to close earlier than last week. After dark, start on 31 m, then 41 m and 49 m; 60 m and below are poor. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>New on ShortwaveHQ</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>Thank you, AAR:</strong> ShortwaveHQ was featured in <a href=\"https://appleamateurradio.substack.com/p/aar-bulletin-14-13-december-2026\" target=\"_blank\" rel=\"noopener\">Apple Amateur Radio Bulletin #14</a> (13 December 2026) by Andrew Woodward, VK2AWN. Thanks, Andrew, and welcome to anyone who found us there.</li><li><strong>\"What station am I hearing?\" on AM:</strong> 118 <a href=\"/am/frequency/\">AM frequency pages</a> rank the licensed US stations on each channel by distance from your ZIP code, day or night.</li><li><strong>AM city pages:</strong> 112 <a href=\"/am/stations/cities/\">city pages</a> list stations within 50 miles plus the clear-channel stations to try for at night.</li><li><strong>AM DX logbook:</strong> the <a href=\"/am/log/\">AM log</a> runs in your browser. Add catches with the + Log buttons, track states heard and export to CSV.</li><li><strong>Buying guides:</strong> <a href=\"/best-ssb-shortwave-radio/\">best SSB shortwave radio</a>, <a href=\"/am/best-radio-for-am-dx/\">best radio for AM DX</a>, <a href=\"/best-emergency-radio-with-shortwave/\">best emergency radio with shortwave</a> and <a href=\"/best-sdr-for-shortwave/\">best SDR for shortwave</a>, each with a comparison table (Amazon affiliate links).</li><li><strong>Accuracy:</strong> a public <a href=\"/corrections/\">corrections log</a> and a <a href=\"/how-it-works/\">How it works</a> page explaining where the schedules and band estimates come from. A nightly audit now checks our recommended picks against the live schedule. Rob Wagner, VK3BVW, sent feedback that led to many of these fixes, including Radio Japan, which we had wrongly listed as closed. Thank you, Rob.</li><li><strong>Easier to find your way around:</strong> every tool now has its own bookmarkable address, and a new <a href=\"/site-map/\">site map</a> lists every page.</li></ul><h2>News roundup</h2><p><strong>SAQ's Christmas telegram.</strong> The Grimeton VLF transmitter in Sweden, a World Heritage site, plans to send a Christmas telegram in CW on <strong>17.2 kHz</strong> on Dec 24. Tune-up starts at 0730 UTC, \"VVV DE SAQ\" at about 0745 and the message at 0800 UTC, with a YouTube live stream from 0725. <strong>Why it matters:</strong> it is one of the rare times the 1920s alternator goes on the air. You need a VLF-capable receiver or SDR and a long wire, and from outside Europe the stream may be your best option.</p><p><strong>RET World Service on WRMI.</strong> A new RET World Service show is on WRMI on Monday evenings through December, at 8:00 p.m. Eastern (0100 UTC Tuesday) on <strong>9395 kHz</strong>. Tonight is one of them. <strong>Why it matters:</strong> 9395 kHz is one of the easiest evening frequencies to hear across eastern North America.</p><p><strong>Trans World Radio Bonaire, then and now.</strong> Dan Greenall looks back at TWR Bonaire's shortwave years (1964&ndash;1993) and listens to it today on <strong>800 kHz</strong> through a Bonaire KiwiSDR. It opens with the Bonaire anthem at 0000 UTC, carries Spanish programming as \"Radio Trans Mundial\", and signs off at 0330 UTC. <strong>Why it matters:</strong> it is a winter-night AM DX target. Our <a href=\"/am/frequency/800-khz/\">800 kHz page</a> shows which US stations share the channel near you.</p><p><strong>The decline debate, continued.</strong> Fotios Padazopulos's Radio World letter (Dec 9) replies to WBCQ's \"Who abandoned whom?\" commentary that we covered last week. It is a good companion to the top story.</p><h2>Your turn</h2><p>This week's debate is about who left first. <strong>Has a station leaving shortwave ever made you listen less, or did you just go looking for new targets?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Your%20turn\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://www.radioworld.com/global/decline-of-shortwave-may-be-a-self-fulfilling-prophecy\" target=\"_blank\" rel=\"noopener\">Radio World (Jeff White)</a>, <a href=\"https://www.radioworld.com/columns-and-views/readers-forum/letter-what-really-led-to-the-decline-of-shortwave\" target=\"_blank\" rel=\"noopener\">Radio World (reader letter)</a>, <a href=\"https://swling.com/blog/2026/12/radio-waves-in-defense-of-the-bbc-what-really-led-to-the-decline-of-sw-and-saq-to-deliver-a-christmas-telegram/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Radio Waves / SAQ)</a>, <a href=\"https://swling.com/blog/2026/12/ret-world-service-launches-monday-night-series-on-wrmi/\" target=\"_blank\" rel=\"noopener\">SWLing Post (RET World Service)</a>, <a href=\"https://swling.com/blog/2026/12/trans-world-radio-bonaire-then-and-now/\" target=\"_blank\" rel=\"noopener\">SWLing Post (TWR Bonaire)</a>, <a href=\"https://swling.com/blog/2026/12/gruss-an-bord-ndr-sends-2026-christmas-greetings-across-all-seven-seas-via-shortwave/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Gruss an Bord)</a>, <a href=\"https://appleamateurradio.substack.com/p/aar-bulletin-14-13-december-2026\" target=\"_blank\" rel=\"noopener\">Apple Amateur Radio Bulletin #14</a>, <a href=\"https://www.wrth.com/\" target=\"_blank\" rel=\"noopener\">WRTH</a>, NOAA SWPC, EIBI, FCC.</p>"},
  {"slug": "this-week-in-shortwave-2026-12-07", "title": "This Week in Shortwave: Radio Azadi Frequencies Are In", "date": "2026-12-07", "author": "Michael Smith", "readMins": 5, "summary": "Radio Azadi's shortwave frequencies for Afghanistan land in EIBI, solar flux jumps to 137, ShortwaveHQ adds AM DXing, and NDR posts its Christmas Eve sked.", "bodyHtml": "<p class=\"lede\">Last week's top story now has frequencies: RFE/RL's Radio Azadi shows up in the EIBI schedule on four shortwave channels toward Afghanistan. Solar flux climbed from 101 to 137, ShortwaveHQ opened an AM / medium-wave DXing section, and NDR published its shortwave schedule for the Christmas Eve \"Gruß an Bord\" broadcast.</p><p><em>Heard something this week? Send your catch to <a href=\"mailto:hqshortwaveradio@gmail.com\">hqshortwaveradio@gmail.com</a> and it may appear in next week's issue.</em></p><h2>Top story: where to hear Radio Azadi</h2><p>The new <a href=\"/stations/radio-azadi/\">Radio Azadi</a> shortwave service, launched Nov 24 with programming that includes lessons for Afghan girls, appeared in EIBI on Dec 6. It is listed on <strong>15225, 17720 and 21720 kHz from 0230 to 0530 UTC</strong> (7:00 a.m. in Kabul) and on <strong>9350 kHz from 1330 to 1630 UTC</strong>. SWLing Post contributor Dan Greenall recorded the 1330 UTC broadcast on 7510 and 9350 kHz through a KiwiSDR in Kuwait, with multilingual IDs just before the top of the hour; 7510 kHz isn't in EIBI yet. <strong>Why it matters:</strong> in North America the 0230 UTC block falls in the evening, and 21720 and 17720 kHz are the ones to try while flux is this high.</p><h2>On the schedule tracker</h2><p>A busy Dec 6 update. Added: <a href=\"/stations/radio-azadi/\">Radio Azadi</a> (above), <a href=\"/stations/radio-free-asia/\">Radio Free Asia</a> in Korean on 9795 kHz (1530&ndash;1630 UTC), <a href=\"/stations/ndr-gru-an-bord/\">NDR Gruß an Bord</a> on six frequencies, <a href=\"/stations/radio-northern-europe-international/\">Radio Northern Europe International</a> on 6195 and 9900 kHz, Farsi-language <a href=\"/stations/radio-payam/\">Radio Payam</a> (6145 and 9780 kHz) and <a href=\"/stations/radio-podcast-independent/\">Radio Podcast Independent</a> (17860 kHz), <a href=\"/stations/xinjiang-rtv/\">Xinjiang RTV</a> on 26 frequencies, and <a href=\"/stations/fgkt-music-and-numbers/\">FGKT Music and Numbers</a> on 6970 kHz. No longer listed in EIBI: the E06 numbers station, the Alarm, Baron and Goose channel markers, PBS Xinjiang (it now appears as Xinjiang RTV) and an \"Unknown Station\" entry. <a href=\"/shortwave-schedule/\">Hour-by-hour schedule &rarr;</a></p><h2>Band conditions</h2><p>As of Dec 6 (14:24 UTC, NOAA SWPC): solar flux <strong>137</strong>, sunspot number <strong>72</strong>, K-index <strong>1</strong>, A-index <strong>3</strong>. Flux rose most of the week, from 101 to 137, and the geomagnetic field is quiet. Daytime is the place to be: 25, 22, 19 and 16 m are rated excellent and 13 m good, so try 15&ndash;21 MHz for long-haul DX around midday. After dark, 41 m and 31 m hold up best, with 49 m and 60 m fair. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>New on ShortwaveHQ</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>AM / MW DXing section:</strong> a new <a href=\"/am/\">AM DXing hub</a>, a list of US <a href=\"/am/clear-channel-stations/\">clear-channel (Class A) stations</a> from current FCC data, a guide to <a href=\"/am/loop-antennas/\">loop antennas for AM</a>, and an <a href=\"/am/stations/\">AM station finder</a> that searches all 4,254 licensed US AM stations by ZIP code and distance, day or night, with lists for 53 states and territories.</li><li><strong>Beginner's guide:</strong> <a href=\"/shortwave-listening-guide/\">Shortwave listening for beginners</a> is rewritten from sourced specs and now linked from every page footer.</li><li><strong>Gift guide:</strong> the Black Friday page is now a <a href=\"/black-friday-shortwave-radio-deals/\">shortwave radio gift guide</a> for the holidays (Amazon affiliate links).</li><li><strong>Quick answers:</strong> the <a href=\"/bands/\">bands</a> and <a href=\"/frequency/\">frequency</a> hubs gained quick answers, charts and FAQs, and the <a href=\"/ja/\">Japanese hub</a> now offers a printable <a href=\"/media/shortwave-frequency-list-ja.pdf\">frequency list PDF</a>.</li></ul><h2>News roundup</h2><p><strong>NDR's Christmas Eve broadcast for seafarers.</strong> NDR says this year's \"Gruß an Bord\" airs on shortwave on Dec 24, 1800&ndash;2100 UTC (update, December 23: newer data says <a href=\"/christmas/\">1900&ndash;2200 UTC</a>), on 15770 kHz (NW Atlantic), 6040 (NE Atlantic), 13830 (South Atlantic), 11650 (Atlantic / Indian Ocean, South Africa), 9490 (Indian Ocean) and 6080 kHz (Europe). <strong>Why it matters:</strong> it is one of the year's best-loved one-off broadcasts, and 15770 kHz toward the North Atlantic is the one to try from North America. <a href=\"/stations/ndr-gru-an-bord/\">Station page &rarr;</a></p><p><strong>Tune the bands of 1969&ndash;1992.</strong> Historic Shortwave is a free web page with a virtual vintage receiver covering 90, 60 and 49 m, playing 670 archival recordings at their real frequencies, most of them by Dave Valko, from more than 125 countries. <strong>Why it matters:</strong> it is a fun way to hear what the bands sounded like, and it includes a station ID challenge.</p><p><strong>A catalog of CRI language IDs.</strong> Tony Pavick has recorded China Radio International's language-service IDs through SDRs in each target area and posted the clips; Voice of Vietnam, Voice of Korea, BBC WS and Radio Vaticana are next. <strong>Why it matters:</strong> a handy reference when you hear CRI in a language you can't place.</p><p><strong>\"Who abandoned whom?\"</strong> A Radio World guest commentary by WBCQ's strategic liaison officer argues that shortwave listening declined because broadcasters walked away from listeners, not the other way round. <strong>Why it matters:</strong> a timely read after a year of closures; see our <a href=\"/shortwave-closures/\">closures tracker</a>.</p><p><strong>Imaginary Stations' December run.</strong> Imaginary Stations is airing a series of shows via WRMI and Shortwave Gold (3975 and 6160 kHz) ahead of its holiday WARM broadcast \"in a couple of weeks.\" <strong>Why it matters:</strong> hobby broadcasts like these are easy catches on 75 and 49 m in the evening.</p><h2>Your turn</h2><p>This week we added a whole AM section. <strong>Do you DX medium wave as well as shortwave, and what's the farthest AM station you've ever logged?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=My%20best%20AM%20catch\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://swling.com/blog/2026/11/radio-free-europe-radio-liberty-recording/\" target=\"_blank\" rel=\"noopener\">SWLing Post (RFE/RL recording)</a>, <a href=\"https://swling.com/blog/2026/11/rfe-rl-returns-to-shortwave-with-educational-programming-for-afghan-girls/\" target=\"_blank\" rel=\"noopener\">SWLing Post (RFE/RL)</a>, <a href=\"https://www.presseportal.de/pm/6561/6401304\" target=\"_blank\" rel=\"noopener\">NDR press release (Gruß an Bord)</a>, <a href=\"https://swling.com/blog/2026/12/radio-waves-a-dxers-guide-to-cri-language-service-ids-53-years-of-albanian-on-radio-bulgaria-tune-the-bands-of-yesteryear-via-a-virtual-receiver-and-who-abandoned-whom/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Radio Waves)</a>, <a href=\"http://historicshortwave.org/\" target=\"_blank\" rel=\"noopener\">Historic Shortwave</a>, <a href=\"http://www.popshopradio.ca/CRI_ID_Project/CRI_ID_Project.html\" target=\"_blank\" rel=\"noopener\">CRI ID Project</a>, <a href=\"https://www.radioworld.com/columns-and-views/guest-commentaries/shortwave-listeners-or-broadcasters-who-abandoned-whom\" target=\"_blank\" rel=\"noopener\">Radio World</a>, <a href=\"https://swling.com/blog/2026/12/supermarkets-prog-rock-and-a-trip-to-maine/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Imaginary Stations)</a>, NOAA SWPC, EIBI, FCC.</p>"},
  {"slug": "this-week-in-shortwave-2026-11-30", "title": "This Week in Shortwave: RFE/RL Returns for Afghanistan", "date": "2026-11-30", "author": "Michael Smith", "readMins": 5, "summary": "RFE/RL's Radio Azadi returns to shortwave for Afghan girls, WINB joins our schedule, flux rebounds to 101, the Top 10 DX contest opens, and a UVB-76 guide.", "bodyHtml": "<p class=\"lede\">RFE/RL is back on shortwave in Afghanistan, with three-hour daily programmes that include lessons for girls shut out of school. Closer to home, WINB on 9265 kHz now shows up on ShortwaveHQ, solar flux bottomed out at 87 and climbed back to 101, and a month-long DX contest starts tomorrow.</p><p><em>Heard something this week? Send your catch to <a href=\"mailto:hqshortwaveradio@gmail.com\">hqshortwaveradio@gmail.com</a> and it may appear in next week's issue.</em></p><h2>Top story: RFE/RL returns to shortwave for Afghan girls</h2><p>Radio Azadi, the Afghan service of Radio Free Europe/Radio Liberty, began new shortwave broadcasts on <strong>November 24</strong> at 7 a.m. local time. Each broadcast runs three hours and mixes news, analysis, music, women's programming and cricket reports with educational programmes in Dari and Pashto for grade 7&ndash;12 girls (roughly ages 12 to 17). Shortwave was picked because it is the hardest signal for the Taliban to jam. The reports we found don't give frequencies, and the service isn't in the EIBI schedule yet; we'll add it to the <a href=\"/languages/\">language pages</a> when it is.</p><p><strong>Why it matters:</strong> after a year of closures, this is a broadcaster <em>adding</em> shortwave, for the reason the medium exists: reaching people where the internet is censored and schools are closed to them. It is a useful counterpoint to our <a href=\"/shortwave-closures/\">closures tracker</a>.</p><h2>On the schedule tracker</h2><p>Two additions on Nov 27. <a href=\"/stations/winb/\">WINB</a> now appears on 9265 kHz, in English from 1300 to 0500 UTC with short Spanish segments, and <a href=\"/stations/radio-sedaye-zindagi/\">Radio Sedaye Zindagi</a> appears on 5130 kHz toward Afghanistan, 0000&ndash;0200 UTC. WINB isn't new to the air: our schedule import was dropping a handful of known broadcasters just outside the main bands. It now keeps WINB 9265, WWCR 12160, WBCQ 5130 and WRMI 7730/7780. Nothing was listed as removed this week. <a href=\"/shortwave-schedule/\">Hour-by-hour schedule &rarr;</a></p><h2>Band conditions</h2><p>As of Nov 29 (14:14 UTC, NOAA SWPC): solar flux <strong>101</strong>, sunspot number <strong>48</strong>, K-index <strong>2</strong>, A-index <strong>7</strong>. Flux kept sliding early in the week to a low of 87, then turned upward again. The field is mostly quiet with a little unsettled activity. In daylight 22 m and 19 m are rated excellent and 31 m, 25 m, 16 m and 13 m good; with flux near 100, try 16 m and 13 m around midday rather than late afternoon. After dark, 49 m and 41 m are your best bets, with 60 m and 90 m for tropical-band DX in the hours before local sunrise. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>New on ShortwaveHQ</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>UVB-76 guide:</strong> a full page for \"The Buzzer\" at <a href=\"/stations/uvb-76/\">/stations/uvb-76/</a>, sourced from Priyom, now including 4625 kHz, which our band filter had been dropping. Band labels below 8 MHz were also fixed in the live search.</li><li><strong>Black Friday deals:</strong> a <a href=\"/black-friday-shortwave-radio-deals/\">shortwave radio deals guide</a> for the holiday sales. The site-wide sale banner hides itself after Cyber Monday (Dec 2, 08:00 UTC). Links are Amazon affiliate links.</li><li><strong>Japanese section:</strong> a BCL starter guide (<a href=\"/ja/bcl/\">/ja/bcl/</a>), radio picks with a Japan FM-band check (<a href=\"/ja/best-radios/\">/ja/best-radios/</a>), a numbers-stations page (<a href=\"/ja/numbers-stations/\">/ja/numbers-stations/</a>), and NHK AM/FM and Radio Japan frequencies (<a href=\"/ja/nhk/\">/ja/nhk/</a>).</li><li><strong>Quick answers:</strong> station and numbers-station pages now open with a short quick-answer box, and the <a href=\"/zh/\">Chinese hub</a> gained CRI and online-listening FAQs.</li></ul><h2>News roundup</h2><p><strong>Top 10 DX of the Year contest starts tomorrow.</strong> The TOP DX Radioclub's contest runs from 00:00 UTC Dec 1 to 24:00 UTC Dec 31: log 10 broadcast stations from 10 countries, with points weighted toward low power and long distance, and triple points for another continent. It is free and open to everyone, but web SDRs and remote receivers are not allowed; your antenna must be connected to your own radio. Logs are due January 5, 2027. <strong>Why it matters:</strong> a good excuse to put real hours in at the dial this month. Our <a href=\"/tonight/\">Tonight</a> page is a quick way to see what's on.</p><p><strong>WTWW transmitter trouble.</strong> SWLing Post contributor Jacob (K6UAA) recorded <a href=\"/stations/wtww-lebanon-tn/\">WTWW</a> on 9930 kHz with its audio shifting into the lower sideband and splattering off frequency on Nov 13&ndash;15, and reported the station still off the air as of Nov 23. <strong>Why it matters:</strong> if you hear WTWW back on 9930, let us know; it's still listed in EIBI.</p><p><strong>Skybird Radio International in DRM.</strong> As promised last week, Imaginary Stations scheduled a special DRM edition of Skybird Radio International on Nov 26, 0900&ndash;1400 UTC, on 6195 kHz via Europasender Waldheim, and asked for listener reports. <strong>Why it matters:</strong> a rare DRM hobby broadcast to test your decoder on; the producers want comments, so send yours if you caught it.</p><p><strong>Malahit DSP4s launched.</strong> Elecevolve says its new Malahit DSP4s portable SDR has launched, and the SWLing Post shared a first-look video comparing it with the DSP2. No price or full specs were given in the post. <strong>Why it matters:</strong> the Malahit line is one of the most popular pocket SDRs; see how the older models stack up in our <a href=\"/radios/\">radio database</a>.</p><h2>Your turn</h2><p>The Top 10 DX contest bans web SDRs: only a radio and antenna you own count. <strong>Should DX contests accept logs from web SDRs, or is your own radio the whole point?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Web%20SDRs%20in%20DX%20contests%3F\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://swling.com/blog/2026/11/rfe-rl-returns-to-shortwave-with-educational-programming-for-afghan-girls/\" target=\"_blank\" rel=\"noopener\">SWLing Post (RFE/RL)</a>, <a href=\"https://www.rferl.org/amp/afghanistan-rferl-shortwave-radio-girls-education/33905124.html\" target=\"_blank\" rel=\"noopener\">RFE/RL</a>, <a href=\"https://swling.com/blog/2026/11/the-top-10-dx-of-the-year-contest-returns-december-1-2026/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Top 10 DX)</a>, <a href=\"https://topdx-radioclub.com/top10dx.html\" target=\"_blank\" rel=\"noopener\">TOP DX Radioclub rules</a>, <a href=\"https://swling.com/blog/2026/11/jacob-notes-and-records-november-wtww-transmitter-problems/\" target=\"_blank\" rel=\"noopener\">SWLing Post (WTWW)</a>, <a href=\"https://swling.com/blog/2026/11/thanksgiving-samplers-the-beatles-and-drm/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Imaginary Stations)</a>, <a href=\"https://swling.com/blog/2026/11/video-a-first-look-at-the-new-malahit-dsp4s/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Malahit DSP4s)</a>, NOAA SWPC, EIBI.</p>"},
  {"slug": "this-week-in-shortwave-2026-11-23", "title": "This Week in Shortwave: 5 New Language Hubs, Flux Dips", "date": "2026-11-23", "author": "Michael Smith", "readMins": 4, "summary": "ShortwaveHQ adds German, French, Portuguese, Russian and Korean hubs, solar flux slides to 99, a stable EIBI week, the Demod SDR app, and a DRM hobby show.", "bodyHtml": "<p class=\"lede\">A quiet week on the air and a busy one on the site: ShortwaveHQ now speaks German, French, Portuguese, Russian and Korean, with schedules shown in local time. Solar flux slid from the 120s to 99, the EIBI schedule held steady, and a new SDR app puts remote receivers on your phone.</p><p><em>Heard something this week? Send your catch to <a href=\"mailto:hqshortwaveradio@gmail.com\">hqshortwaveradio@gmail.com</a> and it may appear in next week's issue.</em></p><h2>Top story: five new language hubs</h2><p>ShortwaveHQ added hubs for <a href=\"/de/\">German</a>, <a href=\"/fr/\">French</a>, <a href=\"/pt/\">Portuguese</a>, <a href=\"/ru/\">Russian</a> and <a href=\"/ko/\">Korean</a>. Each lists who broadcasts in that language, on which frequencies and when, in UTC alongside local time (CET for German, Paris time for French, Brasília time for Portuguese, KST for Korean). They join the existing <a href=\"/fa/\">Persian</a>, <a href=\"/ar/\">Arabic</a> and <a href=\"/ja/\">Japanese</a> sections and are cross-linked from the <a href=\"/languages/\">languages index</a>.</p><p><strong>Why it matters:</strong> most shortwave listeners are not English speakers, and a timetable you have to convert from UTC is one more reason to give up. If you know a German, Brazilian or Korean listener, these are the pages to send them.</p><h2>On the schedule tracker</h2><p>A stable week: the daily EIBI updates brought no stations added, removed or moved. Some English broadcasts worth trying: <a href=\"/stations/kbs-world-radio/\">KBS World Radio</a> to North America at 1300&ndash;1400 UTC on 15575 kHz, <a href=\"/stations/rnz-pacific/\">RNZ Pacific</a> on 11725 kHz from about 0700 to 1100 UTC, and <a href=\"/stations/wrmi-radio-miami-international/\">WRMI</a>, listed around the clock on 9395 kHz. <a href=\"/shortwave-schedule/\">Hour-by-hour schedule &rarr;</a></p><h2>Band conditions</h2><p>As of Nov 22 (13:20 UTC, NOAA SWPC): solar flux <strong>99</strong>, sunspot number <strong>39</strong>, K-index <strong>0</strong>, A-index <strong>2</strong>. Flux eased from 123 at the start of the week to 99, its lowest reading in nearly three weeks. Lower flux means the upper bands close earlier: in daylight 22 m and 19 m are rated excellent and 31 m, 25 m, 16 m and 13 m good, but catch 16 m and 13 m around midday rather than late afternoon. The geomagnetic field stayed very quiet, so after dark 49 m and 41 m, and the tropical bands on 60 m and 90 m, remain worth working. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>New on ShortwaveHQ</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>Language hubs:</strong> <a href=\"/de/\">Deutsch</a> &middot; <a href=\"/fr/\">Fran&ccedil;ais</a> &middot; <a href=\"/pt/\">Portugu&ecirc;s</a> &middot; <a href=\"/ru/\">&#1056;&#1091;&#1089;&#1089;&#1082;&#1080;&#1081;</a> &middot; <a href=\"/ko/\">&#54620;&#44397;&#50612;</a>, each linked from the matching <a href=\"/languages/german/\">language page</a>.</li><li><strong>Japanese section:</strong> Radio NIKKEI's official frequencies (<a href=\"/stations/radio-nikkei-1/\">Nikkei 1 on 3925 and 6055 kHz</a>), a spec comparison of 17 receivers covering SSB and synchronous detection (<a href=\"/ja/radios/\">/ja/radios/</a>), and a guide to writing reception reports and getting verification cards (<a href=\"/ja/verification-cards/\">/ja/verification-cards/</a>).</li><li><strong>Radio picks:</strong> station, frequency, band and <a href=\"/listen-online/\">Listen Online</a> pages now suggest a receiver that covers the frequency you are looking at. These are Amazon affiliate links, labelled on every box.</li></ul><h2>News roundup</h2><p><strong>Demod: SDR receivers in your pocket.</strong> The SWLing Post reviewed Demod, a native SDR receiver app by Alphonse Romero for iPhone, iPad and Android. It connects to KiwiSDR, SpyServer, rtl_tcp and OpenWebRX receivers and costs $9.99. <strong>Why it matters:</strong> it is a phone-native way to use the same public receivers listed on our <a href=\"/listen-online/\">Listen Online</a> page.</p><p><strong>Imaginary Stations heads to DRM.</strong> The Skybird Sampler aired Nov 18 at 0300 UTC on 9395 kHz via WRMI and at 1900 UTC on 3975 kHz via Shortwave Gold, and KNOT&rsquo;s Beatles series wrapped up on 6160 kHz over the weekend. Next week&rsquo;s Skybird Radio International programme will go out in DRM via Europasender Waldheim, with details still to come. <strong>Why it matters:</strong> a rare chance to test a DRM decoder on a hobby broadcast; watch the SWLing Post for the time and frequency.</p><p><strong>Heard on the air.</strong> Carlos Latuff shared another illustrated listening report and recording, this time covering several broadcasters logged on Nov 19.</p><h2>Your turn</h2><p>A new phone app, browser players for KiwiSDRs, and fewer big transmitters every month. <strong>Will SDRs and web receivers save the hobby or kill the joy of turning a dial?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=SDRs%3A%20save%20the%20hobby%20or%20kill%20the%20joy%3F\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://swling.com/blog/2026/11/demod-a-native-sdr-receiver-app-for-iphone-ipad-and-android-plus-ten-free-ios-android-codes/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Demod)</a>, <a href=\"https://swling.com/blog/2026/11/sampling-and-the-beatles/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Imaginary Stations)</a>, <a href=\"https://swling.com/blog/2026/11/carlos-illustrated-radio-listening-report-and-recording-of-multiple-broadcasters-november-19-2026/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Carlos Latuff)</a>, NOAA SWPC, EIBI.</p>"},
  {"slug": "this-week-in-shortwave-2026-11-16", "title": "This Week in Shortwave: FEBC Philippines Sets End Date", "date": "2026-11-16", "author": "Michael Smith", "readMins": 4, "summary": "FEBC Philippines will end shortwave on April 1, 2027, a new browser player for KiwiSDRs, five weeks of pirate logs analysed, quiet bands and new site tools.", "bodyHtml": "<p class=\"lede\">Another Christian broadcaster has set a date to leave shortwave: FEBC Philippines will switch off its transmitters on April 1, 2027. On the brighter side, a free browser app makes public KiwiSDRs easier to use, a listener crunched five weeks of pirate logs, and ShortwaveHQ gained DX filters, a closures tracker and Persian and Arabic sections.</p><p><em>Heard something this week? Send your catch to <a href=\"mailto:hqshortwaveradio@gmail.com\">hqshortwaveradio@gmail.com</a> and it may appear in next week's issue.</em></p><h2>Top story: FEBC Philippines to end shortwave on April 1, 2027</h2><p>FEBC Philippines has announced it will conclude shortwave broadcasting from its sites at <strong>Iba, Zambales</strong> and <strong>Bocaue, Bulacan</strong>, effective <strong>April 1, 2027</strong>. The decision was made by the FEBC International Executive Committee in March 2026, based on research with partner InterSearch showing that global shortwave listenership keeps falling, and all FEBC member fields agreed to phase shortwave out. The announcement does not list which frequencies or language services are affected.</p><p><strong>Why it matters:</strong> Bocaue and Iba carry a large share of the religious programming heard across Asia on shortwave, and this follows WEWN's sign-off last month. Log FEBC while you can, and expect more open channels in the Asian evening hours next season. We'll add it to our <a href=\"/shortwave-closures/\">shortwave closures tracker</a> when the transmitters actually go quiet.</p><h2>On the schedule tracker</h2><p>A stable week: the daily EIBI updates brought no stations added, removed or moved. If you want something reliable tonight in North America, try <a href=\"/stations/radio-romania-international/\">Radio Romania International</a> in English at 0100&ndash;0200 UTC on 7220 and 7325 kHz, <a href=\"/stations/radio-habana-cuba/\">Radio Habana Cuba</a> at 0100&ndash;0200 UTC on 9710 kHz, or <a href=\"/stations/voice-of-turkey/\">Voice of Turkey</a> at 2300&ndash;2400 UTC on 5960 kHz. <a href=\"/shortwave-schedule/\">Hour-by-hour schedule &rarr;</a></p><h2>Band conditions</h2><p>As of Nov 15 (12:43 UTC, NOAA SWPC): solar flux <strong>124</strong>, sunspot number <strong>121</strong>, K-index <strong>0</strong>, A-index <strong>2</strong>. Flux peaked at 132 mid-week, dipped to 116, and is climbing again. A K-index of 0 means a very quiet geomagnetic field: a good week for polar paths and for chasing weak signals on 60 m and 90 m after dark. In daylight, 25 m to 19 m are rated excellent, with 16 m and 13 m still good. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>New on ShortwaveHQ</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>DX tools on the live schedule:</strong> a <em>Hide stations</em> filter (China Radio International, Sound of Hope, jammers, the big broadcasters, or your own list), purple RARE badges, a <em>Rare only</em> toggle, band filters and a &ldquo;signing on soon&rdquo; list. <a href=\"/\">Try it on the home page &rarr;</a></li><li><strong>Shortwave closures tracker:</strong> every station that closed, went silent or cut back shortwave this year, with sources. <a href=\"/shortwave-closures/\">See the tracker &rarr;</a></li><li><strong>Hour-by-hour schedule hub</strong> and an upgraded <a href=\"/stations/\">stations index</a>. <a href=\"/shortwave-schedule/\">Shortwave schedule &rarr;</a></li><li><strong>Persian and Arabic sections</strong>, with right-to-left station hubs and timetables, plus a Persian guide to listening during internet shutdowns. <a href=\"/fa/\">Persian</a> &middot; <a href=\"/ar/\">Arabic</a> &middot; <a href=\"/fa/internet-shutdown/\">Internet-shutdown guide</a></li><li><strong>Listen Online fixes:</strong> WebSDR links now tune in kHz (they were wrongly in MHz), and the Northern Utah WebSDR is added. <a href=\"/listen-online/\">Listen online &rarr;</a></li><li><strong>About page:</strong> who runs ShortwaveHQ and where the data comes from. <a href=\"/about/\">About us &rarr;</a></li></ul><h2>News roundup</h2><p><strong>Skywave: KiwiSDRs in your browser.</strong> Skywave (skywavehf.com) is a free, ad-free web player for public KiwiSDR receivers. Press Listen and it picks the Kiwi with the best reported signal-to-noise on your frequency, falls back to the next one if it is full, scans mediumwave and 14 shortwave broadcast bands and labels the strongest signals from EiBi. It uses only one listener slot per Kiwi. <strong>Why it matters:</strong> it takes the guesswork out of choosing a remote receiver; just disconnect when you're done, since these are volunteer-run. More options on our <a href=\"/listen-online/\">Listen Online</a> page.</p><p><strong>Five weeks on the pirate band, by the numbers.</strong> Pete Jernakoff, K3KMS, used an AI assistant to collect North American pirate logs from HF Underground nightly for 37 days (Sept. 23 to Oct. 29). The result: 282 logs, about 85 station names on 41 frequencies, mostly in the 43 m band (6850&ndash;6999 kHz). Weekends averaged 11.4 logs a day against 6.2 on weekdays, 68% fell between 2200 and 0359 UTC, and 0000&ndash;0059 UTC was the busiest hour. USB carried 68% of logs. Most-logged: Liquid Radio, Route 66 Radio, WTPK and Bandaid Radio. <strong>Why it matters:</strong> if you want to hear pirates, tune 43 m on a weekend evening around 0000 UTC.</p><p><strong>Hobby broadcasters.</strong> RNEI aired an hour-long special on Irish singer-songwriter Emma O'Reilly on Sunday (Nov 15) at 1900 UTC on 1467 and 6195 kHz, and Texas Radio Shortwave has posted its December 2026 schedule (see trswradio.com).</p><p><strong>Heard on the air.</strong> Carlos Latuff shared another illustrated log and recording of <strong>Reach Beyond Australia</strong>&rsquo;s Japanese service (Nov 12), a programme on Kanreki, Japan's 60th-birthday tradition.</p><h2>Your turn</h2><p>FEBC and EWTN both cited falling listenership. <strong>If you were running a broadcaster, would you keep a shortwave budget?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Would%20you%20keep%20a%20shortwave%20budget%3F\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://febc.ph/febc-philippines-to-conclude-shortwave-broadcasting-in-2027/\" target=\"_blank\" rel=\"noopener\">FEBC Philippines</a>, <a href=\"https://swling.com/blog/2026/11/radio-waves-sounding-the-sky-kiwisdr-browser-skywave-febc-philippines-to-end-shortwave-broadcasting-nasas-voyager-1-closes-in-on-light-day-and-asheville-community-radio-wpvm/\" target=\"_blank\" rel=\"noopener\">SWLing Post (FEBC, Skywave)</a>, <a href=\"https://skywavehf.com/\" target=\"_blank\" rel=\"noopener\">Skywave</a>, <a href=\"https://swling.com/blog/2026/11/five-weeks-on-the-pirate-broadcast-band-using-ai-to-monitor-north-american-pirate-radio-broadcast-activity-on-shortwave/\" target=\"_blank\" rel=\"noopener\">SWLing Post (K3KMS pirate study)</a>, <a href=\"https://swling.com/blog/2026/11/rneixtra-emma-oreilly-special-sunday-november-15-2026/\" target=\"_blank\" rel=\"noopener\">SWLing Post (RNEI)</a>, <a href=\"https://swling.com/blog/2026/11/texas-radio-shortwave-schedule-for-december-2026/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Texas Radio Shortwave)</a>, <a href=\"https://swling.com/blog/2026/11/carlos-illustrated-radio-listening-report-and-recording-of-reach-beyond-australia-november-12-2026/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Carlos Latuff)</a>, NOAA SWPC, EIBI.</p>"},
  {"slug": "this-week-in-shortwave-2026-11-10", "title": "This Week in Shortwave: WEWN Silent, WBCQ Site for Sale", "date": "2026-11-10", "author": "Michael Smith", "readMins": 5, "summary": "EWTN's WEWN signs off after 34 years, WBCQ's $17M Superstation goes up for sale or lease, NightDX automates overnight DXing, and Akashvani's B-26 schedule.", "bodyHtml": "<p class=\"lede\">The week shortwave lost one of its big American voices: EWTN's WEWN has signed off for good. Meanwhile, the 500 kW Superstation in Maine is officially on the market, a free app turns an Airspy HF+ into an overnight DX robot, and Akashvani's new winter schedule is now on ShortwaveHQ.</p><h2>Top story: WEWN signs off after 34 years</h2><p>EWTN Global Catholic Network ended shortwave operations at WEWN on <strong>October 31</strong>, closing a station that launched in 1992. In its announcement, EWTN pointed to falling shortwave listenership as streaming and apps take over, high running costs for a shrinking audience, and an aging transmitter plant in Alabama that needs expensive repairs.</p><p>WEWN stopped beaming to North America back in 2008. Its English service had mainly targeted Africa and the Middle East, with Spanish to Latin America. EWTN programming continues online, by satellite and through more than 600 AM/FM affiliates. This week Radio World published photos from a farewell blessing at the Vandiver Mountain transmitter site in August.</p><p><strong>Why it matters:</strong> WEWN was one of the few large private shortwave broadcasters in the US. Its frequencies, especially in the evening hours toward Latin America, will now be open, and listeners in Africa lose a strong English religious signal.</p><h2>WBCQ's 500 kW Superstation is on the market</h2><p>The Bangor Daily News reports that Allan and Angela Weiner of WBCQ are looking to <strong>sell or lease</strong> the Monticello, Maine Superstation: a 500 kW transmitter with a fully rotatable antenna that cost about <strong>$17 million</strong> to build in 2019 for World's Last Chance Church. That figure is the build cost, not an asking price; no price has been announced. Weiner says WBCQ itself is not for sale, its FCC license is not included, and the station's other transmitters stay on the air. He would like to see the site go to Voice of America, the government, the military or another US private broadcaster.</p><p>The Superstation has been silent on 9330 kHz since the church ended its contract in January. <strong>Note:</strong> when ShortwaveHQ reported on this in October, WLC Radio Ministry told us it owns the transmitter and was the party seeking a lease or buyer. Ownership of the hardware remains unclear from public reporting. <a href=\"/articles/wbcq-500-kw-superstation-for-lease-9330-khz/\">Read our October report &rarr;</a></p><h2>Gear and software</h2><p><strong>NightDX: a free overnight DX robot.</strong> Developer Marco Zennaro released NightDX, a free, open-source (MIT) terminal app for Windows, macOS and Linux. It runs an Airspy HF+ Discovery or Dual Port overnight, pulls the EiBi, AOKI and HFCC schedules plus live NOAA solar data, sweeps the bands and records the best catches, favouring stations you haven't logged yet. It does not support RTL-SDR dongles. It's on GitHub (marcozennaro/nightdx).</p><p><strong>Another look at the RT-880X.</strong> Dan Robinson reviewed the Rayture (Elecevolve) RT-880X on the SWLing Post. He found AM and FM performance strong on this TEF6686 portable but airband reception weak. Compare with <a href=\"/reviews/elecevolve-rt-880x/\">our own RT-880X review</a> and <a href=\"/radios/elecevolve-rt-880x/\">its spec page</a>.</p><p><strong>Homebrew corner.</strong> Giuseppe Morl&egrave; shared &ldquo;Scarrafone 2.0&rdquo;, an improved portable coil antenna with a bigger coil and a plug-in mediumwave coil. Want to build your own wire antenna? Try our <a href=\"/tools/longwire-antenna-calculator/\">longwire length calculator</a>.</p><h2>Schedules and programs</h2><ul style=\"margin:0 0 1rem 1.2rem\"><li><strong>Akashvani (All India Radio) External Services:</strong> EIBI still had an outdated listing, so we replaced it with the B-26 schedule compiled by Jose Jacob, VU2JOS (DX India). Highlights: 11900 kHz carries Farsi (1600 UTC), Arabic (1730) and French to Western Europe (1930); 15410 kHz carries Chinese, Swahili and Nepali. <a href=\"/stations/air-akashvani-ext-service/\">Full schedule &rarr;</a></li><li><strong>Music on shortwave:</strong> Alan Roe released version 1.0 of his free B-26 Guide to Music on Shortwave (PDF), likely the last update this season.</li><li><strong>Imaginary Stations this week:</strong> Wed Nov 11 at 0300 UTC on 9395 kHz (WRMI); Wed Nov 11 at 1900 UTC on 3975 kHz (Shortwave Gold); Sat Nov 14 at 1200 UTC on 6160 kHz; and Sun Nov 15 at 1000 and 1400 UTC on 6160 kHz plus 1900 UTC on 3975 kHz, with &ldquo;KNOT &ndash; The Beatles&rdquo; (covers and soundalikes).</li></ul><h2>QSL corner</h2><p>Radio Bulgaria is marking its 90th anniversary in 2026 with a series of 12 QSL cards. Card No. 11 commemorates the 1970 groundbreaking of Bulgarian National Radio's &ldquo;new&rdquo; building. Send a <a href=\"/glossary/reception-report/\">reception report</a> to collect it.</p><h2>Heard on the air</h2><p>Carlos Latuff shared illustrated logs and recordings of <strong>NHK World</strong> covering the US midterm election results (Nov 4) and of <strong>Reach Beyond Australia</strong> broadcasting to Japan with a programme on a Japanese poet's book about breathing (Nov 5).</p><h2>Band conditions</h2><p>As of Nov 10 (13:27 UTC, NOAA SWPC): solar flux <strong>129</strong>, sunspot number <strong>94</strong>, K-index <strong>3</strong>, A-index <strong>12</strong>. Solar flux recovered from around 90 late last month. Expect good daytime openings on 25 m to 19 m, and use 49 m and 41 m after dark. Unsettled geomagnetic conditions (K3) can soften polar paths. <a href=\"/?page=propagation\">Live conditions &rarr;</a> &middot; <a href=\"/tools/grey-line-map/\">Grey line map &rarr;</a></p><h2>On the schedule tracker</h2><p>The first full EIBI B-26 update landed on November 1. Compared with the summer data, 5 stations were added (including KBS World Radio on 9785 kHz, RRI Cusco on 5980 kHz and Radio Nova International on 7425 kHz) and 40 entries dropped out, among them Radio Free Asia, Polish Radio, Radio Kuwait and IRRS. Dropping out of EIBI doesn't always mean a station is off the air. If you're still hearing one of them, <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Still%20hearing%20a%20station\">let us know</a>. <a href=\"/season-change/\">See every change &rarr;</a></p><h2>Your turn</h2><p>With WEWN gone: <strong>what's the one station you'd be gutted to lose?</strong> Tell us in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">HQ Shortwave Radio Listeners</a> group on Facebook, or <a href=\"mailto:hqshortwaveradio@gmail.com?subject=Station%20I%27d%20hate%20to%20lose\">email us</a>.</p><p style=\"font-size:.78rem;color:#b4c0d0;margin-top:1.4rem\">Sources: <a href=\"https://www.ewtnnews.com/world/us/ewtn-to-end-shortwave-radio-operations-after-34-years\" target=\"_blank\" rel=\"noopener\">EWTN News</a>, <a href=\"https://www.radioworld.com/tech-and-gear/facilities/the-final-blessing-of-ewtns-shortwave-station-wewn\" target=\"_blank\" rel=\"noopener\">Radio World</a>, <a href=\"https://www.bangordailynews.com/?p=3744879\" target=\"_blank\" rel=\"noopener\">Bangor Daily News</a>, <a href=\"https://www.rtl-sdr.com/nightdx-automated-overnight-shortwave-dx-listening-with-an-airspy-hf/\" target=\"_blank\" rel=\"noopener\">RTL-SDR.com</a>, <a href=\"https://swling.com/blog/2026/11/rayture-elecevolve-rt-880x-another-tef-6686-portable/\" target=\"_blank\" rel=\"noopener\">SWLing Post (RT-880X)</a>, <a href=\"https://swling.com/blog/2026/11/scarrafone-2-0-the-homebrew-antenna-evolves/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Scarrafone)</a>, <a href=\"https://swling.com/blog/2026/11/alan-roes-b-26-season-guide-to-music-on-shortwave-version-1-0/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Alan Roe)</a>, <a href=\"https://swling.com/blog/2026/11/knot-the-nine-oclock-news-on-shortwave/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Imaginary Stations)</a>, <a href=\"https://bnrnews.bg/en/post/553681/qsl-no-11-1970-construction-begins-of-bnrs-new-building\" target=\"_blank\" rel=\"noopener\">BNR News</a>, <a href=\"https://swling.com/blog/2026/11/carlos-illustrated-radio-listening-report-and-recording-of-nhk-november-4-2026/\" target=\"_blank\" rel=\"noopener\">SWLing Post (Carlos Latuff)</a>, <a href=\"https://qsl.net/vu2jos/es/time.htm\" target=\"_blank\" rel=\"noopener\">Jose Jacob, VU2JOS</a>, NOAA SWPC, EIBI.</p>"},
  {
    slug: "wbcq-500-kw-superstation-for-lease-9330-khz",
    title: "WBCQ's 500 kW Superstation: Owner Seeks a Lease, or a Buyer, After 9330 kHz Went Silent",
    seoTitle: "WBCQ 500 kW Superstation for Lease or Sale After 9330 kHz Went Silent",
    date: "2026-10-12",
    updated: "2026-10-21",
    author: "Michael Smith",
    readMins: 6,
    summary: "WLC Radio Ministry, which says it owns WBCQ's 500 kW Superstation in Maine, told ShortwaveHQ it wants to lease the idle 9330 kHz transmitter, or sell it. No price is set and the FCC license is not included. Here's what is known.",
    bodyHtml: "<p class=\"lede\">The 500 kW &ldquo;Superstation&rdquo; at WBCQ in Monticello, Maine has been silent on 9330 kHz since January. Now the organization that says it owns the transmitter, <strong>World&rsquo;s Last Chance (WLC) Radio Ministry</strong>, has told ShortwaveHQ it wants to <strong>lease the station out, or sell it</strong> if no tenant comes forward. WLC set no asking price, and the FCC license is not part of the deal.</p>\n<div style=\"background:#fff8e6;border:1px solid #e0c98a;border-radius:4px;padding:.75rem 1rem;margin:1rem 0;font-size:.88rem\"><strong>Updated October 21, 2026:</strong> added statements WLC Radio Ministry sent to ShortwaveHQ on October 17, the two accounts of why 9330 kHz went silent, who owns and operates what, and what a lessee would need to know. WBCQ owner Allan Weiner has been asked for comment; this article will be updated if he responds.</div>\n<div style=\"background:#fff;border:1px solid #c8c0b0;border-left:4px solid #c0392b;border-radius:4px;padding:1rem 1.15rem;margin:1.3rem 0\"><div style=\"font-family:'IBM Plex Mono',monospace;font-size:.62rem;letter-spacing:.12em;text-transform:uppercase;color:#c0392b;margin-bottom:.5rem\">At a glance</div><ul style=\"margin:0 0 0 1.1rem;line-height:1.75\"><li><strong>What:</strong> a 500 kW Continental Electronics transmitter and a rotatable curtain antenna in Monticello, Maine, last used on 9330 kHz</li><li><strong>Owner (per WLC):</strong> WLC Radio Ministry</li><li><strong>Operator and FCC licensee (per WLC):</strong> Allan Weiner of WBCQ</li><li><strong>On offer:</strong> a lease first; a sale if no lessee appears; liquidation as a last resort (WLC)</li><li><strong>Price:</strong> none set. WLC invites offers.</li><li><strong>FCC license:</strong> not for sale; operating and licensing arrangements would be handled separately</li><li><strong>WBCQ itself:</strong> still on the air on its other shortwave frequencies</li></ul></div>\n<h2>What WLC told ShortwaveHQ</h2>\n<p>In two emails on October 17, 2026, Galal Doss of WLC Radio Ministry laid out the ministry&rsquo;s position. Before January, he wrote, the Superstation &ldquo;was neither for sale nor for lease.&rdquo; That changed, according to WLC, &ldquo;after the theft of our entire digital treasury in January,&rdquo; which forced the ministry to &ldquo;abruptly halt broadcasting.&rdquo;</p>\n<p>WLC first tried to lease the station so it could wait for the funds to be recovered, but Doss said those efforts &ldquo;yielded no inquiries.&rdquo; Nearly ten months on, he wrote, the ministry &ldquo;can no longer afford to maintain the station even in an idle state,&rdquo; and has begun exploring a sale, or liquidation if no buyer appears.</p>\n<p>His second email made the priority clear: &ldquo;The ministry prefers an outright lease of the superstation.&rdquo; A lease would buy time and relieve WLC of the cost of an idle facility. A sale is the fallback.</p>\n<p>On price, Doss wrote that WLC has &ldquo;not set a target price&rdquo; and invites serious parties to make an offer. He added that if the ministry&rsquo;s funds are restored, WLC will take the station off the market.</p>\n<h2>Two accounts of why 9330 kHz went silent</h2>\n<table><tr><th>Source</th><th>What they say</th></tr><tr><td>WLC Radio Ministry (October 2026)</td><td>Broadcasting stopped after the theft of its &ldquo;entire digital treasury&rdquo; in January.</td></tr><tr><td>Hobbyist reports (January 2026)</td><td>Glenn Hauser&rsquo;s World of Radio forum relayed that WLC was bankrupt. A message on WLC&rsquo;s website at the time cited &ldquo;growing financial challenges,&rdquo; suspended projects and a request for donations (<a href=\"https://radiodiscussions.com/threads/%E2%80%9Cworld%E2%80%99s-last-chance%E2%80%9D-broadcasts-on-wbcq-have-ended.779457/\" target=\"_blank\" rel=\"noopener\">forum thread</a>).</td></tr></table>\n<p>ShortwaveHQ has not independently verified either account. They are not necessarily in conflict: a theft of funds would explain sudden financial trouble. Both agree on the outcome, which is that WLC stopped paying for and filling 9330 kHz in January.</p>\n<h2>Who owns what</h2>\n<p>This is the question Glenn Hauser raised in January, when he asked who now controls the 500 kW unit. WLC&rsquo;s answer is direct: it says it is the <strong>sole owner</strong> of the Superstation, while Allan Weiner of WBCQ <strong>operates the station and holds the FCC license</strong>. That fits the history: the HFUnderground wiki says WLC paid for the 500 kW antenna and Weiner built it (<a href=\"https://www.hfunderground.com/wiki/index.php/WBCQ\" target=\"_blank\" rel=\"noopener\">HFUnderground</a>).</p>\n<p>WBCQ&rsquo;s own website has also listed the Monticello Superstation, 9.330 MHz at up to 500 kW with a fully rotatable antenna, as available to lease (<a href=\"https://www.wbcq.com/\" target=\"_blank\" rel=\"noopener\">wbcq.com</a>, page dated June 9, 2026). Anyone interested should expect to talk with both WLC, as owner, and WBCQ, as operator and licensee. WBCQ has not yet commented to ShortwaveHQ.</p>\n<h2>What a lessee or buyer should know</h2>\n<ul style=\"margin:0 0 1rem 1.3rem;line-height:1.75\"><li><strong>The license is separate.</strong> WLC is not selling the FCC license. Any new operation would need an arrangement with the licensee, or its own licensing.</li><li><strong>A lease is the preferred route.</strong> WLC says it wants a tenant first. Earlier forum reports said WBCQ looks for long-term leases in 12-hour blocks; that is secondhand.</li><li><strong>The hardware is rare.</strong> A 500 kW shortwave transmitter with an antenna that can be aimed at different regions is something very few private broadcasters in the world have.</li><li><strong>No price is published.</strong> WLC asks for offers.</li><li><strong>How to inquire:</strong> contact WLC Radio Ministry through <a href=\"https://www.worldslastchance.com/\" target=\"_blank\" rel=\"noopener\">worldslastchance.com</a> and WBCQ through <a href=\"https://www.wbcq.com/\" target=\"_blank\" rel=\"noopener\">wbcq.com</a>.</li></ul>\n<h2>WBCQ is still on the air</h2>\n<p>Only the 9330 kHz Superstation is idle. In the A-26 schedule data, WBCQ The Planet is filed on <a href=\"/frequency/7490-khz/\">7490 kHz</a> and 6160 kHz, and the HFUnderground wiki lists 5130, 6160 and 7490 kHz as active. Check WBCQ&rsquo;s own program guide before you tune.</p>\n<h2>What it means for listeners</h2>\n<p>If a new tenant signs on, 9330 kHz could return with a new program, a new language and a new target area, since the antenna can be rotated. Until then, expect noise or other stations on that channel. Our schedule data still lists 9330 kHz as &ldquo;WBCQ World&rsquo;s Last Chance&rdquo; because the EIBI files lag real life, so treat that listing as out of date; we no longer recommend it in our <a href=\"/tonight/\">Tonight</a> guide. The B-26 season starts October 25, and the <a href=\"/season-change/\">season change tracker</a> will show whether 9330 kHz is filed again.</p>\n<p>No radio handy? Check 9330 kHz on a free WebSDR or KiwiSDR. Our guide to <a href=\"/how-to-listen-to-shortwave-radio-online/\">listening to shortwave radio online</a> shows how.</p>\n<h2>Timeline</h2>\n<table><tr><th>When</th><th>What happened</th></tr><tr><td>March 2018</td><td>WBCQ announces a 500 kW Continental Electronics transmitter and rotatable curtain array, built with private investors reportedly tied to a religious organization (<a href=\"https://swling.com/blog/2018/03/wbcq-builds-500-kw-transmitting-station/\" target=\"_blank\" rel=\"noopener\">SWLing Post</a>).</td></tr><tr><td>2023</td><td>9330 kHz is leased full time to World&rsquo;s Last Chance (<a href=\"https://en.wikipedia.org/wiki/WBCQ_(SW)\" target=\"_blank\" rel=\"noopener\">Wikipedia</a>).</td></tr><tr><td>January 2026</td><td>WLC broadcasts on 9330 kHz end. Forum reports describe WLC as bankrupt; WLC later attributes it to a theft of funds.</td></tr><tr><td>June 9, 2026</td><td>wbcq.com lists the Superstation as available to lease.</td></tr><tr><td>October 17, 2026</td><td>WLC tells ShortwaveHQ it is the sole owner, prefers to lease, will consider a sale, and has set no price. The FCC license is not included.</td></tr></table>\n<h2>Know someone who could use 500 kW?</h2>\n<p>WLC asked ShortwaveHQ to help spread the word to potential lessees. If you run a broadcaster, ministry or program service that could use a high-power shortwave outlet, the contacts are above. If you have a correction, more information, or you hear something on 9330 kHz, email <a href=\"mailto:Hqshortwaveradio@gmail.com\">Hqshortwaveradio@gmail.com</a>.</p>\n<p style=\"font-size:.82rem;color:#6b5f52\"><strong>Disclosure:</strong> ShortwaveHQ has offered to help connect WLC with interested parties. ShortwaveHQ has no financial interest in the station and is not paid by WLC or WBCQ.</p>\n" + seoFaqHtml([["Is WBCQ's 500 kW Superstation for sale?", "Its owner, WLC Radio Ministry, told ShortwaveHQ in October 2026 that it prefers to lease the Superstation, and will consider a sale if no lessee comes forward. No price has been set; WLC invites offers."], ["Who owns the WBCQ Superstation?", "According to WLC Radio Ministry, WLC is the sole owner, while Allan Weiner of WBCQ operates the station and holds the FCC license. WBCQ has not commented."], ["Is the FCC license included?", "No. WLC says it is not offering the FCC license, so operating and licensing arrangements would have to be handled separately."], ["Why did 9330 kHz go silent?", "WLC says it halted broadcasting after the theft of its digital treasury in January 2026. Hobbyist reports at the time described the ministry as bankrupt. Neither account has been independently verified."], ["Is WBCQ still on the air?", "Yes. Only the 9330 kHz Superstation is idle. WBCQ continues on its other shortwave frequencies, including 7490 and 6160 kHz."]]) + seoFaqLd([["Is WBCQ's 500 kW Superstation for sale?", "Its owner, WLC Radio Ministry, told ShortwaveHQ in October 2026 that it prefers to lease the Superstation, and will consider a sale if no lessee comes forward. No price has been set; WLC invites offers."], ["Who owns the WBCQ Superstation?", "According to WLC Radio Ministry, WLC is the sole owner, while Allan Weiner of WBCQ operates the station and holds the FCC license. WBCQ has not commented."], ["Is the FCC license included?", "No. WLC says it is not offering the FCC license, so operating and licensing arrangements would have to be handled separately."], ["Why did 9330 kHz go silent?", "WLC says it halted broadcasting after the theft of its digital treasury in January 2026. Hobbyist reports at the time described the ministry as bankrupt. Neither account has been independently verified."], ["Is WBCQ still on the air?", "Yes. Only the 9330 kHz Superstation is idle. WBCQ continues on its other shortwave frequencies, including 7490 and 6160 kHz."]]) + "\n<h2>Sources</h2>\n<ul style=\"margin:0 0 1rem 1.3rem;line-height:1.75\"><li>Emails from Galal Doss, WLC Radio Ministry, to ShortwaveHQ, October 17, 2026</li><li><a href=\"https://www.wbcq.com/\" target=\"_blank\" rel=\"noopener\">WBCQ The Planet</a>: Superstation lease listing (page dated June 9, 2026)</li><li><a href=\"https://www.hfunderground.com/wiki/index.php/WBCQ\" target=\"_blank\" rel=\"noopener\">HFUnderground wiki: WBCQ</a></li><li><a href=\"https://radiodiscussions.com/threads/%E2%80%9Cworld%E2%80%99s-last-chance%E2%80%9D-broadcasts-on-wbcq-have-ended.779457/\" target=\"_blank\" rel=\"noopener\">Radio Discussions</a>: January 2026 thread, including Glenn Hauser&rsquo;s report (unofficial)</li><li><a href=\"https://swling.com/blog/2018/03/wbcq-builds-500-kw-transmitting-station/\" target=\"_blank\" rel=\"noopener\">The SWLing Post</a>: &ldquo;WBCQ builds 500 kW transmitting station,&rdquo; March 2018</li><li><a href=\"https://en.wikipedia.org/wiki/WBCQ_(SW)\" target=\"_blank\" rel=\"noopener\">Wikipedia: WBCQ (SW)</a></li></ul>\n<p style=\"font-size:.82rem;color:#6b5f52\">Last checked October 21, 2026. Statements from WLC are its own and have not been independently verified. WBCQ was asked for comment before publication.</p>"
  },
  {
    slug: "rti-french-service-august-2026-special-broadcasts",
    title: "RTI's French Service Returns to Shortwave for August 2026",
    date: "2026-08-07",
    summary: "Radio Taiwan International's French Service is running special direct shortwave broadcasts from Taiwan every Friday, Saturday, and Sunday through August 30, 2026, aimed at listeners in Europe and North Africa.",
    bodyHtml: "<p class=\"lede\">Radio Taiwan International's French Service is broadcasting directly from its Tamsui transmission site in northern Taiwan throughout August 2026, targeting listeners in Europe and North Africa. The special shortwave transmissions run every Friday, Saturday, and Sunday from August 7 through August 30.</p>"
      + "<p>One frequency has already changed since the broadcasts were first announced: RTI moved from 11995 kHz to 11850 kHz after listeners reported persistent interference on the original frequency during the German Service's July transmissions. Listeners who helped verify the new frequency were thanked directly by the station.</p>"
      + "<p>Listeners who send in reception reports for these August broadcasts can receive a special commemorative QSL card confirming their reception \u2014 a nice incentive for anyone logging RTI this month.</p>"
      + "<h2>Why This Matters</h2><p>Direct shortwave transmissions from Taiwan, rather than relayed broadcasts, are increasingly rare as international broadcasters shift toward internet delivery. A dedicated multi-week run like this is worth catching while it's scheduled \u2014 check our <a href=\"/schedules-by-country/taiwan/\">Taiwan schedule page</a> for current frequencies, or tune in live via our <a href=\"/listen-online/\">Listen Online</a> page.</p>"
      + "<p style=\"font-family:var(--mono,'IBM Plex Mono',monospace);font-size:.7rem;color:#9c8e81;margin-top:1.4rem\">Source: <a href=\"https://swling.com/blog/\" target=\"_blank\" rel=\"noopener\">The SWLing Post</a>, reported by contributor David Iurescia.</p>"
  }
];
var aIndexList = "";
for (var ai = 0; ai < ARTICLES.length; ai++) {
  var art = ARTICLES[ai];
  aIndexList += "<a href=\"/articles/" + art.slug + "/\" style=\"display:block;padding:1rem;background:#fff;border:1px solid #c8c0b0;border-radius:6px;margin-bottom:.7rem;text-decoration:none;color:#0a0b0e\"><div style=\"font-family:'IBM Plex Mono',monospace;font-size:.58rem;letter-spacing:.08em;text-transform:uppercase;color:#9c8e81;margin-bottom:.3rem\">" + art.date + "</div><div style=\"font-family:Syne,sans-serif;font-weight:800;font-size:1.02rem;margin-bottom:.4rem\">" + esc(art.title) + "</div><div style=\"font-size:.85rem;color:#4a4238;line-height:1.6\">" + esc(art.summary) + "</div></a>";
  var aBy = art.author ? "<p style=\"font-family:'IBM Plex Mono',monospace;font-size:.7rem;letter-spacing:.04em;color:#6b5f52;margin:-.2rem 0 1.1rem\">By " + (art.author === "Michael Smith" ? "<a href=\"/about/\">Michael Smith (KM7FMJ)</a>" : esc(art.author)) + " \u00b7 " + new Date(art.date + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) + (art.updated ? " \u00b7 Updated " + new Date(art.updated + "T12:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) : "") + (art.readMins ? " \u00b7 " + art.readMins + " min read" : "") + "</p>" : "";
  var aLd = "<script type=\"application/ld+json\">" + JSON.stringify({ "@context": "https://schema.org", "@type": "NewsArticle", "headline": art.title, "description": art.summary, "datePublished": art.date, "dateModified": art.updated || art.date, "image": [SITE + "/og-image.png"], "mainEntityOfPage": SITE + "/articles/" + art.slug + "/", "author": art.author ? (art.author === "Michael Smith" ? { "@type": "Person", "@id": SITE + "/about/#michael", "name": "Michael Smith (KM7FMJ)", "url": SITE + "/about/" } : { "@type": "Person", "name": art.author }) : { "@type": "Organization", "name": "ShortwaveHQ" }, "publisher": { "@type": "Organization", "name": "ShortwaveHQ", "url": SITE, "logo": { "@type": "ImageObject", "url": SITE + "/og-image.png" } } }).replace(/</g, "\\u003c") + "</script>";
  var aBody = aBy + art.bodyHtml + hearBetter("radio", "Want to hear these stations yourself?") + aLd + "<p style=\"background:#fff;border:1px solid #c8c0b0;border-left:4px solid #FF4500;border-radius:4px;padding:.7rem 1rem\"><strong>Discuss this story</strong> on <a href=\"https://www.reddit.com/r/ShortwaveHQ/\" target=\"_blank\" rel=\"noopener\">r/ShortwaveHQ</a> or in the <a href=\"https://www.facebook.com/groups/836185586242956\" target=\"_blank\" rel=\"noopener\">Listeners group</a>.</p><h2>More Articles</h2><div class=\"tags\"><a href=\"/articles/\">All Articles</a><a href=\"/listen-online/\">Listen Online</a><a href=\"/schedules-by-country/\">Schedules by Country</a></div>";
  write("articles/" + art.slug + "/index.html", shell({
    title: (art.seoTitle || art.title) + " | ShortwaveHQ",
    desc: art.summary,
    canonical: "/articles/" + art.slug + "/", kicker: "Shortwave Radio Articles \u00b7 " + art.date,
    h1: art.title, bodyHtml: aBody,
    breadcrumbs: [["Home", "/"], ["Articles", "/articles/"], [art.title, "/articles/" + art.slug + "/"]]
  }));
  urls.push("/articles/" + art.slug + "/");
}
var axBody = "<p class=\"lede\">News, schedule changes, and notable happenings in the shortwave radio world, updated as things come up.</p>" + aIndexList;
write("articles/index.html", shell({
  title: "Shortwave Radio Articles & News (" + YR + ") | ShortwaveHQ",
  desc: "Shortwave radio news, broadcast schedule changes, and notable happenings in the SWL hobby, updated regularly.",
  canonical: "/articles/", kicker: "Shortwave Radio Articles",
  h1: "Shortwave Radio <span style=\"color:#c0392b\">Articles</span>", bodyHtml: axBody,
  breadcrumbs: [["Home", "/"], ["Articles", "/articles/"]]
}));
urls.push("/articles/");

// ── 9. Index pages ───────────────────────────────────────────────
// ── /stations/ directory (target: "shortwave radio stations" / "... list" / "... on air now") ──
var ST_REAL = stationNames.filter(function (n) { return !isPlaceholder(n); });
var ST_TYPES = { International: 0, Numbers: 0, Time: 0, Pirate: 0 };
ST_REAL.forEach(function (n) { var t = (byStation[n][0] || {}).type; if (ST_TYPES.hasOwnProperty(t)) ST_TYPES[t]++; });
function stTopLang(n) {
  var c = {}, best = "", bn = 0;
  byStation[n].forEach(function (r) { var L = r.lang || ""; if (!L || SEG_SKIP_LANG[L] || /^[A-Z0-9\-\/]+$/.test(L)) return; c[L] = (c[L] || 0) + 1; if (c[L] > bn) { bn = c[L]; best = L; } });
  return best;
}
var ST_BUSY = ST_REAL.filter(function (n) { return !/jammer/i.test(n) && (byStation[n][0] || {}).type === "International"; })
  .sort(function (a, b) { return byStation[b].length - byStation[a].length || (a < b ? -1 : 1); }).slice(0, 8);
var ST_ONAIR = onAirSection(30, "Shortwave Radio Stations On Air Now");
var stTop = "<p class=\"lede\">This is the complete list of shortwave radio stations in the ShortwaveHQ database: <strong>" + ST_REAL.length + " stations</strong> with their frequencies, UTC broadcast times, languages and target areas for the " + SEASON.label + " season (EIBI schedule, rebuilt daily). Start with the table of stations that are on the air right now, or jump to a language, region or station type.</p>"
  + "<p class=\"tags\"><a href=\"#on-air\">On air now</a><a href=\"#english\">In English</a><a href=\"#by-type\">By type</a><a href=\"#popular\">Most popular</a><a href=\"#by-language\">By language</a><a href=\"#by-region\">By region</a><a href=\"#a-z\">A–Z list</a></p>"
  + "<div id=\"on-air\">" + ST_ONAIR.html + "</div><p><a class=\"cta\" href=\"/listen-online/\">Listen to shortwave radio online free</a> <a class=\"cta o\" href=\"/how-to-listen-to-shortwave-radio-online/\">How it works</a></p>";
var stType = "<h2 id=\"by-type\">Shortwave stations by type</h2><p>The list covers " + ST_TYPES.International + " international and domestic broadcasters, " + ST_TYPES.Time + " time-signal stations, " + ST_TYPES.Numbers + " numbers stations and " + ST_TYPES.Pirate + " pirate or free-radio stations. Each one has its own page with every scheduled frequency and time.</p>"
  + "<div class=\"tags\"><a href=\"/numbers-stations-list/\">Numbers stations list</a><a href=\"/numbers-stations-explained/\">Numbers stations explained</a><a href=\"/listen-online/\">On air now</a><a href=\"/tonight/\">Tonight’s guide</a><a href=\"/frequency/\">All frequencies</a><a href=\"/bands/\">Shortwave bands</a></div>";
var stPop = "";
if (HUB_ORDER.length) {
  stPop = "<h2 id=\"popular\">Most popular shortwave stations</h2><p>Full guides with the best frequency tonight for your region, English times and reception logs.</p><div class=\"grid\">"
    + HUB_ORDER.map(function (n) { return "<a href=\"/stations/" + stationSlug[n] + "/\"><strong>" + esc(n) + "</strong><span>Station guide</span></a>"; }).join("") + "</div>";
}
var ST_EN = (function () {
  var cnt = {};
  ST_REAL.forEach(function (n) {
    if (/jammer|pirate|various/i.test(n) || !stationSlug[n] || (byStation[n].length < MIN_STATION_ENTRIES)) return;
    byStation[n].forEach(function (r) { if (r.lang === "English" && r.type === "International") cnt[n] = (cnt[n] || 0) + 1; });
  });
  return Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a] || (a < b ? -1 : 1); }).slice(0, 18).map(function (n) { return [n, cnt[n]]; });
})();
var stEn = ST_EN.length ? "<h2 id=\"english\">Shortwave radio stations in English</h2><p>Not sure where to start? These are the international stations with the most English-language broadcasts in the " + SEASON.label + " schedule. Open a station page for its frequencies and UTC times, then tune a portable radio or a free <a href=\"/listen-online/\">WebSDR</a>.</p><div class=\"grid\">"
  + ST_EN.map(function (x) { return "<a href=\"/stations/" + stationSlug[x[0]] + "/\"><strong>" + esc(x[0]) + "</strong><span>" + x[1] + " English broadcast" + (x[1] === 1 ? "" : "s") + "</span></a>"; }).join("") + "</div>" : "";
var stWhat = "<h2 id=\"what-are\">What are shortwave radio stations?</h2><p>Shortwave stations transmit on 2.3–26 MHz, a range of frequencies that bounce off the ionosphere and can reach listeners thousands of miles away. Governments, religious broadcasters and independents use them to reach audiences across borders. Each station has its own frequencies and schedule in UTC. The list below shows every one in the " + SEASON.label + " schedule, so you can find what is on the air, when, and on which frequency.</p>"
  + "<p>New to listening? Try the <a href=\"/tonight/\">worldwide guide to tonight</a>, browse <a href=\"/schedules-by-country/\">stations by country</a>, or read <a href=\"/best-shortwave-radios-for-beginners/\">best shortwave radios for beginners</a>.</p>";
var stSeg = segBrowseHtml(12).replace("<h2>Browse Shortwave by Language</h2>", "<h2 id=\"by-language\">Shortwave stations by language</h2>").replace("<h2>Browse Shortwave by Target Region</h2>", "<h2 id=\"by-region\">Shortwave stations by target region</h2>");
var stLetters = {};
ST_REAL.forEach(function (n) { var L = /^[A-Za-z]/.test(n) ? n.charAt(0).toUpperCase() : "#"; (stLetters[L] = stLetters[L] || []).push(n); });
var stLetterKeys = Object.keys(stLetters).sort(function (a, b) { return a === "#" ? 1 : b === "#" ? -1 : a < b ? -1 : 1; });
var stAZ = "<h2 id=\"a-z\">All shortwave radio stations A–Z</h2><p class=\"tags\">" + stLetterKeys.map(function (L) { return "<a href=\"#az-" + (L === "#" ? "num" : L) + "\">" + L + "</a>"; }).join("") + "</p>";
stLetterKeys.forEach(function (L) {
  stAZ += "<p id=\"az-" + (L === "#" ? "num" : L) + "\" style=\"font-family:Syne,sans-serif;font-weight:800;font-size:1.05rem;margin:1.2rem 0 .2rem\">" + L + "</p><div class=\"grid\">";
  stLetters[L].forEach(function (n) {
    var nf = uniq(byStation[n].map(function (r) { return String(kHz(r.freq)); })).length, tl = stTopLang(n);
    stAZ += "<a href=\"/stations/" + stationSlug[n] + "/\"><strong>" + esc(n) + "</strong><span>" + (tl ? esc(tl) + " · " : "") + nf + " frequenc" + (nf === 1 ? "y" : "ies") + "</span></a>";
  });
  stAZ += "</div>";
});
var ST_FAQ = [
  ["Which shortwave radio stations are on air now?", ST_ONAIR.oa.rows.length ? ("As of " + BUILD_NOW_LABEL + ", " + ST_ONAIR.oa.stations + " shortwave stations are scheduled to be on the air, including " + uniq(ST_ONAIR.oa.rows.map(function (r) { return r.stn; })).slice(0, 4).join(", ") + ". The table at the top of this page lists them with frequency, language and target area.") : "The live tracker on the ShortwaveHQ homepage shows every station scheduled to be on the air at the current time."],
  ["How many shortwave radio stations are there?", "The " + SEASON.label + " schedule used by ShortwaveHQ lists " + ST_REAL.length + " stations: " + ST_TYPES.International + " international and domestic broadcasters, " + ST_TYPES.Time + " time-signal stations, " + ST_TYPES.Numbers + " numbers stations and " + ST_TYPES.Pirate + " pirate or free-radio stations. Counts change each season as broadcasters start and stop services."],
  ["Which shortwave stations have the most broadcasts?", "By number of scheduled broadcasts in the " + SEASON.label + " schedule, the busiest international stations are " + ST_BUSY.slice(0, 5).join(", ") + ". Open any station page for its full list of frequencies and UTC times."],
  ["What are the best shortwave radio stations to listen to in English?", ST_EN.length ? ("The international stations with the most English broadcasts in the " + SEASON.label + " schedule include " + ST_EN.slice(0, 6).map(function (x) { return x[0]; }).join(", ") + ". Each station page lists its frequencies and UTC times.") : "Open any station page from the A\u2013Z list to see its languages and frequencies."],
  ["What is a shortwave radio station?", "A shortwave radio station is a broadcaster that transmits on frequencies between about 2.3 and 26 MHz. These signals bounce off the ionosphere, so a station can be heard thousands of miles away. Each station follows a published schedule in UTC."],
  ["How do I find a shortwave station's schedule and frequency?", "Open any station page from the A–Z list. Each page shows that station's frequencies, broadcast times in UTC, languages and target areas from the " + SEASON.label + " schedule."],
  ["Can I listen to these stations without a radio?", "Yes. Use a free WebSDR or KiwiSDR receiver in your browser. See the Listen Online page for links and tuning steps."]
];
var stList = { "@context": "https://schema.org", "@type": "ItemList", "name": "Most popular shortwave radio stations", "itemListElement": HUB_ORDER.slice(0, 30).map(function (n, i) { return { "@type": "ListItem", "position": i + 1, "name": n, "url": SITE + "/stations/" + stationSlug[n] + "/" }; }) };
var stJump = "<p class=\"tags\" style=\"margin-top:.4rem\"><a href=\"#popular\">Most popular</a><a href=\"#english\">In English</a><a href=\"#by-language\">By language</a><a href=\"#by-region\">By region</a><a href=\"#a-z\">A\u2013Z</a><a href=\"/shortwave-schedule/\">Hour-by-hour schedule</a><a href=\"/schedules-by-country/\">By country</a></p>";
var stFind = "<div style=\"margin:1rem 0\"><label for=\"stfind\" style=\"display:block;font-family:'IBM Plex Mono',monospace;font-size:.68rem;letter-spacing:.06em;text-transform:uppercase;color:#b4c0d0;margin-bottom:.3rem\">Find a station</label><input id=\"stfind\" type=\"search\" placeholder=\"Type a name or language: BBC, Spanish, Korea\u2026\" autocomplete=\"off\" style=\"width:100%;max-width:420px;background:#0f1216;color:#ece6dc;border:1px solid #3a4252;border-radius:4px;padding:10px;font:1rem 'IBM Plex Mono',monospace\"><span id=\"stfindn\" style=\"display:block;font-size:.78rem;color:#b4c0d0;margin-top:.3rem\" role=\"status\"></span></div>"
  + "<script>(function(){var i=document.getElementById('stfind'),o=document.getElementById('stfindn');if(!i)return;i.addEventListener('input',function(){var q=i.value.trim().toLowerCase(),az=document.getElementById('a-z');var cards=[].slice.call(document.querySelectorAll('.azg a')),n=0;cards.forEach(function(a){var hit=!q||a.textContent.toLowerCase().indexOf(q)>=0;a.style.display=hit?'':'none';if(hit)n++;});[].slice.call(document.querySelectorAll('.azl')).forEach(function(p){var g=p.nextElementSibling,any=[].slice.call(g.children).some(function(a){return a.style.display!=='none';});p.style.display=any?'':'none';g.style.display=any?'':'none';});o.textContent=q?(n+' station'+(n===1?'':'s')+' match \u201c'+i.value.trim()+'\u201d \u2014 see the A\u2013Z list below'):'';if(q&&az&&n)az.scrollIntoView({behavior:'smooth',block:'start'});});})();</script>";
stAZ = stAZ.replace(/<p id=\"az-/g, "<p class=\"azl\" id=\"az-").replace(/<\/p><div class=\"grid\">/g, "</p><div class=\"grid azg\">");
var stIdx = stTop + stJump + stFind + stPop + stEn + stWhat + stType + stSeg + stAZ + seoFaqHtml(ST_FAQ) + seoFaqLd(ST_FAQ)
  + (HUB_ORDER.length ? "<script type=\"application/ld+json\">" + JSON.stringify(stList).replace(/</g, "\\u003c") + "</script>" : "");
write("stations/index.html", shell({
  title: "Shortwave Radio Stations List " + YR + ": On Air Now & A\u2013Z | ShortwaveHQ",
  desc: "All " + ST_REAL.length + " shortwave radio stations on air in " + YR + ": what\u2019s on now, the most popular, English services and an A\u2013Z list with frequencies. Updated daily.",
  canonical: "/stations/", kicker: "Directory · " + ST_REAL.length + " Stations · On Air Now",
  h1: "Shortwave Radio Stations List <span style=\"color:#c0392b\">" + YR + "</span>", bodyHtml: stIdx,
  breadcrumbs: [["Home", "/"], ["Stations", "/stations/"]]
}));
urls.push("/stations/");

// ── Shortwave schedule hub (/shortwave-schedule/): hour-by-hour English broadcasts + every way to browse ──
(function () {
  function p2(n) { return (n < 10 ? "0" : "") + n; }
  function hhmmS(m) { m = ((m % 1440) + 1440) % 1440; return p2(Math.floor(m / 60)) + p2(m % 60); }
  function durS(r) { var d = ((r.e - r.s) % 1440 + 1440) % 1440; return d === 0 ? 1440 : d; }
  var real = SCH.filter(function (r) { return r && r.stn && r.type !== "Numbers" && !isPlaceholder(r.stn) && !/jammer|various/i.test(r.stn); });
  var cont = real.filter(function (r) { return durS(r) >= 1440; });
  var timed = real.filter(function (r) { return durS(r) < 1440; });
  var langCount = {}; timed.forEach(function (r) { if (r.lang) langCount[r.lang] = 1; });
  var stnCount = uniq(real.map(function (r) { return r.stn; })).length;
  var fqCount = uniq(real.map(function (r) { return String(kHz(r.freq)); })).length;
  var hoursHtml = "", enTotal = 0;
  for (var H = 0; H < 24; H++) {
    var startH = timed.filter(function (r) { return Math.floor(r.s / 60) % 24 === H; });
    var onH = timed.filter(function (r) { return isActiveWindow(r.s, r.e, H * 60 + 30); }).length + cont.length;
    var en = startH.filter(function (r) { return r.lang === "English"; });
    var seen = {}, rows = [];
    en.sort(function (a, b) { return a.s - b.s || kHz(a.freq) - kHz(b.freq); }).forEach(function (r) { var k = r.stn + "|" + kHz(r.freq) + "|" + r.s; if (seen[k]) return; seen[k] = 1; rows.push(r); });
    enTotal += rows.length;
    var lc = {}; startH.forEach(function (r) { if (r.lang && r.lang !== "English") lc[r.lang] = (lc[r.lang] || 0) + 1; });
    var topL = Object.keys(lc).sort(function (a, b) { return lc[b] - lc[a] || (a < b ? -1 : 1); }).slice(0, 6);
    hoursHtml += "<h3 id=\"h" + p2(H) + "\" class=\"swh\" data-h=\"" + H + "\" style=\"font-family:Syne,sans-serif;font-size:1.05rem;margin:1.4rem 0 .3rem\">" + p2(H) + ":00 UTC <span class=\"swloc\" style=\"font-family:'IBM Plex Mono',monospace;font-size:.72rem;color:#b4c0d0;font-weight:400\"></span></h3>"
      + "<p style=\"font-size:.82rem;margin:.1rem 0 .5rem;color:#b4c0d0\">About " + onH + " broadcasts on the air at " + p2(H) + ":30 UTC. " + startH.length + " start this hour" + (rows.length ? ", " + rows.length + " in English." : ".") + "</p>";
    if (rows.length) {
      hoursHtml += "<table><thead><tr><th>UTC</th><th>Station</th><th>Frequency</th><th>Target</th></tr></thead><tbody>"
        + rows.slice(0, 14).map(function (r) { return "<tr><td>" + hhmmS(r.s) + "\u2013" + hhmmS(r.s + durS(r)) + "</td><td>" + stnLinkHtml(r.stn) + "</td><td>" + freqLinkHtml(String(kHz(r.freq))) + "</td><td>" + esc(r.tgt || "") + "</td></tr>"; }).join("")
        + "</tbody></table>" + (rows.length > 14 ? "<p style=\"font-size:.78rem\">+ " + (rows.length - 14) + " more English broadcasts start this hour. <a href=\"/languages/english/\">Full English schedule \u2192</a></p>" : "");
    }
    if (topL.length) hoursHtml += "<p style=\"font-size:.8rem\">Also starting: " + topL.map(function (L) { return SEG.langList.indexOf(L) >= 0 ? "<a href=\"/languages/" + slug(L) + "/\">" + esc(L) + "</a> (" + lc[L] + ")" : esc(L) + " (" + lc[L] + ")"; }).join(", ") + "</p>";
  }
  var jump = "<p class=\"tags\">" + Array.apply(null, Array(24)).map(function (_, i) { return "<a href=\"#h" + p2(i) + "\">" + p2(i) + "</a>"; }).join("") + "</p>";
  var contHtml = cont.length ? "<h2 id=\"24h\">On the air around the clock</h2><p>" + uniq(cont.map(function (r) { return r.stn; })).slice(0, 12).map(stnLinkHtml).join(", ") + " broadcast 24 hours a day on " + uniq(cont.map(function (r) { return String(kHz(r.freq)); })).slice(0, 12).map(freqLinkHtml).join(", ") + ".</p>" : "";
  var ways = "<h2 id=\"browse\">Browse the schedule other ways</h2><div class=\"grid\">"
    + [["/stations/", "By station", stnCount + " stations A\u2013Z"], ["/frequency/", "By frequency", fqCount + " frequencies"], ["/bands/", "By band", "120 m to 11 m"], ["/languages/", "By language", Object.keys(langCount).length + " languages"], ["/regions/", "By target region", "Where broadcasts are aimed"], ["/schedules-by-country/", "By country", "Where stations broadcast from"], ["/tonight/", "Tonight's guide", "Best listening this evening"], ["/my-schedule/", "My Schedule", "Your stations in local time"], ["/print/", "Printable cards", "Print any station or language"]]
      .map(function (x) { return "<a href=\"" + x[0] + "\"><strong>" + x[1] + "</strong><span>" + x[2] + "</span></a>"; }).join("") + "</div>";
  var FAQ = [
    ["Where does this shortwave schedule come from?", "From the EIBI shortwave database, compiled by Eike Bierwirth and rebuilt on ShortwaveHQ every day, with corrections from listeners and broadcasters where EIBI is out of date. The current season is " + SEASON.label + "."],
    ["Why are shortwave schedules in UTC?", "Broadcasts cross many time zones, so schedules use Coordinated Universal Time, which never changes for daylight saving. This page shows your local time next to each hour automatically; you can also use the UTC converter."],
    ["When does the shortwave schedule change?", "Twice a year, on the last Sunday of March (A season) and of October (B season). The " + SEASON.label + " season runs until " + SEASON.end.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }) + "."],
    ["What can I hear on shortwave right now?", "Check the hour that matches the current UTC time on this page, or open On Air Now for a live list. In the evening, the 49 m and 41 m bands (around 6 and 7 MHz) are usually busiest; in daylight, try 25 m to 19 m (11.6 to 15.8 MHz)."],
    ["How many shortwave stations are on the air?", "The " + SEASON.label + " schedule lists " + stnCount + " stations on " + fqCount + " frequencies, broadcasting in " + Object.keys(langCount).length + " languages."]
  ];
  var body = "<p class=\"lede\">The " + SEASON.label + " shortwave broadcast schedule, hour by hour: every English broadcast with its station, frequency and target area, plus what else is on in each hour. " + stnCount + " stations, " + fqCount + " frequencies, updated daily.</p>"
    + "<div class=\"out\" id=\"swnow\" style=\"font-family:'IBM Plex Mono',monospace;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:4px;padding:.7rem 1rem;margin:.8rem 0\">Times are UTC. <a href=\"/tools/utc-time-converter/\">Convert to your time</a>.</div>"
    + "<p><a class=\"cta\" href=\"/listen-online/\">On air now</a> <a class=\"cta o\" href=\"/my-schedule/\">Build my schedule</a> <a class=\"cta o\" href=\"/print/?lang=English\" rel=\"nofollow\">Print the English schedule</a></p>"
    + "<h2 id=\"hours\">English broadcasts by hour (UTC)</h2><p>Jump to an hour:</p>" + jump + hoursHtml + contHtml + ways
    + "<p style=\"font-size:.78rem;color:#b4c0d0\">Source: EIBI " + SEASON.label + " schedule, rebuilt daily on " + BUILD_NOW_LABEL + ". Stations can change frequencies or times at short notice; check the station page for the full list.</p>"
    + seoFaqHtml(FAQ) + seoFaqLd(FAQ)
    + "<script type=\"application/ld+json\">" + JSON.stringify({ "@context": "https://schema.org", "@type": "Dataset", "name": "Shortwave broadcast schedule " + SEASON.label, "description": "Worldwide shortwave broadcast schedule for the " + SEASON.label + " season: " + stnCount + " stations on " + fqCount + " frequencies with UTC times, languages, target areas and transmitter sites. Rebuilt daily from the EIBI database with listener and broadcaster corrections.", "url": SITE + "/shortwave-schedule/", "keywords": ["shortwave", "schedule", "EIBI", "broadcast", "frequencies", SEASON.label], "creator": { "@id": SITE + "/#org" }, "isBasedOn": "http://www.eibispace.de/", "temporalCoverage": SEASON.start.toISOString().slice(0, 10) + "/" + SEASON.end.toISOString().slice(0, 10), "dateModified": BUILD_NOW.toISOString().slice(0, 10), "distribution": [{ "@type": "DataDownload", "encodingFormat": "application/json", "contentUrl": SITE + "/data/schedule.json" }] }).replace(/</g, "\\u003c") + "</script>"
    + "<script>(function(){var d=new Date(),h=d.getUTCHours(),tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||'';}catch(e){}"
    + "[].slice.call(document.querySelectorAll('.swh')).forEach(function(el){var H=+el.getAttribute('data-h'),t=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate(),H,0));var s=el.querySelector('.swloc');try{s.textContent='\\u00b7 '+t.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' your time';}catch(e){}if(H===h){el.style.color='#ff8f80';s.textContent+=' \\u00b7 NOW';}});"
    + "var n=document.getElementById('swnow');if(n)n.innerHTML='It is now <b>'+('0'+h).slice(-2)+':'+('0'+d.getUTCMinutes()).slice(-2)+' UTC</b>'+(tz?' ('+tz.replace(/_/g,' ')+')':'')+'. <a href=\"#h'+('0'+h).slice(-2)+'\">Jump to this hour \\u2192</a>';})();</script>";
  write("shortwave-schedule/index.html", shell({
    title: "Shortwave Schedule " + YR + ": Hour-by-Hour Broadcast Times | ShortwaveHQ",
    desc: "Free " + SEASON.label + " shortwave broadcast schedule: every hour in UTC with English broadcasts, stations and frequencies, in your local time. Updated daily from EIBI.",
    canonical: "/shortwave-schedule/", kicker: "Schedule \u00b7 " + SEASON.label + " \u00b7 Updated Daily",
    h1: "Shortwave Schedule <span style=\"color:#c0392b\">" + YR + "</span>: Hour by Hour", bodyHtml: body,
    breadcrumbs: [["Home", "/"], ["Shortwave Schedule", "/shortwave-schedule/"]]
  }));
  urls.push("/shortwave-schedule/");
  console.log("Schedule hub: " + enTotal + " English broadcasts by hour, " + stnCount + " stations");
})();

var FQ_BUSY = freqKeys.slice().sort(function (x, y) { return (byFreq[y] || []).length - (byFreq[x] || []).length || x - y; }).slice(0, 10);
var fqIdx = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> Shortwave broadcasting runs from about 2.3 to 26 MHz (2300\u201326000 kHz), grouped into meter bands. The busiest bands are 49 m (5.8\u20136.3 MHz), 41 m (7.1\u20137.6 MHz), 31 m (9.3\u201310 MHz), 25 m (11.5\u201312.2 MHz) and 19 m (15\u201315.9 MHz). This list has all " + freqKeys.length + " frequencies in use this season (" + SEASON.label + "), each with its stations and UTC times.</p>"
  + "<p class=\"lede\">Every active frequency in the current database \u2014 " + freqKeys.length + " channels from " + freqKeys[0] + " kHz to " + freqKeys[freqKeys.length - 1] + " kHz, each with its own schedule page.</p>"
  + "<h2>Busiest shortwave frequencies this season</h2><p>The frequencies with the most scheduled broadcasts in the " + SEASON.label + " schedule:</p><div class=\"tags\">" + FQ_BUSY.map(function (k) { return "<a href=\"/frequency/" + k + "-khz/\">" + k + " kHz <span style=\"opacity:.7\">(" + byFreq[k].length + ")</span></a>"; }).join("") + "</div>"
  + "<p>New to this? See the <a href=\"/glossary/meter-band/\">meter band chart</a> for the best time of day for each band, or <a href=\"/\">search what's on the air right now</a>.</p>";
for (var bi2 = 0; bi2 < BANDS.length; bi2++) {
  var bnd = BANDS[bi2];
  var inBand = freqKeys.filter(function (k) { var m = k / 1000; return m >= bnd.lo && m <= bnd.hi; });
  if (!inBand.length) continue;
  fqIdx += "<h2><a href=\"/bands/" + bandSlug[bnd.name] + "/\" style=\"text-decoration:none;color:inherit\">" + esc(bnd.name) + "</a> <span style=\"font-size:.75rem;color:#9c8e81;font-family:'IBM Plex Mono',monospace\">" + bnd.lo + "\u2013" + bnd.hi + " MHz</span></h2><div class=\"tags\">";
  for (var ib = 0; ib < inBand.length; ib++) fqIdx += "<a href=\"/frequency/" + inBand[ib] + "-khz/\">" + inBand[ib] + " kHz</a>";
  fqIdx += "</div>";
}
var outOfBand = freqKeys.filter(function (k) { return !bandFor(k / 1000); });
if (outOfBand.length) {
  fqIdx += "<h2>Out-of-Band &amp; Utility Channels</h2><div class=\"tags\">";
  for (var ob = 0; ob < outOfBand.length; ob++) fqIdx += "<a href=\"/frequency/" + outOfBand[ob] + "-khz/\">" + outOfBand[ob] + " kHz</a>";
  fqIdx += "</div>";
}
var FQ_FAQ = [
  ["What frequencies are used for shortwave radio?", "Shortwave broadcasting uses roughly 2.3 to 26 MHz, divided into meter bands such as 49 m (about 6 MHz), 41 m (about 7 MHz), 31 m (about 9.5 MHz), 25 m (about 11.8 MHz) and 19 m (about 15.4 MHz). This season's schedule has " + freqKeys.length + " frequencies in use."],
  ["What are the most used shortwave frequencies?", "In the " + SEASON.label + " schedule, the frequencies with the most scheduled broadcasts are " + FQ_BUSY.slice(0, 5).join(", ") + " kHz. Open any frequency for its stations and UTC times."],
  ["Which shortwave frequencies work best at night?", "Lower frequencies, roughly 5.8 to 10 MHz (the 49 m, 41 m and 31 m bands), usually carry best after dark. Higher frequencies, 11.5 MHz and up, work better in daylight."],
  ["How do I convert kHz to MHz?", "Divide by 1000. For example, 9395 kHz is 9.395 MHz. Shortwave schedules use both; this site lists frequencies in kHz."]
];
fqIdx += seoFaqHtml(FQ_FAQ) + seoFaqLd(FQ_FAQ);
write("frequency/index.html", shell({
  title: "Shortwave Frequencies \u2014 Complete " + YR + " List by Meter Band | ShortwaveHQ",
  desc: "Shortwave frequencies list for " + YR + " \u2014 " + freqKeys.length + " active channels organized by meter band, each linking to a full schedule of stations, times, and languages.",
  canonical: "/frequency/", kicker: "Directory \u00b7 " + freqKeys.length + " Frequencies",
  h1: "Shortwave <span style=\"color:#c0392b\">Frequency List</span> " + YR, bodyHtml: fqIdx,
  breadcrumbs: [["Home", "/"], ["Frequencies", "/frequency/"]]
}));
urls.push("/frequency/");

var bdIdx = "<p class=\"lede\">The shortwave spectrum is divided into meter bands, each with its own character and best listening hours. Pick a band to see every active frequency and station on it in " + YR + ".</p><div class=\"grid\">";
for (var bi3 = 0; bi3 < BANDS.length; bi3++) {
  var bnd2 = BANDS[bi3];
  var cnt = freqKeys.filter(function (k) { var m = k / 1000; return m >= bnd2.lo && m <= bnd2.hi; }).length;
  if (!cnt) continue;
  bdIdx += "<a href=\"/bands/" + bandSlug[bnd2.name] + "/\"><strong>" + esc(bnd2.name) + "</strong><span>" + bnd2.lo + "\u2013" + bnd2.hi + " MHz \u00b7 " + cnt + " active frequencies</span></a>";
}
bdIdx += "</div>";
var BD_TIME = { "120 Meter Band": "Night", "90 Meter Band": "Night", "75 Meter Band": "Night", "60 Meter Band": "Night", "49 Meter Band": "Evening and night", "41 Meter Band": "Evening and night", "31 Meter Band": "Evening, night, some daytime", "25 Meter Band": "Day into evening", "22 Meter Band": "Daytime", "19 Meter Band": "Daytime", "16 Meter Band": "Daytime", "13 Meter Band": "Daytime, high solar activity", "11 Meter Band": "Daytime, high solar activity" };
bdIdx = "<p style=\"font-size:.95rem;background:#181c22;border:1px solid #3a4252;border-left:4px solid #c0392b;border-radius:6px;padding:.8rem 1rem;margin:.6rem 0 1rem\"><strong>Quick answer:</strong> Shortwave radio is divided into meter bands, named for their approximate wavelength. Use the lower bands (49 m, 41 m, 31 m, about 6\u201310 MHz) at night and the higher bands (25 m, 19 m, 16 m, about 11.5\u201318 MHz) during the day. Each band below links to every station on it right now.</p>" + bdIdx
  + "<h2>Shortwave bands chart: frequencies and best times</h2><div style=\"overflow-x:auto\"><table><thead><tr><th>Band</th><th>Frequency range</th><th>Best time</th><th>Active frequencies</th></tr></thead><tbody>"
  + BANDS.map(function (bd) { var c = freqKeys.filter(function (k) { var m = k / 1000; return m >= bd.lo && m <= bd.hi; }).length; return c ? "<tr><td><a href=\"/bands/" + bandSlug[bd.name] + "/\">" + esc(bd.name.replace(" Meter Band", " m")) + "</a></td><td>" + bd.lo + "\u2013" + bd.hi + " MHz</td><td>" + (BD_TIME[bd.name] || "\u2014") + "</td><td>" + c + "</td></tr>" : ""; }).join("")
  + "</tbody></table></div><p style=\"font-size:.85rem\">Ranges include the edges where broadcasters often operate; official ITU allocations are slightly narrower. Which band is open also depends on the season and solar activity. Check <a href=\"/?page=propagation\">live band conditions</a>.</p><p style=\"font-size:.85rem\">Below the shortwave bands is the AM (medium wave) band, 530\u20131700 kHz, where distant stations come in at night. See the <a href=\"/am/\">AM DXing hub</a>.</p>";
var BD_FAQ = [
  ["What are the shortwave radio bands?", "Shortwave broadcasting is grouped into meter bands: 120 m, 90 m, 75 m and 60 m (the tropical bands, about 2.3\u20135.1 MHz), then 49 m, 41 m, 31 m, 25 m, 22 m, 19 m, 16 m, 13 m and 11 m, up to about 26 MHz."],
  ["Which shortwave band is best at night?", "The 49 m, 41 m and 31 m bands (about 5.8\u201310 MHz) are usually best after dark. The tropical bands below 5.1 MHz are also night bands."],
  ["Which shortwave band is best during the day?", "The 25 m, 19 m and 16 m bands (about 11.5\u201318 MHz) are usually strongest in daylight, with 13 m opening when solar activity is high."],
  ["Why are shortwave bands named in meters?", "Each band is named after its approximate wavelength. Wavelength in meters is about 300 divided by the frequency in MHz, so 6 MHz is about 49\u201350 m."]
];
bdIdx += seoFaqHtml(BD_FAQ) + seoFaqLd(BD_FAQ);
write("bands/index.html", shell({
  title: "Shortwave Bands Chart " + YR + ": Frequencies & Best Times | ShortwaveHQ",
  desc: "Shortwave bands chart: 49m, 41m, 31m, 25m, 19m, 16m and more, with the frequency range, best time of day and every station active on each band in " + YR + ".",
  canonical: "/bands/", kicker: "Band Guides",
  h1: "Shortwave <span style=\"color:#c0392b\">Meter Bands</span>", bodyHtml: bdIdx,
  breadcrumbs: [["Home", "/"], ["Bands", "/bands/"]]
}));
urls.push("/bands/");

// ── Homepage static content block (crawler / AI-bot readable) ─────
// The SPA shell is mostly JS-rendered. This injects real, build-time facts
// as plain HTML into the static SEO footer of dist/index.html.
(function () {
  var ip = path.join(OUT, "index.html");
  if (!fs.existsSync(ip)) return;
  var h = fs.readFileSync(ip, "utf8");
  var m0 = "<!--SEOFACTS-->", m1 = "<!--/SEOFACTS-->";
  var a = h.indexOf(m0), b = h.indexOf(m1);
  if (a < 0 || b < a) { console.warn("WARNING: SEOFACTS markers not found in index.html; homepage facts block skipped"); return; }
  var allStn = uniq(SCH.filter(function (r) { return r && r.stn && !isPlaceholder(r.stn); }).map(function (r) { return r.stn; }));
  var allFreq = uniq(SCH.filter(function (r) { return r && r.freq; }).map(function (r) { return String(kHz(r.freq)); }));
  var oa = onAirNowRows(10);
  var fs1 = "font-family:'IBM Plex Mono',monospace;color:rgba(255,255,255,.78);font-size:.67rem;line-height:1.9";
  var lk = "color:rgba(255,255,255,.9)";
  var bandCnt = BANDS.map(function (bd) { return [bd.name.replace(" Meter Band", " m"), freqKeys.filter(function (k) { var m = k / 1000; return m >= bd.lo && m <= bd.hi; }).length]; }).sort(function (p, q) { return q[1] - p[1]; });
  var h2s = "font-family:'Syne',sans-serif;color:#fff;font-size:1rem;font-weight:800;margin-bottom:.6rem";
  var x = "<section style=\"max-width:820px;margin:0 0 1.8rem\">"
    + "<h2 style=\"" + h2s + "\">Shortwave radio: the basics</h2>"
    + "<p style=\"" + fs1 + ";margin-bottom:.8rem\"><strong>Shortwave radio</strong> is broadcasting on frequencies of roughly 2.3 to 26 MHz. These signals bounce off the ionosphere, so one transmitter can be heard on another continent with no internet or satellite. In the current " + esc(SEASON.label) + " season schedule, " + allStn.length + " shortwave radio stations use " + allFreq.length + " frequencies" + (SEG.langList.length ? " in more than " + SEG.langList.length + " languages" : "") + ". The busiest band is " + bandCnt[0][0] + " (" + bandCnt[0][1] + " frequencies), followed by " + bandCnt[1][0] + " and " + bandCnt[2][0] + ".</p>"
    + "<p style=\"" + fs1 + ";margin-bottom:.8rem\"><strong>What you need:</strong> any radio with a shortwave (SW) band and its telescopic antenna is enough to start; a few meters of wire out a window helps a lot. No license is needed to listen. No radio? <a style=\"" + lk + "\" href=\"/listen-online/\">Listen to shortwave radio online</a> through a free web receiver.</p>"
    + "<p style=\"" + fs1 + ";margin-bottom:.8rem\"><strong>When to listen:</strong> the lower <a style=\"" + lk + "\" href=\"/bands/\">shortwave bands</a> (49 m, 41 m, 31 m) are best after dark; the higher bands (25 m, 19 m, 16 m) in daylight. Schedules are in UTC. Just got a radio? Start with <a style=\"" + lk + "\" href=\"/new-shortwave-radio/\">your first night with a new shortwave radio</a>, then the <a style=\"" + lk + "\" href=\"/shortwave-listening-guide/\">beginner's guide</a>, browse all <a style=\"" + lk + "\" href=\"/stations/\">shortwave radio stations</a>, or pick a radio from our <a style=\"" + lk + "\" href=\"/best-shortwave-radios-for-beginners/\">best shortwave radios for beginners</a>.</p>"
    + "<h2 style=\"" + h2s + "\">What is ShortwaveHQ?</h2>"
    + "<p style=\"" + fs1 + ";margin-bottom:.8rem\">ShortwaveHQ (hqshortwaveradio.com) was created and is run by <a style=\"" + lk + "\" href=\"/about/\">Michael Smith, KM7FMJ</a>, a licensed amateur radio operator in Arizona. It is a free, independent shortwave radio schedule search and directory. It lists <strong>" + allStn.length + " stations</strong> broadcasting on <strong>" + allFreq.length + " frequencies</strong> in the <strong>" + esc(SEASON.label) + "</strong> season (" + esc(String(SEASON.valid).replace(/^Valid /, "valid ")) + "), built from the public EIBI broadcast schedule and refreshed daily. Every schedule time is in UTC. Search by frequency, station, language or target region, check who is on the air right now, and open any broadcast on a free online receiver (WebSDR or KiwiSDR) without owning a radio.</p>"
    + "<p style=\"" + fs1 + ";margin-bottom:.8rem\">Schedules show what stations plan to transmit. Actual reception depends on your location, the time of day and current propagation, and stations can change plans without notice, so treat the data as a guide and verify against each station’s own announcements.</p>";
  if (oa.rows.length) {
    x += "<h3 style=\"font-family:'Syne',sans-serif;color:#fff;font-size:.85rem;margin:.4rem 0 .4rem\">On the air at the last daily update (" + BUILD_NOW_LABEL + ")</h3><p style=\"" + fs1 + "\">"
      + oa.rows.map(function (r) { return stnLinkHtml(r.stn).replace("<a ", "<a style=\"" + lk + "\" ") + " " + kHz(r.freq) + " kHz (" + esc(r.lang || "mixed") + ")"; }).join(" · ")
      + " — <a style=\"" + lk + "\" href=\"/listen-online/\">full live list</a></p>";
  }
  if (SEG.langList.length) {
    x += "<h3 style=\"font-family:'Syne',sans-serif;color:#fff;font-size:.85rem;margin:.8rem 0 .4rem\">Shortwave by language</h3><p style=\"" + fs1 + "\">"
      + SEG.langList.slice(0, 12).map(function (L) { return "<a style=\"" + lk + "\" href=\"/languages/" + slug(L) + "/\">" + esc(L) + "</a>"; }).join(" · ") + " · <a style=\"" + lk + "\" href=\"/languages/\">all languages</a></p>";
  }
  var extraLk = [];
  if (JA_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/ja/\" lang=\"ja\">日本語：短波放送 周波数一覧</a>");
  if (ZH_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/zh/\" lang=\"zh\">中文：短波广播频率表</a>");
  if (ES_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/es/\" lang=\"es\">Español: radio de onda corta</a>");
  if (DE_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/de/\" lang=\"de\">Deutsch: Kurzwelle auf Deutsch</a>");
  if (FR_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/fr/\" lang=\"fr\">Français : ondes courtes en français</a>");
  if (PT_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/pt/\" lang=\"pt\">Português: ondas curtas em português</a>");
  if (KO_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/ko/\" lang=\"ko\">한국어: 단파 방송 주파수</a>");
  if (RU_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/ru/\" lang=\"ru\">Русский: короткие волны</a>");
  extraLk.push("<a style=\"" + lk + "\" href=\"/am/\">AM / medium wave DXing</a>");
  extraLk.push("<a style=\"" + lk + "\" href=\"/best-ssb-shortwave-radio/\">Best SSB shortwave radios</a>");
  extraLk.push("<a style=\"" + lk + "\" href=\"/how-to-listen-to-shortwave-radio-online/\">How to listen to shortwave radio online</a>");
  if (NSL_BUILT) extraLk.push("<a style=\"" + lk + "\" href=\"/numbers-stations-list/\">Numbers stations frequency list</a>");
  if (extraLk.length) x += "<p style=\"" + fs1 + ";margin-top:.8rem\">" + extraLk.join(" · ") + "</p>";
  x += "<p style=\"" + fs1 + ";margin-top:.8rem\"><a style=\"" + lk + "\" href=\"/embed/\">Free “on air now” widget for your own site</a></p></section>";
  h = h.slice(0, a + m0.length) + x + h.slice(b);
  // keep the hardcoded station count in the SPA shell in step with the data
  h = h.replace(/\b309(?=[ -](?:active |shortwave )?station)/gi, String(allStn.length)).replace(/(<em id="st-total">)309(<\/em>)/, "$1" + allStn.length + "$2").replace(/(<div class="stv">)309(<\/div><div class="stl">Active \d{4})/, "$1" + allStn.length + "$2");
  if (XMAS.banner || NR_BAR) {
    var xa = "<div class=\"page on\" id=\"pg-home\">";
    if (h.split(xa).length !== 2) throw new Error("homepage banner anchor missing");
    h = h.replace(xa, function () { return xa + (XMAS.banner || NR_BAR); });
  }
  h = h.replace("LOGSYNC_V", LOGSYNC_V);
  fs.writeFileSync(ip, h);
  console.log("Injected homepage facts block (" + allStn.length + " stations, " + allFreq.length + " frequencies)");
})();

// ── 9b. Feature pages (radios, compare, glossary, tools, my-schedule, print, next-season, RSS) ──
var FXC = FX.build({ shell: shell, urls: urls, byStation: byStation, stationSlug: stationSlug, stationNames: stationNames, isPlaceholder: isPlaceholder, SCH: SCH, ARTICLES: ARTICLES, HUB_ORDER: HUB_ORDER, indexHtml: html, forceHfccPreview: process.env.SWHQ_FORCE_HFCC === "1" });
console.log("Feature pages: " + FXC.radios + " radios, " + FXC.compare + " comparisons, " + FXC.glossary + " glossary terms, " + FXC.tools + " tools, my-schedule, print, next-season (preview " + FXC.preview + "), feed.xml (" + FXC.feed + " items), " + FX.icsCount() + " calendar files");

// ── 10. Sitemap + robots ─────────────────────────────────────────
var sm = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n";
// lastmod = the day a page's title/description/h1/tables last changed (data/lastmod.json keeps the history)
var LM_FILE = path.join(__dirname, "data", "lastmod.json"), LM_OLD = {}, LM_NEW = {}, lmChanged = 0;
try { LM_OLD = JSON.parse(fs.readFileSync(LM_FILE, "utf8")); } catch (e) { LM_OLD = {}; }
for (var u = 0; u < urls.length; u++) {
  var lmSig = PAGE_SIG[urls[u]] || "", lmPrev = LM_OLD[urls[u]], lmDate = TODAY;
  if (lmPrev && lmSig && lmPrev.s === lmSig) lmDate = lmPrev.d; else lmChanged++;
  LM_NEW[urls[u]] = { s: lmSig, d: lmDate };
  sm += "<url><loc>" + SITE + urls[u] + "</loc><lastmod>" + lmDate + "</lastmod></url>\n";
}
fs.writeFileSync(LM_FILE, "{\n" + Object.keys(LM_NEW).sort().map(function (k) { return JSON.stringify(k) + ":" + JSON.stringify(LM_NEW[k]); }).join(",\n") + "\n}\n");
console.log("Sitemap lastmod: " + lmChanged + " of " + urls.length + " pages new or changed today");
sm += "</urlset>\n";
write("sitemap.xml", sm);
write("robots.txt", "User-agent: *\nAllow: /\n\n" +
  "# AI TRAINING crawlers: blocked (content is not used to train commercial models).\n" +
  "# Search/answer bots and Googlebot/Bingbot stay allowed so the site is still indexed and cited.\n" +
  "User-agent: GPTBot\nUser-agent: ClaudeBot\nUser-agent: anthropic-ai\nUser-agent: CCBot\nUser-agent: Bytespider\nUser-agent: Meta-ExternalAgent\nUser-agent: Applebot-Extended\nDisallow: /\n\n" +
  "# Explicitly allowed: AI search / answer-engine and user-triggered fetchers, plus Google (incl. Google-Extended for Gemini) and Bing\n" +
  "User-agent: OAI-SearchBot\nUser-agent: ChatGPT-User\nUser-agent: Claude-SearchBot\nUser-agent: Claude-User\nUser-agent: PerplexityBot\nUser-agent: Perplexity-User\nUser-agent: Google-Extended\nUser-agent: GoogleOther\nUser-agent: Bingbot\nUser-agent: Applebot\nAllow: /\n\n" +
  "Sitemap: " + SITE + "/sitemap.xml\n");

console.log("BUILD COMPLETE: " + urls.length + " URLs (" + stationNames.length + " stations, " + freqKeys.length + " frequencies, " + bandsBuilt + " bands, " + countryNames.length + " countries, 4 guides, 1 listen-online, 1 home) + sitemap.xml + robots.txt");
