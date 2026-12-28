// /listen-online/ : live tuner page. For every half hour of the UTC day we work out
// which broadcasts each web receiver can realistically hear (schedule + path +
// power), store those picks in the page, and the visitor's clock selects the set.
module.exports = function (a) {
  var TN = a.TN, esc = a.esc, prop = a.prop;
  var RX = [
    { id: "eu", name: "Netherlands", label: "University of Twente, Netherlands", lat: 52.24, lon: 6.85, home: "http://websdr.ewi.utwente.nl:8901/", url: "http://websdr.ewi.utwente.nl:8901/?tune=", bands: [[2300, 26100]], near: ["Europe", "W. Europe", "E. Europe", "C. Europe", "S. Europe", "SE Europe", "N. Europe", "UK", "N. Africa"] },
    // Ranges from sdrutah.org/info/techinfo.html (WebSDR3, "Blue"), trimmed 20 kHz inside the edges.
    { id: "us", name: "Utah, USA", label: "Northern Utah WebSDR, USA", lat: 41.6, lon: -112.3, home: "https://www.sdrutah.org/", url: "http://websdr3.sdrutah.org:8903/index1a.html?tune=", bands: [[3202, 6729], [6752, 8248], [9208, 10192], [11408, 12392], [14452, 15948]], near: ["North America", "W. North America", "C. North America", "E. North America", "USA", "Canada", "Am", "Caribbean", "Cuba", "Central America"] }
  ];
  // Aeronautical, utility, data and jamming entries: nothing a new listener wants to land on.
  var NOT = /\bDRM\b|DIGITAL|Jammer|Firedrake|Various|Piepzender|RFID|Trading|Beacon|\bData\b|Marker|Pendulum|FGKT|HFDL|Fax|RTTY|VOLMET|(Auckland|Brisbane|New York|Nadi|Tahiti|Gander|Shannon|Santa Maria|Piarco|Colombo|Iqaluit|Honolulu|Tokyo|Hong Kong|Bangkok|Singapore|Mumbai|Kolkata|Karachi) Radio|San Francisco Radio|Taedok|Italcable|Observatorio|MIKES|Sound of Hope/i;
  // Well-known full-time broadcasters HFCC does not always confirm.
  var KNOWN = /^(WRMI|WWCR|WBCQ|WTWW|WHRI|WINB|WJHR|KVOH|KNLS|CFRX|Radio Habana|Radio Rebelde|BBC|Radio Romania|Voice of Turkey|RNZ|Radio New Zealand|China Radio Int|KBS|NHK|Radio Taiwan Int|Radio Exterior|All India Radio|Radio Marti|Voice of America|Voice of Greece|Voice of Vietnam)/i;
  // Big international services make the best first catch, so they come first when equal.
  var MAJOR = /^(BBC|Radio Romania|Voice of Turkey|KBS|NHK|Radio Taiwan Int|China Radio Int|Radio Exterior|Radio France Int|Voice of America|CFRX|WWCR|WRMI|Radio Habana|RNZ|Voice of Greece|All India Radio|Voice of Vietnam)/i;
  var doy = TN.tnDoy(), rows = [], idx = {}, slots = {}, counts = [];
  function on(r, t) { return r.s === r.e || (r.s === 0 && r.e >= 1440) || (r.e > r.s ? t >= r.s && t < r.e : t >= r.s || t < (r.e % 1440)); }
  function left(r, t) { return r.s === r.e || (r.s === 0 && r.e >= 1440) ? 1440 : TN.tnMod(r.e - t) || 1440; }
  function okLang(l) { return l && !/^[A-Z0-9\-\/]+$/.test(l) && !/^(Various|Music|Ros|Time Signal|Morse\/CW|RTTY|HFDL)$/.test(l); }
  var pool = a.SCH.filter(function (r) { return r && r.stn && r.type === "International" && !a.isPlaceholder(r.stn) && !NOT.test(r.stn) && okLang(r.lang) && ((+r.kw || 0) >= 50 || KNOWN.test(r.stn)); });

  for (var t = 0; t < 1440; t += 30) {
    var st = {}; a.SCH.forEach(function (r) { if (r && r.stn && r.type === "International" && !a.isPlaceholder(r.stn) && !NOT.test(r.stn) && on(r, t)) st[r.stn] = 1; });
    counts.push(Object.keys(st).length);
  }
  RX.forEach(function (R) {
    slots[R.id] = [];
    for (var t = 0; t < 1440; t += 30) {
      var best = {}, mid = TN.tnMod(t + 15), loc = TN.tnMod(Math.round(mid + R.lon * 4));
      pool.forEach(function (r) {
        if (!on(r, t) || left(r, t) < 25) return;
        var k = Math.round(+r.freq * 1000);
        if (!R.bands.some(function (b) { return k >= b[0] && k <= b[1]; })) return;
        var b = TN.tnBand(r.freq), tx = TN.tnTxLoc(r); if (!b || !tx) return;
        var p = TN.tnPath(+r.freq, r, [R.lat, R.lon], mid, doy); if (p.f < 0.5) return;
        var d = TN.tnDistKm(tx[0], tx[1], R.lat, R.lon), kw = +r.kw || 0;
        if (d < 400 && +r.freq > 8) return;                    // inside the skip zone
        var sc = TN.tnBandScore(b, loc, prop.sfi, prop.k) * p.f * 0.5 + (kw >= 250 ? 18 : kw >= 100 ? 13 : 7)
          + (d < 3500 ? 26 : d < 6000 ? 16 : d < 9000 ? 6 : 0) + (R.near.indexOf(r.tgt) >= 0 ? 16 : 0) + (r.lang === "English" ? 16 : 0) + (MAJOR.test(r.stn) ? 14 : 0);
        if (!best[r.stn] || sc > best[r.stn][0]) best[r.stn] = [sc, r, k];
      });
      var list = Object.keys(best).map(function (n) { return best[n]; }).sort(function (x, y) { return y[0] - x[0] || (x[1].stn < y[1].stn ? -1 : 1); });
      var usedK = {}, langs = {}, out = [];
      list.forEach(function (x) {
        var l = x[1].lang; if (out.length >= 8 || usedK[x[2]] || (l !== "English" && (langs[l] || 0) >= 2)) return;
        usedK[x[2]] = 1; langs[l] = (langs[l] || 0) + 1;
        var r = x[1], key = r.stn + x[2] + "|" + r.s + "|" + r.lang;
        if (idx[key] == null) { idx[key] = rows.length; rows.push([x[2], r.stn, a.slugOf(r.stn), r.lang, country(a.txName(r)), r.s, r.e, /\(USB\)/i.test(r.stn) ? "usb" : "am"]); }
        out.push(idx[key]);
      });
      slots[R.id].push(out);
    }
  });

  function country(c) { return /^(United|Netherlands|Philippines|Czech Rep|Solomon)/.test(c) ? "the " + c : c; }
  function utc(m) { return a.fmtTime(m >= 1440 ? m - 1440 : m); }
  function link(r) { return r[2] ? "<a href=\"/stations/" + r[2] + "/\">" + esc(r[1]) + "</a>" : esc(r[1]); }
  function card(r, R) {
    var all = r[5] === r[6] || (r[5] === 0 && r[6] >= 1440);
    return "<li><div class=\"ln\"><b>" + link(r) + "</b><span>" + r[0] + " kHz, " + esc(r[3]) + (r[4] ? ", from " + esc(r[4]) : "") + "</span><span>" + (all ? "Listed all day" : "Until " + utc(r[6]) + " UTC") + "</span></div><div class=\"la\"><a class=\"lp\" href=\"" + R.url + r[0] + r[7] + "\" target=\"_blank\" rel=\"nofollow noopener\">Listen</a>" + a.swLogBtn(r[0], r[1], r[3]).trim() + "</div></li>";
  }
  var nowSlot = Math.floor(a.nowMin / 30), first = slots.eu[nowSlot].map(function (i) { return rows[i]; });
  if (!first.length || !slots.us[nowSlot].length) console.log("WARN listen-online: a receiver has no picks this half hour");

  var css = "<style>.lt{background:#10151d;border:1px solid #3a4252;border-radius:12px;padding:1.1rem;margin:.9rem 0 1.4rem}.lt h2{margin:0 0 .3rem!important}"
    + ".lr{display:flex;flex-wrap:wrap;gap:8px;margin:.7rem 0 .9rem}.lr button{background:#181c22;color:#ece6dc;border:1px solid #5a6a80;border-radius:22px;padding:10px 15px;font:600 .82rem 'IBM Plex Mono',monospace;cursor:pointer}.lr button[aria-pressed=true]{background:#ece6dc;color:#0a0b0e;border-color:#ece6dc}"
    + ".lb{background:#1b232f;border-radius:10px;padding:1.1rem;margin:0 0 .9rem}.lb .n{font-family:Syne,sans-serif;font-weight:800;font-size:1.35rem;line-height:1.2;color:#fff}.lb .n a{color:#fff}.lb .m{margin:.35rem 0 .9rem;font-size:1rem;line-height:1.5;color:#d5dde8}"
    + ".lg{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.lp{background:#c0392b;color:#fff!important;text-decoration:none!important;border-radius:7px;padding:11px 17px;font:700 .86rem 'IBM Plex Mono',monospace;display:inline-block;white-space:nowrap}.lp.big{font-size:1.02rem;padding:15px 24px}.lp:hover{background:#d84a3a}"
    + ".lx{background:transparent;color:#ece6dc;border:1px solid #5a6a80;border-radius:7px;padding:14px 17px;font:600 .86rem 'IBM Plex Mono',monospace;cursor:pointer}"
    + ".ll{list-style:none;margin:0!important;padding:0!important}.ll li{display:flex;gap:12px;justify-content:space-between;align-items:center;border-top:1px solid #2c3542;padding:.75rem 0;margin:0}.ln{min-width:0;font-size:.92rem;line-height:1.45}.ln b,.ln span{display:block}.ln span{color:#c3cddb}.la{display:flex;flex-direction:column;gap:7px;align-items:stretch;text-align:center;flex:none}.lg .swlg{margin:0!important;padding:14px 15px!important;font-size:.86rem!important}.la .swlg{margin:0!important;padding:8px 10px!important;font-size:.76rem!important}"
    + ".ld{display:table!important;width:100%;table-layout:fixed}.ld th:first-child{width:4.2rem}.ld th,.ld td{white-space:normal!important;overflow-wrap:anywhere;padding:9px 8px!important}.ld th{text-transform:none!important;letter-spacing:0!important;font-size:.78rem!important}.lt button:focus-visible,.lt a:focus-visible{outline:3px solid #ffd27a;outline-offset:2px}@media(min-width:760px){.la{flex-direction:row-reverse;align-items:center}}</style>";

  var tuner = css + "<section class=\"lt\" id=\"lt\"><h2>Shortwave Radio Stations On Air Right Now</h2><p id=\"lt-n\" style=\"margin:0\">" + counts[nowSlot] + " stations were scheduled at " + utc(nowSlot * 30) + " UTC. These are the ones this receiver has the best chance of hearing.</p>"
    + "<div class=\"lr\" role=\"group\" aria-label=\"Choose a receiver\">" + RX.map(function (R, i) { return "<button type=\"button\" data-rx=\"" + R.id + "\" aria-pressed=\"" + (i ? "false" : "true") + "\">Receiver in " + (R.id === "eu" ? "the Netherlands" : "Utah, USA") + "</button>"; }).join("") + "</div>"
    + "<div class=\"lb\" id=\"lt-b\"" + (first.length ? "" : " hidden") + ">" + (first.length ? "<div class=\"n\">" + link(first[0]) + "</div><p class=\"m\">" + first[0][0] + " kHz, " + esc(first[0][3]) + "</p><div class=\"lg\"><a class=\"lp big\" href=\"" + RX[0].url + first[0][0] + first[0][7] + "\" target=\"_blank\" rel=\"nofollow noopener\">Listen now</a></div>" : "") + "</div>"
    + "<ul class=\"ll\" id=\"lt-l\">" + first.slice(1).map(function (r) { return card(r, RX[0]); }).join("") + "</ul>"
    + "<p style=\"font-size:.84rem;margin:.8rem 0 0;color:#b8c3d2\">Listen opens the receiver in a new tab, already tuned. The picks come from the EIBI schedule, transmitter power and day or night along the signal path, so they are good bets, not guarantees. Some stations also skip certain days.</p></section>";

  var js = function (D) {
    var $ = function (i) { return document.getElementById(i); }, rx = "eu", n = 0, slot = -1;
    var e = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[c]; }); };
    try { if (/^America\//.test(Intl.DateTimeFormat().resolvedOptions().timeZone) || /^Pacific\/Honolulu/.test(Intl.DateTimeFormat().resolvedOptions().timeZone)) rx = "us"; } catch (x) {}
    try { var sv = localStorage.getItem("swrx"); if (D.x[sv]) rx = sv; } catch (x) {}
    function cur() { var d = new Date(); return Math.floor((d.getUTCHours() * 60 + d.getUTCMinutes()) / 30); }
    function until(r) { if (r[5] === r[6] || (r[5] === 0 && r[6] >= 1440)) return "Listed all day"; var d = new Date(), m = d.getUTCHours() * 60 + d.getUTCMinutes(), w = ((r[6] - m) % 1440 + 1440) % 1440; return "Until " + new Date(d.getTime() + w * 60000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) + " your time"; }
    function name(r) { return r[2] ? "<a href=\"/stations/" + r[2] + "/\">" + e(r[1]) + "</a>" : e(r[1]); }
    function info(r) { return r[0] + " kHz, " + e(r[3]) + (r[4] ? ", from " + e(r[4]) : ""); }
    function log(r) { return D.b.replace("12.345", (r[0] / 1000).toFixed(3)).replace("__S__", e(r[1])).replace("__L__", e(r[3])); }
    function draw() {
      slot = cur(); var L = D.s[rx][slot].map(function (i) { return D.r[i]; }), i, h = "";
      for (i = 0; i < document.querySelectorAll("[data-rx]").length; i++) { var b = document.querySelectorAll("[data-rx]")[i]; b.setAttribute("aria-pressed", b.getAttribute("data-rx") === rx ? "true" : "false"); }
      $("lt-n").textContent = D.c[slot] + " stations are scheduled worldwide right now. " + (L.length ? "These are the ones this receiver has the best chance of hearing." : "Few of them suit this receiver at this hour, so try the other one.");
      if (!L.length) { $("lt-b").hidden = true; $("lt-l").innerHTML = ""; return; }
      n = n % L.length; var r = L[n]; $("lt-b").hidden = false;
      $("lt-b").innerHTML = "<div class=\"n\">" + name(r) + "</div><p class=\"m\">" + info(r) + "<br>" + until(r) + "</p><div class=\"lg\"><a class=\"lp big\" href=\"" + D.x[rx] + r[0] + r[7] + "\" target=\"_blank\" rel=\"nofollow noopener\">Listen now</a>" + (L.length > 1 ? "<button type=\"button\" class=\"lx\" id=\"lt-x\">Just static? Try another</button>" : "") + log(r) + "</div>";
      for (i = 0; i < L.length; i++) if (i !== n) h += "<li><div class=\"ln\"><b>" + name(L[i]) + "</b><span>" + info(L[i]) + "</span><span>" + until(L[i]) + "</span></div><div class=\"la\"><a class=\"lp\" href=\"" + D.x[rx] + L[i][0] + L[i][7] + "\" target=\"_blank\" rel=\"nofollow noopener\" aria-label=\"Listen to " + e(L[i][1]) + "\">Listen</a>" + log(L[i]) + "</div></li>";
      $("lt-l").innerHTML = h;
    }
    $("lt").addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-rx]");
      if (b) { rx = b.getAttribute("data-rx"); n = 0; try { localStorage.setItem("swrx", rx); } catch (x) {} draw(); return; }
      if (ev.target.id === "lt-x") { n++; draw(); $("lt-x").focus(); }
    });
    draw(); setInterval(function () { if (cur() !== slot) { n = 0; draw(); } }, 15000);
  };
  var D = { r: rows, s: slots, c: counts, x: { eu: RX[0].url, us: RX[1].url }, b: a.swLogBtn(12345, "__S__", "__L__").trim() };
  if (D.b.split("12.345").length !== 2) throw new Error("listen-online: log button format changed");
  var script = "<script>(" + js.toString() + ")(" + JSON.stringify(D).replace(/</g, "\\u003c") + ");</script>";

  // Best pick per three hours: true all day, unlike a table frozen at build time.
  var day = "<table class=\"ld\"><thead><tr><th>UTC</th><th>Netherlands receiver</th><th>Utah receiver</th></tr></thead><tbody>";
  var shown = { eu: {}, us: {} }; // a different station in each row, not WRMI eight times
  for (var q = 0; q < 8; q++) {
    var cell = function (R) {
      var L = slots[R.id][q * 6 + 2], i = L.filter(function (x) { return !shown[R.id][/^WWCR/.test(rows[x][1]) ? "WWCR" : rows[x][1]]; })[0]; if (i == null) i = L[0]; if (i == null) return "Nothing strong"; var r = rows[i]; shown[R.id][/^WWCR/.test(r[1]) ? "WWCR" : r[1]] = 1;
      return link(r) + "<br><a href=\"" + R.url + r[0] + r[7] + "\" target=\"_blank\" rel=\"nofollow noopener\">" + r[0] + " kHz</a>, " + esc(r[3]);
    };
    day += "<tr><td>" + utc(q * 180 + 60) + "</td><td>" + cell(RX[0]) + "</td><td>" + cell(RX[1]) + "</td></tr>";
  }
  day += "</tbody></table>";
  console.log("Listen online: " + rows.length + " picks; min per slot eu " + Math.min.apply(null, slots.eu.map(function (x) { return x.length; })) + ", us " + Math.min.apply(null, slots.us.map(function (x) { return x.length; })) + "; data " + Math.round(JSON.stringify(D).length / 1024) + " KB");
  return { tuner: tuner + script, day: day, slots: slots, rows: rows };
};
