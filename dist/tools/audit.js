#!/usr/bin/env node
// ShortwaveHQ accuracy audit.
// Run after `node build.js`:  node tools/audit.js [--strict]
// Checks the hand-written content and the built site against the schedule
// data, so mistakes like "Radio Japan closed" or a dead frequency in a
// recommendation are caught by the site, not by readers.
// Writes data/audit.json. With --strict, exits 1 when there are errors
// (so a GitHub Action run turns red and emails the repo owner).
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var ROOT = path.join(__dirname, ".."), DIST = path.join(ROOT, "dist");
var errors = [], warnings = [];
function err(area, msg) { errors.push({ area: area, msg: msg }); }
function warn(area, msg) { warnings.push({ area: area, msg: msg }); }
function readJSON(p) { return JSON.parse(fs.readFileSync(path.join(ROOT, p), "utf8")); }
function hoursOld(s) { var t = Date.parse(String(s || "").replace(" ", "T").replace(/ UTC$/, "") + (/Z$/.test(String(s)) ? "" : "Z")); return isNaN(t) ? Infinity : (Date.now() - t) / 3600000; }

// ── 1. Schedule data health ──
var sched = readJSON("dist/data/schedule.json"), SCH = sched.sch || [];
var season = (String(sched.source || "").match(/[AB]-\d{2}/) || [""])[0];
if (SCH.length < 3000) err("Schedule", "Only " + SCH.length + " schedule rows (normally 4,000+). The EIBI import may have failed.");
if (hoursOld(sched.updated_utc) > 72) err("Schedule", "Schedule data is " + Math.round(hoursOld(sched.updated_utc) / 24) + " days old (" + sched.updated_utc + "). The nightly update may be failing.");
try { var prop = readJSON("data/propagation.json"); if (hoursOld(prop.updated_utc) > 72) warn("Propagation", "NOAA data file is " + Math.round(hoursOld(prop.updated_utc) / 24) + " days old."); } catch (e) { warn("Propagation", "data/propagation.json unreadable"); }

// ── 2. Hand-written lists in index.html, checked against the schedule ──
var html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
function arr(name) {
  var i = html.indexOf("var " + name + "=");
  if (i < 0) return null;
  var j = html.indexOf("];", i);
  try { var c = {}; vm.createContext(c); vm.runInContext(html.slice(i, j + 2).replace("var " + name, "this." + name), c); return c[name]; } catch (e) { warn("Audit", "Could not read " + name + ": " + e.message); return null; }
}
function rowsFor(re, lang) { return SCH.filter(function (r) { return re.test(r.stn) && (!lang || r.lang === lang); }); }
var HIST = arr("HIST") || [];
HIST.forEach(function (h) {
  if (!h.q) { if (h.st !== "c" || !/Numbers/.test(h.n)) warn("Station History", h.n + " has no schedule pattern (q), so it can't be checked."); return; }
  var n = rowsFor(new RegExp(h.q)).length;
  if (h.st === "c" && n) err("Station History", h.n + " is marked CLOSED but has " + n + " broadcasts in today's schedule.");
  if (h.st !== "c" && !n) warn("Station History", h.n + " is marked active/reduced but is not in today's schedule.");
  var yrs = String(h.y).match(/(\d{4})-(\d{4})/);
  if (yrs && h.st !== "c") err("Station History", h.n + " has an end year (" + h.y + ") but is not marked closed.");
});
["PICKS", "DX_TARGETS"].forEach(function (nm) {
  (arr(nm) || []).forEach(function (it) {
    var label = it.ttl || it.target;
    if (!it.m) { warn(nm, label + " has no schedule pattern (m), so it can't be checked."); return; }
    var rows = rowsFor(new RegExp(it.m), it.lang);
    if (!rows.length) { err(nm, label + " is not in today's schedule (it is hidden on the site; replace it)."); return; }
    if (!it.fixed && !rows.some(function (r) { return Math.round(parseFloat(r.freq) * 1000) === +it.khz; }))
      warn(nm, label + ": " + it.khz + " kHz is not in today's schedule; the site shows a schedule frequency instead. Update the default.");
  });
});
// Static ticker lines "9.770 MHz — Station"
var tk = html.match(/<span class="tk-it">(\d+\.\d{3}) MHz — ([^<]+)<\/span>/g) || [], seenTk = {};
tk.forEach(function (t) {
  var m = t.match(/(\d+\.\d{3}) MHz — ([^<—]+)/); if (!m || seenTk[m[0]]) return; seenTk[m[0]] = 1;
  var f = m[1], name = m[2].trim().split(/\s+/).slice(0, 2).join(" ");
  if (!SCH.some(function (r) { return r.freq === f; })) warn("Ticker", m[1] + " MHz (" + m[2].trim() + ") is not in today's schedule.");
  else if (!SCH.some(function (r) { return r.freq === f && r.stn.toLowerCase().indexOf(name.toLowerCase().split(" ")[0]) >= 0; })) warn("Ticker", m[1] + " MHz is in the schedule, but not for " + m[2].trim() + ".");
});

// ── 3. Overrides, closures, corrections ──
try {
  (readJSON("data/schedule_overrides.json").overrides || []).forEach(function (o) {
    if (season && String(o.season).toLowerCase() !== season.toLowerCase().replace("-", "")) warn("Overrides", o.station + " override is for " + o.season + " (current " + season + "): it no longer applies. Recheck the station.");
    if (!/^https?:\/\//.test(o.sourceUrl || "")) err("Overrides", o.station + " override has no source URL.");
  });
} catch (e) { err("Overrides", "schedule_overrides.json unreadable: " + e.message); }
try {
  (readJSON("data/closures.json").entries || []).forEach(function (c) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date || "")) err("Closures", c.station + ": bad date");
    if (!(c.sources || []).length || !(c.sources || []).every(function (s) { return /^https?:\/\//.test(s[1] || ""); })) err("Closures", c.station + ": every closure needs a source link.");
    if (c.status === "closed") {
      var key = String(c.station).split(/[\s(]/)[0];
      var n = SCH.filter(function (r) { return r.stn.indexOf(key) === 0; }).length;
      if (n) warn("Closures", c.station + " is listed as closed but " + n + " schedule rows still start with \"" + key + "\". Check whether EIBI lags or the closure is wrong.");
    }
  });
} catch (e) { err("Closures", "closures.json unreadable: " + e.message); }
try { readJSON("data/corrections.json"); } catch (e) { err("Corrections", "corrections.json unreadable: " + e.message); }

// ── 4. Built site: links, season labels, titles, structured data ──
function walk(d, out) { fs.readdirSync(d, { withFileTypes: true }).forEach(function (e) { var p = path.join(d, e.name); if (e.isDirectory()) walk(p, out); else if (/\.html$/.test(e.name)) out.push(p); }); return out; }
var pages = fs.existsSync(DIST) ? walk(DIST, []) : [];
if (!pages.length) err("Build", "dist/ is empty: run node build.js first.");
var other = season ? (season[0] === "A" ? "B" : "A") + season.slice(1) : null;
var broken = {}, labelBad = [], ldBad = [], titleLong = [];
pages.forEach(function (p) {
  var h = fs.readFileSync(p, "utf8"), rel = "/" + path.relative(DIST, p).replace(/index\.html$/, "");
  (h.match(/href="\/[^"#?]*/g) || []).forEach(function (m) {
    var u = m.slice(6); if (/['+]/.test(u)) return;
    var f = path.join(DIST, u);
    if (!(fs.existsSync(f) && fs.statSync(f).isFile()) && !fs.existsSync(path.join(f, "index.html"))) (broken[u] = broken[u] || []).push(rel);
  });
  if (other && new RegExp("EIBI " + other + "\\b").test(h) && !/season-change|next-season|seasons/.test(rel)) labelBad.push(rel);
  (h.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g) || []).forEach(function (b) {
    try { JSON.parse(b.replace(/^<script[^>]*>/, "").replace(/<\/script>$/, "")); } catch (e) { ldBad.push(rel); }
  });
  var t = (h.match(/<title>([^<]*)<\/title>/) || [])[1];
  if (/^\/articles\/.+/.test(rel) && t && t.length > 70) titleLong.push(rel + " (" + t.length + ")");
});
Object.keys(broken).slice(0, 25).forEach(function (u) { err("Links", u + " is linked from " + broken[u].length + " page(s), e.g. " + broken[u][0] + ", but does not exist."); });
if (Object.keys(broken).length > 25) err("Links", (Object.keys(broken).length - 25) + " more broken internal links.");
if (labelBad.length) err("Season", labelBad.length + " page(s) still mention EIBI " + other + " (current season " + season + "), e.g. " + labelBad[0]);
if (ldBad.length) err("Structured data", "Invalid JSON-LD on " + ldBad.length + " page(s), e.g. " + ldBad[0]);
titleLong.forEach(function (t) { warn("Titles", "Article title over 70 characters: " + t); });

// ── 5. Weekly article freshness ──
var bj = fs.readFileSync(path.join(ROOT, "build.js"), "utf8"), lastIssue = (bj.match(/"slug": "this-week-in-shortwave-(\d{4}-\d{2}-\d{2})"/) || [])[1];
if (lastIssue && (Date.now() - Date.parse(lastIssue + "T12:00:00Z")) / 86400000 > 8.5) warn("Articles", "Newest This Week in Shortwave is from " + lastIssue + ".");

// ── Report ──
var report = { generated_utc: new Date().toISOString().slice(0, 16).replace("T", " "), season: season, rows: SCH.length, pages: pages.length, errors: errors, warnings: warnings };
fs.writeFileSync(path.join(ROOT, "data", "audit.json"), JSON.stringify(report, null, 1));
console.log("AUDIT: " + errors.length + " error(s), " + warnings.length + " warning(s) across " + pages.length + " pages, " + SCH.length + " schedule rows.");
errors.forEach(function (e) { console.log("  ERROR   [" + e.area + "] " + e.msg); });
warnings.forEach(function (w) { console.log("  warning [" + w.area + "] " + w.msg); });
if (process.argv.indexOf("--strict") >= 0 && errors.length) process.exit(1);
